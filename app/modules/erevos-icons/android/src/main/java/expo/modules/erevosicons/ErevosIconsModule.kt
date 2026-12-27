// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosicons

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ShortcutInfo
import android.content.pm.ShortcutManager
import android.graphics.drawable.Icon as ShortcutIcon
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// The colour of each of Erevos's launcher icons (Appearance → Launcher icons). Android draws an
// app's icons from its manifest only, so every colour of every icon is an activity-alias there,
// all but one turned off: Erevos's own in the app's manifest (plugins/with-launcher-icons.js), the
// others next to Phone's, SMS's and Contacts's activities in their modules. A colour is chosen by
// turning its alias on and the others off. The choice is the phone's, not a space's: the icons show
// before Erevos is unlocked. A working calculator can stand in place of Erevos's own icon
// (CalculatorActivity.kt): its alias goes on and every colour of Erevos's goes off, the colour
// kept for when Erevos's icon comes back. The Camera's icon is off at first: the owner puts it
// among the phone's apps (Camera), and it shows while the Collection is on and no calculator
// stands in place of Erevos, as it would say Erevos is there. The Camera shortcut on Erevos's icon
// (held down) follows the Collection and the calculator the same way, the owner's wish aside.
// The Phone's, the SMS's, the Camera's and the Contacts' icons also come in forms (today's, and nine
// drawn in lib/launcher-forms.ts): each form in each colour is an alias of its own, and a choice of
// colour keeps the form, as a choice of form keeps the colour. Besides the six fixed colours every
// icon comes in 36 ready colours (lib/launcher-theme.ts) for following the app's theme: the app
// picks the one nearest the theme's colour and sets it as any colour; here is only which icons
// follow (Colour from the theme), kept as the phone's. With 42 colours in ten forms an icon has
// 420 aliases, so the one on is remembered rather than looked for among them each time.
class ErevosIconsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ErevosIcons")

    // Each icon's colour as the launcher shows it now, as { erevos: "red", phone: "green", … }.
    Function("colors") {
      val context = context() ?: return@Function null
      // An icon whose part is not in this app (Erevos Lite has no Phone, no SMS) is left out.
      ICONS.filterKeys { icon -> exists(context, icon) }.mapValues { (icon, _) -> colorOf(context, icon) }
    }

    // Shows the icon in that colour: the new alias goes on before the old one goes off, so the
    // launcher always has one. False for an unknown icon or colour.
    Function("setColor") { icon: String, color: String ->
      val context = context() ?: return@Function false
      if (icon !in ICONS || color !in COLORS || !exists(context, icon)) return@Function false
      choose(context, icon, color, formOf(context, icon))
    }

    // Each form-taking icon's form as the launcher shows it now, as { phone: "now", sms: "b", … }.
    Function("forms") {
      val context = context() ?: return@Function null
      ICONS.filter { (icon, each) -> each.forms.size > 1 && exists(context, icon) }.mapValues { (icon, _) -> formOf(context, icon) }
    }

    // Shows the icon in that form, its colour kept. False for an icon with no forms or an unknown form.
    Function("setForm") { icon: String, form: String ->
      val context = context() ?: return@Function false
      val each = ICONS[icon] ?: return@Function false
      if (form !in each.forms || !exists(context, icon)) return@Function false
      choose(context, icon, colorOf(context, icon), form)
    }

    // Which icons follow the app's theme, as { erevos: true, phone: false, … }.
    Function("follows") {
      val context = context() ?: return@Function null
      val kept = followPrefs(context)
      ICONS.keys.filter { icon -> exists(context, icon) }.associateWith { icon -> kept.getBoolean(icon, false) }
    }

    // Whether an icon follows the app's theme; the app then sets its colour. False for an unknown icon.
    Function("setFollow") { icon: String, on: Boolean ->
      val context = context() ?: return@Function false
      if (icon !in ICONS || !exists(context, icon)) return@Function false
      followPrefs(context).edit().putBoolean(icon, on).apply()
      true
    }

    // Takes the Phone's or the SMS's icon off the phone's apps while that part of Erevos is off
    // (lib/modules.ts), its colour kept; or puts it back in that colour. Erevos's own icon and the
    // Contacts' always stay. False for any other icon, or with no app context.
    Function("setShown") { icon: String, shown: Boolean ->
      val context = context() ?: return@Function false
      if ((icon != "phone" && icon != "sms") || !exists(context, icon)) return@Function false
      val kept = offColor(context, icon)
      if (shown) {
        if (kept != null) {
          show(context, icon, kept, formOf(context, icon))
          offPrefs(context).edit().remove(icon).remove(formKey(icon)).apply()
          recount(context)
        }
      } else if (kept == null) {
        offPrefs(context).edit().putString(icon, colorOf(context, icon)).putString(formKey(icon), formOf(context, icon)).apply()
        hideAll(context, icon)
        recount(context)
      }
      true
    }

    // Whether the owner wants the Camera's icon among the phone's apps (it shows only while the
    // Collection is on and no calculator stands in place of Erevos). Null where this app has no
    // camera (Erevos Lite) or with no app context.
    Function("camera") {
      val context = context() ?: return@Function null
      if (!exists(context, "camera")) return@Function null
      Camera.prefs(context).getBoolean(Camera.WANTED, false)
    }

    // Puts the Camera's icon among the phone's apps, or takes it off. False where there is none.
    Function("setCamera") { wanted: Boolean ->
      val context = context() ?: return@Function false
      if (!exists(context, "camera")) return@Function false
      Camera.prefs(context).edit().putBoolean(Camera.WANTED, wanted).apply()
      applyCamera(context)
      true
    }

    // Whether the Collection is on, which the Camera's icon follows (lib/module-icons.ts).
    Function("setCameraAllowed") { allowed: Boolean ->
      val context = context() ?: return@Function false
      if (!exists(context, "camera")) return@Function false
      Camera.prefs(context).edit().putBoolean(Camera.ALLOWED, allowed).apply()
      applyCamera(context)
      true
    }

    // Whether the calculator stands in place of Erevos's icon. Null with no app context.
    Function("calculator") {
      val context = context() ?: return@Function null
      Calculator.isOn(context)
    }

    // The calculator in place of Erevos's icon, opening Erevos with `code` then =; or a new code
    // for it. False with no app context.
    Function("setCalculator") { code: String ->
      val context = context() ?: return@Function false
      Calculator.setCode(context, code)
      if (Calculator.isOn(context)) return@Function true
      val color = colorOf(context, "erevos")
      Calculator.prefs(context).edit().putString(Calculator.EREVOS_COLOR, color).apply()
      val packages = context.packageManager
      packages.setComponentEnabledSetting(Calculator.component(context), PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP)
      hideAll(context, "erevos")
      Front.keep(context)
      applyCamera(context)
      recount(context)
      true
    }

    // Erevos's own icon again, in its colour, and no calculator, nor its code.
    Function("calculatorOff") {
      val context = context() ?: return@Function false
      calculatorOff(context)
      true
    }
  }

  private fun context(): Context? = appContext.reactContext ?: appContext.currentActivity
}

