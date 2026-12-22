// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import java.io.BufferedInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.InputStream
import java.io.OutputStream
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.Inet4Address
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.ServerSocket
import java.net.Socket
import java.net.SocketTimeoutException
import java.net.URL
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Collections
import java.util.concurrent.atomic.AtomicInteger
import org.xmlpull.v1.XmlPullParser
import org.xmlpull.v1.XmlPullParserFactory

/**
 * A photo, video or song of the Collection on a TV of the same Wi-Fi (#244), with no Google: the TV
 * is found as UPnP/DLNA finds it (SSDP, a question to the network's multicast address, each TV
 * answering with where its description is), and told by its AVTransport service to play a link on
 * this phone. That link is a small HTTP server (CastServer below) that answers only that TV, under
 * a random path, and reads the file from its encrypted chunks as the TV asks: so the TV gets the
 * file DECRYPTED, over the Wi-Fi, which the screen says before. The TV is told "Erevos" as the
 * title, never the file's name. Everything here is plain sockets, as Android's HTTP clients refuse
 * plain HTTP to apps that do not allow it, and only addresses of a network nearby are spoken to.
 *
 * A station or a channel is passed on by this phone too (CastLive.kt, #260), as one stream of a
 * kind every such TV plays; a video a TV may not play (HEVC, HDR, not MP4) is first made into
 * H.264 and AAC (CastConvert.kt, #260). Each is told to the TV with DLNA's words for it
 * (protocolInfo and contentFeatures), which many TVs need to play anything.
 */
object Cast {
  /** A TV found: its id here, its name, and where its AVTransport is told what to do. */
  data class Tv(val id: String, val name: String, val host: String, val port: Int, val control: String)

  private val found = Collections.synchronizedMap(LinkedHashMap<String, Tv>())
  @Volatile private var server: TvServer? = null
  @Volatile private var playing: Tv? = null

  private const val SSDP = "239.255.255.250"
  private const val AV = "urn:schemas-upnp-org:service:AVTransport:1"
  private const val MOST_DESCRIPTION = 128 * 1024

  /** The TVs that answer within `ms` milliseconds, by name. */
  fun find(ms: Int): List<Map<String, String>> {
    found.clear()
    val locations = LinkedHashSet<String>()
    DatagramSocket().use { socket ->
      socket.soTimeout = 300
      val ask = ("M-SEARCH * HTTP/1.1\r\nHOST: $SSDP:1900\r\nMAN: \"ssdp:discover\"\r\nMX: 2\r\n" +
        "ST: urn:schemas-upnp-org:device:MediaRenderer:1\r\n\r\n").toByteArray(Charsets.US_ASCII)
      val to = InetAddress.getByName(SSDP)
      repeat(2) { socket.send(DatagramPacket(ask, ask.size, to, 1900)) }
      val until = System.currentTimeMillis() + ms.coerceIn(1000, 8000)
      val buffer = ByteArray(2048)
      while (System.currentTimeMillis() < until && locations.size < 32) {
        val packet = DatagramPacket(buffer, buffer.size)
        try {
          socket.receive(packet)
        } catch (_: SocketTimeoutException) {
          continue
        }
        if (!isNearby(packet.address)) continue
        val text = String(packet.data, 0, packet.length, Charsets.US_ASCII)
        text.split("\r\n", "\n").firstOrNull { it.startsWith("location:", ignoreCase = true) }?.substringAfter(':')?.trim()?.let { locations.add(it) }
      }
    }
    for (location in locations) {
      val tv = runCatching { describe(location) }.getOrNull() ?: continue
      if (found.values.none { it.host == tv.host && it.control == tv.control }) found[tv.id] = tv
    }
    return found.values.map { mapOf("id" to it.id, "name" to it.name) }
  }

