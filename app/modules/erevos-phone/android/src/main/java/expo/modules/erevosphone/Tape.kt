// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosphone

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.content.pm.PackageManager
import android.media.MediaCodec
import android.media.MediaFormat
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.Parcel
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import android.telecom.Call
import android.telephony.TelephonyManager
import android.util.Log
import android.widget.Toast
import org.json.JSONObject
import rikka.shizuku.Shizuku
import java.io.File
import java.io.FileInputStream
import java.io.IOException
import java.lang.reflect.InvocationTargetException
import java.security.SecureRandom
import kotlin.math.abs

/**
 * Recording of the phone's calls (#301), off unless the owner turns it on (app/phone-settings.tsx).
 * Android keeps a call's sound from every app, the phone app too, so it needs Shizuku, an app of the
 * owner's that starts one small part of Erevos as the phone's shell (TapeHelper.kt): only when Record
 * is tapped on the call screen, and only until the recording ends.
 *
 * The other side is told on the line, by a voice, that the call is recorded (TapeWord.kt); when the
 * phone cannot, the screen says so, for the owner to tell them. The sound becomes Opus here, and goes
 * to the phone encrypted as it comes, for the space that opened last (TapeFile.kt), so it works with
 * Erevos locked, and nobody hears it again before that space's password is given.
 *
 * A recording is of one call: it ends with it, and also as another call is talked in or the calls
 * are put together, as those others agreed to nothing. Used on the main thread; the sound has a
 * thread of its own.
 */
internal object Tape {
  const val TAG = "ErevosTape"
  /** Shizuku's own app, and the one most keep now, which goes by the same name. */
  private const val SHIZUKU = "moe.shizuku.privileged.api"
  private const val ASK = 4246
  // The public key of a space: X25519 and ML-KEM-768 (crates/erevos-core relay_seal.rs).
  private const val PUBLIC = 1216
  // What is sealed for a space says what it is (lock/phone-tapes.ts MARK).
  private val MARK = "erevos phone tape v1".toByteArray().copyOf(24)
  private const val STARTS_WITHIN = 15_000L
  // A file holds half an hour: should one be lost, the rest are not.
  private const val PIECE_MS = 30 * 60_000L
  // Left free on the phone, always.
  private const val ROOM = 100L * 1024 * 1024
  private const val NOTE_MS = 8_000L

  private val main = Handler(Looper.getMainLooper())

  /** Tells the JS side (ErevosPhoneModule) that Shizuku, or the recordings kept, changed. */
  @Volatile var onChange: (() -> Unit)? = null

  // ---- Whether it is on, and for whom ----

  private fun prefs(context: Context) = Replies.prefs(context)

  /** From Android 12: before it the shell could not be let record a call by its own name. */
  fun supported() = Build.VERSION.SDK_INT >= 31 && seals != null

  fun isOn(context: Context) = supported() && prefs(context).getBoolean("tape", false) && prefs(context).contains("tape-key")

  fun setOn(context: Context, on: Boolean) {
    prefs(context).edit().putBoolean("tape", on).apply()
    main.post { if (!on) running?.stop(Why.OWNER) }
    Calls.changed()
  }

  fun wanted(context: Context) = prefs(context).getBoolean("tape", false)

  /** The space the recordings are for, by its public key; none with an empty one. */
  fun setKey(context: Context, key: ByteArray) {
    val edit = prefs(context).edit()
    if (key.size == PUBLIC) edit.putString("tape-key", key.joinToString("") { "%02x".format(it) }) else edit.remove("tape-key")
    edit.apply()
    Calls.changed()
  }

  private fun key(context: Context): ByteArray? {
    val hex = prefs(context).getString("tape-key", null) ?: return null
    if (hex.length != PUBLIC * 2) return null
    return runCatching { ByteArray(PUBLIC) { hex.substring(2 * it, 2 * it + 2).toInt(16).toByte() } }.getOrNull()
  }

  // erevos-core's relaySeal, by name: its class loads the core with it (erevos-collection
  // TorHttpDataSource.kt does the same). Null in a build without the core.
  private val seals by lazy {
    runCatching {
      Class.forName("expo.modules.erevoscore.ErevosCoreNative").getMethod("relaySeal", ByteArray::class.java, ByteArray::class.java, ByteArray::class.java)
    }.getOrNull()
  }

