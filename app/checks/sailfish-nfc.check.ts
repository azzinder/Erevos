// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Touch phones on Sailfish OS (sailfish/src/nfclink.cpp, lib/nfc-shell.ts), without a phone: the
// shell's real server, asked as the page asks it, over D-Bus with a played NFC service
// (sailfish/nfc-check/nfcd.cpp), and the other phone played here as Android's NfcTouch.kt does it:
// both ways, moved apart at every step, a card that says nothing, one that lies, an NFC service that
// is silent, not there or starts again, NFC turned off, Erevos out of sight, started and ended twice;
// and two such phones with each other.
// Skipped, with a note, where there is no Qt 5 or D-Bus (Debian, Ubuntu: apt install qtbase5-dev
// qt5-qmake dbus).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

import { askShellNfc, shellNfc, touchThroughShell } from '../lib/nfc-shell';
import { readTouched, touchText } from '../lib/nfc-touch-text';

const SAILFISH = join(import.meta.dirname, '..', '..', 'sailfish');
const has = (program: string) => spawnSync('sh', ['-c', `command -v ${program}`]).status === 0;
const canBuild = ['qmake', 'make', 'g++', 'dbus-daemon', 'dbus-send'].every(has) && spawnSync('qmake', ['-query', 'QT_VERSION'], { encoding: 'utf8' }).stdout.startsWith('5.');
if (!canBuild) console.log('Skipping the NFC of Sailfish OS: it needs Qt 5 and D-Bus (qtbase5-dev, qt5-qmake, dbus)');
const skip = !canBuild;

const work = mkdtempSync(join(tmpdir(), 'erevos-nfc-'));
const running: ChildProcess[] = [];
// Shorter than on a phone: how long the shell goes on with no page asking.
const UNHEARD = 1200;

before(() => {
  if (!canBuild) return;
  for (const [name, more] of [['nfc-check', []], ['lan-check', [`DEFINES+=EREVOS_NFC_UNHEARD_MS=${UNHEARD}`]]] as const) {
    const at = join(work, name);
    mkdirSync(at);
    const qmake = spawnSync('qmake', [...more, join(SAILFISH, name, `${name}.pro`)], { cwd: at, encoding: 'utf8' });
    assert.equal(qmake.status, 0, qmake.stderr);
    const make = spawnSync('make', ['-s', '-j3'], { cwd: at, encoding: 'utf8' });
    assert.equal(make.status, 0, make.stderr);
  }
});

after(() => {
  for (const one of running) one.kill('SIGKILL');
  rmSync(work, { recursive: true, force: true });
});

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (what: string, ok: () => boolean, ms = 8000) => {
  for (const end = Date.now() + ms; !ok(); ) {
    if (Date.now() > end) assert.fail(`never: ${what}`);
    await pause(5);
  }
};

/** A program that says lines: each goes to `hear`. */
function start(program: string, args: string[], env: Record<string, string>, hear: (line: string) => void): ChildProcess {
  const child = spawn(program, args, { env: { ...process.env, ...env }, stdio: ['pipe', 'pipe', 'ignore'] });
  running.push(child);
  child.stdin!.on('error', () => undefined);
  let rest = '';
  child.stdout!.on('data', (data: Buffer) => {
    const lines = (rest + data.toString()).split('\n');
    rest = lines.pop()!;
    lines.forEach(hear);
  });
  return child;
}

/** What the other phone is to this one: a card that answers a command (null: it does not), and a reader. */
type Card = (command: Buffer) => Buffer | null;

/** A phone with Sailfish OS: its D-Bus, its NFC service, and Erevos's shell. */
class Jolla {
  mode = 2;
  service = false;
  held = 0;
  card: Card | null = null;
  /** How many commands were sent to a card. */
  commands = 0;
  got: string[] = [];
  gave = 0;
  states: string[] = [];
  private env: Record<string, string> = {};
  private nfcd: ChildProcess | null = null;
  private shell!: ChildProcess;
  private origin = '';
  private token = '';
  private answers: ((answer: Buffer) => void)[] = [];
  private tags = 0;
  private stop: (() => void) | null = null;