  // The TV's description: its name, and its AVTransport's control address; null when it has none.
  private fun describe(location: String): Tv? {
    val url = URL(location)
    if (url.protocol != "http" || !isNearbyHost(url.host)) return null
    val port = if (url.port > 0) url.port else 80
    val (status, body) = ask(url.host, port, "GET ${url.file.ifEmpty { "/" }} HTTP/1.1\r\nHost: ${url.host}:$port\r\nConnection: close\r\n\r\n".toByteArray(Charsets.US_ASCII))
    if (status != 200) return null
    val parser = XmlPullParserFactory.newInstance().newPullParser()
    parser.setInput(body.inputStream(), null)
    var name = ""
    var base: String? = null
    var type = ""
    var control = ""
    var av: String? = null
    var tag = ""
    while (parser.next() != XmlPullParser.END_DOCUMENT) {
      when (parser.eventType) {
        XmlPullParser.START_TAG -> {
          tag = parser.name
          if (tag == "service") {
            type = ""
            control = ""
          }
        }
        XmlPullParser.TEXT -> {
          val text = parser.text.trim()
          when (tag) {
            "friendlyName" -> if (name.isEmpty()) name = text
            "URLBase" -> base = text
            "serviceType" -> type = text
            "controlURL" -> control = text
          }
        }
        XmlPullParser.END_TAG -> {
          if (parser.name == "service" && av == null && type.startsWith("urn:schemas-upnp-org:service:AVTransport:") && control.isNotEmpty()) av = control
          tag = ""
        }
      }
    }
    val path = av ?: return null
    val at = URL(URL(base ?: location), path)
    if (at.protocol != "http" || at.host != url.host) return null
    val id = hex(MessageDigest.getInstance("SHA-256").digest("$location\n${at.file}".toByteArray())).take(16)
    return Tv(id, name.ifEmpty { url.host }.take(80), at.host, if (at.port > 0) at.port else 80, at.file.ifEmpty { "/" })
  }

  /**
   * Gives `file` to the TV `id` and has it play: null, or why not ("gone" no such TV, "network"
   * no way to it, "refused" the TV said no). The file's key stays only while it is given.
   */
  @Synchronized
  fun start(folder: File, file: SealedFile, mime: String, id: String, gone: () -> Unit = {}, wanted: () -> Boolean = { true }): String? {
    stop()
    // Cancelled meanwhile (locked, the sheet closed): not given.
    if (!wanted()) return "cancelled".also { file.close(); gone() }
    val tv = found[id] ?: return "gone".also { file.close(); gone() }
    val mine = addressTo(tv) ?: return "network".also { file.close(); gone() }
    val token = newToken()
    // Its key zeroed even when no server could open (a port refused).
    val given = try {
      CastServer(folder, file, mime, token, InetAddress.getByName(tv.host), mine, gone)
    } catch (_: Exception) {
      file.close()
      gone()
      return "network"
    }
    val kind = when {
      mime.startsWith("video/") -> "object.item.videoItem"
      mime.startsWith("audio/") -> "object.item.audioItem.musicTrack"
      else -> "object.item.imageItem.photo"
    }
    // A photo as before, which TVs showed: its DLNA words only in the answer's head.
    return give(tv, given, mime, kind, if (mime.startsWith("image/")) "*" else FILE_FLAGS)
  }

  /**
   * Has the TV `id` play the station or channel at `link` (#244, #260), passed on by this phone
   * (CastLive.kt): `mime` as the app knows it (HLS or not), `video` for a channel. Only http and
   * https links. Null, or why not ("refused" too when the TV could not play it at all).
   */
  fun startLink(link: String, mime: String, video: Boolean, id: String, wanted: () -> Boolean = { true }): String? {
    stop()
    if (!Regex("^https?://[^\\s<>\"]+$").matches(link)) return "refused"
    if (found[id] == null) return "gone"
    // Over the network, before the lock, so a Stop meanwhile is not kept waiting.
    val live = CastLive(link, mime.lowercase().contains("mpegurl"))
    try {
      live.prepare()
    } catch (_: CastLive.Unplayable) {
      return "refused"
    } catch (_: Exception) {
      return "station"
    }
    return startLive(live, video, id, wanted)
  }

