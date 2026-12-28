// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package app.erevos.help;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * What was opened while someone helped, kept on this phone alone for KEPT_MS: Main shows it. Never who
 * helped: this app has no lock, and a name here would say who is in Erevos, in a second space too.
 */
final class Opened {
  static final long KEPT_MS = 30L * 24 * 60 * 60_000;
  private static final int MOST_TIMES = 50;
  private static final int MOST_EACH = 200;

  /** One time someone helped: from when, and when each thing opened. */
  static final class Time {
    long at;
    final List<Long> when = new ArrayList<>();
    final List<String> what = new ArrayList<>();
  }

  private final SharedPreferences kept;

  Opened(Context context) {
    kept = context.getSharedPreferences("opened", Context.MODE_PRIVATE);
  }

  synchronized List<Time> read(long now) {
    List<Time> all = new ArrayList<>();
    try {
      JSONArray times = new JSONArray(kept.getString("times", "[]"));
      for (int i = 0; i < times.length(); i++) {
        JSONObject one = times.getJSONObject(i);
        Time time = new Time();
        time.at = one.getLong("at");
        // From a clock set ahead since too: it would stay for ever.
        if (now - time.at > KEPT_MS || time.at - now > KEPT_MS) continue;
        JSONArray items = one.getJSONArray("items");
        for (int j = 0; j < items.length(); j++) {
          time.when.add(items.getJSONArray(j).getLong(0));
          time.what.add(items.getJSONArray(j).getString(1));
        }
        all.add(time);
      }
    } catch (JSONException e) {
      return new ArrayList<>();
    }
    return all;
  }

  synchronized void begin(long now) {
    List<Time> all = read(now);
    Time time = new Time();
    time.at = now;
    all.add(time);
    while (all.size() > MOST_TIMES) all.remove(0);
    write(all);
  }

  synchronized void add(String what, long now) {
    List<Time> all = read(now);
    if (all.isEmpty()) return;
    Time last = all.get(all.size() - 1);
    int n = last.what.size();
    if (n >= MOST_EACH || (n > 0 && last.what.get(n - 1).equals(what))) return;
    last.when.add(now);
    last.what.add(what);
    write(all);
  }

  synchronized void forget() {
    kept.edit().clear().commit();
  }

  private void write(List<Time> all) {
    JSONArray times = new JSONArray();
    try {
      for (Time time : all) {
        JSONArray items = new JSONArray();
        for (int i = 0; i < time.what.size(); i++) items.put(new JSONArray().put(time.when.get(i)).put(time.what.get(i)));
        times.put(new JSONObject().put("at", time.at).put("items", items));
      }
    } catch (JSONException e) {
      return;
    }
    kept.edit().putString("times", times.toString()).commit();
  }
}