  async on(version: number | null = 6): Promise<this> {
    let bus = '';
    start('dbus-daemon', ['--session', '--nofork', '--print-address=1'], {}, (line) => (bus ||= line.trim()));
    await until('a bus', () => !!bus);
    this.env = { DBUS_SYSTEM_BUS_ADDRESS: bus, DBUS_SESSION_BUS_ADDRESS: bus, QT_QPA_PLATFORM: 'offscreen' };
    if (version !== null) await this.nfcOn(version);
    this.shell = start(join(work, 'lan-check', 'lan-probe'), [], this.env, (line) => {
      const said = /^address (http:\/\/[^/]+)\/#erevos-token=(\w+)$/.exec(line);
      if (said) [, this.origin, this.token] = said;
    });
    await until('the shell', () => !!this.origin);
    return this;
  }

  async nfcOn(version = 6): Promise<void> {
    let ready = false;
    this.mode = 2;
    this.service = false;
    this.nfcd = start(join(work, 'nfc-check', 'played-nfcd'), [String(version)], this.env, (line) => {
      const [what, value] = line.split(' ');
      if (what === 'ready') ready = true;
      else if (what === 'mode') this.mode = Number(value);
      else if (what === 'service') this.service = value === '1';
      else if (what === 'acquire') this.held++;
      else if (what === 'release') this.held--;
      else if (what === 'answer') this.answers.shift()?.(Buffer.from(value, 'hex'));
      else if (what === 'card') {
        this.commands++;
        const answer = this.card?.(Buffer.from(value, 'hex'));
        if (answer !== undefined) this.tell(`reply ${answer ? answer.toString('hex') : '-'}`);
      }
    });
    await until('the NFC service', () => ready);
  }

  nfcGone(): void {
    this.nfcd!.kill('SIGKILL');
  }

  tell(line: string): void {
    this.nfcd!.stdin!.write(`${line}\n`);
  }

  front(front: boolean): void {
    this.shell.stdin!.write(front ? '1' : '0');
  }

  /** A card comes near; what it returns takes it away. */
  near(card: Card, isoDep = true): () => void {
    this.card = card;
    const name = `tag${this.tags++}`;
    this.tell(`tag ${name} ${isoDep ? 1 : 0}`);
    return () => {
      if (this.card === card) this.card = null;
      this.tell(`gone ${name}`);
    };
  }

  /** A command of a reader near this phone. */
  read(command: Buffer): Promise<Buffer> {
    this.tell(`read ${command.toString('hex')}`);
    return new Promise((answered) => this.answers.push(answered));
  }

  /** As the page asks the shell (lib/shell.ts shellFetch). */
  ask = (path: string, init: RequestInit = {}): Promise<Response> =>
    new Promise((answered, failed) => {
      const sent = request(this.origin + path, { method: init.method ?? 'GET', headers: { 'X-Erevos-Token': this.token }, signal: init.signal ?? undefined, agent: false }, (reply) => {
        const parts: Buffer[] = [];
        reply.on('data', (part: Buffer) => parts.push(part));
        reply.on('end', () => {
          const status = reply.statusCode!;
          if (status >= 400) failed(new Error(String(status)));
          else answered(new Response(status === 204 ? null : Buffer.concat(parts), { status }));
        });
      });
      sent.on('error', failed);
      sent.end(init.body as string | undefined);
    });

  touch(text: string): void {
    this.stop = touchThroughShell(text, { state: (state) => this.states.push(state), got: (what) => this.got.push(what), gave: () => this.gave++ }, this.ask);
  }

  leave(): void {
    this.stop?.();
    this.stop = null;
  }

  async off(): Promise<void> {
    this.leave();
    await pause(30);
    this.shell.kill('SIGKILL');
    this.nfcd?.kill('SIGKILL');
  }
}

const AID = 'f0455245564f5354';
const SELECT = Buffer.from(`00a4040008${AID}`, 'hex');
const OK = Buffer.from('9000', 'hex');
const starts = (bytes: Buffer, start: Buffer) => bytes.subarray(0, start.length).equals(start);