/** Shows the icon in that colour and form, or keeps them for when it is back. */
private fun choose(context: Context, icon: String, color: String, form: String): Boolean {
  // Behind the calculator Erevos's icon stays off: its colour is kept for when it comes back.
  if (icon == "erevos" && Calculator.isOn(context)) {
    Calculator.prefs(context).edit().putString(Calculator.EREVOS_COLOR, color).apply()
    return true
  }
  // An icon taken off while its part of Erevos is off, or the Camera's while it is not shown: its
  // colour and form are kept for when it is back.
  if (offColor(context, icon) != null || (icon == "camera" && !isShown(context, "camera"))) {
    offPrefs(context).edit().putString(icon, color).putString(formKey(icon), form).apply()
    if (icon == "camera") applyCamera(context)
    return true
  }
  show(context, icon, color, form)
  // The Camera shortcut hangs on Erevos's icon now on, in the Camera's colour and form.
  applyCamera(context)
  recount(context)
  return true
}

/** Erevos's own icon again, in its colour (the first after a wipe), and no calculator, nor its code. */
internal fun calculatorOff(context: Context) {
  val color = Calculator.prefs(context).getString(Calculator.EREVOS_COLOR, null)?.takeIf { it in COLORS } ?: ICONS.getValue("erevos").first
  show(context, "erevos", color, "now")
  context.packageManager.setComponentEnabledSetting(Calculator.component(context), PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
  Front.keep(context)
  Calculator.forgetCode(context)
  Calculator.prefs(context).edit().remove(Calculator.EREVOS_COLOR).apply()
  applyCamera(context)
  recount(context)
}

/** Erevos's front door while the calculator stands in place of its icons, off otherwise: with it on,
 *  Open in Android's installer does nothing (plugins/with-launcher-icons.js, #283). */
internal object Front {
  fun keep(context: Context) {
    val door = ComponentName(context.packageName, "${context.packageName}.ErevosFront")
    val state = if (Calculator.isOn(context)) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED
    runCatching {
      val packages = context.packageManager
      val now = packages.getComponentEnabledSetting(door)
      // Off in the manifest and never turned on: nothing to do.
      if (now == state || (now == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && state == PackageManager.COMPONENT_ENABLED_STATE_DISABLED)) return
      packages.setComponentEnabledSetting(door, state, PackageManager.DONT_KILL_APP)
    }
  }
}

/** What the Camera's icon follows: the owner's wish, and the Collection being on (on at first). */
private object Camera {
  const val WANTED = "wanted"
  const val ALLOWED = "allowed"
  fun prefs(context: Context) = context.applicationContext.getSharedPreferences("erevos-icons-camera", Context.MODE_PRIVATE)
}

/** Shows the Camera's icon, in its colour, when the owner wants it, the Collection is on and no
 *  calculator stands in place of Erevos; otherwise takes it off, its colour kept. */
internal fun applyCamera(context: Context) {
  if (!exists(context, "camera")) return
  val prefs = Camera.prefs(context)
  val on = prefs.getBoolean(Camera.WANTED, false) && prefs.getBoolean(Camera.ALLOWED, true) && !Calculator.isOn(context)
  val shown = isShown(context, "camera")
  applyShortcut(context, prefs.getBoolean(Camera.ALLOWED, true) && !Calculator.isOn(context))
  if (on && !shown) {
    show(context, "camera", offColor(context, "camera") ?: ICONS.getValue("camera").first, formOf(context, "camera"))
    offPrefs(context).edit().remove("camera").remove(formKey("camera")).apply()
  } else if (!on && shown) {
    offPrefs(context).edit().putString("camera", colorOf(context, "camera")).putString(formKey("camera"), formOf(context, "camera")).apply()
    hideAll(context, "camera")
  }
}

// The Camera shortcut on Erevos's icon, held down (Android 7.1 and later): on Erevos's own icon now
// on, in the Camera's colour, opening CameraOpenActivity; none while the Collection is off or the
// calculator stands in place of Erevos, and one pinned to the home screen then does nothing.
private fun applyShortcut(context: Context, on: Boolean) {
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N_MR1) return
  runCatching {
    val shortcuts = context.getSystemService(ShortcutManager::class.java) ?: return
    if (!on) {
      shortcuts.removeDynamicShortcuts(listOf(CAMERA_SHORTCUT))
      shortcuts.disableShortcuts(listOf(CAMERA_SHORTCUT))
      return
    }
    val resources = context.resources
    val label = resources.getIdentifier("erevos_camera_launcher", "string", context.packageName)
    val form = formOf(context, "camera")
    val picture = resources.getIdentifier("erevos_camera_launcher_${colorOf(context, "camera")}${if (form == "now") "" else "_$form"}", "mipmap", context.packageName)
    if (label == 0 || picture == 0) return
    val open = Intent(Intent.ACTION_VIEW, Uri.parse("erevos://collection?camera=1")).setClassName(context.packageName, "expo.modules.erevoscollection.CameraOpenActivity")
    val shortcut = ShortcutInfo.Builder(context, CAMERA_SHORTCUT)
      .setShortLabel(context.getString(label))
      .setIcon(ShortcutIcon.createWithResource(context, picture))
      .setActivity(component(context, "erevos", colorOf(context, "erevos"), "now"))
      .setIntent(open)
      .build()
    shortcuts.enableShortcuts(listOf(CAMERA_SHORTCUT))
    shortcuts.setDynamicShortcuts(listOf(shortcut))
  }
}

