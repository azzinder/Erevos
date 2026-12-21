// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscall

import android.util.Base64
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.net.InetSocketAddress
import java.net.Socket
import java.net.URI
import java.security.MessageDigest
import java.security.SecureRandom
import javax.net.ssl.HttpsURLConnection
import javax.net.ssl.SSLSocket
import javax.net.ssl.SSLSocketFactory

/** The connection failed: `proven` false when the relay did not prove the key kept for it. */
class WatchLineError(message: String, val proven: Boolean = true) : IOException(message)

// One connection of the watcher (WatchService) to a relay's `/read` path, as the app's (app/lib/
// relay.ts) and the Sailfish helper's (sailfish/watch/src/relayline.cpp): a WebSocket, over TLS for
// wss://, with each request answered before the next goes. With the relay's key, in a channel to it
// (crates/erevos-core/src/relay_channel.rs): post-quantum when the relay answers so, and never less
// once it did (pq). Blocking: each wait has a thread of its own.
class WatchLine private constructor(private val socket: Socket) {
  private val input: InputStream = socket.getInputStream()
  private val output: OutputStream = socket.getOutputStream()
  private var toRelay: ByteArray? = null
  private var toPhone: ByteArray? = null
  // Post-quantum: the ciphertext in front of the first message.
  private var ciphertext = ByteArray(0)
  private var sent = 0L
  private var received = 0L
  private var first = true
  /** Whether the relay answered the channel post-quantum. */
  var pq = false
    private set

  fun close() {
    runCatching { socket.close() }
  }

  /** Sends `request` and gives the relay's reply; waits `within` milliseconds at most. */
  fun ask(request: ByteArray, within: Int): ByteArray {
    socket.soTimeout = within
    var bytes = request
    val way = toRelay
    if (way != null) {
      // The first message in a channel: the token's length in 2 bytes (none on `/read`), then the request.
      val plain = if (first) byteArrayOf(0, 0) + request else request
      bytes = ciphertext + WatchNative.channelCrypt(way, countOf(sent++), byteArrayOf(1), plain)
      ciphertext = ByteArray(0)
    }
    first = false
    send(BINARY, bytes)
    val reply = message()
    val back = toPhone ?: return reply
    return try {
      WatchNative.channelCrypt(back, countOf(received++), byteArrayOf(0), reply)
    } catch (e: IllegalArgumentException) {
      throw WatchLineError("channel")
    }
  }

  private fun handshake(uri: URI, key: ByteArray?) {
    val nonce = Base64.encodeToString(ByteArray(16).also { random.nextBytes(it) }, Base64.NO_WRAP)
    var path = uri.rawPath?.trimEnd('/') ?: ""
    path += "/read"
    val target = if (uri.rawQuery != null) "$path?${uri.rawQuery}" else path
    val port = uri.port
    var host = uri.host
    if (host.contains(':')) host = "[$host]"
    if (port != -1) host += ":$port"
    val request = StringBuilder()
      .append("GET ").append(target).append(" HTTP/1.1\r\n")
      .append("Host: ").append(host).append("\r\n")
      .append("Upgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\n")
      .append("Sec-WebSocket-Key: ").append(nonce).append("\r\n")
    // A channel is offered as the app offers it (app/lib/relay.ts PQ_CHANNEL_PROTOCOLS).
    if (key != null) request.append("Sec-WebSocket-Protocol: erevos, erevos-channel, erevos-channel-pq\r\n")
    request.append("\r\n")
    output.write(request.toString().toByteArray(Charsets.US_ASCII))
    output.flush()
    val head = ByteArrayOutputStream()
    while (true) {
      val b = input.read()
      if (b < 0) throw WatchLineError("closed")
      head.write(b)
      val got = head.toByteArray()
      if (got.size >= 4 && got[got.size - 4] == '\r'.code.toByte() && got[got.size - 3] == '\n'.code.toByte() &&
        got[got.size - 2] == '\r'.code.toByte() && got[got.size - 1] == '\n'.code.toByte()
      ) break
      if (got.size > MOST_HEADERS) throw WatchLineError("handshake")
    }
    val lines = String(head.toByteArray(), Charsets.ISO_8859_1).split("\r\n")
    val accept = lines.firstNotNullOfOrNull { line ->
      val colon = line.indexOf(':')
      if (colon > 0 && line.substring(0, colon).trim().equals("sec-websocket-accept", true)) line.substring(colon + 1).trim() else null
    }
    val expected = Base64.encodeToString(MessageDigest.getInstance("SHA-1").digest((nonce + GUID).toByteArray(Charsets.US_ASCII)), Base64.NO_WRAP)
    if (!lines[0].startsWith("HTTP/1.1 101") || accept != expected) throw WatchLineError("refused")
    if (key != null) openChannel(key)
  }

  private fun openChannel(key: ByteArray) {
    val secret = ByteArray(32).also { random.nextBytes(it) }
    try {
      send(BINARY, byteArrayOf(HELLO) + WatchNative.sealPublic(secret))
      socket.soTimeout = ANSWER_MS
      val answer = message()
      // Something else than an answer to a hello: no channel there, as from a relay from before them.
      if (answer.size != ANSWER_LEN && answer.size != ANSWER_PQ_LEN) throw WatchLineError("no channel", proven = false)
      val keys = try {
        WatchNative.relayChannelKeys(key, secret, answer)
      } catch (e: IllegalArgumentException) {
        // Not the relay that holds the key kept for it: someone may be in between. Nothing is asked.
        throw WatchLineError("not proven", proven = false)
      }
      pq = answer.size == ANSWER_PQ_LEN
      if (keys.size != (if (pq) 64 + PQ_CIPHERTEXT_LEN else 64)) throw WatchLineError("not proven", proven = false)
      toRelay = keys.copyOfRange(0, 32)
      toPhone = keys.copyOfRange(32, 64)
      if (pq) ciphertext = keys.copyOfRange(64, keys.size)
      keys.fill(0)
    } finally {
      secret.fill(0)
    }
  }