/** An Android phone with Touch phones open, as NfcTouch.kt: what it holds, and what it hears. */
class Android {
  got: string[] = [];
  gave = 0;
  private incoming = Buffer.alloc(0);
  private readonly mine: Buffer;
  constructor(text: string) {
    this.mine = Buffer.from(text);
  }

  /** processCommandApdu. */
  card: Card = (command) => {
    if (starts(command, SELECT)) {
      this.incoming = Buffer.alloc(0);
      return Buffer.concat([Buffer.of(1, this.mine.length >> 8, this.mine.length & 0xff), OK]);
    }
    if (command.length < 5 || command[0] !== 0x80) return Buffer.from('6d00', 'hex');
    const offset = command.readUInt16BE(2);
    if (command[1] === 0x10 || command[1] === 0x11) {
      const length = command[4];
      if (command.length < 5 + length || offset !== this.incoming.length || offset + length > 4096) return Buffer.from('6700', 'hex');
      this.incoming = Buffer.concat([this.incoming, command.subarray(5, 5 + length)]);
      if (command[1] === 0x11) {
        this.got.push(this.incoming.toString());
        this.incoming = Buffer.alloc(0);
      }
      return OK;
    }
    if (command[1] !== 0x20) return Buffer.from('6d00', 'hex');
    if (offset > this.mine.length) return Buffer.from('6700', 'hex');
    const end = Math.min(this.mine.length, offset + (command[4] || 256));
    if (end === this.mine.length) this.gave++;
    return Buffer.concat([this.mine.subarray(offset, end), OK]);
  };

  /** meet: reads the phone whose answers `ask` gives; at most `most` commands, then moved apart. */
  async meet(ask: (command: Buffer) => Promise<Buffer>, most = Infinity): Promise<boolean> {
    let left = most;
    const say = async (command: Buffer) => (left-- > 0 ? ask(command) : Buffer.alloc(0));
    const ok = (answer: Buffer) => answer.length >= 2 && answer.subarray(-2).equals(OK);
    const hello = await say(SELECT);
    if (!ok(hello) || hello.length !== 5 || hello[0] !== 1) return false;
    const size = hello.readUInt16BE(1);
    if (size === 0 || size > 4096) return false;
    for (let at = 0; at < this.mine.length; at += 200) {
      const piece = this.mine.subarray(at, at + 200);
      const last = at + piece.length === this.mine.length;
      if (!ok(await say(Buffer.concat([Buffer.of(0x80, last ? 0x11 : 0x10, at >> 8, at & 0xff, piece.length), piece])))) return false;
    }
    this.gave++;
    let theirs = Buffer.alloc(0);
    while (theirs.length < size) {
      const answer = await say(Buffer.of(0x80, 0x20, theirs.length >> 8, theirs.length & 0xff, 200));
      if (!ok(answer) || answer.length <= 2) return false;
      theirs = Buffer.concat([theirs, answer.subarray(0, -2)]);
    }
    this.got.push(theirs.toString());
    return true;
  }
}

const mine = touchText('c', `https://erevos.app/c#${'m'.repeat(700)}`, 'Νεκτάριος');
const theirs = touchText('c', `https://erevos.app/c#${'t'.repeat(900)}`, 'Μαρία 😀');

test('an Android phone and this one give each other what each holds, whichever reads', { skip }, async () => {
  const jolla = await new Jolla().on();
  try {
    assert.equal(await askShellNfc(jolla.ask), 'on');
    jolla.touch(mine);
    await until('it reads', () => jolla.states.includes('on') && jolla.mode === 2 && jolla.service);
    // It reads the Android phone, a card now.
    const read = new Android(theirs);
    const away = jolla.near(read.card);
    await until('both ways', () => jolla.got.length === 1 && jolla.gave === 1);
    assert.deepEqual([jolla.got, read.got, read.gave], [[theirs], [mine], 1]);
    assert.deepEqual(readTouched(jolla.got[0]), readTouched(theirs));
    // One touch is one meeting, however long they stay together.
    const commands = jolla.commands;
    await pause(700);
    assert.equal(jolla.commands, commands);
    assert.equal(jolla.held, 0);
    away();
    // Then it is a card, only a card, and the Android phone reads it.
    await until('a card', () => jolla.mode === 8);
    const reads = new Android(theirs);
    jolla.tell('host 1');
    assert.equal(await reads.meet((command) => jolla.read(command)), true);
    await until('both ways again', () => jolla.got.length === 2 && jolla.gave === 2);
    jolla.tell('host 0');
    assert.deepEqual([jolla.got[1], reads.got, reads.gave], [theirs, [mine], 1]);
    // And reads again, in turns.
    await until('it reads again', () => jolla.mode === 2);
    await until('a card again', () => jolla.mode === 8);
    jolla.leave();
    await until('nothing left behind', () => jolla.mode === 2 && !jolla.service);
  } finally {
    await jolla.off();
  }
});

