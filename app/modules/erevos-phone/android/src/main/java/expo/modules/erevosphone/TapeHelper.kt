// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosphone

import android.annotation.SuppressLint
import android.content.AttributionSource
import android.content.Context
import android.content.ContextWrapper
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.AudioTrack
import android.media.MediaRecorder
import android.os.Binder
import android.os.Parcel
import android.os.ParcelFileDescriptor
import android.os.Process
import android.util.Log
import androidx.annotation.RequiresApi
import java.io.FileOutputStream
import java.io.IOException
import kotlin.math.abs
import kotlin.system.exitProcess

/**
 * The one part of Erevos that runs outside it: in a process of the phone's shell, which Shizuku
 * starts for a recording the owner asked for (Tape.kt) and ends with it. Android gives the sound of
 * a phone call only to itself and to the shell, never to an app, whatever it is allowed. So this
 * reads the call's sound there and hands it to Erevos down a pipe, as it is, and can put a short
 * word on the line, which the other side hears ("this call is being recorded"). It does nothing
 * else: it writes no file, opens no connection, runs no command, and answers only Erevos.
 *
 * What the pipe carries: 16-bit sound at 48 kHz, two channels, ours on the left and theirs on the
 * right; the same on both where the phone gives the call only as one.
 */
@RequiresApi(31)
@Suppress("unused") // Shizuku makes it, by its name.
class TapeHelper(context: Context) : Binder() {
  private val owner = context.applicationInfo.uid
  private val shell = ShellContext(context)
  private val lock = Any()
  private var capture: Capture? = null

  override fun onTransact(code: Int, data: Parcel, reply: Parcel?, flags: Int): Boolean {
    // Shizuku itself ends the process with this one.
    if (code == DESTROY) {
      val from = getCallingUid()
      if (from != owner && from != Process.myUid() && from != Process.SHELL_UID && from != 0) return false
      stop()
      exitProcess(0)
    }
    if (code != START && code != STOP && code != SAY) return super.onTransact(code, data, reply, flags)
    if (getCallingUid() != owner) throw SecurityException("Only Erevos")
    data.enforceInterface(NAME)
    val own = clearCallingIdentity()
    try {
      when (code) {
        START -> {
          val end = start()
          reply?.writeNoException()
          reply?.writeInt(if (end == null) 0 else 1)
          // The pipe's reading end goes to Erevos, and is closed here.
          end?.writeToParcel(reply ?: return true, android.os.Parcelable.PARCELABLE_WRITE_RETURN_VALUE)
        }
        STOP -> {
          stop()
          reply?.writeNoException()
        }
        SAY -> {
          val rate = data.readInt()
          val sound = data.createByteArray()
          val said = sound != null && rate in 8_000..48_000 && runCatching { say(sound, rate) }.onFailure { Log.i(TAG, "No word on the line: ${it.javaClass.simpleName}") }.getOrDefault(false)
          reply?.writeNoException()
          reply?.writeInt(if (said) 1 else 0)
        }
      }
    } finally {
      restoreCallingIdentity(own)
    }
    return true
  }

  private fun start(): ParcelFileDescriptor? = synchronized(lock) {
    stop()
    // Opened before the answer, so that a phone that gives nothing is known at once.
    val source = (0 until Source.COUNT).firstNotNullOfOrNull { open(it) } ?: return null
    val (read, write) = ParcelFileDescriptor.createPipe()
    capture = Capture(source, write).also { it.start() }
    read
  }

  private fun stop() = synchronized(lock) {
    capture?.end()
    capture = null
  }

  private fun open(kind: Int): Source? = try {
    Source(shell, kind)
  } catch (e: Exception) {
    Log.i(TAG, "Way $kind: ${e.javaClass.simpleName}")
    null
  }

  /** One way to the call's sound. Which of them a phone gives is known only by trying. */
  private class Source(context: Context, val kind: Int) {
    private val records = ArrayList<AudioRecord>()
    private val first = ShortArray(FRAMES * 2)
    private val second = ShortArray(FRAMES)

