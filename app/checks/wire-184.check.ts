// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #184 a colour for each person in a group, #185 the message gone to lights up in it, #186 a Matrix
// message whose key has not come shows calm (his card «Ναι, όλα όπως είναι»); #187 a chat says when
// their devices changed (his card «Και στο Erevos»).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { litGlow, personHue, personIndex, personInk, PERSON_DARK, PERSON_LIGHT } from '../lib/person-colour';
import { theirsTile } from '../theme/bubbles';
import { CLEAR } from '../theme/clear';
import { buildColors, contrast, PALETTE_CHOICES, STYLES, takesGlass } from '../theme/colors';
import { GLASS_KINDS, withLook } from '../theme/glass';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const KEYS = Array.from({ length: 60 }, (_, i) => (i * 2654435761).toString(16).padStart(64, String(i % 10)));

test('#184: a person always has the same one of six colours, and the six are spread', () => {
  assert.equal(PERSON_LIGHT.length, 6);
  assert.equal(PERSON_DARK.length, 6);
  const seen = new Set<number>();
  for (const key of KEYS) {
    const i = personIndex(key);
    assert.ok(i >= 0 && i < 6);
    assert.equal(personIndex(key), i);
    seen.add(i);
  }
  assert.equal(seen.size, 6);
  assert.equal(personHue(KEYS[0], { text: '#111111' }), PERSON_LIGHT[personIndex(KEYS[0])]);
  assert.equal(personHue(KEYS[0], { text: '#F5F5F5' }), PERSON_DARK[personIndex(KEYS[0])]);
});

test('#184: their name in their colour reads on their tile in every look; Clear view keeps its own ink', () => {
  let looks = 0;
  const tryLook = (c: ReturnType<typeof buildColors>, where: string) => {
    const t = theirsTile(c);
    if (!t) return;
    looks++;
    for (const key of KEYS.slice(0, 12)) {
      const ink = personInk(key, c);
      for (const ground of [t.tile, t.top, t.foot]) assert.ok(contrast(ink, ground) >= 4.5, `${where}: ${ink} on ${ground}`);
    }
  };
  for (const style of STYLES) {
    for (const scheme of ['light', 'dark'] as const) {
      for (const palette of PALETTE_CHOICES) {
        const c = buildColors(style, scheme, palette, { customAccent: '#0EA5E9', frameText: 'palette' });
        tryLook(c, `${style} ${scheme} ${palette}`);
        if (takesGlass(style)) for (const glassKind of GLASS_KINDS) tryLook(withLook(c, { look: 'glass', style, scheme, palette, customAccent: '#0EA5E9', glassKind, blur: false }), `${style} ${scheme} ${palette} glass ${glassKind}`);
      }
    }
  }
  assert.ok(looks > 100);
  assert.ok(CLEAR.light);
});

test('#185: the lit message takes the writer\'s colour, with a glow only while motion is on', () => {
  assert.deepEqual(litGlow('#2B8A3E', false), { borderWidth: 2, borderColor: '#2B8A3E' });
  assert.match(String(litGlow('#2B8A3E', true).boxShadow), /0px 0px 22px 4px rgba\(43, 138, 62, 0\.55\)/);
  assert.match(read('components/group-messages.tsx'), /const their = personDrawn\(colors, look, m\.from, pickedColour\(info\?\.colours, m\.from\)\);\s+return litGlow\(their\.ink, moving, their\.glow\);/);
  assert.match(read('components/chat-thread-lines.tsx'), /litGlow\(message\.mine \? colors\.primary : personInk\(message\.peer, colors\), moving\)/);
  assert.match(read('components/matrix-message.tsx'), /lit && \(mine \? litGlow\(colors\.primary, moving\) : litGlow\(their\.ink, moving, their\.glow\)\)/);
});

test('#184: groups colour the name, the edge and the face ring; Matrix and XMPP the name', () => {
  const group = read('components/group-chat.tsx');
  assert.match(group, /borderLeftWidth: PERSON_EDGE, borderLeftColor: their\.ink/);
  assert.match(group, /borderColor: m\.me \|\| !m\.about \|\| isClearColors\(colors\) \? 'transparent' : personHue\(m\.about\.id, colors, pickedColour\(info\.colours, m\.about\.id\)\)/);
  assert.match(read('components/matrix-message.tsx'), /: their\.ink\} numberOfLines=\{1\} style=\{\{ fontWeight: '700' \}\}/);
  assert.match(read('app/xmpp-chat.tsx'), /color=\{their\.ink\}/);
});