test('the longest text goes whole, one byte more is refused, and an older NFC service that cannot be a card only reads', { skip }, async () => {
  const jolla = await new Jolla().on(3);
  try {
    const long = touchText('v', 'x'.repeat(4096 - 11));
    const android = new Android(long);
    jolla.touch(long);
    jolla.near(android.card);
    await until('both ways', () => jolla.got.length === 1 && jolla.gave === 1);
    assert.deepEqual([jolla.got, android.got], [[long], [long]]);
    await pause(1800);
    assert.equal(jolla.mode, 2);
    assert.equal(jolla.service, false);
    jolla.leave();
    jolla.states = [];
    jolla.touch(`${long}x`);
    await until('refused', () => jolla.states.includes('failed'));
  } finally {
    await jolla.off();
  }
});

test('moved apart at any step, reading or read, nothing half comes, and the next touch goes whole', { skip }, async () => {
  const jolla = await new Jolla().on();
  try {
    const [a, b] = [touchText('v', 'a'.repeat(450)), touchText('v', 'b'.repeat(450))];
    jolla.touch(a);
    await until('it reads', () => jolla.states.includes('on') && jolla.service);
    // SELECT, three pieces there, three back: each time one more answered, then gone.
    for (let step = 0; step < 7; step++) {
      await until('it reads', () => jolla.mode === 2);
      const android = new Android(b);
      let left = step;
      let cut = false;
      const away: () => void = jolla.near((command) => {
        if (left-- > 0) return android.card(command);
        cut = true;
        setImmediate(away);
        return null;
      });
      await until(`cut at ${step}`, () => cut);
      await pause(30);
      assert.deepEqual(jolla.got, [], `reading, step ${step}`);
      assert.ok(android.got.every((one) => one === a));
    }
    for (let step = 0; step < 7; step++) {
      await until('a card', () => jolla.mode === 8);
      const android = new Android(b);
      jolla.tell('host 1');
      assert.equal(await android.meet((command) => jolla.read(command), step), false);
      jolla.tell('host 0');
      await pause(30);
      assert.deepEqual(android.got, []);
      assert.ok(jolla.got.every((one) => one === b), `read, step ${step}`);
    }
    jolla.got = [];
    await until('it reads', () => jolla.mode === 2);
    const android = new Android(b);
    jolla.near(android.card);
    await until('whole', () => jolla.got.length === 1);
    assert.deepEqual([jolla.got, android.got], [[b], [a]]);
  } finally {
    await jolla.off();
  }
});

test('a phone that has not opened Touch phones yet is tried again as it stays there; a ticket, or a phone that says nothing, stops nothing', { skip }, async () => {
  const jolla = await new Jolla().on();
  try {
    jolla.touch(mine);
    await until('it reads', () => jolla.states.includes('on') && jolla.mode === 2);
    // A ticket: not a card that speaks.
    const ticket = jolla.near(() => assert.fail('nothing is said to a ticket'), false);
    await pause(200);
    ticket();
    const android = new Android(theirs);
    let open = false;
    let away = jolla.near((command) => (open ? android.card(command) : Buffer.from('6a82', 'hex')));
    await until('tried', () => jolla.commands > 0);
    open = true;
    await until('both ways', () => jolla.got.length === 1 && jolla.gave === 1);
    away();
    // One that takes the command and never answers: let go of after a few seconds, then it answers.
    let silent = true;
    const late = new Android(theirs);
    await until('it reads', () => jolla.mode === 2);
    away = jolla.near((command) => (silent ? (undefined as unknown as null) : late.card(command)));
    const asked = jolla.commands;
    await until('asked', () => jolla.commands > asked);
    silent = false;
    await until('both ways, the second time', () => jolla.got.length === 2 && late.got.length === 1);
    away();
  } finally {
    await jolla.off();
  }
});

