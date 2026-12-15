// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { linkKind } from '../lib/link-kind';
import { randomBytes } from '../lib/crypto';
import { EMPTY_GROUPS } from '../lock/group-data';
import { Groups, type GroupTransport } from '../lib/groups';
import { chatsNoted, cleanError, debugLogEntries, debugLogHidden, debugLogOn, debugLogText, FILE, moreText, note, noteAt, noteError, notePlace, noteStall, openDebugLog, setDebugLog, slowStep, SLOW_AGAIN_MS, SLOW_STEP_MS, stallOf, STALL_EVERY_MS, timedStep } from '../lib/debug-log';
import type { E2E } from '../lib/e2e';
import { readFile } from '../lib/files';
import { OPEN_NOTED, setAppShown, tellOpenLater } from '../lib/receiver';
import { setCurrentSpace } from '../lock/keys';

// The log for testing (lib/debug-log.ts): off unless turned on, the open space's own, nothing of
// what a message says, nor names, numbers, addresses or links, and nothing while hidden chats are open.

const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

async function openSpace(space: number, key: Uint8Array): Promise<() => void> {
  setCurrentSpace(space, key);
  const close = openDebugLog();
  await settle();
  return () => {
    close();
    setCurrentSpace(null);
  };
}

test('what is said beside a note: numbers, yes or no and short lowercase words only', () => {
  assert.equal(moreText({ count: 3, ok: true, way: 'relay-lora', none: null }), 'count=3 ok=yes way=relay-lora none=-');
  assert.equal(moreText({ host: 'erevos.lphl.nekten.eu', mail: 'a@b', name: 'Nikos', path: 'content/x', long: 'a'.repeat(41) }), 'host=? mail=? name=? path=? long=?');
  assert.equal(moreText({ 'Bad Name': 1 }), undefined);
  assert.equal(moreText(undefined), undefined);
});

test('an error keeps no address, link, quoted text, long number or key', () => {
  const said = cleanError(new Error('Cannot reach wss://erevos.lphl.nekten.eu:443/queue for "Maria" at 62.83.139.124, user nekten@example.org, phone 6912345678, key 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822c'));
  for (const gone of ['erevos', 'lphl', 'Maria', '62.83', 'nekten', '6912345678', '9f86d081']) assert.ok(!said.includes(gone), `${gone} in ${said}`);
  assert.ok(said.startsWith('Error: Cannot reach'), said);
  const typed = new TypeError('Network request failed');
  assert.equal(cleanError(typed), 'TypeError: Network request failed');
  assert.equal(cleanError('plain words'), 'Error: plain words');
  assert.ok(cleanError(new Error('x '.repeat(500))).length <= 170);
  // Names, other languages, phone numbers and host names are not ours to trust.
  assert.equal(cleanError(new Error('No contact Maria Papadopoulou in group Οικογένεια')), 'Error: No contact … in group …');
  assert.equal(cleanError(new Error('call to +30 694 123 456 failed')), 'Error: call to … 694 … failed');
  assert.equal(cleanError(new Error('Αποτυχία για τον Γιώργο')), 'Error: …');
  assert.equal(cleanError(new Error('Unable to resolve host erevos-lphl: No address')), 'Error: Unable to resolve host … address');
  assert.equal(cleanError(new Error('Server said 423, try again in 30 s.')), 'Error: Server said 423, try again in 30 s.');
});

test('off unless turned on, then the open space notes; turned off, all of it goes', async () => {
  const key = randomBytes(32);
  const close = await openSpace(0, key);
  try {
    assert.equal(debugLogOn(), false);
    note('app', 'front');
    assert.deepEqual(debugLogEntries(), []);
    await setDebugLog(true);
    assert.equal(debugLogOn(), true);
    note('collection', 'delete-said', { outcome: 'deleted' });
    noteError('backup', new Error('Server said 423 for https://cloud.example.org/x'));
    const entries = debugLogEntries();
    assert.deepEqual(
      entries.map(([, area, what, more]) => [area, what, more]),
      [
        ['log', 'on', undefined],
        ['collection', 'delete-said', 'outcome=deleted'],
        ['backup', 'error', 'Error: Server said 423 for …'],
      ],
    );
    assert.match(debugLogText('head'), /^head\n.* log on\n.* collection delete-said outcome=deleted\n/);
    // Words that are not short lowercase ones are never noted.
    note('Bad Area', 'x');
    note('app', 'with space');
    assert.equal(debugLogEntries().length, 3);
    await setDebugLog(false);
    assert.equal(debugLogOn(), false);
    assert.deepEqual(debugLogEntries(), []);
  } finally {
    close();
  }
});

