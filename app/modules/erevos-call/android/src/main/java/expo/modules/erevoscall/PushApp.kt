// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscall

import android.app.BroadcastOptions
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.util.Base64
import java.util.UUID

// Notifications while Erevos is closed, through the UnifiedPush app the owner chose (a
// distributor, such as ntfy), for the spaces that turn them on (app/lib/web-push.ts). The
// UnifiedPush protocol for Android (AND_3) is spoken here directly, with no library: the
// distributor is asked for a push address (REGISTER) and gives it (NEW_ENDPOINT); the relay pushes
// to it, encrypted for this phone (RFC 8291, WebPushOpen); the distributor hands the push over
// (MESSAGE) and is told it came (MESSAGE_ACK). Each registration (an instance) has a random token,
// which the distributor gives back with all it sends: what comes without a token of ours is not
// for us. Keys and addresses are kept in the app's own preferences (PREFS), on the phone only.
//
// One instance for each space slot, the space's number, and one for every slot there is (lock/
// slots.ts), registered all at once, each with the key of the relay of the space that asked then:
// so the distributor, and whoever can see its list, sees as many registrations, with the same key,
// whether one space turns notifications on or several, and which spaces there are says nothing.
// Nothing here says which slot a space uses: which relay key its address was made for is kept in
// the space's own encrypted data (lib/web-push.ts). What is left: a space whose relay has another
// key registers its slot again with that key, which the distributor sees.
// A space that turns them off keeps its registration, which no relay pushes to any more; the panic
// button removes them all (forgetAll).
object PushApp {
  private const val PREFS = "erevos-unifiedpush"
  private const val DISTRIBUTOR = "distributor"

  const val ACTION_NEW_ENDPOINT = "org.unifiedpush.android.connector.NEW_ENDPOINT"
  const val ACTION_REGISTRATION_FAILED = "org.unifiedpush.android.connector.REGISTRATION_FAILED"
  const val ACTION_TEMP_UNAVAILABLE = "org.unifiedpush.android.connector.TEMP_UNAVAILABLE"
  const val ACTION_UNREGISTERED = "org.unifiedpush.android.connector.UNREGISTERED"
  const val ACTION_MESSAGE = "org.unifiedpush.android.connector.MESSAGE"
  private const val ACTION_REGISTER = "org.unifiedpush.android.distributor.REGISTER"
  private const val ACTION_UNREGISTER = "org.unifiedpush.android.distributor.UNREGISTER"
  private const val ACTION_MESSAGE_ACK = "org.unifiedpush.android.distributor.MESSAGE_ACK"
  private const val EXTRA_APPLICATION = "application"
  private const val EXTRA_PI = "pi"
  private const val EXTRA_TOKEN = "token"
  private const val EXTRA_FEATURES = "features"
  private const val EXTRA_ENDPOINT = "endpoint"
  private const val EXTRA_MESSAGE_FOR_DISTRIB = "message"
  private const val EXTRA_REASON = "reason"
  private const val EXTRA_VAPID = "vapid"
  private const val EXTRA_BYTES_MESSAGE = "bytesMessage"
  private const val EXTRA_MESSAGE_ID = "id"
  // Distributors of the protocol before (AND_2) send bytes only to apps that say so.
  private const val FEATURE_BYTES_MESSAGE = "org.unifiedpush.android.distributor.feature.BYTES_MESSAGE"
  // What the distributor may show of each registration: the same for all.
  private const val NAME = "Erevos"
  // The most instances: as many slots as a phone may have spaces.
  const val MOST = 64

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  private fun b64(bytes: ByteArray): String = Base64.encodeToString(bytes, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)

  private fun unb64(text: String?): ByteArray? = text?.let { runCatching { Base64.decode(it, Base64.URL_SAFE or Base64.NO_WRAP) }.getOrNull() }

  /** A push address, with the keys the relay encrypts for, as the relay is given them. */
  class Address(val endpoint: String, val p256dh: String, val auth: String)

  /** What a registration asked for came to. */
  sealed class Answer {
    class Given(val address: Address) : Answer()
    class Failed(val reason: String) : Answer()
  }

  // Told when an instance's registration is answered: the app waits for it (ErevosCallModule).
  @Volatile var answered: ((Int, Answer) -> Unit)? = null