test('a card that lies about its size, sends too much, or nothing, gives nothing', { skip }, async () => {
  const jolla = await new Jolla().on(3);
  try {
    jolla.touch(mine);
    await until('on', () => jolla.states.includes('on'));
    const hello = (size: number, piece: Buffer): Card => (command) =>
      starts(command, SELECT) ? Buffer.concat([Buffer.of(1, size >> 8, size & 0xff), OK]) : command[1] === 0x20 ? Buffer.concat([piece, OK]) : OK;
    const wrong: Card[] = [
      hello(0, Buffer.from('x')),
      hello(4097, Buffer.alloc(200, 120)),
      hello(10, Buffer.alloc(11, 120)),
      hello(10, Buffer.alloc(0)),
      () => OK,
      () => Buffer.from('029000', 'hex'),
    ];
    for (const card of wrong) {
      const before = jolla.commands;
      const away = jolla.near(card);
      await until('asked twice', () => jolla.commands >= before + 2);
      away();
      await pause(20);
    }
    assert.deepEqual(jolla.got, []);
    // A reader that puts pieces out of place, or more than fits, is told so.
    await jolla.off();
    const card = await new Jolla().on();
    card.touch(mine);
    await until('a card', () => card.mode === 8);
    card.tell('host 1');
    assert.equal((await card.read(Buffer.from('80200000c8', 'hex'))).toString('hex'), '6a82', 'nothing before Erevos’s application is chosen');
    assert.equal((await card.read(Buffer.from('00a4040007d2760000850101', 'hex'))).toString('hex'), '6a82', 'no other application');
    await card.read(SELECT);
    assert.equal((await card.read(Buffer.from('801100050161', 'hex'))).toString('hex'), '6700');
    assert.equal((await card.read(Buffer.from('8020ffffc8', 'hex'))).toString('hex'), '6700');
    assert.equal((await card.read(Buffer.from('80990000c8', 'hex'))).toString('hex'), '6d00');
    let at = 0;
    for (; at + 250 <= 4096; at += 250) await card.read(Buffer.concat([Buffer.of(0x80, 0x10, at >> 8, at & 0xff, 250), Buffer.alloc(250, 97)]));
    assert.equal((await card.read(Buffer.concat([Buffer.of(0x80, 0x11, at >> 8, at & 0xff, 250), Buffer.alloc(250, 97)]))).toString('hex'), '6700');
    assert.deepEqual(card.got, []);
    await card.off();
  } finally {
    await jolla.off();
  }
});

test('no NFC service, a silent one, and one that starts again: said within seconds, and taken up again by itself', { skip }, async () => {
  const jolla = await new Jolla().on(null);
  try {
    assert.equal(await askShellNfc(jolla.ask), 'none');
    assert.equal(shellNfc(), 'none');
    jolla.touch(mine);
    await until('none', () => jolla.states.includes('none'));
    await jolla.nfcOn();
    await until('on by itself', () => jolla.states.at(-1) === 'on' && jolla.service);
    jolla.nfcGone();
    await until('none again', () => jolla.states.at(-1) === 'none');
    await jolla.nfcOn();
    await until('on again', () => jolla.states.at(-1) === 'on' && jolla.service);
    const android = new Android(theirs);
    await until('it reads', () => jolla.mode === 2);
    jolla.near(android.card);
    await until('both ways', () => jolla.got.length === 1 && android.got.length === 1);
    jolla.leave();
    // Silent from its start: the page is answered all the same.
    jolla.nfcGone();
    await jolla.nfcOn();
    jolla.tell('silent 1');
    const asked = Date.now();
    await askShellNfc(jolla.ask);
    assert.ok(Date.now() - asked < 5000);
  } finally {
    await jolla.off();
  }
});

