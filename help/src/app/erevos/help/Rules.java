// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package app.erevos.help;

import java.text.Normalizer;
import java.util.Collection;
import java.util.Locale;
import java.util.Set;

/**
 * Where the one who helps may not tap, write or swipe, whatever was answered: Erevos and this app; what
 * installs, or gives permissions; the lock and the accessibility of Android's settings; the system's
 * own panels; banks and wallets as far as they are known; and any window that keeps itself out of
 * pictures. Nothing of Android here, so checks/RulesCheck.java runs it on a computer. What cannot be
 * told what it is, is refused.
 */
final class Rules {
  enum No { UNKNOWN, OURS, SYSTEM, INSTALLS, PERMISSIONS, SETTINGS, MONEY, SECRET }

  /** What is known of a window and of what is under the finger in it. */
  static final class Window {
    /** Whose it is; null when Android does not say. */
    String app;
    /** Its name as the owner sees it, or ''. */
    String label = "";
    /** The titles of the page it shows. */
    Collection<String> titles = Set.of();
    /** The words on what would be tapped. */
    Collection<String> under = Set.of();
  }

  /** What is found on this phone once, as someone starts to help (Places.java). */
  static final class Known {
    Set<String> ours = Set.of();
    Set<String> ourNames = Set.of();
    Set<String> installs = Set.of();
    Set<String> permissions = Set.of();
    Set<String> settings = Set.of();
    /** Names of the settings' pages that stay shut, in the phone's language; null when they could not be read. */
    Set<String> shut;
    /** Titles of what lies under those pages: shut by the title alone, as a word on a button they may be common. */
    Set<String> pages = Set.of();
  }

  // Parts of the names of apps of phone makers that hold permissions, the lock or what installs.
  private static final String[] PERMISSION_PARTS = { "permissioncontroller", "securitycenter", "safecenter", "systemmanager", "credentialmanager", "accessibility", "deviceadmin", "keychain", "devicelock" };
  private static final String[] INSTALL_PARTS = { "packageinstaller", "packagemanager", "appstore", "appmarket", "marketplace", "galaxyapps", "sidesync" };
  // Google's own services: the account, its passwords and its payments open in it.
  private static final Set<String> PERMISSION_APPS = Set.of("com.google.android.gms", "com.android.vpndialogs", "com.android.certinstaller", "com.android.managedprovisioning");
  private static final Set<String> INSTALL_APPS = Set.of("com.android.vending", "com.android.packageinstaller", "com.google.android.packageinstaller", "com.sec.android.app.samsungapps");
  private static final Set<String> SYSTEM_APPS = Set.of("com.android.systemui", "android");
  // Never whole: every «yes» still warns of banks (Erevos's question).
  private static final String[] MONEY_PARTS = { "bank", "wallet", "paypal", "revolut", "winbank", "alphabank", "eurobank", "piraeus", "nbg", "optima", "crypto", "coinbase", "binance", "payments", "n26", "monzo", "klarna", "taxis", "gsis" };
  private static final String[] MONEY_WORDS = { "bank", "banking", "τράπεζα", "τράπεζας", "wallet", "πορτοφόλι", "banque", "banco", "banca", "banka", "brieftasche" };

  private Rules() {}

  static No of(Window at, Known known) {
    if (at == null || at.app == null || at.app.isEmpty()) return No.UNKNOWN;
    String app = at.app.toLowerCase(Locale.ROOT);
    if (known.ours.contains(at.app)) return No.OURS;
    if (SYSTEM_APPS.contains(app)) return No.SYSTEM;
    if (INSTALL_APPS.contains(app) || known.installs.contains(at.app) || holds(app, INSTALL_PARTS)) return No.INSTALLS;
    boolean settings = known.settings.contains(at.app);
    if (!settings && (PERMISSION_APPS.contains(app) || known.permissions.contains(at.app) || holds(app, PERMISSION_PARTS))) return No.PERMISSIONS;
    if (settings) {
      // Pages whose names could not be read could be any: all of the settings stay shut then.
      if (known.shut == null || known.shut.isEmpty()) return No.SETTINGS;
      // A page with no title could be any too.
      if (!some(at.titles)) return No.SETTINGS;
      if (named(at.titles, known.shut) || named(at.titles, known.pages) || named(at.under, known.shut)) return No.SETTINGS;
    }
    if (holds(app, MONEY_PARTS) || worded(at.label, MONEY_WORDS)) return No.MONEY;
    // Erevos's icon, or its name in a list or a search.
    if (named(at.under, known.ourNames)) return No.OURS;
    return null;
  }

  private static boolean holds(String app, String[] parts) {
    for (String part : parts) if (app.contains(part)) return true;
    return false;
  }

  private static boolean some(Collection<String> said) {
    for (String one : said) if (!plain(one).isEmpty()) return true;
    return false;
  }

  /** The same words, whatever the case, the accents, the spaces around, or a dot at the end. */
  static String plain(String said) {
    if (said == null) return "";
    String bare = Normalizer.normalize(said, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
    return bare.replace('\u00a0', ' ').trim().replaceAll("[.…]+$", "").replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
  }

  private static boolean named(Collection<String> said, Set<String> names) {
    for (String one : said) {
      String word = plain(one);
      if (word.isEmpty()) continue;
      for (String name : names) if (word.equals(plain(name))) return true;
    }
    return false;
  }

  private static boolean worded(String label, String[] words) {
    for (String word : plain(label).split("[^\\p{L}\\p{N}]+")) for (String one : words) if (word.equals(plain(one))) return true;
    return false;
  }
}
