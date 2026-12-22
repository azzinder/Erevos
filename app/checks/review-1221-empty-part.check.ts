// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The check of a backup made by hand counts an empty part as damaged, whatever its sample reads.
// (12-21 AI-assisted security review.)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { backupKey, makeBackup } from '../lock/backup';
import { checkBackup, checkedWhole } from '../lib/backup-check';
import { blobs, phone, wipe } from './review-1221-common';
import { randomBytes } from '../lib/crypto';

test('a backup made by hand with one empty part is not found whole', async () => {
  wipe();
  await phone();
  // Six large files, for several parts of 4 MB.
  for (let i = 0; i < 6; i++) blobs.set(`erevos-file-${String(i).padStart(4, "0")}aaaaaaaaaaaaaaaaaaaaaaaaaaaa`, randomBytes(3 * 1024 * 1024));
  const key = await backupKey('hand-pass');
  const shelf = new Map<string, Uint8Array>();
  let n = 0;
  const bytes = await makeBackup(key, { parts: async (part) => { const name = `erevos-backup-2026-06-01-0312.part${++n}.erevos`; shelf.set(name, part); return name; } });
  const name = 'erevos-backup-2026-06-01-0312.erevos';
  shelf.set(name, bytes);
  assert.ok(n >= 4, `parts: ${n}`);
  // One part empty, as another app's folder gives it back before it sent it on.
  const empty = 'erevos-backup-2026-06-01-0312.part3.erevos';
  shelf.set(empty, new Uint8Array(0));
  const files = { sizes: new Map([...shelf].map(([k, v]) => [k, v.length])), read: async (k: string) => shelf.get(k) ?? null };
  // The sample of 2 does not fall on the empty one (the random number is always 0: the first two).
  const checked = await checkBackup(files, name, key, 2, Date.now(), () => 0);
  assert.equal(checkedWhole(checked), false, `the check said whole: ${JSON.stringify(checked)}`);
});
