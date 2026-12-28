// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package app.erevos.help;

import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.res.Resources;
import android.graphics.Rect;
import android.net.Uri;
import android.provider.Settings;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** What Rules asks about, read from this phone: which apps are which, and what a window shows. */
final class Places {
  static final String[] EREVOS = { "app.erevos", "app.erevos.plus", "app.erevos.lite" };

  // The pages of Android's settings that stay shut, by the names their words have in it (AOSP's
  // Settings, res/values/strings.xml), so they are found in any language.
  private static final String[] SHUT = {
    "accessibility_settings", "accessibility_settings_title",
    "security_settings_title", "security_advanced_settings", "security_dashboard_summary_title", "more_security_privacy_settings", "safety_center_title",
    "unlock_set_unlock_launch_picker_title", "unlock_set_unlock_launch_picker_change_title", "lock_settings_picker_title", "lockpassword_choose_lock_generic_header",
    "security_settings_fingerprint_preference_title", "security_settings_face_preference_title", "security_settings_biometric_preference_title",
    "security_settings_work_biometric_preference_title", "face_unlock_title", "fingerprint_unlock_title", "biometric_unlock_title", "private_space_title",
    "manage_device_admin", "device_admin_settings_title", "manage_trust_agents",
    "special_access", "install_other_apps", "draw_overlay", "high_power_apps", "write_settings", "write_system_settings", "usage_access", "usage_access_title",
    "manage_notification_access_title", "notification_access_detail_switch", "manage_zen_access_title", "device_admin_add_title", "media_management_apps_title", "alarms_and_reminders_title",
    "permissions_label", "app_permissions", "permissions_usage_title", "privacy_dashboard_title",
    "development_settings_title", "enable_adb", "enable_adb_wireless",
    "reset_dashboard_title", "main_clear_title", "main_clear_short_title", "reset_app_preferences",
    "account_dashboard_title", "account_dashboard_title_with_passkeys", "dashboard_title_passwords_passkeys", "device_unlock_subpage_title", "lock_settings_title", "accessibility_shortcuts_settings_title", "supervision_pin_management_screen_title", "manage_external_storage_title",
    "account_dashboard_default_title", "accounts_label", "user_settings_title", "multiple_users_title",
    "credentials_title", "credential_storage", "encryption_and_credential_settings_title", "vpn_settings_title", "app_pinning_title", "screen_pinning_title",
    "default_autofill_app", "credman_chosen_app_title", "nfc_payment_settings_title", "payment_settings_title",
    "app_restricted_settings_title", "app_info_menu_allow_restricted_settings", "app_restricted_settings_lockscreen_title",
  };
  // Parts of the names Android's settings give their own words, of every page and question under those
  // above: the title of one is enough to stay shut, however it was reached.
  private static final String[] DEEP = {
    "accessibility", "fingerprint", "face_", "biometric", "lockpassword", "lockpattern", "lock_settings", "lock_screen_pin", "lock_screen_password", "lock_screen_pattern", "unlock",
    "admin", "adb", "oem_", "development", "private_space", "supervision", "main_clear", "credential", "autofill", "credman", "trust", "security", "safety_center", "nfc_payment", "nfc_default",
    "vpn", "notification_listener", "notification_access", "restricted_settings", "overlay", "install_", "erase", "sim_deletion", "identity_check", "advanced_protection", "special_access",
    "usage_access", "write_settings", "manage_external", "pinning", "passkey",
  };
  // What of them is of sight, hearing and touch alone: helping with it is what this app is for.
  private static final String[] PLAIN = { "text_reading", "display_", "magnif", "font", "color", "caption", "brightness", "dark", "vibrat", "haptic", "hearing", "audio", "sound", "flash", "cursor", "pointer", "contrast", "animation", "wifi_", "daltonizer" };

  // Without these two read, the settings stay shut as a whole.
  private static final String[] MUST = { "accessibility_settings", "unlock_set_unlock_launch_picker_title" };

  private final Context context;
  private final PackageManager apps;

  Places(Context context) {
    this.context = context;
    this.apps = context.getPackageManager();
  }

