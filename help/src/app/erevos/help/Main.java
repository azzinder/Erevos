// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package app.erevos.help;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.text.format.DateFormat;
import android.view.View;
import android.view.WindowInsets;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.Date;
import java.util.List;

/** The app's own screen: what is set up once, with no hurry, and what was opened by those who helped. */
public final class Main extends Activity {
  static final String OPENED = "opened";

  private static final int INK = Color.rgb(0xEC, 0xE8, 0xF4);
  private static final int SOFT = Color.rgb(0xBE, 0xB8, 0xCC);
  private static final int BLUE = Color.rgb(0x7D, 0xD3, 0xFC);
  private static final int DARK = Color.rgb(0x0B, 0x1B, 0x24);

  private LinearLayout page;
  private boolean list;

  @Override protected void onCreate(Bundle saved) {
    super.onCreate(saved);
    list = saved != null ? saved.getBoolean(OPENED) : getIntent().getBooleanExtra(OPENED, false);
    ScrollView scroll = new ScrollView(this);
    scroll.setFillViewport(true);
    page = new LinearLayout(this);
    page.setOrientation(LinearLayout.VERTICAL);
    page.setPadding(dp(20), dp(24), dp(20), dp(24));
    scroll.addView(page);
    // From Android 15 on, an app is drawn under the bars too.
    scroll.setOnApplyWindowInsetsListener((view, insets) -> {
      int top, bottom;
      if (Build.VERSION.SDK_INT >= 30) {
        android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
        top = bars.top;
        bottom = bars.bottom;
      } else {
        top = insets.getSystemWindowInsetTop();
        bottom = insets.getSystemWindowInsetBottom();
      }
      page.setPadding(dp(20), top + dp(24), dp(20), bottom + dp(24));
      return insets;
    });
    setContentView(scroll);
  }

  @Override protected void onNewIntent(Intent intent) {
    super.onNewIntent(intent);
    setIntent(intent);
    list = intent.getBooleanExtra(OPENED, false);
  }

  @Override protected void onSaveInstanceState(Bundle kept) {
    super.onSaveInstanceState(kept);
    kept.putBoolean(OPENED, list);
  }

  @Override protected void onResume() {
    super.onResume();
    draw();
  }

  @SuppressWarnings("deprecation")
  @Override public void onBackPressed() {
    if (list) {
      list = false;
      draw();
    } else super.onBackPressed();
  }

  private void draw() {
    page.removeAllViews();
    text(getString(R.string.app), 15, SOFT, true);
    if (list) drawOpened();
    else drawSteps();
  }

  // The Erevos on this phone, signed with this app's key; '' for none.
  private String erevos() {
    for (String one : Places.EREVOS) if (getPackageManager().checkSignatures(getPackageName(), one) == PackageManager.SIGNATURE_MATCH) return one;
    return "";
  }

