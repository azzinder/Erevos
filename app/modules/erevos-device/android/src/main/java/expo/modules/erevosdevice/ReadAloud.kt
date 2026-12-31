// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale

// A message read aloud (lib/read-aloud.ts), with the phone's own voice: the text goes to the app the
// owner chose in Android's Text-to-speech settings, so only a voice that says it needs no network,
// and is on the phone already, is ever used. With none for the language, nothing is read: the words
// never go to a server for it.
//
// The engine is opened for one reading and let go once it ends, is stopped, or fails.
internal object ReadAloud {
  private val main = Handler(Looper.getMainLooper())
  private var engine: TextToSpeech? = null
  // Which reading runs: an answer to one before it changes nothing.
  private var turn = 0

  /**
   * Reads `text` in `language` (two letters). `told`: "reading" as it begins, "done" once it ends,
   * "voice" when no voice on the phone speaks it, "failed" when the phone could not.
   */
  fun read(context: Context, text: String, language: String, told: (String) -> Unit) {
    main.post {
      stopNow()
      val mine = ++turn
      val say = { what: String -> main.post { if (mine == turn) { told(what); if (what != "reading") stopNow() } }; Unit }
      engine = TextToSpeech(context.applicationContext) { status ->
        // Answered on the main thread, also at once from inside the constructor: looked at after it.
        main.post {
          val now = engine
          if (mine != turn || now == null) return@post
          if (status != TextToSpeech.SUCCESS) return@post say("failed")
          val wanted = Locale.forLanguageTag(language).language
          val voice = runCatching {
            now.voices.orEmpty()
              .filter { it.locale.language == wanted && !it.isNetworkConnectionRequired && TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features.orEmpty() }
              .sortedWith(compareByDescending<android.speech.tts.Voice> { it.locale.country == Locale.getDefault().country }.thenByDescending { it.quality })
              .firstOrNull()
          }.getOrNull() ?: return@post say("voice")
          if (now.setVoice(voice) != TextToSpeech.SUCCESS) return@post say("voice")
          now.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(id: String?) = say("reading")
            override fun onDone(id: String?) { if (id == "last") say("done") }
            @Deprecated("Deprecated in Java")
            override fun onError(id: String?) = say("failed")
            override fun onError(id: String?, code: Int) = say("failed")
          })
          val parts = parts(text)
          parts.forEachIndexed { i, part ->
            val went = now.speak(part, if (i == 0) TextToSpeech.QUEUE_FLUSH else TextToSpeech.QUEUE_ADD, null, if (i == parts.lastIndex) "last" else "part")
            if (went != TextToSpeech.SUCCESS) return@post say("failed")
          }
        }
      }
    }
  }

  fun stop() {
    main.post {
      turn++
      stopNow()
    }
  }

  private fun stopNow() {
    val was = engine
    engine = null
    runCatching { was?.stop() }
    runCatching { was?.shutdown() }
  }

  // An engine takes only so much at a time: cut at a space, before that.
  private fun parts(text: String): List<String> {
    val most = minOf(TextToSpeech.getMaxSpeechInputLength(), 3500)
    val out = ArrayList<String>()
    var left = text
    while (left.length > most) {
      val at = left.lastIndexOf(' ', most).takeIf { it > most / 2 } ?: most
      out.add(left.substring(0, at))
      left = left.substring(at).trimStart()
    }
    if (left.isNotEmpty()) out.add(left)
    return out
  }
}
