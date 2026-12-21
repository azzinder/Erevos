// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscall

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.os.IBinder
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Log
import java.io.File
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import org.json.JSONObject

// What the watcher (WatchService) waits on, kept for it by the app: the open space's queues at its
// relays and each relay's key once it proved it (app/lib/shell-watch.ts watchListOf), as on Sailfish
// OS. No key of the space, no token, no name: only which queues to ask what came into. Kept in a
// file of its own, sealed with a key the phone's keystore keeps for Erevos alone, so the watcher
// finds it again after Android closed Erevos, or the watcher itself; gone as the space locks, and as
// the phone turns on (BootReceiver), when no space is open any more.
//
// While the app receives itself (ReceiveService runs), it holds the watcher (hold): bound to it, so
// the watcher waits on nothing, and Android sees it is wanted. Once the app is closed, by its owner
// or by Android, the binding goes with it, and the watcher waits in its stead.
object Watch {
  private const val TAG = "ErevosWatch"
  private const val FILE = "erevos-watch"
  private const val ALIAS = "erevos-watch"
  private const val TRANSFORM = "AES/GCM/NoPadding"

  private fun file(context: Context) = File(context.applicationContext.noBackupFilesDir, FILE)

  private fun key(): SecretKey {
    val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    (store.getKey(ALIAS, null) as? SecretKey)?.let { return it }
    val maker = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
    maker.init(
      KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
        .setKeySize(256)
        .build(),
    )
    return maker.generateKey()
  }

  // What the app last gave, kept in its memory: written for the watcher only while the app receives
  // itself, so that once Android closes it, the watcher finds it.
  private var wanted: String? = null

  /** What the watcher waits on once Android closed Erevos (JSON, as watchListOf gives it), or nothing (null). */
  @Synchronized
  fun give(context: Context, json: String?) {
    wanted = json?.takeIf { WatchList.parse(it) != null }
    when {
      wanted == null -> release(context)
      held != null -> store(context, wanted!!)
      // The app receives already, and was given nothing to hand over until now.
      ReceiveService.forSpace() -> android.os.Handler(android.os.Looper.getMainLooper()).post { hold(context) }
    }
  }

  /** The app stopped receiving, by its own choice: the watcher waits on nothing. What it was given stays in memory, for when it receives again. */
  @Synchronized
  fun release(context: Context) {
    file(context).delete()
    WatchAlarm.cancel(context)
    // Waiting already, as the app was closed meanwhile: it stops.
    runCatching { context.applicationContext.startService(Intent(context.applicationContext, WatchService::class.java).setAction(WatchService.STOP)) }
  }

  private fun store(context: Context, json: String) {
    val at = file(context)
    // Should Android close all of Erevos at once, the alarm starts the watcher again (WatchAlarm).
    WatchAlarm.every(context)
    runCatching {
      val cipher = Cipher.getInstance(TRANSFORM).apply { init(Cipher.ENCRYPT_MODE, key()) }
      val sealed = cipher.doFinal(json.toByteArray(Charsets.UTF_8))
      val next = File(at.parentFile, "$FILE.new")
      next.writeBytes(byteArrayOf(cipher.iv.size.toByte()) + cipher.iv + sealed)
      if (!next.renameTo(at)) next.delete()
    }.onFailure {
      Log.i(TAG, "What the watcher waits on could not be kept")
      at.delete()
    }
  }

