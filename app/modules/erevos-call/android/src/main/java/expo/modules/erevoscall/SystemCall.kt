// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscall

import android.annotation.SuppressLint
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.telecom.CallAudioState
import android.telecom.Connection
import android.telecom.ConnectionRequest
import android.telecom.ConnectionService
import android.telecom.DisconnectCause
import android.telecom.PhoneAccount
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager
import android.telecom.VideoProfile
import androidx.annotation.RequiresApi

/**
 * An Erevos call as Android's own phone system knows one (a self-managed ConnectionService, Android
 * 8 and later), when the owner turned it on (Settings, Calls; lib/system-call.ts): so the button of
 * a headset, a watch or a car answers it, ends it and mutes it, and a call of the phone's own and
 * an Erevos one do not take the sound from each other. Erevos goes on ringing and showing the call
 * itself: Android shows no screen for it.
 *
 * Android and what is connected to it are told that there is an Erevos call, whether it is with
 * video, and nothing more: no name, no number, no key. Nor is it kept in the phone's list of calls
 * (EXTRA_LOG_SELF_MANAGED_CALLS stays off). A hidden chat's call is never told (lib/system-call.ts).
 *
 * Should Android not take a call (one of the phone's is on, a phone without the feature), nothing
 * changes: the call goes on as it does with this off.
 */
object SystemCall {
  // `ringing` theirs, not answered; `calling` ours; `active` once answered; `none`.
  @Volatile private var stage = "none"
  @Volatile private var video = false
  private var line: Any? = null
  private val main = Handler(Looper.getMainLooper())

  /** Told what came from a headset, a watch, a car or Android: answer, decline, end, silence, mute, unmute. */
  @Volatile var tell: ((String) -> Unit)? = null

  /** Told as Android moves the call's sound: "earpiece", "speaker", "wired" or "bluetooth". */
  @Volatile var routed: ((String) -> Unit)? = null

  fun can(context: Context): Boolean =
    Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
      (context.packageManager.hasSystemFeature("android.software.telecom") || context.packageManager.hasSystemFeature("android.hardware.telephony") || context.packageManager.hasSystemFeature("android.software.connectionservice"))

  private fun telecom(context: Context) = context.getSystemService(Context.TELECOM_SERVICE) as? TelecomManager

  @RequiresApi(Build.VERSION_CODES.O)
  private fun account(context: Context, telecom: TelecomManager): PhoneAccountHandle {
    val handle = PhoneAccountHandle(ComponentName(context, SystemCallService::class.java), "erevos")
    telecom.registerPhoneAccount(PhoneAccount.builder(handle, "Erevos").setCapabilities(PhoneAccount.CAPABILITY_SELF_MANAGED or PhoneAccount.CAPABILITY_VIDEO_CALLING or PhoneAccount.CAPABILITY_SUPPORTS_VIDEO_CALLING).build())
    return handle
  }

  /** The switch turned off: Android forgets that Erevos makes calls. */
  fun forget(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    runCatching { telecom(context)?.unregisterPhoneAccount(PhoneAccountHandle(ComponentName(context, SystemCallService::class.java), "erevos")) }
  }

