// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The helper of Erevos on Sailfish OS (sailfish/watch), which says that messages came while the app
// is closed, built for this computer and run as the phone runs it, over D-Bus: against a real relay,
// and against a played one that fails as servers do: one that takes the connection and says nothing,
// one that cuts it halfway, one that floods. And the package's names in each edition
// (sailfish/set-edition.mjs): the plain Erevos's never change, as its data is in the folder they
// name, and the two apps never touch each other's data on one phone.
// The helper's part is skipped, with a note, where there is no Qt 5 or D-Bus to build and run it
// (Debian, Ubuntu: apt install qtbase5-dev qt5-qmake libssl-dev dbus).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server, type Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

import { createQueue, relayKey, sendMessage, toHex } from '../lib/relay';
import { ready as relayReady, relayNote, startRelay } from './real-relay';

const SAILFISH = join(import.meta.dirname, '..', '..', 'sailfish');
const work = mkdtempSync(join(tmpdir(), 'erevos-sailfish-'));
const folder = join(work, 'plus');

// The package's folder as it is in git: not the web build or an RPM made in it, which are large.
const PARTS = ['set-edition.mjs', 'edition.pri', 'erevos.pro', 'erevos.desktop', 'rpm', 'qml', 'data', 'src', 'watch'];
for (const part of PARTS) cpSync(join(SAILFISH, part), join(folder, part), { recursive: true });
// The helper is built from a copy as it is, the plain Erevos's: as the phone's package is.
const plain = join(work, 'plain');
for (const part of PARTS) cpSync(join(SAILFISH, part), join(plain, part), { recursive: true });
const made = spawnSync(process.execPath, [join(folder, 'set-edition.mjs'), 'plus'], { encoding: 'utf8' });

const has = (program: string) => spawnSync('sh', ['-c', `command -v ${program}`]).status === 0;
const canBuild = ['qmake', 'make', 'g++', 'dbus-daemon', 'dbus-send'].every(has) && spawnSync('qmake', ['-query', 'QT_VERSION'], { encoding: 'utf8' }).stdout.startsWith('5.');
if (!canBuild) console.log('Skipping the Sailfish helper: it needs Qt 5 and D-Bus (qtbase5-dev, qt5-qmake, libssl-dev, dbus)');
relayNote('the Sailfish helper at a relay');

const running: ChildProcess[] = [];
let bus = '';

before(async () => {
  if (!canBuild) return;
  const build = join(plain, 'build');
  mkdirSync(build);
  const qmake = spawnSync('qmake', ['CONFIG+=watch_test', join(plain, 'watch', 'erevos-watch.pro')], { cwd: build, encoding: 'utf8' });
  assert.equal(qmake.status, 0, qmake.stderr);
  const make = spawnSync('make', ['-s', '-j2'], { cwd: build, encoding: 'utf8' });
  assert.equal(make.status, 0, make.stderr);
  const daemon = spawn('dbus-daemon', ['--session', '--nofork', '--print-address=1'], { stdio: ['ignore', 'pipe', 'ignore'] });
  running.push(daemon);
  bus = await new Promise<string>((said) => daemon.stdout!.once('data', (data: Buffer) => said(data.toString().trim())));
});

after(() => {
  for (const one of running) one.kill();
  rmSync(work, { recursive: true, force: true });
});

const until = async (what: string, ok: () => boolean, ms = 8000) => {
  for (const end = Date.now() + ms; !ok(); ) {
    if (Date.now() > end) assert.fail(`never: ${what}`);
    await new Promise((r) => setTimeout(r, 20));
  }
};
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The helper, as D-Bus starts it on the phone: `said` holds what it would show and ring. */
class Helper {
  readonly said: string[] = [];
  private readonly child: ChildProcess;
  ended = false;

