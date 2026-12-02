// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  measureAppSpace,
  partsBytes,
  spaceRows,
  spaceText,
  wholeBackupAtMost,
} from "../lib/app-space";

test("what takes room: kinds in words, those of the same words together, the largest first", () => {
  const rows = spaceRows([
    { kind: "erevos-voice-", bytes: 2_000_000, files: 4 },
    { kind: "erevos-file-", bytes: 14_000_000_000, files: 3500 },
    { kind: "*.new", bytes: 10, files: 1 },
    { kind: "*.part", bytes: 4_000_000, files: 1 },
    { kind: "files/tor/", bytes: 30_000_000, files: 20 },
    { kind: "queues.journal", bytes: 5_000, files: 1 },
    { kind: "shared_prefs/", bytes: 0, files: 0 },
  ]);
  assert.deepEqual(
    rows.map((row) => [row.label, row.bytes, row.files]),
    [
      ["The Collection, and photos and files in chats", 14_000_000_000, 3500],
      ["Tor", 30_000_000, 20],
      ["Left over from writes that did not end", 4_000_010, 2],
      ["Voice messages", 2_000_000, 4],
      ["Other", 5_000, 1],
    ],
  );
  // No row says a file's name: Erevos's own lists and settings, Android's own, the rest Other.
  const named = spaceRows([
    { kind: "erevos-contacts", bytes: 30_000, files: 1 },
    { kind: "erevos-groups-", bytes: 20_000, files: 2 },
    { kind: "erevos-drop-", bytes: 9_000_000, files: 3 },
    { kind: "shared_prefs/", bytes: 4_000, files: 5 },
    { kind: "databases/", bytes: 6_000, files: 2 },
    { kind: "app_webview/", bytes: 1_000_000, files: 40 },
    { kind: "files/speech/", bytes: 80_000_000, files: 2 },
    { kind: "files/translate/", bytes: 70_000_000, files: 2 },
    { kind: "external/", bytes: 2_000, files: 1 },
    { kind: "?", bytes: 10, files: 1 },
    { kind: "files/somewhere/", bytes: 20, files: 1 },
  ]);
  assert.deepEqual(
    named.map((row) => [row.label, row.bytes, row.files]),
    [
      ["Speech model, for In words", 80_000_000, 2],
      ["Translation model", 70_000_000, 2],
      ["Photos and videos taken while Erevos was locked", 9_000_000, 3],
      ["Android's own files for Erevos", 1_010_000, 47],
      ["Contacts, chats and settings, encrypted", 50_000, 3],
      ["Erevos's folder in the phone's storage", 2_000, 1],
      ["Other", 30, 2],
    ],
  );
  for (const row of named) assert.doesNotMatch(row.label, /erevos-|\/|_|\?/);
  assert.equal(spaceText(15_250_000_000), "15.3 GB");
  assert.equal(spaceText(240_400_000), "240 MB");
  assert.equal(spaceText(300), "1 KB");
});

test("what takes room is not measured where there is no phone module for it", async () => {
  assert.equal(await measureAppSpace(), null);
});

test("what a backup made whole holds at most: the photos, files and voice messages, and nothing else measured", async () => {
  assert.equal(
    partsBytes([
      { kind: "erevos-file-", bytes: 5_000_000_000, files: 76_000 },
      { kind: "erevos-voice-", bytes: 20_000_000, files: 40 },
      { kind: "erevos-page-", bytes: 9_000_000, files: 300 },
      { kind: "files/tor/", bytes: 30_000_000, files: 20 },
      { kind: "cache/", bytes: 700_000_000, files: 9 },
    ]),
    5_020_000_000,
  );
  assert.equal(partsBytes([]), 0);
  // Not said where it cannot be measured.
  assert.equal(await wholeBackupAtMost(), null);
});
