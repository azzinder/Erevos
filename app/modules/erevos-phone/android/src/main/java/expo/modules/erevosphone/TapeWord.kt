// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosphone

import android.content.Context
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.Locale

/**
 * "This call is being recorded", as sound, for the other side to hear (TapeHelper SAY): made by a
 * voice of the phone's own that needs no network, in the app's language or else in English. Made
 * once and kept in the cache: the same words each time, which say nothing of anyone.
 */
internal object TapeWord {
  class Sound(val rate: Int, val bytes: ByteArray)

  private val main = Handler(Looper.getMainLooper())
  private const val WAIT_MS = 6_000L
  // As long as it may be to go to the helper in one piece.
  private const val MOST = 700 * 1024

  /** The words as sound, on the main thread, or null when no voice of the phone says them. */
  fun get(context: Context, then: (Sound?) -> Unit) {
    val lang = Words.lang(context)
    say(context, lang, Words.say(context, "This call is being recorded.", "Η κλήση ηχογραφείται.")) { sound ->
      if (sound != null || lang == "en") then(sound) else say(context, "en", "This call is being recorded.", then)
    }
  }

  private fun say(context: Context, lang: String, words: String, then: (Sound?) -> Unit) {
    val file = File(context.cacheDir, "erevos-tape-word-$lang.wav")
    read(file)?.let { return then(it) }
    // Under its own name only once it is whole.
    val made = File(context.cacheDir, "${file.name}.new")
    var engine: TextToSpeech? = null
    var over = false
    fun done(ok: Boolean) {
      if (over) return
      over = true
      runCatching { engine?.shutdown() }
      val sound = if (ok) read(made) else null
      if (sound == null || !made.renameTo(file)) made.delete()
      then(sound)
    }
    main.postDelayed({ done(false) }, WAIT_MS)
    engine = TextToSpeech(context.applicationContext) { status ->
      // May answer from inside the constructor: looked at after it.
      main.post {
        val now = engine
        if (over || now == null) return@post
        if (status != TextToSpeech.SUCCESS) return@post done(false)
        // Serbo-Croatian's voices go by other names.
        val wanted = if (lang == "sh") listOf("sr", "hr", "bs") else listOf(lang)
        val voice = runCatching {
          now.voices.orEmpty()
            .filter { Locale.forLanguageTag(it.locale.language).language in wanted && !it.isNetworkConnectionRequired && TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features.orEmpty() }
            .maxByOrNull { it.quality }
        }.getOrNull() ?: return@post done(false)
        if (now.setVoice(voice) != TextToSpeech.SUCCESS) return@post done(false)
        now.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
          override fun onStart(id: String?) = Unit
          override fun onDone(id: String?) { main.post { done(true) } }
          @Deprecated("Deprecated in Java")
          override fun onError(id: String?) { main.post { done(false) } }
        })
        if (now.synthesizeToFile(words, Bundle(), made, "word") != TextToSpeech.SUCCESS) done(false)
      }
    }
  }

  private fun read(file: File): Sound? = runCatching { if (file.length() in 45..MOST.toLong()) wav(file.readBytes()) else null }.getOrNull()

  /** The sound of a WAV file, 16-bit and of one channel; null when it is anything else. */
  fun wav(bytes: ByteArray): Sound? {
    val b = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN)
    fun name(at: Int) = String(bytes, at, 4, Charsets.ISO_8859_1)
    if (bytes.size < 44 || name(0) != "RIFF" || name(8) != "WAVE") return null
    var rate = 0
    var at = 12
    while (at + 8 <= bytes.size) {
      // A size of more than there is: one never filled in, so up to the end.
      val size = b.getInt(at + 4).let { if (it < 0 || it > bytes.size - at - 8) bytes.size - at - 8 else it }
      when (name(at)) {
        "fmt " -> {
          if (size < 16 || b.getShort(at + 8).toInt() != 1 || b.getShort(at + 10).toInt() != 1 || b.getShort(at + 22).toInt() != 16) return null
          rate = b.getInt(at + 12)
        }
        "data" -> return if (rate in 8_000..48_000 && size >= 2) Sound(rate, bytes.copyOfRange(at + 8, at + 8 + size / 2 * 2)) else null
      }
      at += 8 + size + (size and 1)
    }
    return null
  }
}
