// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package app.erevos.help;

import java.util.List;
import java.util.Set;

/** Where the one who helps may not tap, and how long it lasts (Rules, Turn), on a computer: checks/run.sh. */
public final class RulesCheck {
  private static int failed;

  private static void is(Object got, Object wanted, String what) {
    if (got == wanted || (got != null && got.equals(wanted))) return;
    failed++;
    System.out.println("FAILED: " + what + ": " + got + ", not " + wanted);
  }

  private static Rules.Known known() {
    Rules.Known known = new Rules.Known();
    known.ours = Set.of("app.erevos", "app.erevos.help");
    known.ourNames = Set.of("Erevos", "Erevos Help");
    known.installs = Set.of("org.fdroid.fdroid");
    known.permissions = Set.of("com.maker.guard");
    known.settings = Set.of("com.android.settings");
    known.shut = Set.of("Προσβασιμότητα", "Επιλογή κλειδώματος οθόνης", "Εγκατάσταση άγνωστων εφαρμογών");
    known.pages = Set.of("Επιλογή νέου κλειδώματος");
    return known;
  }

  private static Rules.Window window(String app, String label, List<String> titles, List<String> under) {
    Rules.Window at = new Rules.Window();
    at.app = app;
    at.label = label;
    at.titles = titles;
    at.under = under;
    return at;
  }

  private static Rules.No of(String app, String label) {
    return Rules.of(window(app, label, List.of(), List.of()), known());
  }

  private static Rules.No page(List<String> titles, List<String> under) {
    return Rules.of(window("com.android.settings", "Ρυθμίσεις", titles, under), known());
  }

  public static void main(String[] args) {
    // What cannot be told what it is.
    is(Rules.of(null, known()), Rules.No.UNKNOWN, "no window");
    is(Rules.of(new Rules.Window(), known()), Rules.No.UNKNOWN, "a window Android does not name");
    // An ordinary app.
    is(of("com.google.android.apps.photos", "Φωτογραφίες"), null, "photos");
    is(of("com.google.android.gm", "Gmail"), null, "mail");
    is(of("app.erevos", "Erevos"), Rules.No.OURS, "Erevos");
    is(of("app.erevos.help", "Erevos Help"), Rules.No.OURS, "this app");
    is(of("com.android.systemui", "System UI"), Rules.No.SYSTEM, "the system's panels");
    for (String one : new String[] { "com.android.vending", "com.google.android.packageinstaller", "org.fdroid.fdroid", "com.huawei.appmarket" }) is(of(one, ""), Rules.No.INSTALLS, one);
    for (String one : new String[] { "com.google.android.permissioncontroller", "com.miui.securitycenter", "com.samsung.accessibility", "com.google.android.gms", "com.maker.guard" }) is(of(one, ""), Rules.No.PERMISSIONS, one);
    is(of("gr.winbank.mobile", "x"), Rules.No.MONEY, "a bank by its app's name");
    is(of("com.some.app", "Η Τράπεζά μου"), Rules.No.MONEY, "a bank by its name, however accented");
    is(of("com.some.app", "Τράπεζα Χ"), Rules.No.MONEY, "a bank by its name");
    is(of("com.some.app", "Τραπέζι και καρέκλες"), null, "a table, no bank");
    is(of("com.google.android.apps.walletnfcrel", "Google Wallet"), Rules.No.MONEY, "a wallet");

    // Android's settings: open but for the pages that stay shut, and the way to them.
    is(page(List.of("Οθόνη"), List.of("Μέγεθος γραμμάτων")), null, "display");
    is(page(List.of("Προσβασιμότητα"), List.of()), Rules.No.SETTINGS, "in accessibility");
    is(page(List.of("Ρυθμίσεις", "προσβασιμότητα "), List.of()), Rules.No.SETTINGS, "in it, by the bar at the top");
    is(page(List.of("Ρυθμίσεις"), List.of("Προσβασιμότητα", "Αναγνώστες οθόνης")), Rules.No.SETTINGS, "the way to accessibility");
    is(page(List.of("Επιλογή νέου κλειδώματος"), List.of()), Rules.No.SETTINGS, "a page under the lock's");
    is(page(List.of("Οθόνη"), List.of("Επιλογή νέου κλειδώματος")), null, "its words elsewhere");
    is(page(List.of(), List.of()), Rules.No.SETTINGS, "a page with no name");
    is(page(List.of(" "), List.of()), Rules.No.SETTINGS, "a page with an empty name");
    Rules.Known blind = known();
    blind.shut = null;
    is(Rules.of(window("com.android.settings", "Settings", List.of("Display"), List.of()), blind), Rules.No.SETTINGS, "pages that could not be read");
    is(Rules.of(window("com.launcher", "Home", List.of(), List.of("Erevos")), known()), Rules.No.OURS, "Erevos's icon");
    is(Rules.of(window("com.launcher", "Home", List.of(), List.of("Χάρτες")), known()), null, "another icon");

    // The time.
    Turn turn = new Turn("Νίκος", 1_000, 60 * 60_000);
    is(turn.left(1_000), Turn.MOST_MS, "never longer than the most");
    is(new Turn("x", 5, -7).left(5), 0L, "none below nothing");
    is(turn.left(1_000 + Turn.MOST_MS + 1), 0L, "over");
    is(turn.waits(1_000), false, "nobody touched yet");
    turn.touch(2_000);
    is(turn.waits(2_000 + Turn.WAITS_MS - 1), true, "waits for the owner's finger");
    is(turn.waits(2_000 + Turn.WAITS_MS), false, "goes on after");
    is(Turn.clock(252_000), "4:12", "the clock");
    is(Turn.clock(1), "0:01", "a second left till it is over");

    if (failed > 0) System.exit(1);
    System.out.println("Rules and time: all as they should");
  }
}
