// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoswidget

import android.Manifest
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.provider.CallLog
import android.provider.Telephony
import android.view.View
import android.widget.RemoteViews

/**
 * Erevos's widget on the home screen: Phone, SMS, Messages, Contacts and Camera, in the order the owner
 * chose (Appearance → Widget), each opening Erevos at that screen, behind its password like any link;
 * drawn in the icon set, colour and layout the owner chose there too (#153, WidgetLook.kt). Over the first three, how many are new: missed calls
 * (Android's call history), unread SMS and MMS (Android's own store) and Erevos messages (as the
 * messages notice counts them, erevos-call Notices.kt). Never who, or what they say. Counts again
 * on Android's update, and on REFRESH, which the other modules send it by class name.
 */
class ErevosWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    draw(context, manager, ids)
  }

  // Resized on the home screen: its ground is drawn again for the new size (#153), not stretched.
  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
    draw(context, manager, intArrayOf(id))
  }

  override fun onReceive(context: Context, intent: Intent) {
    super.onReceive(context, intent)
    if (intent.action == REFRESH) refreshAll(context)
  }

  companion object {
    const val REFRESH = "expo.modules.erevoswidget.REFRESH"

    /** Where Erevos keeps how many messages its notice counts (erevos-call Notices.kt). */
    const val PREFS = "erevos-widget"
    const val MESSAGES = "messages"

    /** Draws every Erevos widget on the home screen again, if there is any, and has the launcher
     *  icons that show a number of their own count again (IconNumbers.kt). */
    fun refreshAll(context: Context) {
      runCatching { IconNumbers.update(context) }
      runCatching { NoteWidget.refreshAll(context) }
      runCatching { NoteListWidget.refreshAll(context) }
      val manager = AppWidgetManager.getInstance(context) ?: return
      val ids = manager.getAppWidgetIds(ComponentName(context, ErevosWidget::class.java))
      if (ids.isNotEmpty()) draw(context, manager, ids)
    }

    /** How many are new, by button: missed calls, unread SMS and MMS, Erevos messages; none for Contacts. */
    fun counts(context: Context): Map<String, Int> = mapOf(
      "phone" to missedCalls(context),
      "sms" to unreadSms(context),
      "messages" to context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(MESSAGES, 0),
      "contacts" to 0,
      "camera" to 0,
    )

    private fun draw(context: Context, manager: AppWidgetManager, ids: IntArray) {
      val counts = counts(context)
      val missed = counts.getValue("phone")
      val words = words(context)
      val order = order(context)
      val look = WidgetLook.read(context)
      val ground = look.ground(context)
      val metrics = context.resources.displayMetrics
      val density = metrics.density
      // Each button's icon, drawn once for all the widgets.
      val side = (44 * density).toInt()
      val icons = BUTTONS.mapIndexed { place, button ->
        button to runCatching { look.iconPicture(context, place, ICONS.getValue(button), LINES.getValue(button), side, density, ground.icon) }.getOrNull()
      }.toMap()
      val labels = look.layout == "bar" || look.layout == "big" || look.layout == "grid" || look.layout == "float"
      for (id in ids) {
        val views = RemoteViews(context.packageName, if (look.layout == "grid") R.layout.erevos_widget_grid else R.layout.erevos_widget)
        groundOf(context, manager, id, look, views)
        if (look.layout == "big") {
          views.setViewVisibility(R.id.erevos_widget_head, View.VISIBLE)
          views.setTextViewText(R.id.erevos_widget_title, context.applicationInfo.loadLabel(context.packageManager))
          views.setTextViewText(R.id.erevos_widget_summary, summary(context, counts))
          views.setTextColor(R.id.erevos_widget_title, ground.ink)
          views.setTextColor(R.id.erevos_widget_summary, WidgetLook.withAlpha(ground.ink, 0.8f))
        }
        order.forEachIndexed { place, button ->
          // A button of a part this app has not (Erevos Lite has no Phone, SMS or Camera), or with
          // the Collection off, no Camera, is not shown.
          if (!hasPart(context, button)) {
            views.setViewVisibility(SLOTS[place], View.GONE)
            return@forEachIndexed
          }
          views.setViewVisibility(SLOTS[place], View.VISIBLE)
          val picture = icons[button]
          if (picture != null) {
            views.setViewPadding(SLOT_ICONS[place], 0, 0, 0, 0)
            views.setImageViewBitmap(SLOT_ICONS[place], picture)
          } else {
            views.setImageViewResource(SLOT_ICONS[place], ICONS.getValue(button))
          }
          views.setTextViewText(SLOT_LABELS[place], words[BUTTONS.indexOf(button)])
          views.setTextColor(SLOT_LABELS[place], ground.ink)
          views.setViewVisibility(SLOT_LABELS[place], if (labels) View.VISIBLE else View.GONE)
          // Each button says what it is, with or without its word under it.
          views.setContentDescription(SLOTS[place], words[BUTTONS.indexOf(button)])
          count(views, SLOT_COUNTS[place], counts.getValue(button))
          // With missed calls, the Phone opens on them. Each button keeps its own request code
          // wherever it sits, so its link never takes another's.
          val link = when (button) {
            "phone" -> if (missed > 0) "erevos://phone?tab=recents" else "erevos://phone"
            "sms" -> "erevos://?show=sms"
            "messages" -> "erevos://?show=erevos"
            "camera" -> "erevos://collection?camera=1"
            else -> "erevos://contacts"
          }
          views.setOnClickPendingIntent(SLOTS[place], opening(context, link, BUTTONS.indexOf(button) + 1))
        }
        manager.updateAppWidget(id, views)
      }
    }

    /** The widget's ground drawn for widget `id`'s size on the home screen (as the launcher says it). */
    private fun groundOf(context: Context, manager: AppWidgetManager, id: Int, look: WidgetLook, views: RemoteViews) {
      val density = context.resources.displayMetrics.density
      val options: Bundle? = runCatching { manager.getAppWidgetOptions(id) }.getOrNull()
      // Upright: the narrowest width and the tallest height; a launcher that says none, a 4×1 widget.
      val wDp = options?.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH)?.takeIf { it > 0 } ?: 300
      val hDp = options?.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT)?.takeIf { it > 0 } ?: (if (look.layout == "big" || look.layout == "grid") 140 else 72)
      // At most twice the dp: a ground needs no more, and a widget's pictures have a limit.
      val scale = minOf(density, 2f)
      val picture = runCatching { look.groundPicture(context, (wDp * scale).toInt(), (hDp * scale).toInt(), scale) }.getOrNull()
      if (picture == null) {
        views.setViewVisibility(R.id.erevos_widget_ground, View.GONE)
      } else {
        views.setViewVisibility(R.id.erevos_widget_ground, View.VISIBLE)
        views.setImageViewBitmap(R.id.erevos_widget_ground, picture)
      }
    }

    /** The Large layout's line: how many are new, never who or what; "Nothing new" when none. */
    private fun summary(context: Context, counts: Map<String, Int>): String {
      val w = summaryWords(context)
      val parts = mutableListOf<String>()
      counts.getValue("messages").takeIf { it > 0 }?.let { parts += if (it == 1) w[0] else w[1].format(it) }
      counts.getValue("phone").takeIf { it > 0 }?.let { parts += if (it == 1) w[2] else w[3].format(it) }
      counts.getValue("sms").takeIf { it > 0 }?.let { parts += if (it == 1) w[4] else w[5].format(it) }
      return if (parts.isEmpty()) w[6] else parts.joinToString(" · ")
    }

    // The screens the Phone's and the SMS's buttons open with, in their own modules: an app built
    // without them (Erevos Lite, plugins/with-edition-modules.js) has neither.
    private val PARTS = mapOf(
      "phone" to "expo.modules.erevosphone.PhoneOpenActivity",
      "sms" to "expo.modules.erevossms.SmsOpenActivity",
      "camera" to "expo.modules.erevoscollection.CameraOpenActivity",
    )

    /** Whether this app has `button`'s part: Messages and Contacts always; the Camera only while
     *  the Collection is on, as Erevos tells its Camera icon (erevos-icons, lib/module-icons.ts). */
    fun hasPart(context: Context, button: String): Boolean {
      val activity = PARTS[button] ?: return true
      val there = runCatching {
        context.packageManager.getActivityInfo(ComponentName(context.packageName, activity), PackageManager.MATCH_DISABLED_COMPONENTS)
      }.isSuccess
      if (!there || button != "camera") return there
      return context.getSharedPreferences("erevos-icons-camera", Context.MODE_PRIVATE).getBoolean("allowed", true)
    }

    /** The buttons, in the order Erevos first shows them. */
    val BUTTONS = listOf("phone", "sms", "messages", "contacts", "camera")
    /** Where the owner's order is kept (Appearance → Widget), as "phone,sms,messages,contacts,camera". */
    private const val ORDER = "order"

    private val ICONS = mapOf(
      "phone" to R.drawable.erevos_widget_phone,
      "sms" to R.drawable.erevos_widget_sms,
      "messages" to R.drawable.erevos_widget_messages,
      "contacts" to R.drawable.erevos_widget_contacts,
      "camera" to R.drawable.erevos_widget_camera,
    )
    // The same as outlines, for the Outline icon set.
    private val LINES = mapOf(
      "phone" to R.drawable.erevos_widget_phone_line,
      "sms" to R.drawable.erevos_widget_sms_line,
      "messages" to R.drawable.erevos_widget_messages_line,
      "contacts" to R.drawable.erevos_widget_contacts_line,
      "camera" to R.drawable.erevos_widget_camera_line,
    )
    private val SLOTS = listOf(R.id.erevos_widget_slot0, R.id.erevos_widget_slot1, R.id.erevos_widget_slot2, R.id.erevos_widget_slot3, R.id.erevos_widget_slot4)
    private val SLOT_ICONS = listOf(R.id.erevos_widget_slot0_icon, R.id.erevos_widget_slot1_icon, R.id.erevos_widget_slot2_icon, R.id.erevos_widget_slot3_icon, R.id.erevos_widget_slot4_icon)
    private val SLOT_COUNTS = listOf(R.id.erevos_widget_slot0_count, R.id.erevos_widget_slot1_count, R.id.erevos_widget_slot2_count, R.id.erevos_widget_slot3_count, R.id.erevos_widget_slot4_count)
    private val SLOT_LABELS = listOf(R.id.erevos_widget_slot0_label, R.id.erevos_widget_slot1_label, R.id.erevos_widget_slot2_label, R.id.erevos_widget_slot3_label, R.id.erevos_widget_slot4_label)

    /** The owner's order, from left to right; the first one if what is kept is not all buttons once
     *  each. An order kept before the Camera came (#153) keeps its four, with the Camera last. */
    fun order(context: Context): List<String> {
      val kept = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(ORDER, null)?.split(',') ?: return BUTTONS
      val whole = if (kept.size == BUTTONS.size - 1 && "camera" !in kept) kept + "camera" else kept
      return if (whole.size == BUTTONS.size && whole.toSet() == BUTTONS.toSet()) whole else BUTTONS
    }

    /** The owner's look, as lib/widget-look.ts names it: shape, palette, colour, layout. */
    fun look(context: Context): List<String> = WidgetLook.read(context).let { listOf(it.shape, it.palette, it.colour, it.layout) }

    /** Keeps a new look and draws the widgets with it; what it does not know is put back to the first look's. */
    fun setLook(context: Context, shape: String, palette: String, colour: String, layout: String) {
      WidgetLook.keep(context, WidgetLook.fit(shape, palette, colour, layout))
      refreshAll(context)
    }

    /** Keeps a new order and draws the widgets with it; false if it is not all the buttons once each. */
    fun setOrder(context: Context, order: List<String>): Boolean {
      if (order.size != BUTTONS.size || order.toSet() != BUTTONS.toSet()) return false
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(ORDER, order.joinToString(",")).apply()
      refreshAll(context)
      return true
    }

    private fun count(views: RemoteViews, id: Int, n: Int) {
      if (n <= 0) {
        views.setViewVisibility(id, View.GONE)
        return
      }
      views.setTextViewText(id, if (n > 99) "99+" else n.toString())
      views.setViewVisibility(id, View.VISIBLE)
    }

    internal fun opening(context: Context, link: String, code: Int): PendingIntent {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(link))
        .setPackage(context.packageName)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      return PendingIntent.getActivity(context, code, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

    private fun may(context: Context, permission: String) = context.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED

    /** The missed calls Android's call history marks new; 0 while Erevos may not read it. */
    private fun missedCalls(context: Context): Int {
      if (!may(context, Manifest.permission.READ_CALL_LOG)) return 0
      return rows(context, CallLog.Calls.CONTENT_URI, "${CallLog.Calls.TYPE} = ? AND ${CallLog.Calls.NEW} = 1", arrayOf(CallLog.Calls.MISSED_TYPE.toString()))
    }

    /** The SMS and MMS not read yet; 0 while Erevos may not read them. */
    private fun unreadSms(context: Context): Int {
      if (!may(context, Manifest.permission.READ_SMS)) return 0
      return rows(context, Telephony.Sms.Inbox.CONTENT_URI, "${Telephony.Sms.READ} = 0", null) +
        rows(context, Telephony.Mms.Inbox.CONTENT_URI, "${Telephony.Mms.READ} = 0", null)
    }

    private fun rows(context: Context, uri: Uri, selection: String, args: Array<String>?): Int =
      try {
        context.contentResolver.query(uri, arrayOf("_id"), selection, args, null)?.use { it.count } ?: 0
      } catch (_: Exception) {
        0
      }

    /** The buttons' words, as BUTTONS, in Erevos's language (the call module keeps it, erevos-call Notices.kt). */
    private fun words(context: Context): List<String> =
      when (context.getSharedPreferences("erevos-lang", Context.MODE_PRIVATE).getString("lang", null)) {
        "el" -> listOf("Τηλέφωνο", "SMS", "Μηνύματα", "Επαφές", "Κάμερα")
        "de" -> listOf("Telefon", "SMS", "Nachrichten", "Kontakte", "Kamera")
        "es" -> listOf("Teléfono", "SMS", "Mensajes", "Contactos", "Cámara")
        "fr" -> listOf("Téléphone", "SMS", "Messages", "Contacts", "Caméra")
        "it" -> listOf("Telefono", "SMS", "Messaggi", "Contatti", "Fotocamera")
        "pt" -> listOf("Telefone", "SMS", "Mensagens", "Contatos", "Câmera")
        "sh" -> listOf("Telefon", "SMS", "Poruke", "Kontakti", "Kamera")
        else -> listOf("Phone", "SMS", "Messages", "Contacts", "Camera")
      }

    /** The Large layout's words: one message, n messages, one missed call, n, one SMS, n, nothing new. */
    private fun summaryWords(context: Context): List<String> =
      when (context.getSharedPreferences("erevos-lang", Context.MODE_PRIVATE).getString("lang", null)) {
        "el" -> listOf("1 νέο μήνυμα", "%d νέα μηνύματα", "1 αναπάντητη", "%d αναπάντητες", "1 νέο SMS", "%d νέα SMS", "Τίποτα νέο")
        "de" -> listOf("1 neue Nachricht", "%d neue Nachrichten", "1 verpasster Anruf", "%d verpasste Anrufe", "1 neue SMS", "%d neue SMS", "Nichts Neues")
        "es" -> listOf("1 mensaje nuevo", "%d mensajes nuevos", "1 llamada perdida", "%d llamadas perdidas", "1 SMS nuevo", "%d SMS nuevos", "Nada nuevo")
        "fr" -> listOf("1 nouveau message", "%d nouveaux messages", "1 appel manqué", "%d appels manqués", "1 nouveau SMS", "%d nouveaux SMS", "Rien de nouveau")
        "it" -> listOf("1 nuovo messaggio", "%d nuovi messaggi", "1 chiamata persa", "%d chiamate perse", "1 nuovo SMS", "%d nuovi SMS", "Niente di nuovo")
        "pt" -> listOf("1 nova mensagem", "%d novas mensagens", "1 chamada perdida", "%d chamadas perdidas", "1 novo SMS", "%d novos SMS", "Nada de novo")
        "sh" -> listOf("Nove poruke: 1", "Nove poruke: %d", "Propušteni pozivi: 1", "Propušteni pozivi: %d", "Novi SMS: 1", "Novi SMS: %d", "Ništa novo")
        else -> listOf("1 new message", "%d new messages", "1 missed call", "%d missed calls", "1 new SMS", "%d new SMS", "Nothing new")
      }
  }
}