test('NFC turned off is said, and on again goes on; out of sight nothing is touched, and back in front it is', { skip }, async () => {
  const jolla = await new Jolla().on();
  try {
    jolla.tell('enabled 0');
    await pause(50);
    jolla.touch(mine);
    await until('off', () => jolla.states.at(-1) === 'off');
    assert.equal(jolla.service, false);
    jolla.tell('enabled 1');
    await until('on', () => jolla.states.at(-1) === 'on' && jolla.service);
    jolla.front(false);
    await until('nothing asked', () => !jolla.service && jolla.mode === 2);
    const android = new Android(theirs);
    jolla.near(android.card);
    await pause(300);
    assert.equal(jolla.commands, 0);
    jolla.front(true);
    await until('both ways', () => jolla.got.length === 1 && android.got.length === 1);
  } finally {
    await jolla.off();
  }
});

test('started twice at once it holds the last, and tells it nothing of the one before; ended twice, or its page gone, it ends', { skip }, async () => {
  const jolla = await new Jolla().on();
  try {
    const other = touchText('v', 'the first');
    jolla.touch(other);
    await until('on', () => jolla.states.includes('on') && jolla.mode === 2);
    const away = jolla.near(new Android(theirs).card);
    await until('both ways', () => jolla.got.length === 1);
    away();
    // The page goes from one to the next in one step (useNfcTouch with a new text).
    jolla.leave();
    jolla.got = [];
    jolla.touch(mine);
    await until('on', () => jolla.service);
    await pause(100);
    assert.deepEqual(jolla.got, []);
    await until('it reads', () => jolla.mode === 2);
    const android = new Android(theirs);
    jolla.near(android.card);
    await until('both ways', () => jolla.got.length === 1 && android.got.length === 1);
    assert.deepEqual(android.got, [mine]);
    // A page that waits is there: it goes on long after UNHEARD.
    await pause(UNHEARD * 2);
    assert.equal(jolla.service, true);
    jolla.leave();
    jolla.leave();
    await until('ended', () => !jolla.service && jolla.mode === 2);
    assert.equal((await jolla.ask('/__nfc', { method: 'DELETE' })).status, 204);
    // Started by a page that then closed, or was loaded again.
    await jolla.ask('/__nfc', { method: 'PUT', body: mine });
    await until('started', () => jolla.service);
    await until('ended by itself', () => !jolla.service && jolla.mode === 2, UNHEARD + 1500);
  } finally {
    await jolla.off();
  }
});

test('a page is counted as silent from the last answer it got, not from its question: a touch is not cut off just after one', { skip }, async () => {
  const jolla = await new Jolla().on();
  try {
    await jolla.ask('/__nfc', { method: 'PUT', body: mine });
    await until('it reads', () => jolla.service && jolla.mode === 2);
    // From here: that it is on may be said after the answer to PUT, and would answer the page at once.
    const { after } = await (await jolla.ask('/__nfc')).json();
    // The page waits for most of UNHEARD, is answered as the phones touch, and takes a while to ask again.
    const answered = jolla.ask(`/__nfc?after=${after}`);
    await pause(UNHEARD * 0.8);
    jolla.near(new Android(theirs).card);
    await answered;
    await pause(UNHEARD * 0.5);
    assert.equal(jolla.service, true);
    // Silent for longer, it ends as before.
    await until('ended by itself', () => !jolla.service && jolla.mode === 2, UNHEARD * 2);
  } finally {
    await jolla.off();
  }
});

