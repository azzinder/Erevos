// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { busy, busyFrom, countBusy, takeBusy } from '../lib/busy';
import { linkKind } from '../lib/link-kind';
import { randomBytes } from '../lib/crypto';
import { EMPTY_GROUPS } from '../lock/group-data';
import { Groups, type GroupTransport } from '../lib/groups';
import { chatsNoted, cleanError, debugLogEntries, debugLogHidden, debugLogOn, debugLogText, FILE, lookForStalls, moreText, note, noteAt, noteError, noteFile, notePlace, noteStall, notedFile, openDebugLog, setDebugLog, slowStep, SLOW_AGAIN_MS, SLOW_STEP_MS, stallCauses, stallOf, STALL_EVERY_MS, STALL_TOGETHER_MS, timedStep } from '../lib/debug-log';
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
    assert.equal(more, 'ms=800 front=1200 after=lora ago=200 other=800');
    // A stall is not the area that ran before the next one.
    noteStall(600, null, at + 10_000);
    assert.equal(debugLogEntries()[3][3], 'ms=600 front=- after=lora ago=9400 other=600');
    // While hidden chats are open, the stall is said the same way, so its line says nothing of them.
    debugLogHidden(true);
    try {
      noteStall(700, 50, at + 20_000);
      assert.equal(debugLogEntries()[4][3], 'ms=700 front=50 after=lora ago=19300 other=700');
    } finally {
      debugLogHidden(false);
    }
    await setDebugLog(false);
  } finally {
    close();
  }
});

// Keeps this thread busy for `ms`, as Erevos's own work does.
function work(ms: number): void {
  const until = performance.now() + ms;
  while (performance.now() < until);
}

test('what kept Erevos busy is counted by kind, each its own time only, and nothing while the looks do not run', () => {
  countBusy(false);
  assert.equal(busy('crypto', () => (work(5), 7)), 7);
  assert.deepEqual(takeBusy(), {});
  countBusy(true);
  try {
    // Read as text with its decryption inside: each is its own.
    busy('data', () => {
      work(30);
      busy('crypto', () => work(60));
    });
    const both = takeBusy();
    assert.ok(both.data! >= 25 && both.data! < 55, `${both.data}`);
    assert.ok(both.crypto! >= 55, `${both.crypto}`);
    // Taken: the next starts from nothing.
    assert.deepEqual(takeBusy(), {});
    // What throws is counted too, and goes on.
    assert.throws(() => busy('store', () => {
      work(20);
      throw new Error('full');
    }), /full/);
    assert.ok(takeBusy().store! >= 15);
    // Ended twice, it is counted once; begun before the looks stopped, never.
    const drawn = busyFrom('draw');
    work(10);
    drawn();
    const once = takeBusy().draw!;
    drawn();
    assert.ok(once >= 8);
    assert.deepEqual(takeBusy(), {});
    const late = busyFrom('draw');
    countBusy(true);
    late();
    assert.deepEqual(takeBusy(), {});
  } finally {
    countBusy(false);
  }
});

test('the app seals, opens, hashes and writes base64 counted, each as what it is', async () => {
  const { aesGcmSeal, channelOpen, channelSeal, decryptText, encryptText, sha256Bytes, toBase64 } = await import('../lib/crypto');
  const key = randomBytes(32);
  const big = new Uint8Array(200_000).fill(7);
  const kinds = (run: () => unknown) => {
    countBusy(true);
    try {
      run();
      return Object.keys(takeBusy()).sort();
    } finally {
      countBusy(false);
    }
  };
  assert.deepEqual(kinds(() => channelOpen(key, 1, channelSeal(key, 1, big))), ['crypto']);
  assert.deepEqual(kinds(() => aesGcmSeal(key, randomBytes(12), big)), ['crypto']);
  assert.deepEqual(kinds(() => sha256Bytes(big)), ['crypto']);
  assert.deepEqual(kinds(() => toBase64(big)), ['data']);
  assert.deepEqual(kinds(() => decryptText(key, encryptText(key, 'a'.repeat(100_000)))), ['crypto', 'data']);
});