  Rules.Known known() {
    Rules.Known known = new Rules.Known();
    known.ours = new HashSet<>();
    known.ours.add(context.getPackageName());
    known.ourNames = new HashSet<>();
    known.ourNames.add(label(context.getPackageName()));
    for (String one : EREVOS) {
      known.ours.add(one);
      String name = label(one);
      if (!name.isEmpty()) known.ourNames.add(name);
    }
    known.settings = takers(new Intent(Settings.ACTION_SETTINGS));
    known.settings.add("com.android.settings");
    known.settings.add("com.android.settings.intelligence");
    known.settings.add("com.google.android.settings.intelligence");

    known.installs = takers(new Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse("content://app.erevos.help/a.apk"), "application/vnd.android.package-archive"));
    known.installs.addAll(takers(new Intent(Intent.ACTION_UNINSTALL_PACKAGE, Uri.fromParts("package", context.getPackageName(), null))));
    known.installs.addAll(takers(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=app.erevos"))));
    known.installs.removeAll(known.settings);

    known.permissions = takers(new Intent("android.intent.action.MANAGE_PERMISSIONS"));
    for (String page : new String[] { Settings.ACTION_ACCESSIBILITY_SETTINGS, Settings.ACTION_SECURITY_SETTINGS, Settings.ACTION_PRIVACY_SETTINGS }) known.permissions.addAll(takers(new Intent(page)));
    known.permissions.removeAll(known.settings);

    known.shut = new HashSet<>();
    known.pages = new HashSet<>();
    if (!shut(known.shut, known.pages)) known.shut = null;
    return known;
  }

  private Set<String> takers(Intent intent) {
    Set<String> found = new HashSet<>();
    for (ResolveInfo one : apps.queryIntentActivities(intent, PackageManager.MATCH_ALL)) if (one.activityInfo != null) found.add(one.activityInfo.packageName);
    return found;
  }

  // False when a page that must stay shut has no name here: the settings are another maker's own.
  private boolean shut(Set<String> names, Set<String> pages) {
    try {
      String app = "com.android.settings";
      Resources words = context.createPackageContext(app, 0).createConfigurationContext(Resources.getSystem().getConfiguration()).getResources();
      for (String one : MUST) if (words.getIdentifier(one, "string", app) == 0) return false;
      for (String one : SHUT) {
        int id = words.getIdentifier(one, "string", app);
        if (id != 0) names.add(words.getString(id));
      }
      // Every word they have, by number: words of one kind come one after the other.
      Set<String> others = new HashSet<>();
      int first = words.getIdentifier(MUST[0], "string", app) & 0xffff0000;
      for (int id = first; id <= first + 0xffff; id++) {
        String name;
        try {
          name = words.getResourceEntryName(id);
        } catch (Resources.NotFoundException e) {
          break;
        }
        String said = words.getString(id);
        if (said.length() < 3 || said.length() > 80 || said.indexOf('%') >= 0) continue;
        boolean title = name.contains("_title") || name.contains("_header");
        boolean deep = holds(name, DEEP) && !holds(name, PLAIN);
        if (title && deep) pages.add(said);
        else if (!deep) others.add(said);
      }
      // What names a page like any other too, «Location» or «Settings», says nothing.
      pages.removeAll(others);
      return true;
    } catch (PackageManager.NameNotFoundException | RuntimeException e) {
      return false;
    }
  }

  private static boolean holds(String name, String[] parts) {
    for (String part : parts) if (name.contains(part)) return true;
    return false;
  }

  /** An app's name as the owner sees it; '' for one not found. */
  String label(String app) {
    try {
      ApplicationInfo info = apps.getApplicationInfo(app, 0);
      return String.valueOf(apps.getApplicationLabel(info));
    } catch (PackageManager.NameNotFoundException e) {
      return "";
    }
  }

  // How much of a window is looked through, at most.
  private static final int NODES = 1500;
  private static final int WORDS = 40;

  /** What `window` is, and what is at `x`, `y` in it; without a place (x below 0), the window alone. */
  Rules.Window read(AccessibilityWindowInfo window, int x, int y) {
    Rules.Window at = new Rules.Window();
    AccessibilityNodeInfo root = window == null ? null : window.getRoot();
    if (root == null || root.getPackageName() == null) return at;
    at.app = root.getPackageName().toString();
    at.label = label(at.app);
    List<String> titles = new ArrayList<>();
    if (window.getTitle() != null) titles.add(window.getTitle().toString());
    AccessibilityNodeInfo[] hit = { null };
    look(root, x, y, titles, hit, new int[] { NODES });
    at.titles = titles;
    List<String> under = new ArrayList<>();
    if (hit[0] != null) words(hit[0], under);
    at.under = under;
    return at;
  }

  // The bars that hold a page's name; and the smallest thing at the place that takes a tap.
  private void look(AccessibilityNodeInfo node, int x, int y, List<String> titles, AccessibilityNodeInfo[] hit, int[] left) {
    if (node == null || --left[0] < 0) return;
    String id = node.getViewIdResourceName();
    if (id != null && (id.endsWith(":id/collapsing_toolbar") || id.endsWith(":id/action_bar") || id.endsWith("/homepage_title"))) words(node, titles);
    if (x >= 0 && node.isClickable()) {
      Rect bounds = new Rect();
      node.getBoundsInScreen(bounds);
      // One further in, or beside and later, is drawn over the ones before.
      if (bounds.contains(x, y)) hit[0] = node;
    }
    for (int i = 0; i < node.getChildCount(); i++) look(node.getChild(i), x, y, titles, hit, left);
  }

  private void words(AccessibilityNodeInfo node, List<String> said) {
    if (node == null || said.size() >= WORDS) return;
    if (node.getText() != null) said.add(node.getText().toString());
    if (node.getContentDescription() != null) said.add(node.getContentDescription().toString());
    for (int i = 0; i < node.getChildCount(); i++) words(node.getChild(i), said);
  }
}
