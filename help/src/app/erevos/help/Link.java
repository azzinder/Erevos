// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package app.erevos.help;

import android.app.Service;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.Message;
import android.os.Messenger;
import android.os.Process;
import android.os.RemoteException;

/**
 * How Erevos on this phone speaks to this app (erevos-device Help.kt), and nobody else: each word is
 * taken only from an app signed with this one's key, as Android says who sent it. The owner's «yes»
 * is asked in Erevos, which knows who is who; this app keeps the limits. One Erevos at a time: the one
 * that began is the one that goes on, and as it goes, the help ends.
 *
 * To here: HELLO; ASKS {who}; BEGIN {who, ms}; ACT {kind, x, y, toX, toY, ms, text}; END.
 * From here: READY {allowed}; STATE {left, blocked, waits}; ENDED {why}; REFUSED.
 */
public final class Link extends Service {
  static final int HELLO = 1, ASKS = 2, BEGIN = 3, ACT = 4, END = 5;
  static final int READY = 11, STATE = 12, ENDED = 13, REFUSED = 14;
  /** What the words mean may change: said in READY, for an Erevos that is older or newer. */
  static final int VERSION = 1;

  private Messenger said;
  // Who listens, and who began: the binder that answers it.
  private Messenger heard;
  private IBinder began;
  private Banner question;
  private final IBinder.DeathRecipient died = () -> new Handler(Looper.getMainLooper()).post(this::left);

  @Override public void onCreate() {
    super.onCreate();
    said = new Messenger(new Handler(Looper.getMainLooper()) {
      @Override public void handleMessage(Message message) {
        // The bundle is not opened for a stranger.
        if (ours(message.sendingUid)) take(message.what, message.getData(), message.replyTo);
      }
    });
    Hand.changed = this::ready;
  }

  private boolean ours(int uid) {
    if (uid == Process.myUid()) return true;
    return uid >= 0 && getPackageManager().checkSignatures(uid, Process.myUid()) == PackageManager.SIGNATURE_MATCH;
  }

  @Override public IBinder onBind(Intent intent) {
    return said.getBinder();
  }

  @Override public boolean onUnbind(Intent intent) {
    left();
    return false;
  }

  @Override public void onDestroy() {
    left();
    Hand.changed = null;
    super.onDestroy();
  }

  private void left() {
    if (began != null && Hand.now != null) Hand.now.end(Hand.Why.EREVOS);
    began = null;
    closeQuestion();
    if (heard != null) heard.getBinder().unlinkToDeath(died, 0);
    heard = null;
  }

  private void take(int what, Bundle words, Messenger from) {
    if (from == null) return;
    Hand hand = Hand.now;
    switch (what) {
      case HELLO:
        if (heard != null && heard.getBinder() != from.getBinder()) {
          // Another edition: not while one helps through the first.
          if (began != null) return;
          heard.getBinder().unlinkToDeath(died, 0);
        }
        if (heard == null || heard.getBinder() != from.getBinder()) {
          try {
            from.getBinder().linkToDeath(died, 0);
          } catch (RemoteException e) {
            return;
          }
        }
        heard = from;
        ready();
        break;
      case ASKS: {
        if (hand == null || hand.helped() || !same(from)) return;
        closeQuestion();
        String who = words.getString("who", "");
        String app = words.getString("app", "");
        if (who.isEmpty() || !known(app)) return;
        question = new Banner(hand, () -> { }, () -> { });
        question.asks(who, () -> {
          Intent open = new Intent(Intent.ACTION_MAIN).setClassName(app, app + ".MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
          try {
            hand.startActivity(open);
          } catch (RuntimeException e) {
            // Gone since.
          }
        });
        break;
      }
      case BEGIN: {
        closeQuestion();
        if (!same(from)) return;
        String who = words.getString("who", "");
        boolean on = hand != null && !who.isEmpty() && began == null && hand.begin(who, words.getLong("ms", 0), new Hand.Told() {
          @Override public void state(long left, boolean blocked, boolean waits) {
            Bundle how = new Bundle();
            how.putLong("left", left);
            how.putBoolean("blocked", blocked);
            how.putBoolean("waits", waits);
            tell(STATE, how);
          }

          @Override public void ended(Hand.Why why) {
            began = null;
            Bundle how = new Bundle();
            how.putString("why", why.name());
            tell(ENDED, how);
          }
        });
        if (on) began = from.getBinder();
        else tell(REFUSED, new Bundle());
        break;
      }
      case ACT: {
        if (hand == null || began == null || from.getBinder() != began) return;
        Hand.Act act = new Hand.Act();
        act.kind = words.getString("kind", "");
        act.x = part(words.getDouble("x", -1));
        act.y = part(words.getDouble("y", -1));
        act.toX = part(words.getDouble("toX", -1));
        act.toY = part(words.getDouble("toY", -1));
        act.ms = words.getInt("ms", 0);
        act.text = words.getString("text", "");
        boolean placed = act.kind.equals("tap") || act.kind.equals("hold") || act.kind.equals("swipe");
        if (placed && (act.x < 0 || act.y < 0 || (act.kind.equals("swipe") && (act.toX < 0 || act.toY < 0)))) return;
        hand.act(act);
        break;
      }
      case END:
        closeQuestion();
        if (hand != null && began != null && from.getBinder() == began) hand.end(Hand.Why.EREVOS);
        break;
      default:
        break;
    }
  }

  private static float part(double of) {
    return of >= 0 && of <= 1 ? (float) of : -1;
  }

  private boolean same(Messenger from) {
    return heard != null && heard.getBinder() == from.getBinder();
  }

  private static boolean known(String app) {
    for (String one : Places.EREVOS) if (one.equals(app)) return true;
    return false;
  }

  private void closeQuestion() {
    if (question != null) question.close();
    question = null;
  }

  private void ready() {
    Bundle how = new Bundle();
    how.putBoolean("allowed", Hand.now != null);
    how.putInt("version", VERSION);
    tell(READY, how);
  }

  private void tell(int what, Bundle how) {
    if (heard == null) return;
    Message message = Message.obtain(null, what);
    message.setData(how);
    try {
      heard.send(message);
    } catch (RemoteException e) {
      // Its end is heard by itself (died).
    }
  }
}