  @Synchronized
  private fun startLive(live: CastLive, video: Boolean, id: String, wanted: () -> Boolean): String? {
    stop()
    // Cancelled while it was looked at (locked, the sheet closed): not given.
    if (!wanted()) return "cancelled"
    val tv = found[id] ?: return "gone"
    val mine = addressTo(tv) ?: return "network"
    val given = try {
      LiveServer(live, newToken(), InetAddress.getByName(tv.host), mine)
    } catch (_: Exception) {
      return "network"
    }
    val kind = if (video) "object.item.videoItem.videoBroadcast" else "object.item.audioItem.audioBroadcast"
    return give(tv, given, live.mime, kind, LIVE_FLAGS)
  }

  // Starts `given`, and tells the TV to play it: null, or why not (and all of it stopped).
  private fun give(tv: Tv, given: TvServer, mime: String, kind: String, flags: String): String? {
    given.start()
    server = given
    val link = "http://${given.bound.hostAddress}:${given.port}/${given.token}/media${extension(mime)}"
    val meta = "<DIDL-Lite xmlns=\"urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/\" xmlns:dc=\"http://purl.org/dc/elements/1.1/\" " +
      "xmlns:upnp=\"urn:schemas-upnp-org:metadata-1-0/upnp/\"><item id=\"0\" parentID=\"-1\" restricted=\"1\"><dc:title>Erevos</dc:title>" +
      "<upnp:class>$kind</upnp:class><res protocolInfo=\"http-get:*:${escape(mime)}:$flags\">${escape(link)}</res></item></DIDL-Lite>"
    val set = soap(tv, "SetAVTransportURI", "<CurrentURI>${escape(link)}</CurrentURI><CurrentURIMetaData>${escape(meta)}</CurrentURIMetaData>")
    if (set != null) {
      stop()
      return set
    }
    playing = tv
    return soap(tv, "Play", "<Speed>1</Speed>")?.also { stop() }
  }

  // This phone's address on the way to `tv`; null when there is none.
  private fun addressTo(tv: Tv): Inet4Address? = try {
    DatagramSocket().use { s ->
      s.connect(InetAddress.getByName(tv.host), tv.port)
      s.localAddress as? Inet4Address
    }
  } catch (_: Exception) {
    null
  }

  private fun newToken(): String = hex(ByteArray(16).also { SecureRandom().nextBytes(it) })

  // DLNA's words for what is given (DLNA.ORG_OP: 01 seeks by bytes, 00 not at all; the flags: it
  // streams, and is DLNA 1.5), which many TVs need before they play anything.
  internal const val FILE_FLAGS = "DLNA.ORG_OP=01;DLNA.ORG_CI=0;DLNA.ORG_FLAGS=01700000000000000000000000000000"
  internal const val FILE_FLAGS_PHOTO = "DLNA.ORG_OP=01;DLNA.ORG_CI=0"
  internal const val LIVE_FLAGS = "DLNA.ORG_OP=00;DLNA.ORG_CI=0;DLNA.ORG_FLAGS=01700000000000000000000000000000"

  /** Pauses or plays on the TV; null, or why not. */
  @Synchronized
  fun pause(): String? {
    val tv = playing ?: return "gone"
    return soap(tv, "Pause", "")
  }

  @Synchronized
  fun resume(): String? {
    val tv = playing ?: return "gone"
    return soap(tv, "Play", "<Speed>1</Speed>")
  }

  /** Tells the TV to stop, and stops giving the file: its key is zeroed. */
  @Synchronized
  fun stop() {
    playing?.let { runCatching { soap(it, "Stop", "") } }
    playing = null
    server?.stop()
    server = null
  }

  /** Whether a file is being given to a TV. */
  fun casting(): Boolean = playing != null