  /** What the watcher waits on, or null when there is nothing, or it cannot be opened. */
  fun load(context: Context): WatchList? {
    val at = file(context)
    if (!at.exists()) return null
    return runCatching {
      val bytes = at.readBytes()
      val ivLength = bytes[0].toInt()
      val cipher = Cipher.getInstance(TRANSFORM)
      cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, bytes, 1, ivLength))
      WatchList.parse(String(cipher.doFinal(bytes, 1 + ivLength, bytes.size - 1 - ivLength), Charsets.UTF_8))
    }.getOrNull()
  }

  /** Whether the watcher has something to wait on. */
  fun has(context: Context): Boolean = file(context).exists()

  /** No space is open any more: the phone turned on, or Erevos was updated. */
  fun forget(context: Context) {
    file(context).delete()
    WatchAlarm.cancel(context)
  }

  private var held: ServiceConnection? = null

  /** The app receives itself (ReceiveService started): the watcher waits on nothing meanwhile. On the main thread. */
  @Synchronized
  fun hold(context: Context) {
    if (held != null) return
    val app = context.applicationContext
    // What it was given; or, given nothing yet in this run, nothing: never what an earlier run left.
    wanted?.let { store(app, it) } ?: file(app).delete()
    val intent = Intent(app, WatchService::class.java).setAction(WatchService.HOLD)
    val connection = object : ServiceConnection {
      override fun onServiceConnected(name: ComponentName?, service: IBinder?) = Unit
      override fun onServiceDisconnected(name: ComponentName?) = Unit
    }
    runCatching {
      // Started, so it stays once the binding goes; bound, so it knows the app receives.
      app.startService(intent)
      if (app.bindService(intent, connection, Context.BIND_AUTO_CREATE)) held = connection
    }.onFailure { Log.i(TAG, "The watcher did not start") }
  }

  /** The app no longer receives itself (ReceiveService stopped). On the main thread. */
  @Synchronized
  fun letGo(context: Context) {
    val connection = held ?: return
    held = null
    runCatching { context.applicationContext.unbindService(connection) }
  }
}

/** The queues the watcher waits on, by relay: up to 64 at one relay to each request (MAX_ANY). */
class WatchList(val waits: List<Wait>, val awake: Boolean = true, val quietFrom: Int = -1, val quietTo: Int = -1) {
  class Wait(val url: String, val key: ByteArray?, val queues: List<ByteArray>)

  /** Whether `minute` of the day (0 to 1439) is in the owner's quiet hours (app/lib/quiet-hours.ts inQuietHours). */
  fun quietAt(minute: Int): Boolean = when {
    quietFrom < 0 || quietTo < 0 || quietFrom == quietTo -> false
    quietFrom < quietTo -> minute >= quietFrom && minute < quietTo
    else -> minute >= quietFrom || minute < quietTo
  }

  companion object {
    private const val MOST_WAITS = 32
    private const val MOST_QUEUES = 64
    private const val MOST_URL = 512
    private val HEX = Regex("^[0-9a-fA-F]*$")

    private fun bytesOf(hex: String): ByteArray = ByteArray(hex.length / 2) { i -> hex.substring(2 * i, 2 * i + 2).toInt(16).toByte() }

    /** The list in `json` ({"waits": [{"url", "key", "queues"}], "awake", "quiet": {"from", "to"}}), or null when it is not one, or names no queue. */
    fun parse(json: String): WatchList? = runCatching {
      val all = JSONObject(json)
      val waits = all.getJSONArray("waits")
      if (waits.length() == 0 || waits.length() > MOST_WAITS) return null
      val list = (0 until waits.length()).map { i ->
        val one = waits.getJSONObject(i)
        val url = one.getString("url").trim()
        val scheme = url.substringBefore("://").lowercase()
        if (url.length > MOST_URL || (scheme != "ws" && scheme != "wss")) return null
        val key = one.optString("key", "")
        if (key.isNotEmpty() && (key.length != 64 || !HEX.matches(key))) return null
        val queues = one.getJSONArray("queues")
        if (queues.length() == 0 || queues.length() > MOST_QUEUES) return null
        Wait(
          url,
          if (key.isEmpty()) null else bytesOf(key),
          (0 until queues.length()).map { j ->
            val hex = queues.getString(j)
            if (hex.length != 48 || !HEX.matches(hex)) return null
            bytesOf(hex)
          },
        )
      }
      val quiet = all.optJSONObject("quiet")
      val from = quiet?.optInt("from", -1) ?: -1
      val to = quiet?.optInt("to", -1) ?: -1
      val minute = { n: Int -> if (n in 0 until 24 * 60) n else -1 }
      WatchList(list, all.optBoolean("awake", true), minute(from), minute(to))
    }.getOrNull()
  }
}
