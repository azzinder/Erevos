// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.accessibilityservice.AccessibilityServiceInfo
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.os.Build
import android.provider.Settings
import android.view.accessibility.AccessibilityManager

/**
 * The apps the owner let read the screen (Android's accessibility services), as lib/screen-readers.ts
 * shows them: a screen reader for one who cannot see is one, and so is what steals messages from
 * phones. Only asked of Android when shown or as Erevos opens; nothing of it is kept or sent.
 */
internal object Readers {
  /** Each one on now: its app, its name, whether it reads what is on the screen, came with the phone, or says it is a help for people. */
  fun list(context: Context): List<Map<String, Any>> {
    val on = Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES).orEmpty()
    val manager = context.getSystemService(AccessibilityManager::class.java)
    val told = runCatching { manager?.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK) }.getOrNull().orEmpty()
    val pm = context.packageManager
    return on.split(':').mapNotNull { ComponentName.unflattenFromString(it) }.distinctBy { it.packageName }.map { service ->
      val info = told.find { ComponentName.unflattenFromString(it.id ?: "")?.packageName == service.packageName }
      val app = runCatching { pm.getApplicationInfo(service.packageName, 0) }.getOrNull() ?: info?.resolveInfo?.serviceInfo?.applicationInfo
      val name = runCatching { app?.let { pm.getApplicationLabel(it).toString() } }.getOrNull()?.takeIf { it.isNotBlank() } ?: service.packageName
      mapOf(
        "id" to service.packageName,
        "name" to name.take(80),
        // Not known of one Android tells nothing more of: taken as reading.
        "reads" to (info == null || info.capabilities and AccessibilityServiceInfo.CAPABILITY_CAN_RETRIEVE_WINDOW_CONTENT != 0),
        "system" to (app != null && app.flags and (ApplicationInfo.FLAG_SYSTEM or ApplicationInfo.FLAG_UPDATED_SYSTEM_APP) != 0),
        "tool" to (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && info?.isAccessibilityTool == true),
      )
    }
  }

  /** Android's own list of them, to turn one off. */
  fun open(context: Context): Boolean =
    runCatching { context.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.isSuccess
}