  private fun soap(tv: Tv, action: String, args: String): String? {
    val body = ("<?xml version=\"1.0\" encoding=\"utf-8\"?><s:Envelope xmlns:s=\"http://schemas.xmlsoap.org/soap/envelope/\" " +
      "s:encodingStyle=\"http://schemas.xmlsoap.org/soap/encoding/\"><s:Body><u:$action xmlns:u=\"$AV\"><InstanceID>0</InstanceID>$args" +
      "</u:$action></s:Body></s:Envelope>").toByteArray(Charsets.UTF_8)
    val head = "POST ${tv.control} HTTP/1.1\r\nHost: ${tv.host}:${tv.port}\r\nContent-Type: text/xml; charset=\"utf-8\"\r\n" +
      "SOAPACTION: \"$AV#$action\"\r\nContent-Length: ${body.size}\r\nConnection: close\r\n\r\n"
    val status = try {
      ask(tv.host, tv.port, head.toByteArray(Charsets.US_ASCII) + body).first
    } catch (_: Exception) {
      return "network"
    }
    return if (status == 200) null else "refused"
  }

  // One request to a host nearby, over a plain socket: its status, and its body (at most MOST_DESCRIPTION).
  private fun ask(host: String, port: Int, request: ByteArray): Pair<Int, ByteArray> {
    if (!isNearbyHost(host) || port !in 1..65535) throw IllegalArgumentException("not nearby")
    Socket().use { s ->
      s.connect(InetSocketAddress(InetAddress.getByName(host), port), 5000)
      s.soTimeout = 8000
      s.getOutputStream().apply {
        write(request)
        flush()
      }
      val input = BufferedInputStream(s.getInputStream())
      val status = readLine(input)?.split(' ')?.getOrNull(1)?.toIntOrNull() ?: return Pair(0, ByteArray(0))
      var length = -1
      var chunked = false
      while (true) {
        val header = readLine(input) ?: break
        if (header.isEmpty()) break
        val name = header.substringBefore(':').trim().lowercase()
        val value = header.substringAfter(':').trim()
        if (name == "content-length") length = value.toIntOrNull() ?: -1
        if (name == "transfer-encoding" && value.equals("chunked", ignoreCase = true)) chunked = true
      }
      val out = ByteArrayOutputStream()
      if (chunked) {
        while (out.size() < MOST_DESCRIPTION) {
          val size = readLine(input)?.substringBefore(';')?.trim()?.toIntOrNull(16) ?: break
          if (size <= 0) break
          copy(input, out, size)
          readLine(input)
        }
      } else copy(input, out, if (length >= 0) length else MOST_DESCRIPTION)
      return Pair(status, out.toByteArray())
    }
  }

  private fun copy(input: InputStream, out: ByteArrayOutputStream, wanted: Int) {
    var left = minOf(wanted, MOST_DESCRIPTION - out.size())
    val buffer = ByteArray(8192)
    while (left > 0) {
      val n = input.read(buffer, 0, minOf(buffer.size, left))
      if (n < 0) break
      out.write(buffer, 0, n)
      left -= n
    }
  }

  private fun extension(mime: String): String = when (mime) {
    "video/mp4" -> ".mp4"
    "video/webm" -> ".webm"
    "video/x-matroska" -> ".mkv"
    "video/quicktime" -> ".mov"
    "video/mpeg" -> ".ts"
    "audio/mpeg" -> ".mp3"
    "audio/mp4", "audio/aac" -> ".m4a"
    "audio/flac" -> ".flac"
    "audio/ogg" -> ".ogg"
    "audio/wav", "audio/x-wav" -> ".wav"
    "image/jpeg" -> ".jpg"
    "image/png" -> ".png"
    "image/gif" -> ".gif"
    "image/webp" -> ".webp"
    else -> ""
  }

  internal fun escape(text: String): String =
    text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&apos;")

  internal fun hex(bytes: ByteArray): String = bytes.joinToString("") { "%02x".format(it) }

