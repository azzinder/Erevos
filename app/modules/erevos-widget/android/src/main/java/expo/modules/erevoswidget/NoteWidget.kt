// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoswidget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews

/**
 * The quick note widget: one line on the home screen, as a field to write in. Tapped, it opens
 * Erevos with an empty note for Chat with myself (erevos://myself?write=1, app/myself.tsx), behind
 * the password like any link. Nothing is written on the home screen itself, and nothing of the
 * notes shows here, nor how many there are. In the colours and icon set of Appearance → Widget
 * (WidgetLook.kt), always as a capsule.
 */
class NoteWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    draw(context, manager, ids)
  }

  // Resized on the home screen: its ground is drawn again for the new size, not stretched.
  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
    draw(context, manager, intArrayOf(id))
  }

  companion object {
    private const val LINK = "erevos://myself?write=1"
    /** Its own request code, apart from the other widget's buttons (1 to 5). */
    private const val CODE = 11
    /** Whose colour its pencil takes in a palette: Messages'. */
    private const val PLACE = 2

    /** Draws every quick note widget again, if there is any: the look or the language changed. */
    fun refreshAll(context: Context) {
      val manager = AppWidgetManager.getInstance(context) ?: return
      val ids = manager.getAppWidgetIds(ComponentName(context, NoteWidget::class.java))
      if (ids.isNotEmpty()) draw(context, manager, ids)
    }

    private fun draw(context: Context, manager: AppWidgetManager, ids: IntArray) {
      val look = WidgetLook.read(context).let { WidgetLook(it.shape, it.palette, it.colour, "dock") }
      val ground = look.ground(context)
      val density = context.resources.displayMetrics.density
      val side = (44 * density).toInt()
      val icon = runCatching { look.iconPicture(context, PLACE, R.drawable.erevos_widget_note, R.drawable.erevos_widget_note_line, side, density, ground.icon) }.getOrNull()
      val words = words(context)
      for (id in ids) {
        val views = RemoteViews(context.packageName, R.layout.erevos_note_widget)
        groundOf(context, manager, id, look, views)
        if (icon != null) views.setImageViewBitmap(R.id.erevos_note_icon, icon)
        views.setTextViewText(R.id.erevos_note_words, words)
        views.setTextColor(R.id.erevos_note_words, ground.ink)
        views.setContentDescription(R.id.erevos_note, words)
        views.setOnClickPendingIntent(R.id.erevos_note, ErevosWidget.opening(context, LINK, CODE))
        manager.updateAppWidget(id, views)
      }
    }

    private fun groundOf(context: Context, manager: AppWidgetManager, id: Int, look: WidgetLook, views: RemoteViews) {
      val options: Bundle? = runCatching { manager.getAppWidgetOptions(id) }.getOrNull()
      val wDp = options?.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH)?.takeIf { it > 0 } ?: 250
      val hDp = options?.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT)?.takeIf { it > 0 } ?: 56
      val scale = minOf(context.resources.displayMetrics.density, 2f)
      val picture = runCatching { look.groundPicture(context, (wDp * scale).toInt(), (hDp * scale).toInt(), scale) }.getOrNull()
      if (picture == null) {
        views.setViewVisibility(R.id.erevos_note_ground, View.GONE)
      } else {
        views.setViewVisibility(R.id.erevos_note_ground, View.VISIBLE)
        views.setImageViewBitmap(R.id.erevos_note_ground, picture)
      }
    }

    /** What the line says, in Erevos's language (the call module keeps it, erevos-call Notices.kt). */
    private fun words(context: Context): String =
      when (context.getSharedPreferences("erevos-lang", Context.MODE_PRIVATE).getString("lang", null)) {
        "el" -> "Γράψε μια σημείωση…"
        "de" -> "Notiz schreiben…"
        "es" -> "Escribe una nota…"
        "fr" -> "Écris une note…"
        "it" -> "Scrivi una nota…"
        "pt" -> "Escreva uma nota…"
        "sh" -> "Napiši bilješku…"
        else -> "Write a note…"
      }
  }
}
