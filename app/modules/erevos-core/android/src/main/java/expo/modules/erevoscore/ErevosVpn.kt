// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscore

import android.content.Context
import com.facebook.react.modules.network.CustomClientBuilder
import com.facebook.react.modules.network.NetworkingModule
import com.facebook.react.modules.network.OkHttpClientFactory
import com.facebook.react.modules.network.OkHttpClientProvider
import com.facebook.react.modules.websocket.WebSocketModule
import java.io.IOException
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.PasswordAuthentication
import java.net.Proxy
import java.net.ProxySelector
import java.net.SocketAddress
import java.net.URI
import java.util.concurrent.TimeUnit
import okhttp3.Authenticator
import okhttp3.ConnectionPool
import okhttp3.Credentials
import okhttp3.OkHttpClient
import org.json.JSONObject

/**
 * The VPN for the app alone (crates/erevos-vpn), on the Java side: everything in the app that
 * speaks HTTP or WebSocket is sent to the VPN's door on 127.0.0.1, and nothing else on the phone is.
 *
 * - The whole process's ProxySelector answers the door for http, https, ws and wss while the VPN
 *   runs: React Native's fetch and WebSocket (OkHttp), the player's own connections
 *   (HttpURLConnection), Expo's downloads. Raw sockets are left alone: the app's only ones are to
 *   devices next to it (LAN, Wi-Fi Aware).
 * - The door opens only with its secret, so each client must be given it: React Native's are
 *   (CustomClientBuilder), HttpURLConnection is (java.net.Authenticator), and Expo's shared
 *   download client is found by name. A client this does not know gets 407 at the door and fails:
 *   it never goes around.
 * - "Never without the VPN" is remembered outside the encrypted store, as one yes or no: from the
 *   app's first moment, before it is unlocked and the VPN can start, everything is sent to a door
 *   that is not there, so nothing goes out the direct way in that time either.
 */
internal object ErevosVpn {
  private class Door(val port: Int, token: String?) {
    val proxy = Proxy(Proxy.Type.HTTP, InetSocketAddress(InetAddress.getByAddress(byteArrayOf(127, 0, 0, 1)), port))
    val token: String? = token
    val pass: String? = token?.let { Credentials.basic("erevos", it) }
  }

  private const val PREFS = "erevos-vpn"
  private const val ARMED = "never-without"

  // Where everything is sent while the VPN must be on and is not yet: nothing listens there.
  private val shut = Door(1, null)

  @Volatile private var door: Door? = null
  private var installed = false
  private var before: ProxySelector? = null

  // One pool for React Native's connections, so that they can all be let go when the VPN turns
  // on or off: a connection opened the direct way must not carry the next request.
  private val pool = ConnectionPool(8, 5, TimeUnit.MINUTES)

  private val selector = object : ProxySelector() {
    override fun select(uri: URI?): List<Proxy> {
      val now = door ?: return before?.select(uri) ?: listOf(Proxy.NO_PROXY)
      val host = uri?.host?.lowercase()
      if (host == "localhost" || host == "127.0.0.1" || host == "::1" || host == "[::1]") return listOf(Proxy.NO_PROXY)
      return when (uri?.scheme?.lowercase()) {
        "http", "https", "ws", "wss" -> listOf(now.proxy)
        else -> listOf(Proxy.NO_PROXY)
      }
    }

    override fun connectFailed(uri: URI?, address: SocketAddress?, failure: IOException?) {}
  }

  // The door's secret, given only to the door: a proxy on another port, or any server, gets nothing.
  private val authenticator = Authenticator { route, response ->
    val now = door ?: return@Authenticator null
    val pass = now.pass ?: return@Authenticator null
    if (response.code != 407 || response.request.header("Proxy-Authorization") != null) return@Authenticator null
    val at = route?.proxy?.address() as? InetSocketAddress
    if (route == null || route.proxy.type() != Proxy.Type.HTTP || at?.port != now.port || at.address?.isLoopbackAddress != true) return@Authenticator null
    response.request.newBuilder().header("Proxy-Authorization", pass).build()
  }

  private val builder = CustomClientBuilder { it.proxySelector(selector).proxyAuthenticator(authenticator).connectionPool(pool) }

  /** At the app's start, before anything connects. */
  @Synchronized
  fun install(context: Context) {
    if (installed) return
    installed = true
    if (context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(ARMED, false)) door = shut
    before = ProxySelector.getDefault()
    ProxySelector.setDefault(selector)
    NetworkingModule.setCustomClientBuilder(builder)
    WebSocketModule.setCustomClientBuilder(builder)
    OkHttpClientProvider.setOkHttpClientFactory(OkHttpClientFactory {
      OkHttpClientProvider.createClientBuilder().also { builder.apply(it) }.build()
    })
    java.net.Authenticator.setDefault(object : java.net.Authenticator() {
      override fun getPasswordAuthentication(): PasswordAuthentication? {
        val now = door ?: return null
        val token = now.token ?: return null
        if (requestorType != RequestorType.PROXY || requestingPort != now.port) return null
        if (requestingSite?.isLoopbackAddress == false) return null
        return PasswordAuthentication("erevos", token.toCharArray())
      }
    })
    adopt()
  }