  constructor(env: Record<string, string> = {}) {
    this.child = spawn(join(plain, 'build', 'erevos-watch'), {
      env: {
        ...process.env,
        DBUS_SESSION_BUS_ADDRESS: bus,
        EREVOS_WATCH_TEST_CALLER: spawnSync('sh', ['-c', 'readlink -f "$(command -v dbus-send)"'], { encoding: 'utf8' }).stdout.trim(),
        // Minutes on a phone.
        EREVOS_WATCH_TEST_SETTLE: '150',
        EREVOS_WATCH_TEST_PAUSE: '150',
        EREVOS_WATCH_TEST_SILENT: '700',
        // The notice says each count at once, but where the check is of that.
        EREVOS_WATCH_TEST_TELL: '0',
        ...env,
      },
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    running.push(this.child);
    this.child.stdout!.on('data', (data: Buffer) => this.said.push(...data.toString().split('\n').filter(Boolean)));
    this.child.on('exit', () => (this.ended = true));
  }

  /** Calls it as the app does; false when it answers false, or not at all. */
  call(method: 'watch' | 'front' | 'stop', argument?: string): Promise<boolean> {
    const args = ['--session', '--print-reply', '--dest=app.erevos.watch', '/app/erevos/watch', `app.erevos.Watch.${method}`, ...(argument ? [argument] : [])];
    return new Promise((done) => {
      const send = spawn('dbus-send', args, { env: { ...process.env, DBUS_SESSION_BUS_ADDRESS: bus }, stdio: ['ignore', 'pipe', 'ignore'] });
      let out = '';
      send.stdout.on('data', (data: Buffer) => (out += data.toString()));
      send.on('exit', (code) => done(code === 0 && !out.includes('boolean false')));
    });
  }

  /** On the bus, with `list` to wait on, and the app out of sight. */
  async away(list: unknown): Promise<void> {
    for (const end = Date.now() + 5000; !(await this.call('front', 'boolean:true')); ) if (Date.now() > end) assert.fail('the helper never came on the bus');
    assert.equal(await this.watch(list), true);
    await this.call('front', 'boolean:false');
  }

  watch(list: unknown): Promise<boolean> {
    return this.call('watch', `string:${JSON.stringify(list)}`);
  }

  async end(): Promise<void> {
    this.child.kill();
    await until('the helper ended', () => this.ended);
  }
}

const words = { title: 'Erevos', messages: ['1 new message', '2 new messages', '3 new messages', 'many'], call: 'Incoming call' };
const QUEUE = 'ab'.repeat(24);

/** A small relay that answers NEWS_ANY (crates/erevos-relay/src/server.rs) for one queue over a real WebSocket, and can fail as `silent` says. */
class PlayedRelay {
  /** Takes the connection and says nothing. */
  silent = false;
  connections = 0;
  /** How many requests were answered or wait, and what each answer to a ping of its own held. */
  asked = 0;
  readonly pongs: string[] = [];
  url = '';
  private messages = 0;
  private rings = 0;
  private server!: Server;
  private readonly open = new Set<Socket>();
  /** The request each connection waits on, by what it had heard. */
  private readonly waiting = new Map<Socket, string>();

  async start(): Promise<this> {
    this.server = createServer((socket) => {
      this.connections++;
      this.open.add(socket);
      socket.on('error', () => undefined);
      socket.on('close', () => {
        this.open.delete(socket);
        this.waiting.delete(socket);
      });
      let greeted = false;
      let buffer: Buffer = Buffer.alloc(0);
      socket.on('data', (data) => {
        if (this.silent) return;
        buffer = Buffer.concat([buffer, data as Buffer]);
        if (!greeted) {
          if (!buffer.includes('\r\n\r\n')) return;
          const key = /Sec-WebSocket-Key: *(.+)\r\n/i.exec(buffer.toString())?.[1]?.trim() ?? '';
          const accept = createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
          socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
          greeted = true;
          buffer = buffer.subarray(buffer.indexOf('\r\n\r\n') + 4);
        }
        for (;;) {
          // What the helper asks and answers is always short.
          if (buffer.length < 6) return;
          const length = buffer[1] & 0x7f;
          if (buffer.length < 6 + length) return;
          const mask = buffer.subarray(2, 6);
          const payload = Buffer.from(buffer.subarray(6, 6 + length).map((byte, i) => byte ^ mask[i % 4]));
          const opcode = buffer[0] & 0x0f;
          buffer = buffer.subarray(6 + length);
          if (opcode === 10) this.pongs.push(payload.toString());
          if (opcode === 2) this.take(socket, payload);
        }
      });
    });
    await new Promise<void>((done) => this.server.listen(0, '127.0.0.1', done));
    const address = this.server.address();
    this.url = `ws://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
    return this;
  }

  get connected(): number {
    return this.open.size;
  }

  /** The queue's news: its round, then how many messages, unmarked ones and rings came in it. */
  private news(): Buffer {
    const news = Buffer.alloc(16);
    [7, this.messages, 0, this.rings].forEach((n, i) => news.writeUInt32BE(n, i * 4));
    return news;
  }

  private take(socket: Socket, request: Buffer): void {
    assert.deepEqual([request[0], request[1], request.subarray(2, 26).toString('hex'), request.length], [30, 1, QUEUE, 43]);
    this.asked++;
    this.waiting.set(socket, request.subarray(26, 42).toString('hex'));
    this.answer(socket, request[42] === 0);
  }

  /** Answers what `socket` waits on, when there is news or it asked to look at once. */
  private answer(socket: Socket, now = false): void {
    const heard = this.waiting.get(socket);
    if (heard === undefined || (!now && heard === this.news().toString('hex'))) return;
    this.waiting.delete(socket);
    const reply = Buffer.concat([Buffer.of(0, 1), this.news()]);
    socket.write(Buffer.concat([Buffer.of(0x82, reply.length), reply]));
  }

  /** `messages` and `rings` come to the queue. */
  comes(messages = 1, rings = 0): void {
    this.messages += messages;
    this.rings += rings;
    for (const socket of this.open) this.answer(socket);
  }

  /** Whether the helper had its first look and waits now, with the connection up. */
  get waitedOn(): boolean {
    return this.waiting.size > 0;
  }

  /** Pings everyone connected, all at once. */
  ping(payloads: Buffer[]): void {
    const frames = Buffer.concat(payloads.map((p) => (p.length < 126 ? Buffer.concat([Buffer.of(0x89, p.length), p]) : Buffer.concat([Buffer.of(0x89, 126, p.length >> 8, p.length & 0xff), p]))));
    for (const socket of this.open) socket.write(frames);
  }

  /** Every connection breaks, with no goodbye. */
  cut(): void {
    this.waiting.clear();
    for (const socket of this.open) socket.destroy();
  }

  stop(): void {
    this.cut();
    this.server.close();
  }
}

const waitAt = (relay: PlayedRelay) => ({ url: relay.url, key: '', queues: [QUEUE] });
const listFor = (...relays: PlayedRelay[]) => ({ words, waits: relays.map(waitAt) });
const notices = (helper: Helper) => helper.said.filter((line) => line.startsWith('notice: '));

test('at a real relay, with its key and without: a message is told of once, and nothing is asked of one that does not prove the key', { skip: !canBuild || !relayReady }, async () => {
  const [open, keyed, other] = [await startRelay(), await startRelay(true), await startRelay(true)];
  const key = toHex((await relayKey({ url: keyed }))!);
  const wrong = key.replace(/^../, (byte) => (byte === '00' ? '11' : '00'));
  const queues = await Promise.all([open, keyed, other].map((url) => createQueue({ url })));
  const helper = new Helper();
  try {
    // There before the app went out of sight: the app read it.
    await sendMessage({ url: open }, queues[0].senderId, new Uint8Array(40));
    await helper.away({
      words,
      waits: [open, keyed, other].map((url, i) => ({ url, key: ['', key, wrong][i], queues: [toHex(queues[i].recipientId)] })),
    });
    await pause(500);
    assert.deepEqual(notices(helper), []);
    await sendMessage({ url: open }, queues[0].senderId, new Uint8Array(40));
    await until('the message told of', () => notices(helper).length === 1);
    await sendMessage({ url: keyed }, queues[1].senderId, new Uint8Array(40));
    await until('the one through the channel told of', () => notices(helper).length === 2);
    await sendMessage({ url: other }, queues[2].senderId, new Uint8Array(40));
    await pause(500);
    assert.deepEqual(notices(helper), ['notice: Erevos / 1 new message', 'notice: Erevos / 2 new messages']);
    // The app comes back: the notice goes, and nothing is said while it is in front.
    await helper.call('front', 'boolean:true');
    await sendMessage({ url: open }, queues[0].senderId, new Uint8Array(40));
    await pause(300);
    assert.deepEqual(notices(helper).slice(2), ['notice: none']);
  } finally {
    await helper.end();
  }
});

test('a relay that takes the connection and says nothing is let go of and tried again, and holds up no other', { skip: !canBuild }, async () => {
  const [silent, well] = [await new PlayedRelay().start(), await new PlayedRelay().start()];
  silent.silent = true;
  const helper = new Helper();
  try {
    await helper.away(listFor(silent, well));
    await until('the other is waited at', () => well.waitedOn);
    well.comes();
    await until('told of', () => notices(helper).length === 1);
    await until('the silent one tried again', () => silent.connections >= 2);
    silent.silent = false;
    await until('it answers now', () => silent.waitedOn);
    silent.comes();
    await until('told of too', () => notices(helper).at(-1) === 'notice: Erevos / 2 new messages');
    // One that answers is left alone, however long nothing comes.
    const before = well.connections;
    await pause(1000);
    assert.equal(well.connections, before);
  } finally {
    await helper.end();
    silent.stop();
    well.stop();
  }
});

test('a relay that takes the connection and never proves its key is let go of too', { skip: !canBuild }, async () => {
  // It opens the WebSocket, and answers nothing to the channel's hello.
  const mute = createServer((socket) => {
    connections++;
    socket.on('error', () => undefined);
    socket.once('data', (data) => {
      const key = /Sec-WebSocket-Key: *(.+)\r\n/i.exec(data.toString())?.[1]?.trim() ?? '';
      const accept = createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
      socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Protocol: erevos-channel\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    });
  });
  let connections = 0;
  await new Promise<void>((done) => mute.listen(0, '127.0.0.1', done));
  const helper = new Helper();
  try {
    await helper.away({ words, waits: [{ url: `ws://127.0.0.1:${(mute.address() as { port: number }).port}`, key: '09'.padEnd(64, '0'), queues: [QUEUE] }] });
    await until('tried again', () => connections >= 2);
    assert.deepEqual(notices(helper), []);
  } finally {
    await helper.end();
    mute.close();
  }
});

test('a connection cut halfway is made again, and what came meanwhile is told of, once', { skip: !canBuild }, async () => {
  const relay = await new PlayedRelay().start();
  relay.comes(5);
  const helper = new Helper();
  try {
    await helper.away(listFor(relay));
    await until('waited at', () => relay.waitedOn);
    assert.deepEqual(notices(helper), []);
    relay.cut();
    relay.comes(2);
    await until('told of both', () => notices(helper).length > 0);
    await until('waited at again', () => relay.waitedOn);
    relay.cut();
    await until('and again', () => relay.connections >= 3 && relay.waitedOn);
    await pause(150);
    assert.deepEqual(notices(helper), ['notice: Erevos / 2 new messages']);
    relay.comes();
    await until('told of the third', () => notices(helper).length > 1);
    assert.equal(notices(helper).at(-1), 'notice: Erevos / 3 new messages');
  } finally {
    await helper.end();
    relay.stop();
  }
});

test('whoever sends without end makes the notice sound no more than every few seconds, loses none of the count, and holds back no call', { skip: !canBuild }, async () => {
  const relay = await new PlayedRelay().start();
  const helper = new Helper({ EREVOS_WATCH_TEST_TELL: '2500', EREVOS_WATCH_TEST_BEAT: '300' });
  try {
    await helper.away(listFor(relay));
    await until('waited at', () => relay.waitedOn);
    relay.comes();
    await until('the first told of at once', () => notices(helper).length === 1, 1000);
    for (let i = 0; i < 40; i++) {
      relay.comes();
      await pause(10);
    }
    assert.deepEqual(notices(helper), ['notice: Erevos / 1 new message']);
    await until('the rest told of together', () => notices(helper).length === 2);
    assert.equal(notices(helper)[1], 'notice: Erevos / many');
    // A call rings at once, whatever the notice of messages waits for.
    await until('waited at', () => relay.waitedOn);
    relay.comes(0, 1);
    await until('it rings', () => helper.said.includes('ring: Erevos / Incoming call'), 1500);
    assert.equal(notices(helper).length, 2);
    // Erevos opens while more waits to be told of: it says nothing later, and counts from one again.
    await helper.call('front', 'boolean:true');
    await pause(2800);
    assert.deepEqual(notices(helper).slice(2), ['notice: none']);
    await helper.call('front', 'boolean:false');
    await until('waited at again', () => relay.waitedOn);
    relay.comes();
    await until('told of at once', () => notices(helper).length === 4, 1000);
    assert.equal(notices(helper)[3], 'notice: Erevos / 1 new message');
  } finally {
    await helper.end();
    relay.stop();
  }
});

test('a relay that pings without end gets one answer to all that came together, and one that breaks the protocol is let go of', { skip: !canBuild }, async () => {
  const relay = await new PlayedRelay().start();
  const helper = new Helper();
  try {
    await helper.away(listFor(relay));
    await until('waited at', () => relay.waitedOn);
    relay.ping(Array.from({ length: 2000 }, (_, i) => Buffer.from(`p${i}`)));
    await until('the newest answered', () => relay.pongs.at(-1) === 'p1999');
    assert.ok(relay.pongs.length < 100, `${relay.pongs.length} answers`);
    relay.comes();
    await until('still listening', () => notices(helper).length === 1);
    assert.equal(relay.connections, 1);
    // No ping may be this long: the connection ends, and is made again.
    await until('waited at', () => relay.waitedOn);
    relay.ping([Buffer.alloc(126)]);
    await until('made again', () => relay.connections === 2 && relay.waitedOn);
    relay.comes();
    await until('told of there too', () => notices(helper).length === 2);
  } finally {
    await helper.end();
    relay.stop();
  }
});

test('given twice at once it keeps one connection to each relay and tells of nothing twice; a list that is none changes nothing; and locked, it forgets it all and ends', { skip: !canBuild }, async () => {
  const relay = await new PlayedRelay().start();
  const helper = new Helper();
  try {
    const list = listFor(relay);
    await helper.away(list);
    await until('waited at', () => relay.waitedOn);
    relay.comes();
    await until('told of', () => notices(helper).length === 1);
    await Promise.all([helper.watch(list), helper.watch(list), helper.call('front', 'boolean:false')]);
    await until('one connection', () => relay.connected === 1 && relay.waitedOn);
    await pause(200);
    assert.equal(relay.connected, 1);
    assert.equal(notices(helper).length, 1);
    for (const wait of [
      { ...waitAt(relay), url: 'https://example.org' },
      { ...waitAt(relay), url: `ws://${'a'.repeat(600)}` },
      { ...waitAt(relay), key: 'ab' },
      { ...waitAt(relay), queues: [] },
      { ...waitAt(relay), queues: ['ab'] },
    ])
      assert.equal(await helper.watch({ words, waits: [waitAt(relay), wait] }), false, JSON.stringify(wait));
    relay.comes();
    await until('told of: the list it had still stands', () => notices(helper).at(-1) === 'notice: Erevos / 2 new messages');
    await helper.call('stop');
    await until('disconnected', () => relay.connected === 0);
    await until('it ended', () => helper.ended);
    assert.equal(notices(helper).at(-1), 'notice: none');
  } finally {
    if (!helper.ended) await helper.end();
    relay.stop();
  }
});

// ---- The two apps on one phone.

const read = (...at: string[]) => readFileSync(join(...at), 'utf8');
const files = (at: string): string[] => readdirSync(at, { recursive: true, withFileTypes: true }).flatMap((e) => (e.isFile() ? [join(e.parentPath, e.name).slice(at.length + 1)] : []));

test('Erevos+ is a package of its own: no file, D-Bus name, service or notice of Erevos’s in it, and none missing', () => {
  assert.equal(made.status, 0, made.stderr);
  const spec = read(folder, 'rpm', 'erevos-plus.spec');
  assert.match(spec, /^Name: +erevos-plus$/m);
  assert.match(spec, /^URL: +https:\/\/github\.com\/azzinder\/ErevosPlus$/m);
  // Each path the package has says Erevos+'s name.
  const paths = spec.slice(spec.indexOf('%files')).split('\n').filter((line) => /^(%\{|\/)/.test(line));
  assert.ok(paths.length >= 10);
  for (const path of paths) assert.ok(path.includes('%{name}') || /erevos-plus|app\.erevos\.plus/.test(path), path);
  const of = (at: string) => files(at).filter((name) => /^(data|watch\/data|rpm|qml)\/|\.desktop$/.test(name));
  assert.deepEqual(
    of(folder).filter((name) => /erevos/.test(name) && !/erevos-plus|app\.erevos\.plus/.test(name)),
    [],
  );
  assert.equal(of(folder).length, of(SAILFISH).length);
  for (const name of of(folder)) assert.ok(!/\berevos\b(?!-plus|\.plus)|\bErevos\b(?!\+|Plus)/.test(read(folder, name).replace(/^(#|\/\/) SPDX.*$/gm, '')), name);
  // What the package names is there.
  for (const service of ['data/app.erevos.plus.service', 'watch/data/app.erevos.plus.watch.service']) assert.ok(read(folder, service).includes(`Name=${service.split('/').at(-1)!.replace('.service', '')}\n`));
  assert.match(read(folder, 'watch/data/app.erevos.plus.watch.service'), /^SystemdService=erevos-plus-watch\.service$/m);
  assert.match(read(folder, 'watch/data/erevos-plus-watch.service'), /^BusName=app\.erevos\.plus\.watch$/m);
  assert.match(read(folder, 'erevos-plus.desktop'), /^Name=Erevos\+\nComment=.*\nIcon=erevos-plus\nExec=erevos-plus$/m);
  assert.match(read(folder, 'edition.pri'), /^EREVOS_PROGRAM = erevos-plus\nEREVOS_SERVICE = app\.erevos\.plus$/m);
  // Asked for the plain Erevos once it is Erevos+, it says so instead of mixing them.
  assert.notEqual(spawnSync(process.execPath, [join(folder, 'set-edition.mjs'), 'erevos']).status, 0);
  // Asked again, as after a run cut short, it changes nothing.
  assert.equal(spawnSync(process.execPath, [join(folder, 'set-edition.mjs'), 'plus']).status, 0);
  assert.equal(read(folder, 'rpm', 'erevos-plus.spec'), spec);
});

test('the names in the code are apart too, and only in edition.h', () => {
  const edition = read(SAILFISH, 'src', 'edition.h');
  const of = (text: string) => Object.fromEntries([...text.matchAll(/^#define (EREVOS_[A-Z_]+) (.+)$/gm)].map((m) => [m[1], m[2]]));
  const [plus, plain] = edition.split('#else');
  const [a, b] = [of(plus), of(plain)];
  assert.deepEqual(Object.keys(a).filter((name) => name !== 'EREVOS_EDITION_H'), Object.keys(b));
  for (const name of Object.keys(b)) assert.notEqual(a[name], b[name], name);
  // The plain Erevos keeps the names it always had: its data is in the folder they name.
  assert.deepEqual(b, { EREVOS_PROGRAM: '"erevos"', EREVOS_APP_NAME: '"Erevos"', EREVOS_SERVICE: '"app.erevos"', EREVOS_OBJECT: '"/app/erevos"', EREVOS_PORT: '47823' });
  for (const file of ['src/main.cpp', 'src/shellserver.cpp', 'src/watchlink.cpp', 'watch/src/main.cpp', 'watch/src/watcher.cpp', 'watch/src/alerts.cpp']) {
    const code = read(SAILFISH, file).replace(/^\s*\/\/.*$/gm, '');
    assert.ok(!/"\/?(app[./])?erevos(-watch)?"|"\/Erevos"|47823/.test(code.replace('QStringLiteral("app.erevos"), QStringLiteral("show")', '')), file);
  }
});

test('the plain Erevos is what the folder builds as it is, and what the workflows ask for', () => {
  assert.match(read(SAILFISH, 'edition.pri'), /^EREVOS_PROGRAM = erevos\nEREVOS_SERVICE = app\.erevos$/m);
  // Asked for what it is already, it changes nothing.
  assert.equal(spawnSync(process.execPath, [join(plain, 'set-edition.mjs'), 'erevos']).status, 0);
  for (const part of PARTS.filter((part) => part !== 'watch' && !/\./.test(part))) for (const name of files(join(SAILFISH, part))) assert.equal(read(plain, part, name), read(SAILFISH, part, name), name);
  assert.equal(read(plain, 'edition.pri'), read(SAILFISH, 'edition.pri'));
  for (const name of ['sailfish.yml', 'release.yml']) assert.match(read(SAILFISH, '..', '.github', 'workflows', name), /^ +EREVOS_EDITION: erevos$/m, name);
});

test('build-web.sh makes the page and the shell around it of one edition, again after a build that stopped halfway', () => {
  // A copy of what it reads, with npm and Expo played: Expo writes a page, and says which edition it was asked for.
  const root = join(work, 'root');
  for (const part of PARTS) cpSync(join(SAILFISH, part), join(root, 'sailfish', part), { recursive: true });
  for (const name of ['build-web.sh', 'polyfills.js']) cpSync(join(SAILFISH, name), join(root, 'sailfish', name));
  cpSync(join(SAILFISH, '..', 'brand', 'png', 'sailfish'), join(root, 'brand', 'png', 'sailfish'), { recursive: true });
  mkdirSync(join(root, 'app', 'scripts'), { recursive: true });
  writeFileSync(join(root, 'app', 'scripts', 'build-web-core.mjs'), 'if (!process.env.EREVOS_EDITION) process.exit(1);\n');
  const bin = join(work, 'bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'npm'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  writeFileSync(join(bin, 'npx'), `#!/bin/sh\n[ -z "$BREAK" ] || exit 1\nfor out; do :; done\nmkdir -p "$out/core"\n: > "$out/core/erevos_ffi_bg.wasm"\nprintf '<title>%s %s</title><script src="/_expo/a.js"></script>' "$EREVOS_EDITION" "$EXPO_PUBLIC_SHELL" > "$out/index.html"\n`, { mode: 0o755 });
  const build = (env: Record<string, string>) => spawnSync('sh', [join(root, 'sailfish', 'build-web.sh')], { env: { ...process.env, EREVOS_EDITION: '', ...env, PATH: `${bin}:${process.env.PATH}` }, encoding: 'utf8' });
  // The plain Erevos, unless told otherwise, all by its own names.
  assert.equal(build({}).status, 0);
  assert.match(read(root, 'sailfish', 'web', 'index.html'), /<title>erevos sailfish</);
  assert.deepEqual([readdirSync(join(root, 'sailfish', 'rpm')), readdirSync(join(root, 'sailfish', 'icons', '86x86'))], [['erevos.spec'], ['erevos.png']]);
  rmSync(join(root, 'sailfish', 'icons'), { recursive: true });
  // Erevos+, broken off in the middle, and run again, twice.
  assert.notEqual(build({ EREVOS_EDITION: 'plus', BREAK: '1' }).status, 0);
  for (let i = 0; i < 2; i++) {
    const run = build({ EREVOS_EDITION: 'plus' });
    assert.equal(run.status, 0, run.stderr);
    assert.match(read(root, 'sailfish', 'web', 'index.html'), /^<title>plus sailfish<\/title><script src="\/polyfills\.js"><\/script>\n {2}<script src="\/_expo\/a\.js">/);
    assert.deepEqual(readdirSync(join(root, 'sailfish', 'rpm')), ['erevos-plus.spec']);
    assert.deepEqual(readdirSync(join(root, 'sailfish', 'icons', '172x172')), ['erevos-plus.png']);
  }
  // The other edition is not mixed into it: said so, and nothing built.
  assert.notEqual(build({ EREVOS_EDITION: 'erevos' }).status, 0);
  assert.notEqual(build({ EREVOS_EDITION: 'lite' }).status, 0);
  assert.match(read(root, 'sailfish', 'web', 'index.html'), /<title>plus /);
});
