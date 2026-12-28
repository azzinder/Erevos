// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package app.erevos.help;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.accessibilityservice.GestureDescription;
import android.app.KeyguardManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Path;
import android.graphics.Point;
import android.graphics.Rect;
import android.graphics.Region;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Display;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;
import java.util.ArrayDeque;

/**
 * The accessibility permission. While nobody helps it hears no events and does nothing. With the
 * owner's «yes» in a call, given to Link by Erevos, it does what the one who helps asks: a tap, a
 * long tap, a swipe, back, home, or words in a field; each looked at just before (Rules). It ends by
 * itself: its time over, Stop on the banner, the screen off or locked, or Erevos gone.
 */
public final class Hand extends AccessibilityService {
  /** The running service, or null: whether the permission is given. */
  static volatile Hand now;
  /** Told as the permission comes or goes. */
  static Runnable changed;

  enum Why { TIME, STOP, LOCKED, EREVOS, OFF }

  interface Told {
    /** How it stands: `blocked`, where they may not tap; `waits`, for the owner's finger. */
    void state(long left, boolean blocked, boolean waits);
    void ended(Why why);
  }

  static final class Act {
    /** tap, hold, swipe, back, home or type. */
    String kind = "";
    float x, y, toX, toY;
    int ms;
    String text = "";
  }

  private static final int QUEUE = 4;
  private static final int MOST_WORDS = 500;
  // An answer of Android's that never comes must not hold the ones after it.
  private static final long STUCK_MS = 4_000;
  // A touch heard this soon after ours was ours.
  private static final long ECHO_MS = 150;
  private static final long AFTER_MS = 700;
  private static final long ASIDE_MS = 350;

  private final Handler main = new Handler(Looper.getMainLooper());
  private final ArrayDeque<Act> queue = new ArrayDeque<>();
  private Turn turn;
  private Told told;
  private Banner banner;
  private Places places;
  private Rules.Known known;
  private Opened opened;
  private boolean busy;
  // The one that lay under the banner, which was moved for it.
  private Act moved;
  private boolean blocked;
  private boolean waited;
  // Our own finger is on the screen until then.
  private long ownUntil;
  // Which act is on its way: an answer to an older one is not taken.
  private int serial;

  private final BroadcastReceiver screenOff = new BroadcastReceiver() {
    @Override public void onReceive(Context context, Intent intent) {
      end(Why.LOCKED);
    }
  };

  private final Runnable each = new Runnable() {
    @Override public void run() {
      if (turn == null) return;
      if (turn.left(clock()) <= 0) {
        end(Why.TIME);
        return;
      }
      if (locked()) {
        end(Why.LOCKED);
        return;
      }
      show();
      main.postDelayed(this, 1000);
    }
  };

  private final Runnable after = this::look;

  private final Runnable stuck = () -> {
    serial++;
    busy = false;
    next();
  };

  private static long clock() {
    return SystemClock.elapsedRealtime();
  }

  @Override protected void onServiceConnected() {
    listen(false);
    now = this;
    if (changed != null) changed.run();
  }

  @Override public boolean onUnbind(Intent intent) {
    gone();
    return false;
  }

  @Override public void onDestroy() {
    gone();
    super.onDestroy();
  }

  private void gone() {
    end(Why.OFF);
    if (banner != null) banner.close();
    banner = null;
    if (now != this) return;
    now = null;
    if (changed != null) changed.run();
  }

  // What a field or a page was a moment ago is kept by Android for services that hear of every change, so
  // for one that does not it can be another by now: read anew before anything is decided. Before
  // Android 13 it cannot be let go of, and every change is heard instead (KEPT, listen).
  private void fresh() {
    if (Build.VERSION.SDK_INT >= 33) clearCache();
  }

  private static final int HEARD = AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED | AccessibilityEvent.TYPE_WINDOWS_CHANGED;
  private static final int KEPT = HEARD | AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED | AccessibilityEvent.TYPE_VIEW_FOCUSED | AccessibilityEvent.TYPE_VIEW_TEXT_CHANGED
    | AccessibilityEvent.TYPE_VIEW_TEXT_SELECTION_CHANGED | AccessibilityEvent.TYPE_VIEW_SCROLLED | AccessibilityEvent.TYPE_VIEW_SELECTED | AccessibilityEvent.TYPE_VIEW_CLICKED;

