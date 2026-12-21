// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscall

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.net.ConnectivityManager
import android.net.Network
import android.os.Binder
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.util.Log

// The watcher: a small service in a process of its own (`:watch`, AndroidManifest.xml), with no
// screen and none of the app's code but this, so Android, short of memory or battery, closes the app
// long before it closes this. While the app receives itself, it holds the watcher (Watch.hold) and
// the watcher does nothing. Once the app is closed, by Android or by its owner, the watcher asks the
// open space's relays what came into its queues (NEWS_ANY), as the Sailfish helper does
// (sailfish/watch), without taking anything, so the app still finds it all as it opens; and says
// only how many messages came, or that a call rings, with the notices a push says (Notices
// pushedMessages, pushedCall), never who or what: it knows no key of the space, no name, no token.
// A space that goes through Tor is never given to it (app/lib/shell-watch.ts), nor are hidden chats.
class WatchService : Service(), RelayWait.Listener {
  private val main = Handler(Looper.getMainLooper())
  private val waits = mutableListOf<RelayWait>()
  private var awake: PowerManager.WakeLock? = null
  private var network: ConnectivityManager.NetworkCallback? = null
  private var bound = false
  // The list it waits on, for its quiet hours.
  private var quiet: WatchList? = null
  private var watching = false
  // The messages told of since the app was last open.
  private var told = 0L

  override fun onBind(intent: Intent?): IBinder {
    bound = true
    pause()
    return Binder()
  }

  override fun onRebind(intent: Intent?) {
    bound = true
    pause()
  }

  override fun onUnbind(intent: Intent?): Boolean {
    bound = false
    // The app no longer receives: it was closed, or its space locked (then there is nothing to wait on).
    resume()
    return true
  }

  override fun onCreate() {
    super.onCreate()
    running = true
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    // Started by an alarm (WatchAlarm) as a foreground service: it shows itself at once, as Android
    // asks, even when it then finds it has nothing to wait on.
    if (intent?.action == RESTART && !showSelf()) {
      stopSelf()
      return START_NOT_STICKY
    }
    // Nothing more to wait on: the space locked (Watch.give).
    if (intent?.action == STOP) {
      WatchAlarm.cancel(this)
      pause()
      stopSelf()
      return START_NOT_STICKY
    }
    // Started by the app (Watch.hold), which binds it at once: it waits only once that binding goes.
    // Or started again by Android after it closed this process, with no app holding it: it waits.
    if (intent?.action != HOLD && !bound) resume()
    return START_STICKY
  }