  /** The UnifiedPush apps on this phone, by package, with their names. */
  fun apps(context: Context): List<Pair<String, String>> {
    val pm = context.packageManager
    val found = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      pm.queryBroadcastReceivers(Intent(ACTION_REGISTER), PackageManager.ResolveInfoFlags.of(PackageManager.GET_RESOLVED_FILTER.toLong()))
    } else {
      @Suppress("DEPRECATION")
      pm.queryBroadcastReceivers(Intent(ACTION_REGISTER), PackageManager.GET_RESOLVED_FILTER)
    }
    return found
      .filter { it.activityInfo.exported && it.activityInfo.packageName != context.packageName }
      .map { it.activityInfo.packageName to it.loadLabel(pm).toString() }
      .distinctBy { it.first }
  }

  /** The UnifiedPush app chosen, while it is still on the phone. */
  fun chosen(context: Context): String? {
    val app = prefs(context).getString(DISTRIBUTOR, null) ?: return null
    return app.takeIf { apps(context).any { it.first == app } }
  }

  /** Uses `app` from now on: the registrations with another one go, and are made again with it. */
  fun choose(context: Context, app: String) {
    val prefs = prefs(context)
    val was = prefs.getString(DISTRIBUTOR, null)
    if (was == app) return
    if (was != null) forgetAll(context, keepChoice = false)
    prefs.edit().putString(DISTRIBUTOR, app).apply()
  }

  /**
   * Asks the chosen app for the push address of `instance`, for a relay whose key is `vapid`
   * (base64url, its public key), and registers every other slot up to `slots` that has no
   * registration yet, with the same key. One kept is given at once, unless `fresh` (the relay said
   * the push service no longer takes it, or the space's address was made for another key, which
   * only the space knows): then a new one is asked for. The answer comes through `answered`, or
   * null is returned with the address kept.
   */
  fun register(context: Context, slots: Int, instance: Int, vapid: String, fresh: Boolean): Address? {
    val app = chosen(context) ?: throw IllegalStateException("no UnifiedPush app")
    val prefs = prefs(context)
    val kept = address(context, instance)
    if (kept != null && !fresh) return kept
    for (n in 0 until slots.coerceIn(instance + 1, MOST)) {
      val own = n == instance
      if (!own && prefs.getString("token.$n", null) != null) continue
      // A new token: the old one, if any, goes, with the address it had.
      prefs.getString("token.$n", null)?.let { unregister(context, app, it) }
      val keys = WebPushOpen.newKeys()
      val token = UUID.randomUUID().toString()
      prefs.edit()
        .putString("token.$n", token)
        .putString("private.$n", b64(keys.private))
        .putString("public.$n", b64(keys.public))
        .putString("auth.$n", b64(keys.auth))
        .remove("endpoint.$n")
        .commit()
      send(context, app, ACTION_REGISTER) {
        putExtra(EXTRA_TOKEN, token)
        putExtra(EXTRA_FEATURES, arrayOf(FEATURE_BYTES_MESSAGE))
        putExtra(EXTRA_APPLICATION, context.packageName)
        putExtra(EXTRA_MESSAGE_FOR_DISTRIB, NAME)
        // The same key for every slot: none tells a space's from one no space uses.
        putExtra(EXTRA_VAPID, vapid)
      }
    }
    return null
  }

  /** The push address `instance` has, if the app gave one. */
  fun address(context: Context, instance: Int): Address? {
    val prefs = prefs(context)
    val endpoint = prefs.getString("endpoint.$instance", null) ?: return null
    val p256dh = prefs.getString("public.$instance", null) ?: return null
    val auth = prefs.getString("auth.$instance", null) ?: return null
    return Address(endpoint, p256dh, auth)
  }

  /** The panic button: every registration goes, at the app too, and the choice of app with them, unless `keepChoice`. */
  fun forgetAll(context: Context, keepChoice: Boolean = false) {
    val prefs = prefs(context)
    val app = prefs.getString(DISTRIBUTOR, null)
    if (app != null) {
      for ((name, value) in prefs.all) if (name.startsWith("token.") && value is String) unregister(context, app, value)
    }
    val edit = prefs.edit().clear()
    if (keepChoice && app != null) edit.putString(DISTRIBUTOR, app)
    edit.commit()
  }

  private fun unregister(context: Context, app: String, token: String) {
    runCatching { send(context, app, ACTION_UNREGISTER) { putExtra(EXTRA_TOKEN, token) } }
  }

  // A broadcast to the app, which knows it is ours: Android tells it from Android 14 on, and
  // before, by a PendingIntent of ours, as the protocol says.
  private fun send(context: Context, app: String, action: String, extras: Intent.() -> Unit) {
    val pi = PendingIntent.getBroadcast(context, 0, Intent("org.unifiedpush.dummy_app"), PendingIntent.FLAG_IMMUTABLE)
    val intent = Intent(action).setPackage(app).apply(extras).putExtra(EXTRA_PI, pi)
    if (Build.VERSION.SDK_INT >= 34) {
      context.sendBroadcast(intent, null, BroadcastOptions.makeBasic().setShareIdentityEnabled(true).toBundle())
    } else {
      context.sendBroadcast(intent)
    }
  }

  // The instance a token is of, or null when it is none of ours.
  private fun instanceOf(context: Context, token: String?): Int? {
    if (token.isNullOrEmpty()) return null
    for ((name, value) in prefs(context).all) {
      if (name.startsWith("token.") && value == token) return name.removePrefix("token.").toIntOrNull()
    }
    return null
  }

  private fun keysOf(context: Context, instance: Int): WebPushOpen.Keys? {
    val prefs = prefs(context)
    val private = unb64(prefs.getString("private.$instance", null)) ?: return null
    val public = unb64(prefs.getString("public.$instance", null)) ?: return null
    val auth = unb64(prefs.getString("auth.$instance", null)) ?: return null
    return WebPushOpen.Keys(private, public, auth)
  }

  /** What the UnifiedPush app sends (PushReceiver). */
  fun received(context: Context, intent: Intent) {
    val token = runCatching { intent.getStringExtra(EXTRA_TOKEN) }.getOrNull()
    val instance = instanceOf(context, token) ?: return
    val app = prefs(context).getString(DISTRIBUTOR, null) ?: return
    when (intent.action) {
      ACTION_NEW_ENDPOINT -> {
        val endpoint = runCatching { intent.getStringExtra(EXTRA_ENDPOINT) }.getOrNull() ?: return
        // Only https: the relay takes no other.
        if (!endpoint.startsWith("https://") || endpoint.length > 1024) {
          answered?.invoke(instance, Answer.Failed("not https"))
          return
        }
        prefs(context).edit().putString("endpoint.$instance", endpoint).commit()
        address(context, instance)?.let { answered?.invoke(instance, Answer.Given(it)) }
        ack(context, app, token!!, intent)
      }
      ACTION_REGISTRATION_FAILED ->
        answered?.invoke(instance, Answer.Failed(runCatching { intent.getStringExtra(EXTRA_REASON) }.getOrNull() ?: "refused"))
      ACTION_UNREGISTERED -> {
        // The app no longer has it: the space asks again as it next opens (healPush).
        val edit = prefs(context).edit()
        for (name in listOf("token", "private", "public", "auth", "endpoint")) edit.remove("$name.$instance")
        edit.commit()
      }
      ACTION_MESSAGE -> {
        val body = runCatching { intent.getByteArrayExtra(EXTRA_BYTES_MESSAGE) }.getOrNull()
        ack(context, app, token!!, intent)
        // Only what the relay encrypted for this registration: anything else is not a push of ours.
        val keys = keysOf(context, instance) ?: return
        val said = body?.let { WebPushOpen.open(keys, it) } ?: return
        PushNotices.came(context, said)
      }
    }
  }

  private fun ack(context: Context, app: String, token: String, intent: Intent) {
    val id = runCatching { intent.getStringExtra(EXTRA_MESSAGE_ID) }.getOrNull() ?: return
    runCatching {
      context.sendBroadcast(Intent(ACTION_MESSAGE_ACK).setPackage(app).putExtra(EXTRA_TOKEN, token).putExtra(EXTRA_MESSAGE_ID, id))
    }
  }
}

/** What a UnifiedPush app sends Erevos: anyone may send it, so only what carries a token of ours is taken (PushApp.received). */
class PushReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val pending = goAsync()
    Thread {
      try {
        PushApp.received(context.applicationContext, intent)
      } finally {
        pending.finish()
      }
    }.start()
  }
}
