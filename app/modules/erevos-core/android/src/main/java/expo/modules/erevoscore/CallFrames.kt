// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscore

import com.facebook.react.bridge.ReactContext
import java.util.concurrent.ExecutorService
import java.util.concurrent.TimeUnit
import org.webrtc.FrameDecryptor
import org.webrtc.FrameEncryptor
import org.webrtc.PeerConnection

// A call's sound and picture encrypted again, frame by frame, with the key the two phones agreed
// in the chat (crates/erevos-ffi/src/call_frames.rs, app/lib/call-frames.ts). WebRTC's Java takes
// a frame encryptor only as a pointer to its C++ object, which the core makes: each sender of the
// call's connection gets an encryptor with our key, each receiver a decryptor with theirs.
//
// The connection is react-native-webrtc's, found by the number its JavaScript gave it (_pcId)
// through its module, whose own thread every change to a connection goes through, as this does.
// Nothing of react-native-webrtc is built against: it is reached by its names, which the release
// build keeps (app/plugins/with-shrunk-release.js); a react-native-webrtc that changed them gives
// false, and the call goes on with WebRTC's own encryption alone, as the app then says.
internal object CallFrames {
  private class Crypt(private val pointer: Long) : FrameEncryptor, FrameDecryptor {
    override fun getNativeFrameEncryptor(): Long = pointer
    override fun getNativeFrameDecryptor(): Long = pointer
  }

  // Whether this phone can: a 64-bit one, whose core makes the C++ objects, with a
  // react-native-webrtc whose names apply reaches. Asked before a call offers or takes a key, so a
  // phone that cannot never agrees one: its calls go with WebRTC's own encryption alone, and say so.
  fun can(): Boolean {
    val reached = try {
      Class.forName("com.oney.WebRTCModule.ThreadUtils").getDeclaredMethod("getExecutor")
      Class.forName("com.oney.WebRTCModule.WebRTCModule").getDeclaredMethod("getPeerConnection", Int::class.javaPrimitiveType)
      true
    } catch (_: Throwable) {
      false
    }
    if (!reached) return false
    val probe = try {
      ErevosCoreNative.callFramesMake(ByteArray(32), true, -1)
    } catch (_: Throwable) {
      0L
    }
    if (probe == 0L) return false
    ErevosCoreNative.callFramesLetGo(probe)
    return true
  }

  private fun webrtc(context: ReactContext): Pair<Any, ExecutorService>? = try {
    val module = context.getNativeModule("WebRTCModule") ?: return null
    val threads = Class.forName("com.oney.WebRTCModule.ThreadUtils").getDeclaredMethod("getExecutor").apply { isAccessible = true }
    module to (threads.invoke(null) as ExecutorService)
  } catch (_: Throwable) {
    null
  }

  private fun connection(module: Any, id: Int): PeerConnection? = try {
    module.javaClass.getDeclaredMethod("getPeerConnection", Int::class.javaPrimitiveType).apply { isAccessible = true }.invoke(module, id) as PeerConnection?
  } catch (_: Throwable) {
    null
  }

  // A new encryptor or decryptor of connection `id` set where `set` puts it; the core's own reference let go once it is.
  private fun place(id: Int, key: ByteArray, seals: Boolean, set: (Crypt) -> Unit): Boolean {
    val pointer = ErevosCoreNative.callFramesMake(key, seals, id)
    if (pointer == 0L) return false
    try {
      set(Crypt(pointer))
    } finally {
      ErevosCoreNative.callFramesLetGo(pointer)
    }
    return true
  }

  /**
   * Sets our key (`send`) on every sender of connection `id` and theirs (`receive`) on every
   * receiver, those added since too: called again after each change to the connection's media.
   * False when it could not, for any of them.
   */
  fun apply(context: ReactContext, id: Int, send: ByteArray, receive: ByteArray): Boolean {
    if (send.size != 32 || receive.size != 32) return false
    val (module, executor) = webrtc(context) ?: return false
    val done = executor.submit<Boolean> {
      val connection = connection(module, id) ?: return@submit false
      var all = true
      for (sender in connection.senders) all = place(id, send, true) { sender.setFrameEncryptor(it) } && all
      for (receiver in connection.receivers) all = place(id, receive, false) { receiver.setFrameDecryptor(it) } && all
      all
    }
    return try {
      done.get(5, TimeUnit.SECONDS)
    } catch (_: Throwable) {
      false
    }
  }
}