test('kept with the space, read again as it opens, and nothing of it is readable with another key', async () => {
  const key = randomBytes(32);
  let close = await openSpace(1, key);
  await setDebugLog(true);
  // Long words, so random ciphertext can never hold them by chance (four letters could).
  note('send', 'went-plainly-here', { way: 'relay-plainly-here' });
  close();
  await settle();
  const raw = await readFile(FILE);
  assert.ok(raw);
  assert.ok(!raw.includes('went-plainly-here') && !raw.includes('relay-plainly-here'));
  close = await openSpace(1, key);
  try {
    assert.equal(debugLogOn(), true);
    assert.ok(debugLogEntries().some(([, area, what]) => area === 'send' && what === 'went-plainly-here'));
  } finally {
    await setDebugLog(false);
    close();
  }
  close = await openSpace(1, randomBytes(32));
  try {
    assert.equal(debugLogOn(), false);
    assert.deepEqual(debugLogEntries(), []);
  } finally {
    close();
  }
});

test('the file is the same size whether a space keeps a log or none does', async () => {
  const key = randomBytes(32);
  const close = await openSpace(2, key);
  try {
    await setDebugLog(false);
    const off = (await readFile(FILE))!.length;
    await setDebugLog(true);
    for (let i = 0; i < 50; i++) note('app', 'front', { i });
    await setDebugLog(true);
    note('app', 'behind');
    close();
    await settle();
    const on = (await readFile(FILE))!.length;
    assert.ok(Math.abs(on - off) < 64, `${off} ${on}`);
  } finally {
    setCurrentSpace(null);
  }
  const again = await openSpace(2, key);
  await setDebugLog(false);
  again();
});

test('nothing a chat does is noted while hidden chats are open, and what pairs stays whole', async () => {
  const close = await openSpace(3, randomBytes(32));
  try {
    await setDebugLog(true);
    note('app', 'behind', undefined, true);
    debugLogHidden(true);
    note('send', 'went', { way: 'relay' });
    noteError('receive', new Error('lost'));
    // What says nothing of a chat is noted all the same, so nothing is missing from a pair.
    note('app', 'front', undefined, true);
    note('app', 'behind', undefined, true);
    // A question asked before hidden chats opened keeps its answer.
    debugLogHidden(false);
    const noted = chatsNoted();
    note('collection', 'delete-ask', { count: 1 }, noted);
    debugLogHidden(true);
    note('collection', 'delete-said', { outcome: 'deleted' }, noted);
    debugLogHidden(false);
    note('app', 'front', undefined, true);
    assert.deepEqual(
      debugLogEntries().map(([, area, what]) => `${area} ${what}`),
      ['log on', 'app behind', 'app front', 'app behind', 'collection delete-ask', 'collection delete-said', 'app front'],
    );
    await setDebugLog(false);
  } finally {
    close();
  }
});

test('what notes twice with a wait between notes both where it began, or neither, and never in another space (#227)', async () => {
  const lines = () => debugLogEntries().map(([, area, what, more]) => `${area} ${what}${more ? ` ${more}` : ''}`);
  // A chat with this many contacts due to hear that it opened (E2E.openDue), and nothing else.
  const due = (n: number) => ({ openDue: () => Array.from({ length: n }, (_, i) => `contact-${i}`) }) as unknown as E2E;
  // Erevos comes to the front, or the password screen leaves.
  const front = () => {
    setAppShown(false);
    setAppShown(true);
  };
  const close = await openSpace(4, randomBytes(32));
  let place = notePlace();
  try {
    await setDebugLog(true);
    // Asked with no hidden chats open: its second note comes though they opened meanwhile.
    place = notePlace();
    noteAt(place, 'seen', 'open-due', { n: 2 });
    debugLogHidden(true);
    noteAt(place, 'seen', 'open-told', { n: 2, of: 2 });
    // Asked while they are open: neither, though they closed meanwhile.
    const hidden = notePlace();
    noteAt(hidden, 'seen', 'open-due', { n: 9 });
    debugLogHidden(false);
    noteAt(hidden, 'seen', 'open-told', { n: 9, of: 9 });
    assert.deepEqual(lines(), ['log on', 'seen open-due n=2', 'seen open-told n=2 of=2']);

    // Telling contacts that Erevos opened (lib/receiver.ts tellOpenLater): how many were due as it
    // began to show, and how many joined once their waits ended.
    front();
    const answers = new Set<string>();
    tellOpenLater(due(3), answers, 1);
    await settle();
    assert.equal(answers.size, 3);
    assert.deepEqual(lines().slice(3), ['seen open-due n=3', 'seen open-told n=3 of=3']);
    // The space's contacts found due, and hidden chats opened within the wait: the pair is whole.
    front();
    tellOpenLater(due(1), new Set(), 1);
    debugLogHidden(true);
    await settle();
    assert.deepEqual(lines().slice(5), ['seen open-due n=1', 'seen open-told n=1 of=1']);
    // Hidden chats' own contacts found due, and the hidden chats closed within the wait: nothing, not their numbers either.
    front();
    tellOpenLater(due(7), new Set(), 1);
    debugLogHidden(false);
    await settle();
    assert.equal(lines().length, 7);
    // Found due again later while Erevos shows, as a space's contacts are every 15 minutes unless
    // its hidden chats are open: told all the same, and nothing noted, so no line is ever missing
    // for when they were open.
    const later = new Set<string>();
    tellOpenLater(due(2), later, 1, Date.now() + OPEN_NOTED + 1);
    await settle();
    assert.equal(later.size, 2);
    assert.equal(lines().length, 7);
    // Still within that time of its beginning to show: noted.
    front();
    tellOpenLater(due(2), new Set(), 1, Date.now() + OPEN_NOTED - 1_000);
    await settle();
    assert.deepEqual(lines().slice(7), ['seen open-due n=2', 'seen open-told n=2 of=2']);
    // Found due here, with the waits ending once another space is open.
    front();
    tellOpenLater(due(5), new Set(), 40);
    assert.deepEqual(lines().slice(9), ['seen open-due n=5']);
  } finally {
    close();
  }
  // Another space opened meanwhile: what began in the first notes nothing in its log.
  const other = await openSpace(5, randomBytes(32));
  try {
    await setDebugLog(true);
    await new Promise((resolve) => setTimeout(resolve, 80));
    noteAt(place, 'seen', 'open-told', { n: 2, of: 2 });
    assert.deepEqual(lines(), ['log on']);
    await setDebugLog(false);
  } finally {
    other();
  }
});

