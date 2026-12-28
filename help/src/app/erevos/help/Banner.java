// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package app.erevos.help;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * What the owner sees over every app: while someone helps, a red frame round the screen and a card
 * with who, how long still, and Stop; as it ends, that it did; and before, that someone asks to help.
 * The card also hears that a finger touched the screen elsewhere, not where.
 */
final class Banner {
  private static final int RED = Color.rgb(0xD1, 0x34, 0x38);
  private static final int DEEP = Color.rgb(0x8C, 0x1D, 0x18);
  private static final int GROUND = Color.rgb(0x24, 0x21, 0x2B);
  private static final int BLUE = Color.rgb(0x7D, 0xD3, 0xFC);
  private static final long OVER_MS = 8_000;
  private static final long ASKS_MS = 60_000;

  private final AccessibilityService service;
  private final WindowManager windows;
  private final Runnable stop, touched;
  private final Handler main = new Handler(Looper.getMainLooper());
  private final Runnable close = this::close;
  private View frame;
  private LinearLayout card;
  private TextView title, detail;
  private boolean top;

  Banner(AccessibilityService service, Runnable stop, Runnable touched) {
    this.service = service;
    this.stop = stop;
    this.touched = touched;
    this.windows = service.getSystemService(WindowManager.class);
  }

  private int dp(float of) {
    return Math.round(of * service.getResources().getDisplayMetrics().density);
  }

  /** The frame and the card with Stop. False when Android shows them not. */
  boolean open() {
    try {
      frame = new View(service);
      GradientDrawable line = new GradientDrawable();
      line.setColor(Color.TRANSPARENT);
      line.setStroke(dp(5), RED);
      frame.setBackground(line);
      WindowManager.LayoutParams whole = params(WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS);
      whole.height = WindowManager.LayoutParams.MATCH_PARENT;
      windows.addView(frame, whole);

      card(DEEP);
      button(service.getString(R.string.stop), Color.WHITE, DEEP, stop);
      card.setOnTouchListener((view, event) -> {
        if (event.getActionMasked() == MotionEvent.ACTION_OUTSIDE) touched.run();
        return false;
      });
      place(WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH);
      return true;
    } catch (RuntimeException e) {
      close();
      return false;
    }
  }

  void show(String who, String left, boolean waits) {
    if (card == null || title == null) return;
    say(title, service.getString(R.string.helps, who));
    say(detail, service.getString(waits ? R.string.waits : R.string.ends_in, left));
  }

  private static void say(TextView view, String words) {
    if (!words.contentEquals(view.getText())) view.setText(words);
  }

  /** It ended: said for a while, with a way to what was opened. */
  void over(String who) {
    close();
    try {
      card(GROUND);
      title.setText(R.string.over);
      detail.setText(service.getString(R.string.over_what, who));
      button(service.getString(R.string.see_opened), BLUE, Color.rgb(0x0B, 0x1B, 0x24), () -> {
        close();
        service.startActivity(new Intent(service, Main.class).putExtra(Main.OPENED, true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
      });
      button(service.getString(R.string.ok), Color.TRANSPARENT, Color.WHITE, this::close);
      place(WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL);
      main.postDelayed(close, OVER_MS);
    } catch (RuntimeException e) {
      close();
    }
  }

  /** `who` asks to help, and the question is in the call: `open` goes there. */
  void asks(String who, Runnable open) {
    close();
    try {
      card(GROUND);
      title.setText(service.getString(R.string.asks, who));
      detail.setText(R.string.asks_what);
      button(service.getString(R.string.to_call), BLUE, Color.rgb(0x0B, 0x1B, 0x24), () -> {
        close();
        open.run();
      });
      button(service.getString(R.string.not_now), Color.TRANSPARENT, Color.WHITE, this::close);
      place(WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL);
      main.postDelayed(close, ASKS_MS);
    } catch (RuntimeException e) {
      close();
    }
  }

  /** Whether the card is there. */
  boolean holds(int x, int y) {
    if (card == null || !card.isAttachedToWindow()) return false;
    int[] at = new int[2];
    card.getLocationOnScreen(at);
    return x >= at[0] && y >= at[1] && x < at[0] + card.getWidth() && y < at[1] + card.getHeight();
  }

  /** The card to the other end of the screen. */
  void aside() {
    if (card == null) return;
    top = !top;
    WindowManager.LayoutParams params = (WindowManager.LayoutParams) card.getLayoutParams();
    params.gravity = (top ? Gravity.TOP : Gravity.BOTTOM) | Gravity.CENTER_HORIZONTAL;
    windows.updateViewLayout(card, params);
  }

  void close() {
    main.removeCallbacks(close);
    for (View one : new View[] { frame, card }) {
      if (one == null) continue;
      try {
        windows.removeViewImmediate(one);
      } catch (IllegalArgumentException e) {
        // Never shown.
      }
    }
    frame = null;
    card = null;
    title = detail = null;
  }

  private WindowManager.LayoutParams params(int flags) {
    WindowManager.LayoutParams params = new WindowManager.LayoutParams(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | flags, PixelFormat.TRANSLUCENT);
    params.setTitle(service.getString(R.string.app));
    return params;
  }

  private void card(int colour) {
    card = new LinearLayout(service);
    card.setOrientation(LinearLayout.VERTICAL);
    card.setPadding(dp(16), dp(14), dp(16), dp(14));
    GradientDrawable back = new GradientDrawable();
    back.setColor(colour);
    back.setCornerRadius(dp(22));
    card.setBackground(back);
    title = words(18, true);
    detail = words(15, false);
    detail.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_NONE);
  }

  private TextView words(int size, boolean strong) {
    TextView view = new TextView(service);
    view.setTextSize(size);
    view.setTextColor(Color.WHITE);
    if (strong) view.setTypeface(view.getTypeface(), android.graphics.Typeface.BOLD);
    card.addView(view);
    return view;
  }

  private void button(String words, int colour, int ink, Runnable pressed) {
    Button view = new Button(service);
    view.setText(words);
    view.setAllCaps(false);
    view.setTextSize(18);
    view.setTextColor(ink);
    view.setStateListAnimator(null);
    GradientDrawable back = new GradientDrawable();
    back.setColor(colour);
    if (colour == Color.TRANSPARENT) back.setStroke(dp(1), Color.argb(90, 255, 255, 255));
    back.setCornerRadius(dp(28));
    view.setBackground(back);
    view.setMinHeight(dp(54));
    view.setOnClickListener(v -> pressed.run());
    LinearLayout.LayoutParams at = new LinearLayout.LayoutParams(-1, -2);
    at.topMargin = dp(10);
    card.addView(view, at);
  }

  private void place(int flags) {
    WindowManager.LayoutParams params = params(flags);
    params.gravity = (top ? Gravity.TOP : Gravity.BOTTOM) | Gravity.CENTER_HORIZONTAL;
    params.width = Math.min(dp(460), service.getResources().getDisplayMetrics().widthPixels - dp(24));
    params.y = dp(40);
    windows.addView(card, params);
  }
}