  private fun seal(to: ByteArray, what: ByteArray): ByteArray = try {
    (seals ?: throw IOException("No core")).invoke(null, to, MARK, what) as ByteArray
  } catch (e: InvocationTargetException) {
    throw IOException("Not sealed", e.targetException)
  }

  // ---- Shizuku ----

  /** How Shizuku stands: "missing", "stopped" (as after every restart of the phone), "old", "ask" or "ready". */
  fun shizuku(context: Context): String {
    try {
      if (!Shizuku.pingBinder()) return if (shizukuApp(context) == null) "missing" else "stopped"
      if (Shizuku.isPreV11() || Shizuku.getVersion() < 13) return "old"
      return if (Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED) "ready" else "ask"
    } catch (_: Exception) {
      // It went between two questions.
      return "stopped"
    }
  }

  private fun shizukuApp(context: Context): Intent? = context.packageManager.getLaunchIntentForPackage(SHIZUKU)

  fun openShizuku(context: Context): Boolean {
    val open = shizukuApp(context) ?: return false
    return runCatching { context.startActivity(open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.isSuccess
  }

  private val asked = Shizuku.OnRequestPermissionResultListener { _, _ -> onChange?.invoke() }
  private val came = Shizuku.OnBinderReceivedListener { onChange?.invoke() }
  private val went = Shizuku.OnBinderDeadListener { onChange?.invoke() }
  private var watching = false

  /** Shizuku's own question, whether Erevos may use it. Its answer comes with onChange. */
  fun askShizuku(): Boolean = try {
    // Said no for good: only Shizuku's own list of apps changes that.
    if (Shizuku.shouldShowRequestPermissionRationale()) false else {
      Shizuku.requestPermission(ASK)
      true
    }
  } catch (_: Exception) {
    false
  }

  fun watch(on: Boolean) {
    if (on == watching) return
    watching = on
    if (on) {
      Shizuku.addRequestPermissionResultListener(asked)
      Shizuku.addBinderReceivedListener(came)
      Shizuku.addBinderDeadListener(went)
    } else {
      Shizuku.removeRequestPermissionResultListener(asked)
      Shizuku.removeBinderReceivedListener(came)
      Shizuku.removeBinderDeadListener(went)
    }
  }

  // ---- The recordings kept ----

  fun names(context: Context): List<String> = TapeFile.names(context.filesDir, running != null)

  fun file(context: Context, name: String): File? = if (TapeFile.NAME.matches(name)) File(context.filesDir, name) else null

  // ---- One recording ----

  enum class Why { CALL, OWNER, OTHER, SHIZUKU, ROOM, FAILED }

  @Volatile private var running: Recording? = null
  private var note = ""
  private var noteUntil = 0L

  /** The call being recorded, or about to be. */
  val call: Call? get() = running?.call

  /** Since when it is recorded (SystemClock.elapsedRealtime), 0 while it is not yet. */
  val since: Long get() = running?.since ?: 0

  /** What the call screen says of the recording for a few seconds, or "". */
  fun says(): String = if (SystemClock.elapsedRealtime() < noteUntil) note else ""

  private fun say(words: String) {
    note = words
    noteUntil = SystemClock.elapsedRealtime() + NOTE_MS
    Calls.changed()
  }

  /** Whether the call screen has Record for `call`: a call being talked in, with one other side, and never an emergency one. */
  fun offers(context: Context, call: Call): Boolean =
    isOn(context) && Calls.state(call) == Call.STATE_ACTIVE && alone(call) && !emergency(context, call)

  private fun alone(call: Call) = call.parent == null && call.children.isEmpty() && !call.details.hasProperty(Call.Details.PROPERTY_CONFERENCE)

  private var checked: Pair<Call, Boolean>? = null

  private fun emergency(context: Context, call: Call): Boolean {
    checked?.let { if (it.first === call) return it.second }
    val number = Callers.number(call)
    val is112 = runCatching { context.getSystemService(TelephonyManager::class.java)?.isEmergencyNumber(number) == true }.getOrDefault(false)
    checked = call to is112
    return is112
  }

  fun start(context: Context, call: Call) {
    if (running != null || !offers(context, call)) return
    val key = key(context) ?: return
    running = Recording(context.applicationContext, call, key).also { it.begin() }
    Calls.changed()
  }

  fun stop() {
    running?.stop(Why.OWNER)
  }

  /** A call came, went or changed (Calls.changed): whether the recording still is of one call. */
  fun look() {
    checked?.let { if (Calls.all.none { one -> one === it.first }) checked = null }
    val it = running ?: return
    val state = Calls.state(it.call)
    when {
      Calls.all.none { one -> one === it.call } || state == Call.STATE_DISCONNECTED || state == Call.STATE_DISCONNECTING -> it.stop(Why.CALL)
      !alone(it.call) || Calls.live().any { other -> other !== it.call && Calls.state(other) == Call.STATE_ACTIVE } -> it.stop(Why.OTHER)
    }
  }

  private fun finished(it: Recording, context: Context, kept: Boolean, why: Why) {
    if (running === it) running = null
    fun words(en: String, el: String) = Words.say(context, en, el)
    val how = when (why) {
      Why.CALL, Why.OWNER -> ""
      Why.OTHER -> words("The recording stopped: another call began.", "Η ηχογράφηση σταμάτησε: άρχισε άλλη κλήση.")
      Why.SHIZUKU -> words("The recording stopped: Shizuku closed.", "Η ηχογράφηση σταμάτησε: έκλεισε το Shizuku.")
      Why.ROOM -> words("The recording stopped: the phone is almost full.", "Η ηχογράφηση σταμάτησε: το κινητό είναι σχεδόν γεμάτο.")
      Why.FAILED -> words("This phone did not let the call be recorded.", "Το κινητό δεν άφησε να γραφτεί η κλήση.")
    }
    val where = if (kept) words("It is in the Phone, under Recordings.", "Είναι στο Τηλέφωνο, στις Ηχογραφήσεις.") else ""
    val all = listOf(how.ifEmpty { if (kept) words("The call was recorded.", "Η κλήση ηχογραφήθηκε.") else "" }, where).filter { one -> one.isNotEmpty() }.joinToString(" ")
    if (all.isNotEmpty()) {
      say(all)
      // The call screen is gone with the call, or is not in front.
      if (why != Why.OWNER) runCatching { Toast.makeText(context, all, Toast.LENGTH_LONG).show() }
    }
    Calls.changed()
    onChange?.invoke()
  }

  private class Recording(private val context: Context, val call: Call, private val key: ByteArray) {
    var since = 0L
      private set
    private val at = System.currentTimeMillis()
    private val number = Callers.number(call)
    private val out = if (Build.VERSION.SDK_INT >= 29) call.details.callDirection == Call.Details.DIRECTION_OUTGOING else false
    // Why it is told to stop; what stops by itself has none.
    @Volatile private var why: Why? = null
    private var over = false
    private var bound = false
    @Volatile private var helper: IBinder? = null

    private val args = Shizuku.UserServiceArgs(ComponentName(context.packageName, TapeHelper::class.java.name))
      .daemon(false)
      .processNameSuffix("tape")
      .tag("tape")
      .version(VERSION)

    private val connection = object : ServiceConnection {
      override fun onServiceConnected(name: ComponentName, binder: IBinder?) {
        if (over || helper != null) return
        if (why != null || binder == null) return finish(false, why ?: Why.FAILED)
        helper = binder
        Thread({ record(binder) }, "erevos-tape").start()
      }

      override fun onServiceDisconnected(name: ComponentName) {
        // While it records, the pipe ends with it, and what came is kept.
        if (!over && helper == null) finish(false, Why.SHIZUKU)
      }
    }

    fun begin() {
      try {
        Shizuku.bindUserService(args, connection)
        bound = true
      } catch (e: Exception) {
        Log.i(TAG, "Shizuku: ${e.javaClass.simpleName}")
        main.post { finish(false, Why.SHIZUKU) }
        return
      }
      main.postDelayed({
        if (over || since != 0L) return@postDelayed
        if (helper == null) finish(false, Why.FAILED) else end(Why.FAILED)
      }, STARTS_WITHIN)
    }

    fun stop(reason: Why) {
      if (over || why != null) return
      why = reason
      val binder = helper ?: return finish(false, reason)
      // The sound ends, and the thread that writes it finishes the file.
      Thread { runCatching { ask(binder, TapeHelper.STOP) {} } }.start()
      // A helper that does not answer is ended by Shizuku, and its pipe with it.
      main.postDelayed({ if (!over) end(reason) }, 3_000)
    }

    private fun end(reason: Why) {
      why = why ?: reason
      runCatching { Shizuku.unbindUserService(args, connection, true) }
    }

    private fun finish(kept: Boolean, reason: Why) {
      if (over) return
      over = true
      helper = null
      if (bound) runCatching { Shizuku.unbindUserService(args, connection, true) }
      finished(this, context, kept, reason)
    }

    // On a thread of its own, from the first sound to the file's end.
    private fun record(binder: IBinder) {
      var kept = false
      var reason = Why.FAILED
      try {
        val pipe = ask(binder, TapeHelper.START) { if (it.readInt() == 1) ParcelFileDescriptor.CREATOR.createFromParcel(it) else null }
        if (pipe != null) {
          val maker = Maker()
          reason = try {
            pipe.use { maker.run(FileInputStream(it.fileDescriptor)) }
          } finally {
            kept = maker.kept
          }
        }
      } catch (e: Exception) {
        Log.i(TAG, "Recording: ${e.javaClass.simpleName}")
      }
      // Told to stop, that is why, whatever it ended with.
      val told = why
      main.post { finish(kept, told ?: reason) }
    }

    private fun begun() {
      if (over) return
      since = SystemClock.elapsedRealtime()
      Calls.changed()
      tell()
    }

    // The other side hears that it is recorded; should they not, the owner is told to say it.
    private fun tell() {
      TapeWord.get(context) { word ->
        val binder = helper
        if (over || why != null || binder == null) return@get
        Thread {
          val said = word != null && runCatching {
            ask(binder, TapeHelper.SAY, { it.writeInt(word.rate); it.writeByteArray(word.bytes) }) { it.readInt() == 1 }
          }.getOrDefault(false)
          main.post {
            if (over || why != null) return@post
            say(
              if (said) Words.say(context, "They heard that the call is recorded.", "Άκουσε ότι η κλήση ηχογραφείται.")
              else Words.say(context, "The voice could not be put on the line. Tell them yourself that the call is recorded.", "Η φωνή δεν μπήκε στη γραμμή. Πες εσύ ότι η κλήση ηχογραφείται."),
            )
          }
        }.start()
      }
    }

    private fun <T> ask(binder: IBinder, code: Int, give: (Parcel) -> Unit = {}, take: (Parcel) -> T): T {
      val data = Parcel.obtain()
      val reply = Parcel.obtain()
      try {
        data.writeInterfaceToken(TapeHelper.NAME)
        give(data)
        if (!binder.transact(code, data, reply, 0)) throw IOException("Not understood")
        reply.readException()
        return take(reply)
      } finally {
        data.recycle()
        reply.recycle()
      }
    }

    // The sound from the pipe made Opus, in files of half an hour.
    private inner class Maker {
      /** Whether anything of the call is kept. */
      var kept = false
        private set
      private var file: TapeFile.Writer? = null
      private var ogg: TapeOgg? = null
      private var part = 0
      private var skip = 312
      // The sides with a sound in this file: 1 ours, 2 theirs.
      private var heard = 0
      private val info = MediaCodec.BufferInfo()

      fun run(input: FileInputStream): Why {
        val codec = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_OPUS)
        try {
          val format = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_OPUS, TapeHelper.RATE, 2)
          format.setInteger(MediaFormat.KEY_BIT_RATE, 32_000)
          format.setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, BYTES)
          codec.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
          codec.start()
          val sound = ByteArray(BYTES)
          var frames = 0L
          while (true) {
            if (!fill(input, sound)) break
            if (frames == 0L) main.post { begun() }
            listen(sound)
            give(codec, sound, BYTES, frames * 20_000, 0)
            take(codec, false)
            frames++
            if (frames % (30 * 50) == 0L && context.filesDir.usableSpace < ROOM) {
              finishFile(codec, frames, Why.ROOM)
              return Why.ROOM
            }
            if ((ogg?.ms ?: 0) >= PIECE_MS) close("more")
          }
          finishFile(codec, frames, why ?: Why.SHIZUKU)
          // No word to stop, and no more sound: the helper is gone, or the phone gave nothing.
          return if (frames == 0L) Why.FAILED else Why.SHIZUKU
        } finally {
          // A fault on the way: what was written is a recording cut short, and is kept (TapeFile.names).
          file?.close()
          runCatching { codec.stop() }
          codec.release()
        }
      }

      private fun fill(input: FileInputStream, into: ByteArray): Boolean {
        var at = 0
        while (at < into.size) {
          val got = input.read(into, at, into.size - at)
          if (got < 0) return false
          at += got
        }
        return true
      }

      private fun listen(sound: ByteArray) {
        if (heard == 3) return
        for (i in 0 until sound.size / 2) {
          val sample = (sound[2 * i].toInt() and 0xff) or (sound[2 * i + 1].toInt() shl 8)
          if (abs(sample) > TapeHelper.SILENCE) heard = heard or (if (i and 1 == 0) 1 else 2)
        }
      }

      private fun give(codec: MediaCodec, sound: ByteArray, size: Int, at: Long, flags: Int) {
        while (true) {
          val slot = codec.dequeueInputBuffer(20_000)
          if (slot >= 0) {
            codec.getInputBuffer(slot)?.apply { clear(); put(sound, 0, size) }
            codec.queueInputBuffer(slot, 0, size, at, flags)
            return
          }
          take(codec, false)
        }
      }

      // What the encoder has ready; `all`, up to its end.
      private fun take(codec: MediaCodec, all: Boolean) {
        val until = SystemClock.elapsedRealtime() + 2_000
        while (true) {
          val slot = codec.dequeueOutputBuffer(info, if (all) 20_000 else 0)
          if (slot == MediaCodec.INFO_TRY_AGAIN_LATER) {
            if (!all || SystemClock.elapsedRealtime() > until) return
            continue
          }
          if (slot < 0) continue
          val packet = ByteArray(info.size)
          codec.getOutputBuffer(slot)?.apply { position(info.offset); get(packet) }
          codec.releaseOutputBuffer(slot, false)
          if (info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG != 0) readHead(packet)
          else if (packet.isNotEmpty()) keep(packet)
          if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) return
        }
      }