  /** A line of HTTP's head, without its CR LF; null past 4096 bytes or at the end. */
  internal fun readLine(input: InputStream, most: Int = 4096): String? {
    val line = StringBuilder()
    while (true) {
      val b = input.read()
      if (b < 0) return if (line.isEmpty()) null else line.toString()
      if (b == '\n'.code) return line.toString().removeSuffix("\r")
      if (line.length >= most) return null
      line.append(b.toChar())
    }
  }

  private fun isNearby(address: InetAddress): Boolean = address is Inet4Address && isNearbyHost(address.hostAddress ?: "")

  /** Whether `host` is an IPv4 address of a home network or a hotspot. */
  internal fun isNearbyHost(host: String): Boolean {
    val parts = host.split('.')
    if (parts.size != 4) return false
    val n = parts.map { p -> if (p.isEmpty() || p.length > 3 || !p.all { it in '0'..'9' }) return false else p.toInt() }
    if (n.any { it > 255 }) return false
    return n[0] == 10 || (n[0] == 172 && n[1] in 16..31) || (n[0] == 192 && n[1] == 168) || (n[0] == 169 && n[1] == 254)
  }
}

/**
 * What a TV is given, over plain HTTP: GET and HEAD of `/<token>/media…` only, only from the TV's
 * own address, four at a time; anything else is refused and counted, and after 30 refusals it
 * stops. A file (CastServer) or a station or channel (LiveServer) answers each request.
 */
internal abstract class TvServer(val token: String, private val tv: InetAddress, val bound: InetAddress) {
  private val server = ServerSocket().apply {
    reuseAddress = true
    soTimeout = 1000
    bind(InetSocketAddress(bound, 0), 8)
  }
  private val open = Collections.synchronizedSet(HashSet<Socket>())
  private val busy = AtomicInteger(0)
  private val refused = AtomicInteger(0)

  val port: Int = server.localPort

  @Volatile var running = true
    private set

  fun start() {
    Thread({ acceptAll() }, "erevos-cast").apply { isDaemon = true }.start()
  }

  @Synchronized
  fun stop() {
    if (!running) return
    running = false
    runCatching { server.close() }
    synchronized(open) { open.toList() }.forEach { runCatching { it.close() } }
    stopped()
  }

  /** What is let go once it stops (a file's key). */
  protected open fun stopped() {}

  /** Answers a GET (or a HEAD, `head`) of the media, with the Range it asked, if any. */
  protected abstract fun answer(out: OutputStream, head: Boolean, range: String?)

  private fun acceptAll() {
    try {
      while (running) {
        val socket = try {
          server.accept()
        } catch (_: SocketTimeoutException) {
          continue
        }
        if (socket.inetAddress != tv || busy.get() >= 4) {
          runCatching { socket.close() }
          refuse()
          continue
        }
        busy.incrementAndGet()
        open.add(socket)
        Thread({
          try {
            serve(socket)
          } catch (_: Exception) {
            // The TV went, or seeked elsewhere: nothing to say to it.
          } finally {
            open.remove(socket)
            busy.decrementAndGet()
            runCatching { socket.close() }
          }
        }, "erevos-cast-send").apply { isDaemon = true }.start()
      }
    } catch (_: Exception) {
      // Stopped.
    } finally {
      stop()
    }
  }

  private fun refuse() {
    if (refused.incrementAndGet() >= 30) stop()
  }