    init {
      try {
        when (kind) {
          BOTH -> records += record(context, MediaRecorder.AudioSource.VOICE_CALL, true)
          ONE -> records += record(context, MediaRecorder.AudioSource.VOICE_CALL, false)
          else -> {
            records += record(context, MediaRecorder.AudioSource.VOICE_UPLINK, false)
            records += record(context, MediaRecorder.AudioSource.VOICE_DOWNLINK, false)
          }
        }
        for (record in records) {
          record.startRecording()
          if (record.recordingState != AudioRecord.RECORDSTATE_RECORDING) throw IOException("Not recording")
        }
      } catch (e: Exception) {
        close()
        throw e
      }
    }

    /** The next 20 ms, in `out` as left and right; false when the phone gives no more. */
    fun read(out: ShortArray): Boolean {
      if (kind == BOTH) return fill(records[0], out, FRAMES * 2)
      if (!fill(records[0], first, FRAMES)) return false
      if (kind == PAIR && !fill(records[1], second, FRAMES)) return false
      for (i in 0 until FRAMES) {
        out[2 * i] = first[i]
        out[2 * i + 1] = if (kind == PAIR) second[i] else first[i]
      }
      return true
    }

    fun close() {
      for (record in records) {
        runCatching { record.stop() }
        runCatching { record.release() }
      }
      records.clear()
    }

    private fun fill(record: AudioRecord, into: ShortArray, size: Int): Boolean {
      var at = 0
      while (at < size) {
        val got = record.read(into, at, size - at)
        if (got <= 0) return false
        at += got
      }
      return true
    }

    // The shell may record a call; Lint asks for an app's permission.
    @SuppressLint("MissingPermission")
    private fun record(context: Context, source: Int, stereo: Boolean): AudioRecord {
      val channels = if (stereo) AudioFormat.CHANNEL_IN_STEREO else AudioFormat.CHANNEL_IN_MONO
      val least = AudioRecord.getMinBufferSize(RATE, channels, AudioFormat.ENCODING_PCM_16BIT)
      val record = AudioRecord.Builder()
        .setContext(context)
        .setAudioSource(source)
        .setAudioFormat(AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(RATE).setChannelMask(channels).build())
        // A second of it, should Erevos be slow for a moment.
        .setBufferSizeInBytes(maxOf(least, RATE * (if (stereo) 4 else 2)))
        .build()
      if (record.state != AudioRecord.STATE_INITIALIZED) {
        record.release()
        throw IOException("Not opened")
      }
      return record
    }

    companion object {
      const val BOTH = 0
      const val ONE = 1
      const val PAIR = 2
      const val COUNT = 3
    }
  }

  // Reads the call and writes it to the pipe, until it is told to stop, Erevos goes, or the phone
  // gives no more. A way that gives only silence is changed for the next one.
  private inner class Capture(private var source: Source, private val pipe: ParcelFileDescriptor) : Thread("erevos-tape") {
    @Volatile private var on = true

    fun end() {
      on = false
      // Each read is 20 ms long, so this is at once; a phone that hangs is not waited for.
      if (currentThread() !== this) join(500)
    }

    override fun run() {
      Process.setThreadPriority(Process.THREAD_PRIORITY_AUDIO)
      val sound = ShortArray(FRAMES * 2)
      val bytes = ByteArray(sound.size * 2)
      var quiet = 0
      var left = false
      var right = false
      var pairTried = false
      try {
        FileOutputStream(pipe.fileDescriptor).use { out ->
          while (on) {
            if (!source.read(sound)) {
              if (!on) break
              source = next(source) ?: break
              quiet = 0
              continue
            }
            for (i in sound.indices) {
              val sample = sound[i].toInt()
              if (abs(sample) > SILENCE) if (i and 1 == 0) left = true else right = true
              bytes[2 * i] = sample.toByte()
              bytes[2 * i + 1] = (sample shr 8).toByte()
            }
            out.write(bytes)
            if (left && right) continue
            quiet++
            if (!left && !right && quiet >= NOTHING_FOR) {
              source = next(source) ?: break
              quiet = 0
            } else if (left != right && !pairTried && source.kind == Source.BOTH && quiet >= ONE_SIDE_FOR) {
              // Only one side so far: each asked for by itself, once.
              pairTried = true
              source.close()
              source = open(Source.PAIR) ?: open(Source.BOTH) ?: break
            }
          }
        }
      } catch (_: IOException) {
        // Erevos closed its end, or is gone.
      } finally {
        source.close()
        runCatching { pipe.close() }
      }
    }

    private fun next(from: Source): Source? {
      from.close()
      return (1..Source.COUNT).firstNotNullOfOrNull { open((from.kind + it) % Source.COUNT) }
    }
  }