test('a picked file is told by the kind of place it came from, never by its link', () => {
  assert.equal(linkKind('content://media/external/images/media/7'), 'media-images');
  assert.equal(linkKind('content://media/picker/0/com.android.providers.media.photopicker/media/1000000033'), 'photo-picker');
  assert.equal(linkKind('content://com.android.externalstorage.documents/document/primary%3ADCIM%2FCamera%2FIMG_1.jpg'), 'storage-documents');
  assert.equal(linkKind('content://com.android.providers.media.documents/document/image%3A33'), 'media-documents');
  assert.equal(linkKind('content://com.google.android.apps.photos.contentprovider/-1/1/content%3A%2F%2Fmedia'), 'google-photos');
  assert.equal(linkKind('content://com.example.files/x'), 'other-app');
  assert.equal(linkKind('file:///sdcard/x.jpg'), 'file');
  assert.equal(linkKind('nonsense'), 'other');
});

test('a stall of half a second or more is noted, with the area that noted last, the same with hidden chats open (#146)', async () => {
  // A look that comes on time, or a little late, is no stall; half a second late or more is.
  assert.equal(stallOf(1000, 1000 + STALL_EVERY_MS), 0);
  assert.equal(stallOf(1000, 1000 + STALL_EVERY_MS + 499), 0);
  assert.equal(stallOf(1000, 1000 + STALL_EVERY_MS + 500), 500);
  assert.equal(stallOf(1000, 1000 + STALL_EVERY_MS + 1234.4), 1234);
  const close = await openSpace(0, randomBytes(32));
  try {
    await setDebugLog(true);
    note('lora', 'reconnect', { status: 147 });
    const at = debugLogEntries()[1][0];
    noteStall(800, 1200, at + 1000);
    const [, area, what, more] = debugLogEntries()[2];
    assert.deepEqual([area, what], ['app', 'slow']);
    assert.equal(more, 'ms=800 front=1200 after=lora ago=200');
    // A stall is not the area that ran before the next one.
    noteStall(600, null, at + 2000);
    assert.equal(debugLogEntries()[3][3], 'ms=600 front=- after=lora ago=1400');
    // While hidden chats are open, the stall is said the same way, so its line says nothing of them.
    debugLogHidden(true);
    try {
      noteStall(700, 50, at + 3000);
      assert.equal(debugLogEntries()[4][3], 'ms=700 front=50 after=lora ago=2300');
    } finally {
      debugLogHidden(false);
    }
    await setDebugLog(false);
  } finally {
    close();
  }
});

