// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/**
 * How long the shell waits for a WebDAV server (main.js webdav), as app/lib/server-silence.ts does on
 * the phone: SILENT_MS without a sign of life, and for a file that goes the time its size takes at
 * SLOWEST besides. A server that took the connection and then said nothing was waited for with no
 * end, and every backup after it (#281). The page waits for the shell, which has the whole answer
 * before the page has any of it.
 */
'use strict';

const SILENT_MS = 3 * 60_000;
const SLOWEST = 8 * 1024;

const waitFor = (sent) => SILENT_MS + Math.ceil((sent * 1000) / SLOWEST);

/** Calls `end` once `ms` pass with no `alive()`; `done()` when it is over. */
function silence(ms, end) {
  let timer = null;
  let over = false;
  const done = () => {
    over = true;
    clearTimeout(timer);
  };
  const alive = () => {
    if (over) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      over = true;
      end();
    }, ms);
  };
  alive();
  return { alive, done };
}

module.exports = { SILENT_MS, SLOWEST, waitFor, silence };
