// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.provider.Settings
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
  // The app that had no voice for the last reading: its own screen of voices is the one opened (voices).
  @Volatile private var without: String? = null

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
          without = runCatching { now.defaultEngine }.getOrNull()?.takeIf { it.isNotEmpty() }
          // A phone with no app that speaks has no voice to offer: said so, as one can be put in.
          if (status != TextToSpeech.SUCCESS) return@post say(if (runCatching { now.engines.isEmpty() }.getOrDefault(false)) "voice" else "failed")
          val wanted = Locale.forLanguageTag(language)
          // None told at all is an app that did not answer, not a language without a voice.
          val all = runCatching { now.voices }.getOrNull() ?: return@post say("failed")
          val voice = runCatching {
            all
              .filter { speaks(it.locale, wanted) && !it.isNetworkConnectionRequired && TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features.orEmpty() }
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

  /**
   * Opens the screen where a voice is put on the phone: that of the app that reads, or else Android's
   * Text-to-speech output, or its settings. False when none opened. What is downloaded there is
   * between the owner and that app: no message's words go with it.
   */
  fun voices(context: Context): Boolean {
    val tries = listOfNotNull(
      without?.let { Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA).setPackage(it) },
      Intent("com.android.settings.TTS_SETTINGS"),
      Intent(Settings.ACTION_SETTINGS),
    )
    return tries.any { runCatching { context.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.isSuccess }
  }

  // Apps that speak name a language with two letters or three («el», «ell»), and the same one is meant.
  private fun speaks(voice: Locale?, wanted: Locale): Boolean = voice != null && threeLetters(voice) == threeLetters(wanted)

  private fun threeLetters(of: Locale): String =
    if (of.language.length == 3) of.language else runCatching { of.isO3Language }.getOrNull()?.takeIf { it.isNotEmpty() } ?: of.language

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