test('only a step that took 300 ms or more is noted, with how long, and nothing of one begun with hidden chats open', async () => {
  const close = await openSpace(1, randomBytes(32));
  const realNow = Date.now;
  let clock = realNow();
  Date.now = () => clock;
  try {
    await setDebugLog(true);
    // Quick: nothing.
    const quick = slowStep('send', 'message');
    clock += SLOW_STEP_MS - 1;
    assert.equal(quick({ way: 'relay' }), SLOW_STEP_MS - 1);
    // Slow: noted once, with what is said beside it.
    const slow = slowStep('send', 'message');
    clock += 1234;
    slow({ way: 'relay' });
    slow({ way: 'relay' });
    // A step run, slow, with how it went; a failed one too, and its error goes on.
    await timedStep('net', 'xmpp-connect', async () => void (clock += 400));
    await assert.rejects(timedStep('net', 'xmpp-connect', async () => {
      clock += 500;
      throw new Error('no');
    }));
    // Begun with hidden chats open: nothing, even if they closed before it ended.
    debugLogHidden(true);
    const hidden = slowStep('chat', 'open');
    debugLogHidden(false);
    clock += 2000;
    hidden({ kind: 'contact' });
    // One that says nothing of a chat may be noted with them open; one said never to be, is not.
    debugLogHidden(true);
    const always = slowStep('list', 'rows', true);
    const never = slowStep('net', 'matrix-sync', false);
    clock += 900;
    always({ rows: 3 });
    never();
    debugLogHidden(false);
    assert.deepEqual(
      debugLogEntries().slice(1).map(([, area, what, more]) => `${area} ${what} ${more ?? ''}`),
      ['send message-slow ms=1234 way=relay', 'net xmpp-connect-slow ms=400 outcome=ok', 'net xmpp-connect-slow ms=500 outcome=failed', 'list rows-slow ms=900 rows=3'],
    );
    // Slow again and again, the same way: counted, and noted once a minute.
    const before = debugLogEntries().length;
    for (let i = 0; i < 3; i++) await timedStep('net', 'xmpp-connect', async () => void (clock += 400));
    assert.equal(debugLogEntries().length, before);
    clock += SLOW_AGAIN_MS;
    await timedStep('net', 'xmpp-connect', async () => void (clock += 400));
    assert.deepEqual(debugLogEntries().slice(before).map(([, area, what, more]) => `${area} ${what} ${more ?? ''}`), ['net xmpp-connect-slow ms=400 outcome=ok again=3']);
    // A space's groups kept open while it is closed note no slow send; the open space's do.
    const kept = new Groups(EMPTY_GROUPS, async () => undefined, async () => ({ id: '', sender: '', relay: '', relayKey: '' }));
    // Each look at the clock, 700 ms on: the send, which fails here, is slow.
    const slowSend = async (groups: Groups) => {
      Date.now = () => (clock += 700);
      try {
        await assert.rejects(groups.send('00', 'x', {} as GroupTransport));
      } finally {
        Date.now = () => clock;
      }
    };
    const quiet = debugLogEntries().length;
    await slowSend(kept);
    assert.equal(debugLogEntries().length, quiet);
    kept.slowNoted = true;
    clock += SLOW_AGAIN_MS;
    await slowSend(kept);
    assert.equal(debugLogEntries().length, quiet + 1);
    await setDebugLog(false);
  } finally {
    Date.now = realNow;
    close();
  }
});

test('slow steps are counted per space and per kind, and nothing of a closed space is kept for that', async () => {
  const realNow = Date.now;
  let clock = realNow();
  Date.now = () => clock;
  const slowOpen = (kind: string) => {
    const end = slowStep('chat', 'open');
    clock += 500;
    end({ kind });
  };
  try {
    let close = await openSpace(1, randomBytes(32));
    await setDebugLog(true);
    const start = debugLogEntries().length;
    slowOpen('contact');
    slowOpen('sms');
    slowOpen('sms');
    assert.deepEqual(debugLogEntries().slice(start).map(([, area, what, more]) => `${area} ${what} ${more ?? ''}`), ['chat open-slow ms=500 kind=contact', 'chat open-slow ms=500 kind=sms']);
    await setDebugLog(false);
    close();
    // Another space: its own count, none carried from the one before.
    close = await openSpace(2, randomBytes(32));
    await setDebugLog(true);
    const other = debugLogEntries().length;
    slowOpen('sms');
    assert.deepEqual(debugLogEntries().slice(other).map(([, area, what, more]) => `${area} ${what} ${more ?? ''}`), ['chat open-slow ms=500 kind=sms']);
    await setDebugLog(false);
    close();
  } finally {
    Date.now = realNow;
  }
  // Held weakly, by the space itself: nothing in lib/debug-log.ts keeps a space past its closing.
  const source = await import('node:fs').then((fs) => fs.readFileSync(new URL('../lib/debug-log.ts', import.meta.url), 'utf8'));
  assert.match(source, /const slowLast = new WeakMap</);
});