  // What is open is heard of only while someone helps.
  private void listen(boolean on) {
    AccessibilityServiceInfo info = getServiceInfo();
    if (info == null) return;
    info.eventTypes = !on ? 0 : Build.VERSION.SDK_INT >= 33 ? HEARD : KEPT;
    info.notificationTimeout = on && Build.VERSION.SDK_INT >= 33 ? 100 : 0;
    info.flags = on ? AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS | AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS : 0;
    setServiceInfo(info);
  }

  private boolean locked() {
    KeyguardManager guard = getSystemService(KeyguardManager.class);
    return guard == null || guard.isKeyguardLocked();
  }

  boolean helped() {
    return turn != null;
  }

  /** The owner said yes in Erevos: `who` helps for `lasts` milliseconds. False when it cannot start. */
  boolean begin(String who, long lasts, Told told) {
    if (turn != null || lasts <= 0 || locked()) return false;
    if (banner != null) banner.close();
    places = new Places(this);
    known = places.known();
    opened = new Opened(this);
    // Without the banner and its Stop nobody helps.
    banner = new Banner(this, () -> end(Why.STOP), this::touched);
    if (!banner.open()) {
      banner = null;
      return false;
    }
    turn = new Turn(who, clock(), lasts);
    this.told = told;
    blocked = true;
    waited = false;
    busy = false;
    ownUntil = 0;
    opened.begin(System.currentTimeMillis());
    IntentFilter off = new IntentFilter(Intent.ACTION_SCREEN_OFF);
    if (Build.VERSION.SDK_INT >= 33) registerReceiver(screenOff, off, Context.RECEIVER_NOT_EXPORTED);
    else registerReceiver(screenOff, off);
    listen(true);
    look();
    main.post(each);
    return true;
  }

  void end(Why why) {
    if (turn == null) return;
    String who = turn.who;
    turn = null;
    serial++;
    queue.clear();
    busy = false;
    moved = null;
    main.removeCallbacks(each);
    main.removeCallbacks(stuck);
    main.removeCallbacks(after);
    try {
      unregisterReceiver(screenOff);
    } catch (IllegalArgumentException e) {
      // Not there.
    }
    listen(false);
    if (banner != null) banner.over(who);
    Told last = told;
    told = null;
    if (last != null) last.ended(why);
  }

  // The owner's own finger, anywhere on the screen.
  private void touched() {
    if (turn == null || clock() < ownUntil) return;
    turn.touch(clock());
    queue.clear();
    show();
  }

  private void show() {
    if (turn == null) return;
    boolean waits = turn.waits(clock());
    if (waited && !waits) look();
    waited = waits;
    if (banner != null) banner.show(turn.who, Turn.clock(turn.left(clock())), waits);
    if (told != null) told.state(turn.left(clock()), blocked, waits);
  }

  @Override public void onInterrupt() {}

  @Override public void onAccessibilityEvent(AccessibilityEvent event) {
    if (turn == null || (event.getEventType() & HEARD) == 0) return;
    look();
    if (event.getEventType() == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) note();
  }

  // Whether they may tap in what is in front, for their screen to say.
  private void look() {
    if (turn == null) return;
    boolean was = blocked;
    fresh();
    blocked = Rules.of(places.read(front(), -1, -1), known) != null;
    if (was != blocked) show();
  }

  // What was opened: the app, and of Android's settings the page.
  private void note() {
    fresh();
    Rules.Window at = places.read(front(), -1, -1);
    if (at.app == null || at.app.equals("com.android.systemui") || at.app.equals(getPackageName())) return;
    Intent home = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
    android.content.pm.ResolveInfo launcher = getPackageManager().resolveActivity(home, 0);
    if (launcher != null && launcher.activityInfo != null && at.app.equals(launcher.activityInfo.packageName)) return;
    String name = at.label.isEmpty() ? at.app : at.label;
    if (known.settings.contains(at.app)) {
      for (String page : at.titles) {
        if (Rules.plain(page).isEmpty() || Rules.plain(page).equals(Rules.plain(name))) continue;
        name = name + ", " + page.trim();
        break;
      }
    }
    opened.add(name, System.currentTimeMillis());
  }