  /** A call begins: theirs, that rings here, or (`outgoing`) ours. Whether Android was asked to take it. */
  @SuppressLint("MissingPermission")
  fun begin(context: Context, outgoing: Boolean, withVideo: Boolean): Boolean {
    if (!can(context) || Build.VERSION.SDK_INT < Build.VERSION_CODES.O || stage != "none") return false
    val telecom = telecom(context) ?: return false
    return try {
      val handle = account(context, telecom)
      video = withVideo
      val state = if (withVideo) VideoProfile.STATE_BIDIRECTIONAL else VideoProfile.STATE_AUDIO_ONLY
      if (outgoing) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !telecom.isOutgoingCallPermitted(handle)) return false
        stage = "calling"
        telecom.placeCall(ADDRESS, Bundle().apply {
          putParcelable(TelecomManager.EXTRA_PHONE_ACCOUNT_HANDLE, handle)
          putInt(TelecomManager.EXTRA_START_CALL_WITH_VIDEO_STATE, state)
        })
      } else {
        if (!telecom.isIncomingCallPermitted(handle)) return false
        stage = "ringing"
        telecom.addNewIncomingCall(handle, Bundle().apply {
          putParcelable(TelecomManager.EXTRA_INCOMING_CALL_ADDRESS, ADDRESS)
          putInt(TelecomManager.EXTRA_INCOMING_VIDEO_STATE, state)
        })
      }
      true
    } catch (_: Exception) {
      stage = "none"
      false
    }
  }

  /** The call was answered, here or there. */
  fun active() {
    if (stage == "none") return
    stage = "active"
    main.post { if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) (line as? Line)?.setActive() }
  }

  /** The call is over, whoever ended it. */
  fun end() {
    if (stage == "none") return
    stage = "none"
    main.post { if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && stage == "none") close(DisconnectCause.LOCAL) }
  }

  @RequiresApi(Build.VERSION_CODES.O)
  private fun close(cause: Int) {
    val open = line as? Line ?: return
    line = null
    open.setDisconnected(DisconnectCause(cause))
    open.destroy()
  }

  /** Whether Android moves the call's sound: then it is asked to (`route`), and says where it is (`kind`). */
  val routes: Boolean get() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && line != null && stage == "active"

  @Suppress("DEPRECATION")
  fun route(kind: String) {
    val way = when (kind) {
      CallOutputs.SPEAKER -> CallAudioState.ROUTE_SPEAKER
      CallOutputs.BLUETOOTH -> CallAudioState.ROUTE_BLUETOOTH
      else -> CallAudioState.ROUTE_WIRED_OR_EARPIECE
    }
    main.post { if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) runCatching { (line as? Line)?.setAudioRoute(way) } }
  }

  @Suppress("DEPRECATION")
  val kind: String? get() = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) (line as? Line)?.callAudioState?.let { kindOf(it.route) } else null

  @Suppress("DEPRECATION")
  private fun kindOf(route: Int): String? = when (route) {
    CallAudioState.ROUTE_SPEAKER -> CallOutputs.SPEAKER
    CallAudioState.ROUTE_BLUETOOTH -> CallOutputs.BLUETOOTH
    CallAudioState.ROUTE_WIRED_HEADSET -> CallOutputs.WIRED
    CallAudioState.ROUTE_EARPIECE -> CallOutputs.EARPIECE
    else -> null
  }

  /** Android made the call it was asked to: null when it is over already. */
  @RequiresApi(Build.VERSION_CODES.O)
  fun made(context: Context, outgoing: Boolean): Connection? {
    if (stage == "none") return null
    val made = Line(context.applicationContext)
    made.connectionProperties = Connection.PROPERTY_SELF_MANAGED
    // No hold: Erevos cannot hold a call, so Android asks before it takes another.
    made.connectionCapabilities = Connection.CAPABILITY_MUTE
    made.audioModeIsVoip = true
    made.setAddress(ADDRESS, TelecomManager.PRESENTATION_ALLOWED)
    made.setCallerDisplayName("Erevos", TelecomManager.PRESENTATION_ALLOWED)
    made.setVideoState(if (video) VideoProfile.STATE_BIDIRECTIONAL else VideoProfile.STATE_AUDIO_ONLY)
    line = made
    when {
      stage == "active" -> made.setActive()
      outgoing -> made.setDialing()
      else -> made.setRinging()
    }
    return made
  }

  /** Android would not take it: the call goes on without it. */
  fun refused() {
    stage = "none"
  }

  @RequiresApi(Build.VERSION_CODES.O)
  @Suppress("DEPRECATION", "OVERRIDE_DEPRECATION")
  private class Line(private val context: Context) : Connection() {
    private var muted = false

    override fun onAnswer(videoState: Int) = answer()
    override fun onAnswer() = answer()

    // Erevos comes up to answer, as from a tap on its notice: the microphone and the camera are
    // Android's to give only to a screen that shows.
    private fun answer() {
      context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { runCatching { context.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } }
      tell?.invoke("answer")
    }

    override fun onReject() {
      tell?.invoke("decline")
    }

    override fun onDisconnect() {
      tell?.invoke("end")
    }

    override fun onAbort() {
      tell?.invoke("end")
    }

    // A volume key, or the watch's «silence»: the ring stops, the call goes on ringing.
    override fun onSilence() {
      tell?.invoke("silence")
    }

    override fun onCallAudioStateChanged(state: CallAudioState) {
      kindOf(state.route)?.let { routed?.invoke(it) }
      if (state.isMuted == muted) return
      muted = state.isMuted
      tell?.invoke(if (muted) "mute" else "unmute")
    }
  }

  // Where a call goes, as Android wants one for each: the same for all, and it says nothing.
  private val ADDRESS: Uri = Uri.fromParts("erevos", "call", null)
}

/** What Android asks for the call SystemCall told it of. */
@RequiresApi(Build.VERSION_CODES.O)
class SystemCallService : ConnectionService() {
  override fun onCreateIncomingConnection(account: PhoneAccountHandle?, request: ConnectionRequest?): Connection =
    SystemCall.made(this, false) ?: Connection.createCanceledConnection()

  override fun onCreateOutgoingConnection(account: PhoneAccountHandle?, request: ConnectionRequest?): Connection =
    SystemCall.made(this, true) ?: Connection.createCanceledConnection()

  override fun onCreateIncomingConnectionFailed(account: PhoneAccountHandle?, request: ConnectionRequest?) = SystemCall.refused()

  override fun onCreateOutgoingConnectionFailed(account: PhoneAccountHandle?, request: ConnectionRequest?) = SystemCall.refused()
}