  private fun resume() {
    if (bound || watching) return
    val list = Watch.load(this)
    if (list == null) {
      WatchAlarm.cancel(this)
      stopSelf()
      return
    }
    if (!showSelf()) {
      // Android 12 and later let a service in the background show itself only where Erevos may run
      // in the background (it was let out of battery saving): it says it receives nothing, as before.
      Notices.stopped(this)
      stopSelf()
      return
    }
    watching = true
    // The nets that start it again, should Android close it (WatchAlarm).
    WatchAlarm.every(this)
    Notices.clearStopped(this)
    quiet = list
    // Awake all the while only in the battery modes that keep the phone awake (Only the waste, And
    // nearby phones); in the others the phone may sleep, and what comes may wake it, or wait.
    if (list.awake) {
      val power = getSystemService(Context.POWER_SERVICE) as PowerManager
      awake = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "erevos:watch").also {
        it.setReferenceCounted(false)
        it.acquire()
      }
    }
    told = heard.getLong(TOLD, 0)
    list.waits.forEach { wait -> waits += RelayWait(wait, this).also { it.start() } }
    // The network changed: each connection is made again on it.
    val connectivity = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    network = object : ConnectivityManager.NetworkCallback() {
      override fun onAvailable(network: Network) {
        main.post { waits.forEach { it.again() } }
      }
    }.also { runCatching { connectivity.registerDefaultNetworkCallback(it) } }
  }

  // Shows the watcher's quiet notice, as a service that runs on needs; false when Android refused.
  private fun showSelf(): Boolean = try {
    val notice = Notices.receiving(this)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      startForeground(WATCH_ID, notice, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
    } else {
      startForeground(WATCH_ID, notice)
    }
    true
  } catch (e: Exception) {
    Log.i(TAG, "Android did not let the watcher wait")
    false
  }

  private fun pause() {
    // The app receives (or stopped by its choice): it reads what came, so nothing heard is kept.
    heard.edit().clear().apply()
    told = 0
    if (!watching) return
    watching = false
    waits.forEach { it.halt() }
    waits.clear()
    network?.let { callback ->
      runCatching { (getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager).unregisterNetworkCallback(callback) }
    }
    network = null
    awake?.let { if (it.isHeld) it.release() }
    awake = null
    @Suppress("DEPRECATION")
    stopForeground(true)
  }

  override fun came(count: Int, ringing: Boolean) {
    main.post {
      if (!watching) return@post
      if (ringing) Notices.pushedCall(this, ringing = true)
      if (count > 0) {
        told += count
        heard.edit().putLong(TOLD, told).apply()
        val now = java.util.Calendar.getInstance()
        val minute = now.get(java.util.Calendar.HOUR_OF_DAY) * 60 + now.get(java.util.Calendar.MINUTE)
        Notices.pushedMessages(this, told, silent = quiet?.quietAt(minute) == true)
      }
    }
  }

  // What each queue's relay said last, kept so that a watcher Android started again tells nothing
  // twice; by a hash of the queue, never its id, and gone as the app receives again (it reads it all).
  private val heard by lazy { getSharedPreferences(HEARD, Context.MODE_PRIVATE) }

  override fun heardOf(id: ByteArray): LongArray? =
    heard.getString(keyOf(id), null)?.split(',')?.mapNotNull { it.toLongOrNull() }?.takeIf { it.size == 4 }?.toLongArray()

  override fun hear(id: ByteArray, news: LongArray) {
    heard.edit().putString(keyOf(id), news.joinToString(",")).apply()
  }

  private fun keyOf(id: ByteArray): String =
    java.security.MessageDigest.getInstance("SHA-256").digest(id).copyOf(8).joinToString("") { "%02x".format(it) }

  override fun failed(why: String?) {
    Log.i(TAG, "A connection to a relay failed ($why)")
  }

  override fun done(wait: RelayWait) {
    main.post {
      waits.remove(wait)
      if (watching && waits.isEmpty()) {
        pause()
        stopSelf()
      }
    }
  }

  // Swiped away from the recent apps: some phones then close all of Erevos, this too. If it does, the
  // alarm starts it again in a few seconds.
  override fun onTaskRemoved(rootIntent: Intent?) {
    if (Watch.has(this)) WatchAlarm.soon(this)
    super.onTaskRemoved(rootIntent)
  }

  override fun onDestroy() {
    // Closed while it waited, not by its own stop: started again in a few seconds.
    if (watching && Watch.has(this)) WatchAlarm.soon(this)
    pause()
    running = false
    super.onDestroy()
  }

  companion object {
    private const val TAG = "ErevosWatch"
    // Its own notice, beside the app's (Notices.RECEIVING_ID): the two never show at once.
    private const val WATCH_ID = 7107
    private const val HEARD = "erevos-watch-heard"
    private const val TOLD = "told"
    const val STOP = "expo.modules.erevoscall.WATCH_STOP"
    const val HOLD = "expo.modules.erevoscall.WATCH_HOLD"
    const val RESTART = "expo.modules.erevoscall.WATCH_RESTART"

    /** Whether the watcher runs in this process (WatchAlarm, in the same one). */
    @Volatile var running = false
      private set
  }
}

// Up to 64 queues at one relay, held there on one connection with NEWS_ANY until what came into one
// of them changes (sailfish/watch/src/watcher.cpp Wait). What came while the app was closed is told
// of at the first look; then what comes while it waits; a call rings only if it came while waiting.
class RelayWait(private val wait: WatchList.Wait, private val service: Listener) : Thread("erevos-watch") {
  /** What a wait tells, from its own thread. */
  interface Listener {
    /** `count` sends came that are told of, and whether a call rings now. */
    fun came(count: Int, ringing: Boolean)
    /** A connection failed, and is made again after a pause. */
    fun failed(why: String?)
    /** None of its queues is left at the relay. */
    fun done(wait: RelayWait)
    /** What the relay said of the queue last, kept from before this watcher started; null for nothing. */
    fun heardOf(id: ByteArray): LongArray? = null
    /** Keeps what the relay said of the queue now. */
    fun hear(id: ByteArray, news: LongArray) = Unit
  }