  // The word on the line: played into what we send (Android's call redirection, the shell's only).
  // Should the phone not take it so, it would sound here instead, so it starts with no volume and
  // goes on only once it is known to go to the line. True when it was played to its end.
  private fun say(sound: ByteArray, rate: Int): Boolean {
    val attributes = AudioAttributes.Builder().setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).also {
      AudioAttributes.Builder::class.java.getMethod("setSystemUsage", Int::class.javaPrimitiveType).invoke(it, USAGE_CALL_ASSISTANT)
    }.build()
    val builder = AudioTrack.Builder()
      .setAudioAttributes(attributes)
      .setAudioFormat(AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(rate).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
      .setBufferSizeInBytes(maxOf(rate / 2, AudioTrack.getMinBufferSize(rate, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT)))
    AudioTrack.Builder::class.java.getMethod("setCallRedirectionMode", Int::class.javaPrimitiveType).invoke(builder, CALL_REDIRECT_PSTN)
    // From Android 14; before it the track takes the process's own name, which is the shell's.
    runCatching { AudioTrack.Builder::class.java.getMethod("setContext", Context::class.java).invoke(builder, shell) }
    val track = builder.build()
    try {
      track.setVolume(0f)
      track.play()
      val still = ByteArray(rate / 50 * 2)
      var onLine = false
      for (i in 0 until 50) {
        if (track.write(still, 0, still.size) < 0) return false
        val to = track.routedDevice?.type ?: continue
        if (to != AudioDeviceInfo.TYPE_TELEPHONY) return false
        onLine = true
        break
      }
      if (!onLine) return false
      track.setVolume(1f)
      val from = track.playbackHeadPosition
      var at = 0
      while (at < sound.size) {
        val wrote = track.write(sound, at, minOf(sound.size - at, rate / 5))
        if (wrote <= 0) return false
        at += wrote
      }
      // `stop` lets what was written play out.
      track.stop()
      val until = android.os.SystemClock.elapsedRealtime() + 1_500
      while (track.playbackHeadPosition - from in 0 until sound.size / 2 && android.os.SystemClock.elapsedRealtime() < until) Thread.sleep(20)
      return true
    } finally {
      runCatching { track.release() }
    }
  }

  /** This process as Android knows it: the shell, by its own package. A sound asked for by another name is refused. */
  private class ShellContext(base: Context) : ContextWrapper(base) {
    override fun getPackageName() = SHELL
    override fun getOpPackageName() = SHELL
    override fun getAttributionTag(): String? = null
    override fun getAttributionSource(): AttributionSource = AttributionSource.Builder(Process.SHELL_UID).setPackageName(SHELL).build()
    override fun getApplicationContext(): Context = this
  }

  companion object {
    private const val TAG = "ErevosTape"
    const val NAME = "expo.modules.erevosphone.TapeHelper"
    const val START = FIRST_CALL_TRANSACTION
    const val STOP = FIRST_CALL_TRANSACTION + 1
    const val SAY = FIRST_CALL_TRANSACTION + 2
    // What Shizuku calls to end a service of its own (Shizuku-API, "destroy").
    private const val DESTROY = 16_777_115

    /** How the sound goes: samples a second, and how many in each 20 ms. */
    const val RATE = 48_000
    const val FRAMES = RATE / 50
    // A sample no louder than this is silence: a line with somebody on it is never so still for long.
    const val SILENCE = 8
    // How long one way may give nothing at all, or only one side, before another is tried: 6 and 20 seconds.
    private const val NOTHING_FOR = 6 * 50
    private const val ONE_SIDE_FOR = 20 * 50

    private const val SHELL = "com.android.shell"
    // AudioAttributes.USAGE_CALL_ASSISTANT and AudioManager.CALL_REDIRECT_PSTN, which Android keeps from apps.
    private const val USAGE_CALL_ASSISTANT = 17
    private const val CALL_REDIRECT_PSTN = 1
  }
}