test('a page that slept behind other apps, longer than the shell goes on without it, hears what came before and starts again', { skip }, async () => {
  const jolla = await new Jolla().on();
  try {
    // Asleep: the page's next question waits until it wakes.
    const awake = jolla.ask;
    let asleep = false;
    let slept = false;
    jolla.ask = async (path, init) => {
      if (asleep && !init?.method) {
        slept = true;
        while (asleep) await pause(10);
      }
      return awake(path, init);
    };
    jolla.touch(mine);
    await until('it reads', () => jolla.states.includes('on') && jolla.service && jolla.mode === 2);
    asleep = true;
    // One touch wakes its question; what comes while it is asleep is kept for it.
    let away = jolla.near(new Android(theirs).card);
    await until('asleep', () => slept);
    await pause(200);
    away();
    await until('ended by itself', () => !jolla.service && jolla.mode === 2, UNHEARD * 3);
    const before = jolla.got.length;
    asleep = false;
    await until('started again', () => jolla.service);
    assert.ok(jolla.got.length >= Math.max(1, before));
    assert.ok(jolla.got.every((one) => one === theirs));
    assert.equal(new Set(jolla.got).size, 1);
    const came = jolla.got.length;
    assert.equal(came, 1, 'told once');
    await until('it reads', () => jolla.mode === 2);
    const android = new Android(theirs);
    away = jolla.near(android.card);
    await until('both ways', () => jolla.got.length === came + 1 && android.got.length === 1);
    away();
    // The last page to ask went: what is said to one that asks after it is that nothing is held, at once.
    jolla.leave();
    await until('ended', () => !jolla.service);
    const asked = Date.now();
    const answer = await (await awake('/__nfc?after=0')).json();
    assert.deepEqual([answer.held, answer.events], [false, []]);
    assert.ok(Date.now() - asked < 1000);
  } finally {
    await jolla.off();
  }
});

test('another program of the phone cannot play the other phone, nor ask without the token', { skip }, async () => {
  const jolla = await new Jolla().on();
  try {
    jolla.touch(mine);
    await until('on', () => jolla.service);
    const names = spawnSync('dbus-send', ['--bus=' + jolla['env'].DBUS_SYSTEM_BUS_ADDRESS, '--print-reply', '--dest=org.freedesktop.DBus', '/', 'org.freedesktop.DBus.ListNames'], { encoding: 'utf8' }).stdout;
    const all = [...names.matchAll(/"(:[\d.]+)"/g)].map((name) => name[1]);
    assert.ok(all.length >= 2);
    const denied = all.filter((name) =>
      spawnSync(
        'dbus-send',
        ['--bus=' + jolla['env'].DBUS_SYSTEM_BUS_ADDRESS, '--print-reply', '--reply-timeout=1000', `--dest=${name}`, '/app/erevos/nfc', 'org.sailfishos.nfc.LocalHostService.Start', 'objpath:/x'],
        { encoding: 'utf8' },
      ).stderr.includes('AccessDenied'),
    );
    assert.equal(denied.length, 1);
    jolla['token'] = 'wrong';
    await assert.rejects(jolla.ask('/__nfc'), /403/);
    await assert.rejects(jolla.ask('/__nfc', { method: 'PUT', body: 'x' }), /403/);
  } finally {
    await jolla.off();
  }
});

test('two phones with Sailfish OS, each taking turns, meet too', { skip }, async () => {
  const [one, two] = await Promise.all([new Jolla().on(), new Jolla().on()]);
  let together = true;
  try {
    one.touch(mine);
    two.touch(theirs);
    const met = () => one.got.length > 0 && two.got.length > 0 && one.gave > 0 && two.gave > 0;
    // Held together: whenever one reads while the other is a card, they meet.
    while (together && !met()) {
      const pair = one.mode === 2 && two.mode === 8 ? [one, two] : two.mode === 2 && one.mode === 8 ? [two, one] : null;
      if (!pair) {
        await pause(10);
        continue;
      }
      const [reader, card] = pair;
      card.tell('host 1');
      const away = reader.near((command) => {
        void card.read(command).then((answer) => reader.tell(`reply ${answer.toString('hex')}`));
        return undefined as unknown as null;
      });
      const end = Date.now() + 15_000;
      while (reader.mode === 2 && card.mode === 8 && !met() && Date.now() < end) await pause(10);
      away();
      card.tell('host 0');
      await pause(20);
    }
    assert.deepEqual([one.got[0], two.got[0]], [theirs, mine]);
  } finally {
    together = false;
    await Promise.all([one.off(), two.off()]);
  }
});