  // The window the owner is in: the keyboard and what lies over all are none.
  private AccessibilityWindowInfo front() {
    AccessibilityWindowInfo first = null;
    for (AccessibilityWindowInfo one : getWindows()) {
      if (one.getType() == AccessibilityWindowInfo.TYPE_ACCESSIBILITY_OVERLAY || one.getType() == AccessibilityWindowInfo.TYPE_INPUT_METHOD) continue;
      if (one.isActive()) return one;
      if (first == null && one.getType() == AccessibilityWindowInfo.TYPE_APPLICATION) first = one;
    }
    return first;
  }

  // The window a finger at `x`, `y` meets: getWindows gives them from the top one down.
  private AccessibilityWindowInfo at(int x, int y) {
    for (AccessibilityWindowInfo one : getWindows()) {
      // Ours alone reach here (Banner.holds was asked before); another app's lets touches through, or is refused by Android.
      if (one.getType() == AccessibilityWindowInfo.TYPE_ACCESSIBILITY_OVERLAY) continue;
      if (Build.VERSION.SDK_INT >= 33) {
        Region region = new Region();
        one.getRegionInScreen(region);
        if (region.contains(x, y)) return one;
      } else {
        Rect bounds = new Rect();
        one.getBoundsInScreen(bounds);
        if (bounds.contains(x, y)) return one;
      }
    }
    return null;
  }

  /** What the one who helps asks, in turn. */
  void act(Act act) {
    if (turn == null || turn.waits(clock()) || queue.size() >= QUEUE) return;
    queue.add(act);
    next();
  }

  private void next() {
    if (busy || turn == null) return;
    Act act = queue.poll();
    if (act == null) return;
    if (turn.left(clock()) <= 0 || locked()) {
      each.run();
      return;
    }
    fresh();
    switch (act.kind) {
      // Out of anywhere, also out of where they may not tap.
      case "back":
        performGlobalAction(GLOBAL_ACTION_BACK);
        break;
      case "home":
        performGlobalAction(GLOBAL_ACTION_HOME);
        break;
      case "type":
        type(act.text);
        break;
      case "tap":
      case "hold":
      case "swipe":
        touch(act);
        return;
      default:
        break;
    }
    next();
  }

  private void refuse() {
    if (told != null && turn != null) told.state(turn.left(clock()), true, turn.waits(clock()));
    // What is in front may be fine, and only that one thing not.
    main.postDelayed(this::show, 1500);
  }