  // A whole message from the relay: its frames, answering a ping on the way.
  private fun message(): ByteArray {
    val whole = ByteArrayOutputStream()
    while (true) {
      val first = read(1)[0].toInt() and 0xff
      val second = read(1)[0].toInt() and 0xff
      val fin = first and 0x80 != 0
      val opcode = first and 0x0f
      var length = (second and 0x7f).toLong()
      if (length == 126L) {
        val b = read(2)
        length = ((b[0].toLong() and 0xff) shl 8) or (b[1].toLong() and 0xff)
      } else if (length == 127L) {
        val b = read(8)
        length = 0
        for (x in b) length = (length shl 8) or (x.toLong() and 0xff)
      }
      if (length < 0 || length + whole.size() > MOST_MESSAGE) throw WatchLineError("too large")
      val mask = if (second and 0x80 != 0) read(4) else null
      val payload = read(length.toInt())
      if (mask != null) for (i in payload.indices) payload[i] = (payload[i].toInt() xor mask[i % 4].toInt()).toByte()
      when (opcode) {
        PING -> send(PONG, payload)
        CLOSE -> throw WatchLineError("closed")
        BINARY, CONTINUATION -> {
          whole.write(payload)
          if (fin) return whole.toByteArray()
        }
      }
    }
  }

  private fun read(count: Int): ByteArray {
    val out = ByteArray(count)
    var at = 0
    while (at < count) {
      val n = input.read(out, at, count - at)
      if (n < 0) throw WatchLineError("closed")
      at += n
    }
    return out
  }

  private fun send(opcode: Int, payload: ByteArray) {
    val frame = ByteArrayOutputStream()
    frame.write(0x80 or opcode)
    val length = payload.size
    when {
      length < 126 -> frame.write(0x80 or length)
      length < 65536 -> {
        frame.write(0x80 or 126)
        frame.write(length shr 8 and 0xff)
        frame.write(length and 0xff)
      }
      else -> {
        frame.write(0x80 or 127)
        for (i in 7 downTo 0) frame.write((length.toLong() shr (8 * i)).toInt() and 0xff)
      }
    }
    // A client masks what it sends.
    val mask = ByteArray(4).also { random.nextBytes(it) }
    frame.write(mask)
    frame.write(ByteArray(length) { i -> (payload[i].toInt() xor mask[i % 4].toInt()).toByte() })
    output.write(frame.toByteArray())
    output.flush()
  }

  companion object {
    private const val GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
    private const val HELLO = 0xEC.toByte()
    private const val ANSWER_LEN = 64
    private const val ANSWER_PQ_LEN = 64 + 1184
    private const val PQ_CIPHERTEXT_LEN = 1088
    private const val MOST_HEADERS = 16 * 1024
    // The most a message from the relay may be: a reply of news for 64 queues is 1089 bytes.
    private const val MOST_MESSAGE = 64 * 1024
    private const val CONNECT_MS = 20_000
    private const val ANSWER_MS = 30_000
    private const val CONTINUATION = 0x0
    private const val BINARY = 0x2
    private const val CLOSE = 0x8
    private const val PING = 0x9
    private const val PONG = 0xA
    private val random = SecureRandom()

    private fun countOf(count: Long): ByteArray = ByteArray(8) { i -> (count shr (8 * i) and 0xff).toByte() }

    /** Opens a connection to the relay at `url` (ws:// or wss://), in a channel to `key` when it is given. */
    fun open(url: String, key: ByteArray?): WatchLine {
      val uri = try {
        URI(url.trim())
      } catch (e: Exception) {
        throw WatchLineError("address")
      }
      val scheme = uri.scheme?.lowercase()
      val host = uri.host ?: throw WatchLineError("address")
      if (scheme != "ws" && scheme != "wss") throw WatchLineError("address")
      val port = if (uri.port != -1) uri.port else if (scheme == "wss") 443 else 80
      val plain = Socket()
      try {
        plain.connect(InetSocketAddress(host, port), CONNECT_MS)
        plain.soTimeout = ANSWER_MS
        val socket = if (scheme == "wss") {
          val tls = (SSLSocketFactory.getDefault() as SSLSocketFactory).createSocket(plain, host, port, true) as SSLSocket
          tls.sslParameters = tls.sslParameters.apply { endpointIdentificationAlgorithm = "HTTPS" }
          tls.startHandshake()
          // A certificate that does not hold for the address fails the connection, as in a browser.
          if (!HttpsURLConnection.getDefaultHostnameVerifier().verify(host, tls.session)) throw WatchLineError("certificate")
          tls
        } else {
          plain
        }
        return WatchLine(socket).also {
          try {
            it.handshake(uri, key)
          } catch (e: Exception) {
            it.close()
            throw e
          }
        }
      } catch (e: Exception) {
        runCatching { plain.close() }
        throw if (e is IOException) e else WatchLineError(e.javaClass.simpleName)
      }
    }
  }
}