private const val CAMERA_SHORTCUT = "camera"

// Whether one of the icon's looks is turned on here (the Camera's manifest turns none on).
private fun isShown(context: Context, icon: String): Boolean =
  lookOn(context, icon) != null || looks(icon).any { (color, form) -> context.packageManager.getComponentEnabledSetting(component(context, icon, color, form)) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED }

// Shows the icon in that colour and form: the new alias goes on before the old ones go off, so the
// launcher always has one.
private fun show(context: Context, icon: String, color: String, form: String) {
  val packages = context.packageManager
  val was = lookOn(context, icon)
  packages.setComponentEnabledSetting(component(context, icon, color, form), PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP)
  // The one on before, where it is known; else every other look, as before any was remembered.
  if (was != null) {
    if (was != color to form) off(context, icon, was.first, was.second)
  } else {
    for ((otherColor, otherForm) in looks(icon)) {
      if (otherColor == color && otherForm == form) continue
      off(context, icon, otherColor, otherForm)
    }
  }
  nowPrefs(context).edit().putString(icon, "$color/$form").apply()
}

// Takes every look of the icon off.
private fun hideAll(context: Context, icon: String) {
  for ((color, form) in looks(icon)) off(context, icon, color, form)
  nowPrefs(context).edit().remove(icon).apply()
}