  private void touch(Act act) {
    Point size = new Point();
    WindowManager windows = getSystemService(WindowManager.class);
    if (Build.VERSION.SDK_INT >= 30) {
      Rect all = windows.getMaximumWindowMetrics().getBounds();
      size.set(all.width(), all.height());
    } else windows.getDefaultDisplay().getRealSize(size);
    int x = Math.min(size.x - 1, Math.round(act.x * size.x)), y = Math.min(size.y - 1, Math.round(act.y * size.y));
    int toX = Math.min(size.x - 1, Math.round(act.toX * size.x)), toY = Math.min(size.y - 1, Math.round(act.toY * size.y));
    boolean swipe = act.kind.equals("swipe");
    if (banner == null || banner.holds(x, y)) {
      // The banner goes to the other end of the screen, so what lies under it can be reached; its Stop is never theirs.
      // Asked once more by itself then: whoever helps sees the picture late, and would not know why nothing came of it.
      if (banner == null || act == moved) {
        next();
        return;
      }
      moved = act;
      banner.aside();
      busy = true;
      int its = ++serial;
      main.postDelayed(() -> {
        if (its != serial || turn == null) return;
        busy = false;
        queue.addFirst(act);
        next();
      }, ASIDE_MS);
      return;
    }
    if (!may(x, y) || (swipe && !may(toX, toY))) {
      refuse();
      next();
      return;
    }
    busy = true;
    int mine = ++serial;
    main.postDelayed(stuck, STUCK_MS);
    AccessibilityWindowInfo window = at(x, y);
    int seen = window == null ? -1 : window.getId();
    pictured(seen, open -> {
      if (mine != serial || turn == null) return;
      // The owner touched it meanwhile: theirs goes first.
      if (turn.waits(clock())) {
        done(mine);
        return;
      }
      if (!open || !still(seen, x, y) || (swipe && !may(toX, toY))) {
        refuse();
        done(mine);
        return;
      }
      Path path = new Path();
      path.moveTo(x, y);
      if (swipe) path.lineTo(toX, toY);
      long ms = swipe ? Math.max(100, Math.min(1500, act.ms)) : act.kind.equals("hold") ? 700 : 60;
      ownUntil = clock() + ms + STUCK_MS;
      boolean taken = dispatchGesture(new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(path, 0, ms)).build(), new GestureResultCallback() {
        @Override public void onCompleted(GestureDescription gesture) {
          ownUntil = clock() + ECHO_MS;
          done(mine);
        }

        // The owner's finger came down meanwhile: theirs goes first.
        @Override public void onCancelled(GestureDescription gesture) {
          ownUntil = 0;
          touched();
          done(mine);
        }
      }, main);
      if (!taken) {
        ownUntil = 0;
        done(mine);
      }
    });
  }

  private void done(int mine) {
    if (mine != serial) return;
    main.removeCallbacks(stuck);
    busy = false;
    // A page that opens in the same window is not told of.
    main.removeCallbacks(after);
    main.postDelayed(after, AFTER_MS);
    next();
  }

  // The picture took a while, and another window may have come up since, as a question to install or to
  // allow: all is asked again just before the finger goes down, and that it is the window looked at.
  private boolean still(int seen, int x, int y) {
    fresh();
    if (locked() || banner == null || banner.holds(x, y)) return false;
    AccessibilityWindowInfo now = at(x, y);
    return now != null && now.getId() == seen && may(x, y);
  }

  // Whether what is in front, and what is there, both let them.
  private boolean may(int x, int y) {
    if (Rules.of(places.read(front(), -1, -1), known) != null) return false;
    AccessibilityWindowInfo at = at(x, y);
    if (at != null && at.getType() == AccessibilityWindowInfo.TYPE_INPUT_METHOD) return !secretField();
    return Rules.of(places.read(at, x, y), known) == null;
  }

  // Whether what is written now goes to a field for a password, or one Android calls sensitive.
  private boolean secretField() {
    AccessibilityNodeInfo field = findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
    // Not known which: taken for one.
    if (field == null) return true;
    return field.isPassword() || (Build.VERSION.SDK_INT >= 34 && field.isAccessibilityDataSensitive());
  }

  private void type(String said) {
    String text = said.length() > MOST_WORDS ? said.substring(0, MOST_WORDS) : said;
    AccessibilityNodeInfo field = findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
    if (text.isEmpty() || field == null || !field.isEditable() || secretField() || Rules.of(places.read(front(), -1, -1), known) != null) {
      refuse();
      return;
    }
    CharSequence was = field.isShowingHintText() || field.getText() == null ? "" : field.getText();
    int from = Math.min(field.getTextSelectionStart(), field.getTextSelectionEnd()), to = Math.max(field.getTextSelectionStart(), field.getTextSelectionEnd());
    if (from < 0 || to > was.length()) from = to = was.length();
    Bundle all = new Bundle();
    all.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, was.subSequence(0, from) + text + was.subSequence(to, was.length()));
    if (!field.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, all)) return;
    Bundle place = new Bundle();
    place.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_START_INT, from + text.length());
    place.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_END_INT, from + text.length());
    field.performAction(AccessibilityNodeInfo.ACTION_SET_SELECTION, place);
  }

  private interface Pictured {
    void is(boolean open);
  }

  // A window that keeps itself out of pictures (a bank's, a password manager's) is black for them, and
  // takes no tap of theirs. Android 14 and later say it of a window; before, the lists of Rules alone.
  private void pictured(int window, Pictured told) {
    if (Build.VERSION.SDK_INT < 34 || window < 0) {
      told.is(window >= 0);
      return;
    }
    takeScreenshotOfWindow(window, getMainExecutor(), new TakeScreenshotCallback() {
      @Override public void onSuccess(ScreenshotResult picture) {
        picture.getHardwareBuffer().close();
        told.is(true);
      }

      @Override public void onFailure(int why) {
        // Asked again too soon: the same a moment later, once.
        if (why == ERROR_TAKE_SCREENSHOT_INTERVAL_TIME_SHORT) main.postDelayed(() -> again(window, told), 400);
        else told.is(false);
      }
    });
  }

  private void again(int window, Pictured told) {
    takeScreenshotOfWindow(window, getMainExecutor(), new TakeScreenshotCallback() {
      @Override public void onSuccess(ScreenshotResult picture) {
        picture.getHardwareBuffer().close();
        told.is(true);
      }

      @Override public void onFailure(int why) {
        told.is(false);
      }
    });
  }
}
