// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoswidget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Shader
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject

/**
 * The list widget (#314): one note of Chat with myself on the home screen, only the one its owner
 * put there from its menu in Erevos, after being told that whoever sees the screen reads it
 * (lib/note-widget.ts). Its boxes are ticked there without opening Erevos; its title opens it, behind
 * the password like any link. With none put there, it says how.
 *
 * What it shows is a copy the app gives it, as JSON (lib/note-widget.ts ListFace), kept in the
 * `erevos-list-widget` preferences, not encrypted: that is what its owner is told. Nothing there
 * tells which space the note is of. A box ticked is kept there too (`ticks`) until the space is open
 * and the app puts it in the note. Once no such widget is on the home screen, the copy goes.
 */
class NoteListWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    draw(context, manager, ids)
  }

  // Resized on the home screen: as many lines as fit now.
  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
    draw(context, manager, intArrayOf(id))
  }

  // The last one taken off the home screen.
  override fun onDisabled(context: Context) {
    clear(context)
  }

  companion object {
    private const val PREFS = "erevos-list-widget"
    private const val NOTE = "note"
    private const val TICKS = "ticks"
    private const val COUNT = "count"
    private const val AT = "at"
    /** The most ticks kept until the app hears of them: the oldest go first. */
    private const val MOST_TICKS = 300
    /** Its request code, apart from the other widgets' (1 to 5, 11). */
    private const val CODE = 21
    /** The heights it counts with, in dp: its edges and title, a line, a line of words. */
    private const val HEAD = 58
    private const val ROW = 38
    private const val LINE = 22

    /** Tells the app, while it runs, that a box was ticked (ErevosWidgetModule). */
    @Volatile var tell: (() -> Unit)? = null

    private fun prefs(context: Context): SharedPreferences = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    private fun note(context: Context): JSONObject? =
      prefs(context).getString(NOTE, null)?.let { runCatching { JSONObject(it) }.getOrNull() }?.takeIf { it.optString("id").isNotEmpty() }

    private fun ticks(context: Context): JSONArray =
      prefs(context).getString(TICKS, null)?.let { runCatching { JSONArray(it) }.getOrNull() } ?: JSONArray()

    private fun ids(context: Context): IntArray =
      AppWidgetManager.getInstance(context)?.getAppWidgetIds(ComponentName(context, NoteListWidget::class.java)) ?: IntArray(0)

    /** Draws it again, if it is there: the language changed, or Erevos goes to the background. */
    fun refreshAll(context: Context) {
      val manager = AppWidgetManager.getInstance(context) ?: return
      val ids = ids(context)
      if (ids.isNotEmpty()) draw(context, manager, ids)
    }

    fun state(context: Context): String =
      JSONObject()
        .put("id", note(context)?.optString("id") ?: "")
        .put("placed", ids(context).isNotEmpty())
        .put("at", prefs(context).getLong(AT, 0))
        .put("ticks", ticks(context))
        .toString()

    /** Keeps the note to show, ticked as it was there where the app has not heard of it yet. */
    @Synchronized
    fun set(context: Context, json: String) {
      val note = runCatching { JSONObject(json) }.getOrNull() ?: return
      val rows = note.optJSONArray("rows") ?: JSONArray()
      val waiting = ticks(context)
      for (i in 0 until waiting.length()) {
        val tick = waiting.getJSONObject(i)
        if (tick.optString("id") != note.optString("id")) continue
        rowOf(rows, tick.optString("text"), tick.optInt("nth"))?.put("done", tick.optBoolean("done"))
      }
      prefs(context).edit().putString(NOTE, note.toString()).putLong(AT, System.currentTimeMillis()).commit()
      refreshAll(context)
    }

    /** The ticks of note `id` up to `n` are in the note now. */
    @Synchronized
    fun heard(context: Context, id: String, n: Int) {
      val waiting = ticks(context)
      val left = JSONArray()
      for (i in 0 until waiting.length()) {
        val tick = waiting.getJSONObject(i)
        if (tick.optString("id") != id || tick.optInt("n") > n) left.put(tick)
      }
      prefs(context).edit().putString(TICKS, left.toString()).commit()
    }

    /** The note goes from there; what was ticked waits for the app still. */
    @Synchronized
    fun clear(context: Context) {
      prefs(context).edit().remove(NOTE).remove(AT).commit()
      refreshAll(context)
    }

    fun add(context: Context, json: String): String {
      if (ids(context).isNotEmpty()) {
        set(context, json)
        return "shown"
      }
      val manager = AppWidgetManager.getInstance(context) ?: return "no"
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || !manager.isRequestPinAppWidgetSupported) return "no"
      set(context, json)
      val asked = runCatching { manager.requestPinAppWidget(ComponentName(context, NoteListWidget::class.java), null, null) }.getOrDefault(false)
      if (!asked) clear(context)
      return if (asked) "asked" else "no"
    }

    /** A box pressed: ticked, or no longer, if it still says what it said when it was drawn. */
    @Synchronized
    fun tick(context: Context, id: String, text: String, nth: Int) {
      val note = note(context) ?: return
      if (note.optString("id") != id) return
      val row = rowOf(note.optJSONArray("rows") ?: return, text, nth) ?: return
      val done = !row.optBoolean("done")
      row.put("done", done)
      val n = prefs(context).getInt(COUNT, 0) + 1
      val waiting = ticks(context)
      while (waiting.length() >= MOST_TICKS) waiting.remove(0)
      waiting.put(JSONObject().put("n", n).put("id", id).put("text", text).put("nth", nth).put("done", done))
      prefs(context).edit().putString(NOTE, note.toString()).putString(TICKS, waiting.toString()).putInt(COUNT, n).commit()
      refreshAll(context)
      tell?.invoke()
    }

    /** The `nth` of the boxes that say `text`. */
    private fun rowOf(rows: JSONArray, text: String, nth: Int): JSONObject? {
      var seen = 0
      for (i in 0 until rows.length()) {
        val row = rows.optJSONObject(i) ?: continue
        if (!row.has("done") || row.optString("text") != text) continue
        if (seen++ == nth) return row
      }
      return null
    }

    /**
     * Which lines show where `room` fit: all; or, too many, without the last of those ticked until
     * they fit; and what still does not fit is counted in a line of its own, which takes one's place.
     */
    internal fun shownOf(done: List<Boolean>, room: Int): Pair<List<Int>, Int> {
      val all = done.indices.toList()
      if (done.size <= room) return all to 0
      val most = maxOf(1, room - 1)
      val kept = all.toMutableList()
      for (i in all.reversed()) if (kept.size > most && done[i]) kept.remove(i)
      return kept.take(most) to done.size - minOf(most, kept.size)
    }

    private fun draw(context: Context, manager: AppWidgetManager, ids: IntArray) {
      val note = note(context)
      for (id in ids) manager.updateAppWidget(id, runCatching { if (note == null) none(context) else views(context, manager, id, note) }.getOrElse { none(context) })
    }

    private fun none(context: Context): RemoteViews {
      val views = RemoteViews(context.packageName, R.layout.erevos_list_widget)
      views.setTextViewText(R.id.erevos_list_words, how(context))
      views.setViewVisibility(R.id.erevos_list_words, View.VISIBLE)
      views.setOnClickPendingIntent(R.id.erevos_list, ErevosWidget.opening(context, "erevos://myself", CODE))
      return views
    }

    private fun views(context: Context, manager: AppWidgetManager, widget: Int, note: JSONObject): RemoteViews {
      val views = RemoteViews(context.packageName, R.layout.erevos_list_widget)
      val ink = colour(note, "ink", Color.WHITE)
      val soft = colour(note, "soft", Color.LTGRAY)
      val options = runCatching { manager.getAppWidgetOptions(widget) }.getOrNull()
      val wide = options?.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH)?.takeIf { it > 0 } ?: 250
      val tall = options?.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT)?.takeIf { it > 0 } ?: 180
      ground(context, note, wide, tall)?.let { views.setImageViewBitmap(R.id.erevos_list_ground, it) }

      val rows = note.optJSONArray("rows") ?: JSONArray()
      val list = (0 until rows.length()).mapNotNull { rows.optJSONObject(it) }
      val boxes = list.filter { it.has("done") }
      val title = note.optString("title")
      val letters = maxOf(1f, context.resources.configuration.fontScale)
      val head = if (title.isEmpty() && boxes.isEmpty()) 28 else HEAD
      views.setViewVisibility(R.id.erevos_list_head, if (head == HEAD) View.VISIBLE else View.GONE)
      views.setTextViewText(R.id.erevos_list_title, title)
      views.setTextColor(R.id.erevos_list_title, ink)
      if (boxes.isNotEmpty()) {
        val done = boxes.count { it.optBoolean("done") }
        views.setTextViewText(R.id.erevos_list_count, "$done / ${boxes.size}")
        views.setTextColor(R.id.erevos_list_count, ink)
      }
      views.setOnClickPendingIntent(R.id.erevos_list, ErevosWidget.opening(context, "erevos://myself?show=${note.optString("id")}", CODE))

      val words = note.optString("words")
      if (list.isEmpty() && words.isNotEmpty()) {
        views.setViewVisibility(R.id.erevos_list_words, View.VISIBLE)
        views.setTextViewText(R.id.erevos_list_words, words)
        views.setTextColor(R.id.erevos_list_words, ink)
        views.setInt(R.id.erevos_list_words, "setMaxLines", maxOf(1, ((tall - head) / (LINE * letters)).toInt()))
        return views
      }
      val (shown, more) = shownOf(list.map { it.optBoolean("done") }, maxOf(1, ((tall - head) / (ROW * maxOf(1f, letters * 0.8f))).toInt()))
      val seen = HashMap<String, Int>()
      val nths = list.map { row -> if (!row.has("done")) 0 else (seen[row.optString("text")] ?: 0).also { seen[row.optString("text")] = it + 1 } }
      for (i in shown) views.addView(R.id.erevos_list_rows, row(context, note, list[i], nths[i], i, ink, soft))
      if (more > 0) {
        val last = RemoteViews(context.packageName, R.layout.erevos_list_widget_row)
        last.setViewVisibility(R.id.erevos_list_box, View.GONE)
        last.setTextViewText(R.id.erevos_list_text, "+ $more")
        last.setTextColor(R.id.erevos_list_text, soft)
        views.addView(R.id.erevos_list_rows, last)
      }
      return views
    }

    private fun row(context: Context, note: JSONObject, row: JSONObject, nth: Int, i: Int, ink: Int, soft: Int): RemoteViews {
      val views = RemoteViews(context.packageName, R.layout.erevos_list_widget_row)
      val text = row.optString("text")
      views.setTextViewText(R.id.erevos_list_text, text)
      if (!row.has("done")) {
        views.setViewVisibility(R.id.erevos_list_box, View.GONE)
        views.setTextColor(R.id.erevos_list_text, ink)
        return views
      }
      val done = row.optBoolean("done")
      views.setImageViewResource(R.id.erevos_list_box, if (done) R.drawable.erevos_list_ticked else R.drawable.erevos_list_box)
      views.setInt(R.id.erevos_list_box, "setColorFilter", if (done) soft else ink)
      views.setTextColor(R.id.erevos_list_text, if (done) soft else ink)
      views.setInt(R.id.erevos_list_text, "setPaintFlags", Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG or (if (done) Paint.STRIKE_THRU_TEXT_FLAG else 0))
      views.setContentDescription(R.id.erevos_list_row, "$text, ${note.optString(if (done) "ticked" else "open")}")
      val press = Intent(context, NoteListTick::class.java)
        // Each box a press of its own: what an intent carries does not tell two apart, its address does.
        .setData(Uri.parse("erevos-tick:${note.optString("id")}/$i"))
        .putExtra("id", note.optString("id"))
        .putExtra("text", text)
        .putExtra("nth", nth)
      views.setOnClickPendingIntent(R.id.erevos_list_row, PendingIntent.getBroadcast(context, CODE, press, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
      return views
    }

    private fun colour(note: JSONObject, name: String, other: Int): Int = runCatching { Color.parseColor(note.optString(name)) }.getOrDefault(other)

    /** The card's ground, as a picture of the widget's size: a widget's views take no gradient of any colour. */
    private fun ground(context: Context, note: JSONObject, wide: Int, tall: Int): Bitmap? = runCatching {
      val scale = minOf(context.resources.displayMetrics.density, 2f)
      val w = (wide * scale).toInt().coerceIn(1, 1200)
      val h = (tall * scale).toInt().coerceIn(1, 1200)
      val picture = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
      val canvas = Canvas(picture)
      val round = 24 * scale
      val edge = 1.2f * scale
      val paint = Paint(Paint.ANTI_ALIAS_FLAG)
      paint.shader = LinearGradient(0f, 0f, w * 0.2f, h.toFloat(), colour(note, "top", Color.DKGRAY), colour(note, "foot", Color.DKGRAY), Shader.TileMode.CLAMP)
      canvas.drawRoundRect(0f, 0f, w.toFloat(), h.toFloat(), round, round, paint)
      paint.shader = null
      paint.style = Paint.Style.STROKE
      paint.strokeWidth = edge
      paint.color = colour(note, "edge", Color.GRAY)
      canvas.drawRoundRect(edge / 2, edge / 2, w - edge / 2, h - edge / 2, round, round, paint)
      picture
    }.getOrNull()

    /** What it says with no note there, in Erevos's language (the call module keeps it, erevos-call Notices.kt). */
    private fun how(context: Context): String =
      when (context.getSharedPreferences("erevos-lang", Context.MODE_PRIVATE).getString("lang", null)) {
        "el" -> "Κράτα πατημένη μια σημείωση στο Erevos και διάλεξε «Στην αρχική οθόνη»."
        "de" -> "Halte in Erevos eine Notiz gedrückt und wähle „Auf dem Home-Bildschirm“."
        "es" -> "Mantén pulsada una nota en Erevos y elige «En la pantalla de inicio»."
        "fr" -> "Dans Erevos, appuie longuement sur une note et choisis « Sur l’écran d’accueil »."
        "it" -> "In Erevos tieni premuta una nota e scegli «Nella schermata Home»."
        "pt" -> "No Erevos, mantenha uma nota pressionada e escolha “Na tela de início”."
        "sh" -> "U Erevosu zadržite prst na bilješci i izaberite „Na početnom ekranu“."
        else -> "Hold a note in Erevos and choose “On the home screen”."
      }
  }
}

/** A box pressed on the list widget. Not exported: only the widget's own presses reach it. */
class NoteListTick : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val id = intent.getStringExtra("id") ?: return
    val text = intent.getStringExtra("text") ?: return
    NoteListWidget.tick(context, id, text, intent.getIntExtra("nth", 0))
  }
}