// The look of the icon that show() turned on last, if it is still the one on.
private fun nowPrefs(context: Context) = context.applicationContext.getSharedPreferences("erevos-icons-now", Context.MODE_PRIVATE)

private fun lookOn(context: Context, icon: String): Pair<String, String>? {
  val parts = nowPrefs(context).getString(icon, null)?.split('/') ?: return null
  if (parts.size != 2 || (parts[0] to parts[1]) !in looks(icon)) return null
  val on = context.packageManager.getComponentEnabledSetting(component(context, icon, parts[0], parts[1])) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
  return if (on) parts[0] to parts[1] else null
}

// Which icons follow the app's theme.
private fun followPrefs(context: Context) = context.applicationContext.getSharedPreferences("erevos-icons-follow", Context.MODE_PRIVATE)

// Takes one look off, only when it is on: of the many looks of an icon all but one are off already,
// and each change would have the launcher look at the app again.
private fun off(context: Context, icon: String, color: String, form: String) {
  val packages = context.packageManager
  val name = component(context, icon, color, form)
  val on = when (packages.getComponentEnabledSetting(name)) {
    PackageManager.COMPONENT_ENABLED_STATE_ENABLED -> true
    // As the manifest has it: only today's form in the first colour is on, and none of the Camera's.
    PackageManager.COMPONENT_ENABLED_STATE_DEFAULT -> form == "now" && color == ICONS.getValue(icon).first && icon != "camera"
    else -> false
  }
  if (on) packages.setComponentEnabledSetting(name, PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
}

// Every colour of the icon in every one of its forms: the theme's colours only in the forms that have them.
private fun looks(icon: String): List<Pair<String, String>> =
  ICONS.getValue(icon).forms.flatMap { form -> (if (form in THEME_FORMS) COLORS else FIXED_COLORS).map { color -> color to form } }

// The icons that are on changed: on the launchers that show a number on each icon apart, the number
// moves to the one now on, and the calculator never has one (erevos-widget IconNumbers.kt, told by its
// class name, as the widget is), once the launcher has taken the change in.
private fun recount(context: Context) {
  val app = context.applicationContext
  val intent = Intent("expo.modules.erevoswidget.REFRESH").setClassName(app.packageName, "expo.modules.erevoswidget.ErevosWidget")
  Handler(Looper.getMainLooper()).postDelayed({ runCatching { app.sendBroadcast(intent) } }, 2_000)
}

/** The fixed colours, in the order Appearance shows them; "dark" is the first look, a dark tile with a red mark. */
private val FIXED_COLORS = listOf("red", "orange", "green", "blue", "violet", "dark")

/** The 36 ready colours of the theme (lib/launcher-theme.ts): each hue, 30 degrees apart, deep, bright and soft. */
private val THEME_COLORS = (0 until 360 step 30).flatMap { hue -> listOf("d", "m", "s").map { tone -> "h${hue.toString().padStart(3, '0')}$tone" } }

private val COLORS = FIXED_COLORS + THEME_COLORS

/** The forms, in the order Appearance shows them: today's first (lib/launcher-forms.ts). */
private val FORMS = listOf("now", "a", "b", "c", "d", "e", "z", "h", "t", "i", "k")

/** The forms that come in the theme's colours too (lib/launcher-forms.ts THEME_FORMS). */
private val THEME_FORMS = FORMS

/** Each icon: the colour its manifest turns on, its forms, and the alias names (the one on at first
 *  keeps the name the icon had before colours; a drawn form adds its letter, lib/launcher-forms-android.ts). */
private class Icon(val first: String, val forms: List<String>, val name: (Context, String, String) -> String)

private val ICONS = mapOf(
  "erevos" to Icon("red", listOf("now")) { context, color, _ -> "${context.packageName}.ErevosIcon${color.replaceFirstChar(Char::uppercase)}" },
  "phone" to Icon("green", FORMS) { _, color, form -> launcher("expo.modules.erevosphone.PhoneLauncher", color, form, "green") },
  "sms" to Icon("blue", FORMS) { _, color, form -> launcher("expo.modules.erevossms.SmsLauncher", color, form, "blue") },
  "contacts" to Icon("violet", FORMS) { _, color, form -> launcher("expo.modules.erevoscontacts.ContactsLauncher", color, form, "violet") },
  "camera" to Icon("orange", FORMS) { _, color, form -> launcher("expo.modules.erevoscollection.CameraLauncher", color, form, "orange") },
)

private fun launcher(prefix: String, color: String, form: String, first: String) = when {
  form != "now" -> prefix + color.replaceFirstChar(Char::uppercase) + form.uppercase()
  color == first -> "${prefix}Activity"
  else -> prefix + color.replaceFirstChar(Char::uppercase)
}

private fun component(context: Context, icon: String, color: String, form: String = "now") =
  ComponentName(context.packageName, ICONS.getValue(icon).name(context, color, form))

// Whether the icon's part is in this app: its first alias is in the manifest, on or off.
private fun exists(context: Context, icon: String): Boolean =
  runCatching { context.packageManager.getActivityInfo(component(context, icon, ICONS.getValue(icon).first), PackageManager.MATCH_DISABLED_COMPONENTS) }.isSuccess

// The colours of the icons taken off while their part of Erevos is off, by icon.
private fun offPrefs(context: Context) = context.applicationContext.getSharedPreferences("erevos-icons-off", Context.MODE_PRIVATE)

private fun offColor(context: Context, icon: String): String? = offPrefs(context).getString(icon, null)?.takeIf { it in COLORS }

private fun formKey(icon: String) = "$icon.form"

/** The form whose alias is on, or the one kept while the icon is off; today's when none. */
private fun formOf(context: Context, icon: String): String {
  val forms = ICONS.getValue(icon).forms
  if (forms.size == 1) return forms.first()
  if (offColor(context, icon) != null || (icon == "camera" && !isShown(context, icon))) {
    return offPrefs(context).getString(formKey(icon), null)?.takeIf { it in forms } ?: "now"
  }
  lookOn(context, icon)?.let { return it.second }
  val packages = context.packageManager
  return looks(icon).firstOrNull { (color, form) -> packages.getComponentEnabledSetting(component(context, icon, color, form)) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED }?.second ?: "now"
}

/** The colour whose alias is on: turned on here, or on by the manifest and never changed; Erevos's behind the calculator, and an icon taken off, the one kept. */
private fun colorOf(context: Context, icon: String): String {
  if (icon == "erevos" && Calculator.isOn(context)) {
    Calculator.prefs(context).getString(Calculator.EREVOS_COLOR, null)?.takeIf { it in COLORS }?.let { return it }
  }
  offColor(context, icon)?.let { return it }
  lookOn(context, icon)?.let { return it.first }
  val packages = context.packageManager
  val first = ICONS.getValue(icon).first
  return looks(icon).firstOrNull { (color, form) ->
    when (packages.getComponentEnabledSetting(component(context, icon, color, form))) {
      PackageManager.COMPONENT_ENABLED_STATE_ENABLED -> true
      PackageManager.COMPONENT_ENABLED_STATE_DEFAULT -> color == first && form == "now"
      else -> false
    }
  }?.first ?: first
}