  private fun serve(socket: Socket) {
    socket.soTimeout = 30_000
    val input = BufferedInputStream(socket.getInputStream())
    val request = Cast.readLine(input) ?: return
    var range: String? = null
    var lines = 0
    while (true) {
      val header = Cast.readLine(input) ?: return refuse()
      if (header.isEmpty()) break
      if (++lines > 64) return refuse()
      if (header.substringBefore(':').trim().equals("range", ignoreCase = true)) range = header.substringAfter(':').trim()
    }
    val out = socket.getOutputStream()
    val parts = request.split(' ')
    val head = parts.getOrNull(0) == "HEAD"
    val path = parts.getOrNull(1)?.substringBefore('?')?.split('/') ?: return refuse()
    if (parts.size != 3 || (!head && parts[0] != "GET") || path.size != 3 || path[0].isNotEmpty() ||
      !MessageDigest.isEqual(path[1].toByteArray(), token.toByteArray()) || !path[2].startsWith("media")
    ) {
      out.write("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".toByteArray(Charsets.US_ASCII))
      out.flush()
      return refuse()
    }
    answer(out, head, range)
  }
}

/**
 * The file for the TV, with byte ranges (a TV seeks by them). Each answer reads with a reader of
 * its own, which it zeroes after; stop() closes the file, which zeroes its key, and tells `gone`
 * (a made-over copy is deleted then, CastConvert.kt).
 */
internal class CastServer(
  private val folder: File,
  private val file: SealedFile,
  private val mime: String,
  token: String,
  tv: InetAddress,
  bind: InetAddress,
  private val gone: () -> Unit = {},
) : TvServer(token, tv, bind) {
  override fun stopped() {
    file.close()
    gone()
  }

  override fun answer(out: OutputStream, head: Boolean, range: String?) {
    val size = file.size
    var from = 0L
    var to = size - 1
    val asked = range?.let { Regex("^bytes=(\\d*)-(\\d*)$").find(it.trim()) }
    if (asked != null) {
      val (a, b) = asked.destructured
      if (a.isEmpty() && b.isNotEmpty()) {
        from = maxOf(0L, size - (b.toLongOrNull() ?: 0L))
      } else {
        from = a.toLongOrNull() ?: 0L
        if (b.isNotEmpty()) to = minOf(to, b.toLongOrNull() ?: to)
      }
      if (from >= size || from > to) {
        out.write("HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */$size\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".toByteArray(Charsets.US_ASCII))
        return out.flush()
      }
    }
    val length = to - from + 1
    val status = if (asked != null) "206 Partial Content" else "200 OK"
    val headers = "HTTP/1.1 $status\r\nContent-Type: $mime\r\nContent-Length: $length\r\nAccept-Ranges: bytes\r\n" +
      (if (asked != null) "Content-Range: bytes $from-$to/$size\r\n" else "") +
      "transferMode.dlna.org: ${if (mime.startsWith("image/")) "Interactive" else "Streaming"}\r\n" +
      "contentFeatures.dlna.org: ${if (mime.startsWith("image/")) Cast.FILE_FLAGS_PHOTO else Cast.FILE_FLAGS}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n"
    out.write(headers.toByteArray(Charsets.US_ASCII))
    if (head) return out.flush()
    val reader = file.reader(folder)
    try {
      val buffer = ByteArray(64 * 1024)
      var at = from
      while (running && at <= to) {
        val n = reader.read(at, buffer, 0, minOf(buffer.size.toLong(), to - at + 1).toInt())
        if (n <= 0) break
        out.write(buffer, 0, n)
        at += n
      }
      buffer.fill(0)
      out.flush()
    } finally {
      reader.close()
    }
  }
}

/**
 * A station or a channel for the TV (CastLive.kt): one stream with no length and no seeking, from
 * the live end, for each GET; a HEAD is told only what it is.
 */
internal class LiveServer(private val live: CastLive, token: String, tv: InetAddress, bind: InetAddress) : TvServer(token, tv, bind) {
  override fun answer(out: OutputStream, head: Boolean, range: String?) {
    val headers = "HTTP/1.1 200 OK\r\nContent-Type: ${live.mime}\r\ntransferMode.dlna.org: Streaming\r\n" +
      "contentFeatures.dlna.org: ${Cast.LIVE_FLAGS}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n"
    out.write(headers.toByteArray(Charsets.US_ASCII))
    out.flush()
    if (head) return
    live.send(out) { running }
  }
}