  // Expo's file downloads (the app's update, the speech and translation models) use one client of
  // their own, out of reach but by name. Where a version names it otherwise nothing changes here,
  // and with the VPN on those downloads stop at the door instead of going around it.
  private fun adopt() {
    runCatching {
      val holder = Class.forName("expo.modules.filesystem.FileSystemDownloadKt")
      val client = holder.getDeclaredField("sharedHttpClient").apply { isAccessible = true }.get(null) as? OkHttpClient ?: return
      OkHttpClient::class.java.getDeclaredField("proxySelector").apply { isAccessible = true }.set(client, selector)
      OkHttpClient::class.java.getDeclaredField("proxyAuthenticator").apply { isAccessible = true }.set(client, authenticator)
    }
  }

  private fun arm(context: Context, armed: Boolean) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(ARMED, armed).apply()
  }

  /** Starts the VPN (the settings as crates/erevos-ffi's vpn::start takes them). */
  @Synchronized
  fun start(context: Context, settings: String) {
    install(context)
    val never = runCatching { JSONObject(settings).optBoolean("never", true) }.getOrDefault(true)
    arm(context, never)
    val sent = try {
      throughRoad(context, settings)
    } catch (e: Throwable) {
      if (door == null && never) door = shut
      if (!never) door = null
      roadStarted = null
      throw e
    }
    // The DNS road asked again with the same name servers (a new network that has them too, or
    // Connect again): the road runs on as it is, and the VPN with it, connections and all.
    val now = door
    if (sent == roadStarted && now != null && now !== shut) return
    // Shut first: whatever connects while the tunnel starts waits or fails, and does not go around.
    if (door == null) door = shut
    pool.evictAll()
    try {
      val answer = JSONObject(String(ErevosCoreNative.vpnStart(sent.toByteArray())))
      door = Door(answer.getInt("port"), answer.getString("token"))
      roadStarted = if (sent === settings) null else sent
    } catch (e: Throwable) {
      if (!never) door = null
      roadStarted = null
      throw e
    }
    pool.evictAll()
  }

  // What the VPN was last started with for the DNS road (throughRoad), null for any other kind.
  @Volatile private var roadStarted: String? = null

  /**
   * The DNS road (lib/vpn.ts kind "soar"): it starts inside the app (ErevosTransports.road) as a
   * SOCKS5 proxy on 127.0.0.1, and the VPN takes it as its proxy, so nothing of the app goes around
   * it. It goes through the name servers of the network the phone is on first, which a network
   * that lets nothing else out still answers, then public ones. Any other kind is sent as it is,
   * and a road left from before stops.
   */
  private fun throughRoad(context: Context, settings: String): String {
    val asked = JSONObject(settings)
    if (asked.optString("kind") != "soar") {
      ErevosTransports.roadStop()
      return settings
    }
    val conf = JSONObject()
      .put("zone", asked.optString("zone"))
      .put("key", asked.optString("key"))
      .put("resolvers", org.json.JSONArray(phoneNameServers(context)))
    val door = ErevosTransports.road(conf.toString())
    val at = door.substringBefore(' ')
    return JSONObject()
      .put("kind", "socks5")
      .put("host", "127.0.0.1")
      .put("port", at.substringAfterLast(':').toInt())
      .put("user", "erevos")
      .put("pass", door.substringAfter(' '))
      .put("never", asked.optBoolean("never", true))
      .put("home", asked.optBoolean("home", false))
      .toString()
  }

  /** The name servers of the network the phone is on now, as addresses; none when it is not known. */
  private fun phoneNameServers(context: Context): List<String> = runCatching {
    val manager = context.getSystemService(Context.CONNECTIVITY_SERVICE) as android.net.ConnectivityManager
    val links = manager.getLinkProperties(manager.activeNetwork) ?: return emptyList()
    // A link-local one needs its network's scope, which an address alone cannot carry.
    links.dnsServers.filter { !it.isLinkLocalAddress }.mapNotNull { it.hostAddress?.substringBefore('%') }
  }.getOrDefault(emptyList())

  /** Stops it. `forget` is the user turning it off: the app may go the direct way again. */
  @Synchronized
  fun stop(context: Context, forget: Boolean) {
    runCatching { ErevosCoreNative.vpnStop() }
    runCatching { ErevosTransports.roadStop() }
    roadStarted = null
    if (forget) {
      arm(context, false)
      door = null
    } else if (door != null) {
      door = shut
    }
    pool.evictAll()
  }

  /** Whether everything is being held back until the VPN starts. */
  fun held(): Boolean = door === shut

  /**
   * The door for what speaks SOCKS5 and not HTTP (lib/vpn.ts vpnSocks): its port and the password
   * that opens it, as JSON; "" while no VPN is wanted. While everything is held back the port is
   * the shut one, where nothing listens, so what is given it fails and does not go around.
   */
  fun socks(): String {
    val now = door ?: return ""
    return JSONObject().put("port", now.port).put("password", now.token ?: "").toString()
  }

  /**
   * The door as Tor takes it (crates/erevos-tor, Bridges.via): `socks5://erevos:<secret>@127.0.0.1:<port>`,
   * "" while no VPN is wanted. While everything is held back it is the shut port, so Tor reaches nothing.
   */
  fun via(): String {
    val now = door ?: return ""
    val token = now.token ?: return "socks5://127.0.0.1:${now.port}"
    return "socks5://erevos:$token@127.0.0.1:${now.port}"
  }
}