      // The encoder's head, which Android puts in a wrapping of its own: only how much to skip is read.
      private fun readHead(config: ByteArray) {
        val at = String(config, Charsets.ISO_8859_1).indexOf("OpusHead")
        if (at >= 0 && at + 12 <= config.size) skip = (config[at + 10].toInt() and 0xff) or ((config[at + 11].toInt() and 0xff) shl 8)
      }

      private fun keep(packet: ByteArray) {
        val to = ogg ?: open()
        to.add(packet)
      }

      private fun open(): TapeOgg {
        part++
        val note = JSONObject().put("at", at).put("number", number).put("out", out).put("part", part)
        val made = TapeFile.Writer(context.filesDir) { secret ->
          val plain = note.put("key", secret.joinToString("") { "%02x".format(it) }).toString().toByteArray()
          try { seal(key, plain) } finally { plain.fill(0) }
        }
        file = made
        kept = true
        // Only the first file begins with the encoder's own start.
        return TapeOgg(SecureRandom().nextInt(), if (part == 1) skip else 0, made::sound).also { ogg = it }
      }

      private fun finishFile(codec: MediaCodec, frames: Long, reason: Why) {
        if (frames > 0) {
          give(codec, ByteArray(0), 0, frames * 20_000, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
          take(codec, true)
        }
        close(reason.name.lowercase())
      }

      private fun close(how: String) {
        val sound = ogg ?: return
        sound.end()
        file?.end(JSONObject().put("ms", sound.ms).put("heard", heard).put("why", how).toString().toByteArray())
        file = null
        ogg = null
        heard = 0
      }
    }
  }

  // 20 ms of two channels, 16 bits each.
  private const val BYTES = TapeHelper.FRAMES * 4
  // The helper's own number: changed with it, or Shizuku would go on with the one from before.
  private const val VERSION = 1
}