test('#186: a Matrix message whose key has not come is calm, dashed, and says why on a tap', () => {
  const m = read('components/matrix-message.tsx');
  assert.match(m, /message\.locked \? \(\s*<LockedPart onAsk=\{onAskKey\} \/>/);
  assert.match(m, /t\('Ask for it again'\)/);
  assert.match(m, /borderStyle: 'dashed' as const/);
  assert.match(m, /t\('This message did not open here'\)/);
  assert.match(m, /accessibilityState=\{\{ expanded: why \}\}/);
  assert.doesNotMatch(m, /Locked: the key for this message/);
});

test('#187: a newer list that replaces an entry is a change of devices; a first one is not', async () => {
  const { devicesChanged } = await import('../lib/device-list');
  const { toBase64Url, utf8Encode } = await import('../lib/crypto');
  const listOf = (ids: string[]) => ({ b: toBase64Url(utf8Encode(JSON.stringify({ t: 'erevos devices', v: 1, a: 'a'.repeat(64), n: 1, d: ids.map((i) => ({ i, b: 'QQ', f: 1 })) }))) });
  const body = (ids: string[], n = 2) => ({ a: 'a'.repeat(64), n, d: ids.map((i) => ({ i, b: 'QQ', f: 1 })) });
  const ids = ['1', '2', '3', '4'].map((c) => c.repeat(64));
  assert.equal(devicesChanged(undefined, body(ids)), false);
  assert.equal(devicesChanged(listOf(ids), body(ids)), false);
  assert.equal(devicesChanged(listOf(ids), body([...ids.slice(0, 3), '5'.repeat(64)])), true);
});

test('#187: the chat says it, asks once before a send or a call, and taking it in stops both', () => {
  const chat = read('app/chat.tsx');
  assert.equal(chat.match(/if \(!\(await devicesBeforeSend\((to|peer)\)\)\) return;/g)?.length, 4);
  assert.match(chat, /devicesAt=\{selectedDevicesAt\}/);
  assert.match(chat, /text: t\('Send anyway'\),\s*onPress: \(\) => \{\s*void e2e\.seeDevices\(identity\)/);
  const e2e = read('lib/e2e.ts');
  assert.match(e2e, /if \(contact\.list \? devicesChanged\(contact\.list, body\) : firstListIsNew\(contact\.dvAt, body\.n\)\) learned\.devicesAt = Date\.now\(\);/);
  assert.match(e2e, /return contact\.devicesAt > Math\.max\(contact\.devicesSeen \?\? 0, contact\.verified \?\? 0\) \? contact\.devicesAt : 0;/);
  const data = read('lock/e2e-data.ts');
  assert.match(data, /isTime\(v\.devicesAt\) && v\.devicesAt > 0 \? \{ devicesAt: v\.devicesAt \}/);
});

test('#187: a first list counts as a device linked only when signed well after the contact was first known to speak of devices (FABLE! φ1)', async () => {
  const { FIRST_LIST_AFTER, firstListIsNew } = await import('../lib/device-list');
  const known = 1_800_000_000_000;
  // The list they already had when the chat began, or one signed moments after: no change.
  assert.equal(firstListIsNew(known, known - 86_400_000), false);
  assert.equal(firstListIsNew(known, known + FIRST_LIST_AFTER), false);
  // Signed later than the margin: a device linked since.
  assert.equal(firstListIsNew(known, known + FIRST_LIST_AFTER + 1), true);
  // A contact from before the time was kept: nothing to measure against.
  assert.equal(firstListIsNew(undefined, known), false);
});

test('#187: a contact from before the update is measured from the update on: the first device they link then is seen, one they had already is not (FABLE! φ1)', async () => {
  const { FIRST_LIST_AFTER, firstListIsNew, knownSince } = await import('../lib/device-list');
  const now = 1_800_000_000_000;
  // New to devices: from now. Known and timed: kept. With a list held: nothing to set.
  assert.equal(knownSince({}, now), now);
  assert.equal(knownSince({ dv: 0, dvAt: now - 5 }, now), now - 5);
  assert.equal(knownSince({ dv: 3, list: {} }, now), undefined);
  // From before the time was kept: they speak of devices, no time, no list yet.
  const since = knownSince({ dv: 0 }, now)!;
  assert.equal(since, now);
  // A device they link days after the update: raised. One they had before it: not raised.
  assert.equal(firstListIsNew(since, now + 3 * 86_400_000), true);
  assert.equal(firstListIsNew(since, now - 30 * 86_400_000), false);
  assert.equal(firstListIsNew(since, now + FIRST_LIST_AFTER), false);
  const e2e = read('lib/e2e.ts');
  assert.match(e2e, /learned\.dvAt = knownSince\(contact, Date\.now\(\)\);/);
});

test('#187: contacts from before the update are stamped when the chats open, not at their next message, so a quiet one who links a device and then writes is seen (FABLE! φ1b)', async () => {
  const { firstListIsNew, stampKnown } = await import('../lib/device-list');
  const open = 1_800_000_000_000;
  const before = [
    { id: 'quiet', dv: 0 },
    { id: 'timed', dv: 2, dvAt: open - 9 },
    { id: 'listed', dv: 3, list: { n: 5 } },
    { id: 'old', dv: undefined },
  ];
  const after = stampKnown(before, open)!;
  // Only the one that speaks of devices with no time and no list is given the time; the rest are the same objects.
  assert.deepEqual(after.map((c) => (c as { dvAt?: number }).dvAt), [open, open - 9, undefined, undefined]);
  assert.ok(after[1] === before[1] && after[2] === before[2] && after[3] === before[3]);
  // Opened again: nothing to stamp, so nothing is written.
  assert.equal(stampKnown(after, open + 1), null);
  // The quiet contact's first message days later carries a list signed then: raised, measured against the kept time.
  assert.equal(firstListIsNew((after[0] as { dvAt?: number }).dvAt, open + 4 * 86_400_000), true);
  // A device they had before the update: signed before the stamp, no alarm.
  assert.equal(firstListIsNew((after[0] as { dvAt?: number }).dvAt, open - 86_400_000), false);
  const e2e = read('lib/e2e.ts');
  // In open(), before anything is taken in, and kept.
  assert.match(e2e, /const stamped = stampKnown\(data\.contacts, Date\.now\(\)\);\s+if \(stamped\) \{\s+data = \{ \.\.\.data, contacts: stamped \};\s+await store\(data\);/);
});