  private void drawSteps() {
    String erevos = erevos();
    boolean allowed = Hand.now != null;
    text(getString(R.string.title), 26, INK, true);
    text(getString(R.string.once), 16, SOFT, false);
    warning();
    step(1, !erevos.isEmpty(), getString(R.string.step_erevos), getString(erevos.isEmpty() ? R.string.step_erevos_none : R.string.step_erevos_found));
    step(2, allowed, getString(R.string.step_permission), getString(allowed ? R.string.step_permission_on : R.string.step_permission_what));
    if (!allowed) {
      button(getString(R.string.open_settings), true, () -> open(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)));
      text(getString(R.string.restricted), 14, SOFT, false);
      button(getString(R.string.app_info), false, () -> open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))));
    }
    step(3, false, getString(R.string.step_people), getString(R.string.step_people_what));
    if (!erevos.isEmpty()) {
      button(getString(R.string.open_people), allowed, () -> open(new Intent(Intent.ACTION_VIEW, Uri.parse("erevos://help")).setClassName(erevos, erevos + ".MainActivity")));
    }
    button(getString(R.string.see_opened), false, () -> {
      list = true;
      draw();
    });
  }

  private void drawOpened() {
    text(getString(R.string.opened_title), 26, INK, true);
    text(getString(R.string.opened_kept), 16, SOFT, false);
    List<Opened.Time> all = new Opened(this).read(System.currentTimeMillis());
    if (all.isEmpty()) text(getString(R.string.opened_none), 16, INK, false);
    for (int i = all.size() - 1; i >= 0; i--) {
      Opened.Time time = all.get(i);
      Date at = new Date(time.at);
      text(DateFormat.getMediumDateFormat(this).format(at) + ", " + DateFormat.getTimeFormat(this).format(at), 17, INK, true);
      StringBuilder said = new StringBuilder();
      for (int j = 0; j < time.what.size(); j++) said.append(j == 0 ? "" : "\n").append(DateFormat.getTimeFormat(this).format(new Date(time.when.get(j)))).append("   ").append(time.what.get(j));
      text(said.length() == 0 ? getString(R.string.opened_nothing) : said.toString(), 16, SOFT, false);
    }
    String erevos = erevos();
    if (!erevos.isEmpty()) button(getString(R.string.open_people), false, () -> open(new Intent(Intent.ACTION_VIEW, Uri.parse("erevos://help")).setClassName(erevos, erevos + ".MainActivity")));
    if (!all.isEmpty()) button(getString(R.string.forget), false, () -> {
      new Opened(this).forget();
      draw();
    });
    button(getString(R.string.ok), true, () -> {
      list = false;
      draw();
    });
  }

  private void open(Intent intent) {
    try {
      startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    } catch (RuntimeException e) {
      android.widget.Toast.makeText(this, R.string.not_opened, android.widget.Toast.LENGTH_LONG).show();
    }
  }

  private int dp(float of) {
    return Math.round(of * getResources().getDisplayMetrics().density);
  }

  private TextView text(String words, int size, int colour, boolean strong) {
    TextView view = new TextView(this);
    view.setText(words);
    view.setTextSize(size);
    view.setTextColor(colour);
    view.setLineSpacing(0, 1.15f);
    if (strong) view.setTypeface(view.getTypeface(), Typeface.BOLD);
    view.setPadding(0, dp(6), 0, dp(6));
    page.addView(view);
    return view;
  }

  private void warning() {
    TextView view = text(getString(R.string.scam), 16, Color.WHITE, true);
    GradientDrawable back = new GradientDrawable();
    back.setColor(Color.rgb(0x4A, 0x1D, 0x1F));
    back.setCornerRadius(dp(14));
    view.setBackground(back);
    view.setPadding(dp(14), dp(14), dp(14), dp(14));
    LinearLayout.LayoutParams at = (LinearLayout.LayoutParams) view.getLayoutParams();
    at.topMargin = at.bottomMargin = dp(12);
  }

  private void step(int n, boolean done, String title, String what) {
    TextView head = text((done ? "✓  " : n + ".  ") + title, 18, done ? Color.rgb(0x5B, 0xD6, 0xA0) : INK, true);
    ((LinearLayout.LayoutParams) head.getLayoutParams()).topMargin = dp(10);
    text(what, 16, SOFT, false);
  }

  private void button(String words, boolean first, Runnable pressed) {
    Button view = new Button(this);
    view.setText(words);
    view.setAllCaps(false);
    view.setTextSize(17);
    view.setTextColor(first ? DARK : Color.WHITE);
    view.setStateListAnimator(null);
    GradientDrawable back = new GradientDrawable();
    back.setColor(first ? BLUE : Color.TRANSPARENT);
    if (!first) back.setStroke(dp(1), Color.argb(90, 255, 255, 255));
    back.setCornerRadius(dp(28));
    view.setBackground(back);
    view.setMinHeight(dp(54));
    view.setPadding(dp(16), dp(8), dp(16), dp(8));
    view.setOnClickListener(v -> pressed.run());
    LinearLayout.LayoutParams at = new LinearLayout.LayoutParams(-1, -2);
    at.topMargin = dp(8);
    at.bottomMargin = dp(8);
    page.addView(view, at);
  }
}