test('a stall says what it went to, and those one after the other are one line with how many and the longest', async () => {
  const close = await openSpace(0, randomBytes(32));
  const said = () => debugLogEntries().slice(1).map(([, area, what, more]) => `${area} ${what} ${more ?? ''}`.trim());
  try {
    await setDebugLog(true);
    const at = Date.now();
    noteStall(1000, 5000, at, { crypto: 700.4, store: 120, data: 3 });
    assert.deepEqual(said(), ['app slow ms=1000 front=5000 crypto=700 store=120 other=180']);
    // The next, soon after, goes in the same line; one of more than it lasted counts only as long as it.
    noteStall(1400, 7000, at + 2000, { crypto: 1600 });
    noteStall(600, 9000, at + 3000, {});
    assert.deepEqual(said(), ['app slow ms=1400 n=3 all=3000 over=4000 front=5000 crypto=2100 store=120 other=780']);
    // Something noted between, or a while without one, begins another line.
    note('net', 'xmpp-up');
    noteStall(500, null, at + 4000, { draw: 480 });
    noteStall(500, null, at + 4500 + STALL_TOGETHER_MS + 1, { draw: 500 });
    assert.deepEqual(said().slice(1), ['net xmpp-up', 'app slow ms=500 front=- after=net ago=' + said()[2].split('ago=')[1], 'app slow ms=500 front=- after=net ago=' + said()[3].split('ago=')[1]]);
    assert.match(said()[2], / draw=480 other=20$/);
    assert.match(said()[3], / draw=500$/);
    await setDebugLog(false);
    // Off, nothing is noted, nor does a line come back with the log on again.
    noteStall(900, null, at + 11_000, {});
    await setDebugLog(true);
    noteStall(900, null, at + 11_500, {});
    assert.deepEqual(said(), ['app slow ms=900 front=- other=900']);
    await setDebugLog(false);
  } finally {
    close();
  }
});

test('what ran while hidden chats were open, even for a moment between two looks, is never said', () => {
  countBusy(true);
  try {
    stallCauses();
    busy('crypto', () => work(15));
    assert.ok(stallCauses().crypto! > 0);
    busy('crypto', () => work(15));
    debugLogHidden(true);
    assert.deepEqual(stallCauses(), {});
    busy('crypto', () => work(15));
    assert.deepEqual(stallCauses(), {});
    busy('crypto', () => work(15));
    debugLogHidden(false);
    // Closed since the last look: what ran before they closed is among it.
    assert.deepEqual(stallCauses(), {});
    debugLogHidden(true);
    debugLogHidden(false);
    busy('crypto', () => work(15));
    assert.deepEqual(stallCauses(), {});
    busy('crypto', () => work(15));
    assert.ok(stallCauses().crypto! > 0);
  } finally {
    countBusy(false);
  }
});

test('a file notes its start and its end or failure, roughly how big, and nothing of a hidden chat', async () => {
  const close = await openSpace(0, randomBytes(32));
  const said = () => debugLogEntries().slice(1).map(([, area, what, more]) => `${area} ${what} ${more ?? ''}`.trim().replace(/ms=\d+/, 'ms=0'));
  try {
    await setDebugLog(true);
    const end = noteFile('erevos', 'up', 3_456_789);
    end('ok', { way: 'straight' });
    end('failed');
    assert.deepEqual(said(), ['file up-start net=erevos size=to-10m', 'file up-end net=erevos size=to-10m ms=0 outcome=ok way=straight']);
    // One that fails says so, with the kind of the error and none of its words (a file's name may be among them), and it goes on to who asked.
    await assert.rejects(notedFile('matrix', 'up', 50_000, () => Promise.reject(new TypeError('photo maria at the beach was refused'))), /maria/);
    assert.deepEqual(said().slice(2), ['file up-start net=matrix size=to-100k', 'file up-end net=matrix size=to-100k ms=0 outcome=failed why=typeerror']);
    // One whose size is known only once it is here says it at the end.
    assert.equal((await notedFile('xmpp', 'down', null, async () => new Uint8Array(200_000))).length, 200_000);
    assert.deepEqual(said().slice(4), ['file down-start net=xmpp', 'file down-end net=xmpp size=to-1m ms=0 outcome=ok']);
    const before = said().length;
    // A hidden place's, whatever is open; and one begun with hidden chats open, even once they closed.
    await notedFile('nostr', 'up', 10, async () => 1, false);
    await assert.rejects(notedFile('nostr', 'up', 10, () => Promise.reject(new Error('no')), false));
    debugLogHidden(true);
    const hidden = noteFile('erevos', 'down', 10);
    debugLogHidden(false);
    hidden('failed', undefined, new Error('no'));
    assert.equal(said().length, before);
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

test('the looks note, with the log on, what really held it up', async () => {
  const { encryptBytes } = await import('../lib/crypto');
  const close = await openSpace(0, randomBytes(32));
  await setDebugLog(true);
  const stop = lookForStalls(() => null);
  try {
    await new Promise((resolve) => setTimeout(resolve, STALL_EVERY_MS + 50));
    const key = randomBytes(32);
    const until = Date.now() + 1000;
    while (Date.now() < until) encryptBytes(key, new Uint8Array(100_000));
    await new Promise((resolve) => setTimeout(resolve, 20));
    const slow = debugLogEntries().filter(([, area, what]) => area === 'app' && what === 'slow');
    assert.equal(slow.length, 1);
    const [, ms, crypto] = /^ms=(\d+) .*crypto=(\d+)/.exec(slow[0][3]!)!.map(Number);
    assert.ok(ms >= 600 && crypto >= ms / 2 && crypto <= ms, slow[0][3] ?? '');
    await setDebugLog(false);
  } finally {
    stop();
    close();
  }
  // With the looks stopped, nothing is counted.
  busy('crypto', () => work(5));
  assert.deepEqual(takeBusy(), {});
});