test('a shell that fails is said to have failed, not waited on, and is told to end', async () => {
  const asked: string[] = [];
  const states: string[] = [];
  let works = 1;
  const tell = { state: (state: string) => states.push(state), got: () => assert.fail('nothing came'), gave: () => assert.fail('nothing went') };
  const ask = async (path: string, init: RequestInit = {}) => {
    asked.push(`${init.method ?? 'GET'} ${path}`);
    if (init.method === 'DELETE') return new Response(null, { status: 204 });
    if (works-- > 0) return new Response(JSON.stringify({ state: 'on', held: true, after: 3, events: [] }));
    throw new Error('gone');
  };
  touchThroughShell(mine, tell, ask);
  await until('failed', () => states.at(-1) === 'failed');
  await pause(20);
  assert.deepEqual(asked, ['PUT /__nfc', 'GET /__nfc?after=3', 'GET /__nfc?after=3', 'GET /__nfc?after=3', 'DELETE /__nfc']);
  // At once, when it would not even start.
  states.length = 0;
  works = 0;
  touchThroughShell(mine, tell, ask);
  await until('failed at once', () => states.at(-1) === 'failed', 300);
  assert.equal(await askShellNfc(ask), 'none');
});

test('nothing held any more: it is started again once, what came with the word is told first, and a start that then fails is said', async () => {
  const said: string[] = [];
  let starts = 0;
  let asked = 0;
  const ask = async (_path: string, init: RequestInit = {}) => {
    if (init.method === 'DELETE') return new Response(null, { status: 204 });
    if (init.method === 'PUT') {
      said.push('start');
      if (++starts === 3) throw new Error('gone');
      return new Response(JSON.stringify({ state: 'on', held: true, after: 5, events: [] }));
    }
    asked++;
    return new Response(JSON.stringify({ state: 'on', held: false, after: 6, events: asked === 1 ? [{ got: 'late' }] : [] }));
  };
  touchThroughShell(mine, { state: (state) => state === 'failed' && said.push(state), got: (what) => said.push(what), gave: () => undefined }, ask);
  await until('failed', () => said.includes('failed'));
  await pause(20);
  assert.deepEqual(said, ['start', 'late', 'start', 'start', 'failed']);
});

test('an end never overtakes the next start, however slow the shell is, and one ended before it began never begins', async () => {
  const done: string[] = [];
  const ask = async (_path: string, init: RequestInit = {}) => {
    if (!init.method) return new Promise<Response>((_, failed) => init.signal!.addEventListener('abort', () => failed(new Error('aborted'))));
    await pause(init.method === 'DELETE' ? 40 : 5);
    done.push(init.method === 'PUT' ? String(init.body) : 'end');
    return new Response(JSON.stringify({ state: 'on', held: true, after: 0, events: [] }));
  };
  const tell = { state: () => undefined, got: () => undefined, gave: () => undefined };
  const first = touchThroughShell('1', tell, ask);
  await pause(20);
  first();
  first();
  const second = touchThroughShell('2', tell, ask);
  second();
  const third = touchThroughShell('3', tell, ask);
  await until('the third', () => done.includes('3'));
  assert.deepEqual(done, ['1', 'end', 'end', '3']);
  third();
  await until('ended', () => done.length === 5);
});

test('the shell holds it as Android does, tells it when Erevos is in front, and the page offers it there', () => {
  const read = (...at: string[]) => readFileSync(join(...at), 'utf8');
  const link = read(SAILFISH, 'src', 'nfclink.cpp');
  assert.match(link, /LastsMs = 10 \* 60 \* 1000;/);
  assert.match(link, new RegExp(`Aid = QByteArray::fromHex\\("${AID}"\\)`));
  assert.match(link, /m_until\.start\(LastsMs\)/);
  assert.match(link, /&m_until, &QTimer::timeout, this, &NfcLink::stop/);
  assert.match(read(SAILFISH, 'src', 'main.cpp'), /server\.setFront\(state == Qt::ApplicationActive\)/);
  // Both editions: a name of its own on D-Bus each, as they can sit side by side.
  assert.match(link, /CardPath = QStringLiteral\(EREVOS_OBJECT "\/nfc"\)/);
  assert.match(read(SAILFISH, 'erevos.pro'), /src\/nfclink\.cpp/);
  const page = read(import.meta.dirname, '..', 'lib', 'nfc-touch.ts');
  assert.match(page, /if \(SHELL === 'sailfish'\) return shellNfc\(\) !== 'none';/);
  assert.match(page, /if \(SHELL === 'sailfish'\) return openShellNfcSettings\(\);/);
});