  private class Queue(val id: ByteArray) {
    // round, messages, unmarked, rings: nothing heard yet, so all that is there is told of.
    val heard = LongArray(4)
  }

  private val queues = wait.queues.map { id -> Queue(id).also { q -> service.heardOf(id)?.copyInto(q.heard) } }.toMutableList()
  @Volatile private var on = true
  @Volatile private var line: WatchLine? = null
  // Whether the relay answered post-quantum: from then on a classic answer is someone in between.
  private var pq = false

  fun halt() {
    on = false
    line?.close()
    interrupt()
  }

  /** Makes the connection again: the network changed. */
  fun again() {
    line?.close()
  }

  override fun run() {
    var failures = 0
    while (on && queues.isNotEmpty()) {
      var live = false
      try {
        val opened = WatchLine.open(wait.url, wait.key)
        line = opened
        if (!on) break
        if (pq && !opened.pq) throw WatchLineError("not proven", proven = false)
        pq = pq || opened.pq
        while (on && queues.isNotEmpty()) {
          // The first look at once; then each waits at the relay.
          val seconds = if (live) WAIT_SECONDS else 0
          val reply = opened.ask(request(seconds), (seconds + REPLY_GRACE) * 1000)
          answered(reply, live)
          live = true
          failures = 0
        }
      } catch (e: Exception) {
        if (!on) break
        val proven = (e as? WatchLineError)?.proven ?: true
        service.failed(e.message)
        failures++
        val pause = if (!proven) LONG_PAUSE else minOf(MOST_PAUSE, 5000L shl minOf(failures, 4))
        try {
          sleep(pause)
        } catch (stop: InterruptedException) {
          break
        }
      } finally {
        line?.close()
        line = null
      }
    }
    if (on) service.done(this)
  }

  private fun request(seconds: Int): ByteArray {
    val out = java.io.ByteArrayOutputStream()
    out.write(NEWS_ANY)
    out.write(queues.size)
    for (queue in queues) {
      out.write(queue.id)
      for (n in queue.heard) {
        out.write((n shr 24 and 0xff).toInt())
        out.write((n shr 16 and 0xff).toInt())
        out.write((n shr 8 and 0xff).toInt())
        out.write((n and 0xff).toInt())
      }
    }
    out.write(seconds)
    return out.toByteArray()
  }

  private fun answered(reply: ByteArray, live: Boolean) {
    if (reply.size != 1 + queues.size * (1 + NEWS_LENGTH) || reply[0] != OK) throw WatchLineError("reply")
    var count = 0L
    var ringing = false
    val kept = mutableListOf<Queue>()
    queues.forEachIndexed { i, queue ->
      val at = 1 + i * (1 + NEWS_LENGTH)
      // A queue the relay no longer has: the app names the queues anew as it opens.
      if (reply[at] == GONE) return@forEachIndexed
      fun u32(from: Int): Long = ((reply[from].toLong() and 0xff) shl 24) or ((reply[from + 1].toLong() and 0xff) shl 16) or
        ((reply[from + 2].toLong() and 0xff) shl 8) or (reply[from + 3].toLong() and 0xff)
      val now = LongArray(4) { j -> u32(at + 1 + 4 * j) }
      // In the same round, what came since; in a new one, all of it (relay.ts newsSince).
      val before = if (queue.heard[0] == now[0]) queue.heard else LongArray(4)
      for (j in 1..3) count += maxOf(0L, now[j] - before[j])
      ringing = ringing || (live && now[3] > before[3])
      if (!now.contentEquals(queue.heard)) service.hear(queue.id, now)
      now.copyInto(queue.heard)
      kept += queue
    }
    queues.retainAll(kept.toSet())
    if (count > 0 || ringing) service.came(minOf(count, 100_000L).toInt(), ringing)
  }

  companion object {
    private const val NEWS_ANY = 30
    private const val OK: Byte = 0
    private const val GONE: Byte = 2
    private const val NEWS_LENGTH = 16
    private const val WAIT_SECONDS = 60
    // How much longer than its wait a reply may take (app/lib/relay.ts).
    private const val REPLY_GRACE = 30
    // The longest pause after a connection failed; and the pause for a relay that did not prove its key.
    private const val MOST_PAUSE = 60_000L
    private const val LONG_PAUSE = 10 * 60_000L
  }
}
