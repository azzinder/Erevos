// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import qrcode from '/pc/qr.js';
import { joiner, isRelayed, makeModel, partsOf, pcSdp, readWrap } from '/pc/talk.js';
import { wordsFor } from '/pc/words.js';

// Erevos web app: the page of «On a computer for a while», /pc. It shows a code; the phone reads it
// (app/lib/pc-link.ts), and the two find each other, on the same Wi-Fi or else at the phone's call
// server. From then on it shows what the phone sends of the chats picked there, and hands the phone
// what is written. It keeps nothing: no storage, no cookie, no worker of its own, all of it in
// memory, let go of as it closes. It asks no helper server for its address, and tries no other
// address of the phone's than those two. What it does without showing is in talk.js.
const CORE = '/core/erevos_ffi.js';
const CORE_WASM = '/core/erevos_ffi_bg.wasm';
const RELAYS = globalThis.EREVOS_PC_RELAYS ?? ['wss://relay.damus.io', 'wss://nos.lol', 'wss://relay.primal.net'];
// A wrap's time is set back by up to an hour.
const SINCE = 3600 + 600;
const CODE_MS = 10 * 60_000;
const FIND_MS = 25_000;
const PING_MS = 5_000;
// With nothing of the phone for this long it is said, and then it is taken for gone.
const LATE_MS = 15_000;
const GONE_MS = 60_000;
const ACT_MS = 30_000;

const { lang, words } = wordsFor(navigator.languages ?? [navigator.language]);
const page = document.getElementById('page');
document.documentElement.lang = lang;

const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (text) => Uint8Array.from(text.match(/../g), (pair) => parseInt(pair, 16));
const utf8 = (text) => new TextEncoder().encode(text);
const random = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));

function make(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const child of children.flat()) if (child !== null && child !== undefined && child !== false) node.append(child);
  return node;
}
function button(label, onClick, className = 'action') {
  const node = make('button', className, label);
  node.type = 'button';
  node.onclick = onClick;
  return node;
}
const mark = () => Object.assign(make('img', 'mark'), { src: '/icon-192.png', alt: 'Erevos', width: 64, height: 64 });
const middle = (title, more, ...rest) => page.replaceChildren(make('div', 'mid', mark(), make('h1', null, title), more ? make('p', 'muted', more) : null, ...rest));

let core = null;
let run = null;

// ---- Finding each other ----

// Waits for a connection's addresses: its own come at once, the one at the call server (`server`)
// a little later, but a browser may say much later, or not at all, that they all did.
const gathered = (connection, server = false) =>
  new Promise((done) => {
    const look = () => connection.iceGatheringState === 'complete' && done();
    connection.onicegatheringstatechange = look;
    connection.onicecandidate = ({ candidate }) => candidate?.candidate && (!server || isRelayed(candidate.candidate)) && setTimeout(done, 500);
    setTimeout(done, server ? 6000 : 3000);
    look();
  });

// Whether this browser lets a page use the local network at all: some settings, and add-ons that
// keep WebRTC from telling addresses, leave it none, and then only the call server is left.
async function canReach() {
  const connection = new RTCPeerConnection({ iceServers: [] });
  try {
    connection.createDataChannel('look');
    await connection.setLocalDescription(await connection.createOffer());
    await gathered(connection);
    return /^a=candidate:/m.test(pcSdp(connection.localDescription.sdp));
  } finally {
    connection.close();
  }
}

function start() {
  const secretKey = core.nostrSecret();
  const me = { over: false, secretKey, key: hex(core.nostrPublic(secretKey)), secret: random(16), sockets: new Map(), seen: new Set(), down: new Set(), timers: [], connection: null, data: null, taken: false, on: false, heard: 0, acted: 0, hidden: false, model: null, view: null };
  run = me;
  showCode(me);
  void canReach().then((can) => (me.hidden = !can), () => {});
  for (const url of RELAYS) read(me, url);
  me.timers.push(setTimeout(() => !me.taken && end(me, 'code'), CODE_MS));
}

function showCode(me) {
  const qr = qrcode(0, 'M');
  qr.addData(`erevos://pc?n=${me.key}&s=${me.secret}`);
  qr.make();
  const code = make('div', 'qr');
  code.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  code.firstElementChild.setAttribute('role', 'img');
  code.firstElementChild.setAttribute('aria-label', words.code);
  me.trouble = make('p', 'say');
  me.trouble.hidden = true;
  page.replaceChildren(
    make('div', 'split', make('div', null, mark(), make('h1', null, words.title), make('ol', null, words.steps.map((step) => make('li', null, make('span', null, step)))), me.trouble, make('p', 'muted', words.nothing)), code),
  );
}

function read(me, url) {
  if (me.over || me.taken) return;
  let socket;
  try {
    socket = new WebSocket(url);
  } catch {
    return failed(me, url);
  }
  me.sockets.set(url, socket);
  socket.onopen = () => {
    me.down.delete(url);
    if (!me.taken) me.trouble.hidden = true;
    socket.send(JSON.stringify(['REQ', 'pc', { kinds: [1059], '#p': [me.key], since: Math.floor(Date.now() / 1000) - SINCE }]));
  };
  socket.onmessage = ({ data }) => {
    try {
      const [type, , event] = JSON.parse(data);
      if (type === 'EVENT') wrapped(me, event);
    } catch {
      // Not a frame of a Nostr server.
    }
  };
  socket.onclose = () => failed(me, url);
}

function failed(me, url) {
  if (me.over || me.taken) return;
  me.down.add(url);
  if (me.down.size === RELAYS.length) {
    me.trouble.textContent = words.noServers;
    me.trouble.hidden = false;
  }
  me.timers.push(setTimeout(() => read(me, url), 5000));
}

function wrapped(me, event) {
  if (me.over || me.taken || !event || me.seen.has(event.id)) return;
  me.seen.add(event.id);
  let message;
  try {
    message = readWrap(new TextDecoder().decode(core.nostrUnwrap(me.secretKey, utf8(JSON.stringify(event))).slice(40)), me.secret);
  } catch {
    return;
  }
  if (!message) return;
  // One phone, once: the code is of no more use.
  me.taken = true;
  middle(words.finding, null, button(words.cancel, () => end(me, 'stopped'), 'quiet'));
  answer(me, message).catch((error) => end(me, 'failed', String(error?.message ?? error)));
}

async function answer(me, { sdp, to, turn }) {
  const connection = new RTCPeerConnection({ iceServers: turn ? [turn] : [] });
  me.connection = connection;
  const data = connection.createDataChannel('erevos-pc', { negotiated: true, id: 9, ordered: true });
  me.data = data;
  data.onopen = () => opened(me);
  data.onclose = () => end(me, 'cut');
  connection.onconnectionstatechange = () => connection.connectionState === 'failed' && end(me, me.on ? 'cut' : 'find');
  me.timers.push(setTimeout(() => !me.on && end(me, 'find'), FIND_MS));
  await connection.setRemoteDescription({ type: 'offer', sdp: pcSdp(sdp) });
  await connection.setLocalDescription(await connection.createAnswer());
  await gathered(connection, turn !== null);
  if (me.over) return;
  const text = JSON.stringify({ v: 1, t: 'pc', s: me.secret, sdp: pcSdp(connection.localDescription.sdp) });
  const time = new Uint8Array(8);
  new DataView(time.buffer).setBigUint64(0, BigInt(Math.floor(Date.now() / 1000)));
  const event = new TextDecoder().decode(core.nostrWrap(unhex(to), utf8(text), time));
  let went = 0;
  for (const socket of me.sockets.values()) {
    if (socket.readyState !== WebSocket.OPEN) continue;
    socket.send(`["EVENT",${event}]`);
    went += 1;
  }
  if (!went) throw new Error(words.noServers);
}

// ---- Connected ----

function opened(me) {
  if (me.over) return;
  me.on = true;
  me.heard = Date.now();
  for (const socket of me.sockets.values()) socket.close();
  const say = (message) => {
    if (me.over || me.data.readyState !== 'open') return;
    for (const part of partsOf(JSON.stringify(message))) me.data.send(part);
  };
  me.say = say;
  let due = 0;
  me.model = makeModel({
    say,
    id: () => random(8),
    drawn: () => {
      // Once for all that came in one go.
      due ||= requestAnimationFrame(() => {
        due = 0;
        if (!me.over) draw(me);
      });
      // A page that is not in front draws nothing until it is, but its title says what is unread.
      if (!me.over) document.title = titleOf(me);
    },
    blob: (data, type) => URL.createObjectURL(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type })),
    drop: (url) => URL.revokeObjectURL(url),
  });
  const join = joiner((message) => {
    if (message.t === 'bye') end(me, message.why === 'page' ? 'stopped' : ['idle', 'time', 'number', 'left', 'far'].includes(message.why) ? message.why : 'phone');
    else if (message.t !== 'pong') me.model.came(message);
  });
  me.data.onmessage = ({ data }) => {
    if (me.over) return;
    me.heard = Date.now();
    join(data);
  };
  me.timers.push(
    setInterval(() => {
      const quiet = Date.now() - me.heard;
      if (quiet > GONE_MS) return end(me, 'cut');
      say({ t: 'ping' });
      me.model.again();
      me.view?.late(quiet > LATE_MS);
      seen(me);
    }, PING_MS),
  );
  draw(me);
}

const titleOf = (me) => {
  const unread = me.model.model.chats.reduce((n, chat) => n + (Number(chat.u) || 0), 0);
  return unread > 0 ? `(${unread}) Erevos` : 'Erevos';
};

// The owner is there: the phone closes what nobody uses.
function acted() {
  const me = run;
  if (!me?.on || me.over || Date.now() - me.acted < ACT_MS) return;
  me.acted = Date.now();
  me.say({ t: 'act' });
}
for (const what of ['pointermove', 'pointerdown', 'keydown', 'wheel']) addEventListener(what, acted, { passive: true });

// The open chat is read once it shows, in front.
function seen(me) {
  const { open, chats } = me.model.model;
  if (open && document.visibilityState === 'visible' && document.hasFocus() && chats.some((chat) => chat.i === open && chat.u > 0)) me.say({ t: 'seen', i: open });
}
for (const what of ['focus', 'visibilitychange']) addEventListener(what, () => run?.on && !run.over && seen(run));

// ---- Showing the chats ----

const clock = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit' });
const day = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long' });
const dayShort = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' });
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

// Words with the web addresses in them as links, which tell the site nothing of this page.
function linked(text) {
  const all = [];
  let at = 0;
  for (const { 0: url, index } of text.matchAll(/https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g)) {
    all.push(text.slice(at, index));
    all.push(Object.assign(make('a', null, url), { href: url, target: '_blank', rel: 'noopener noreferrer' }));
    at = index + url.length;
  }
  all.push(text.slice(at));
  return all.filter((one) => one !== '');
}

function draw(me) {
  const { model } = me.model;
  if (model.stage === 'wait') return middle(words.connected);
  if (model.stage === 'number') return middle(words.number, words.numberMore, make('div', 'number', model.number));
  if (model.stage === 'choose') return middle(words.choose, words.chooseMore, button(words.close, () => end(me, 'stopped'), 'quiet'));
  me.view ??= makeView(me);
  me.view.draw();
  seen(me);
}

function makeView(me) {
  const { model } = me.model;
  const live = make('p', 'live', words.live);
  const list = make('div', 'list');
  const side = make('nav', 'side', live, list, make('p', 'foot', words.foot), button(words.close, () => end(me, 'stopped'), 'quiet'));
  const talk = make('section', 'talk');
  page.replaceChildren(make('div', 'chats', side, talk));
  let shown = null;

  const drawList = () => {
    list.replaceChildren(
      ...model.chats.map((chat) => {
        const node = button('', () => me.model.open(chat.i), 'chat');
        node.setAttribute('aria-current', String(chat.i === model.open));
        const at = chat.a ? Object.assign(make('time', null, sameDay(chat.a, Date.now()) ? clock.format(chat.a) : dayShort.format(chat.a)), { dateTime: new Date(chat.a).toISOString() }) : '';
        node.append(make('b', null, chat.n), at, make('span', 'last', chat.l || ''), chat.u > 0 ? make('span', 'unread', String(chat.u)) : '');
        return node;
      }),
    );
  };

  // One chat's part of the page, made anew as another opens; its lines and the box keep their place.
  const makeTalk = (i) => {
    const title = make('h2');
    const lines = make('div', 'lines');
    lines.tabIndex = 0;
    lines.setAttribute('aria-label', words.messages);
    const older = button(words.older, () => me.model.older(), 'quiet');
    const say = make('p', 'say');
    const box = Object.assign(make('textarea'), { rows: 1, placeholder: words.write, maxLength: 4000 });
    box.setAttribute('aria-label', words.write);
    const send = Object.assign(make('button', 'action', words.send), { type: 'submit' });
    const form = make('form', 'write', box, send);
    const replying = make('div', 'replying');
    const readOnly = make('p', 'muted', words.readOnly);
    let answers = null;
    const nodes = new Map();

    const answerTo = (line) => {
      answers = line;
      replying.hidden = !line;
      replying.replaceChildren(...(line ? [make('span', null, line.w || words[line.x] || ''), button(words.cancel, () => answerTo(null), 'quiet')] : []));
      if (line) box.focus();
    };
    const grow = () => {
      box.style.height = 'auto';
      box.style.height = `${Math.min(160, box.scrollHeight + 2)}px`;
    };
    const go = (event) => {
      event.preventDefault();
      if (!me.model.send(box.value, answers?.m)) return;
      box.value = '';
      grow();
      answerTo(null);
      lines.scrollTop = lines.scrollHeight;
    };
    form.onsubmit = go;
    box.oninput = grow;
    box.onkeydown = (event) => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) go(event);
    };
    talk.replaceChildren(make('header', 'head', title, make('p', 'muted', words.through)), lines, say, replying, form, readOnly);
    answerTo(null);

    const photo = (line) => {
      const has = model.photos.get(line.m);
      if (has?.url) {
        const img = Object.assign(make('img'), { src: has.url, alt: words.photo });
        img.onload = () => near && (lines.scrollTop = lines.scrollHeight);
        return img;
      }
      if (has?.none) return make('div', 'only', words.photoOnPhone);
      if (!has && line.h) return button(words.seePhoto, () => me.model.photo(line.m), 'quiet see');
      if (!has) queueMicrotask(() => !me.over && me.model.photo(line.m));
      return make('div', 'only', words.photoComing);
    };
    const lineNode = (line) => {
      if (line.x === 'note') return make('p', 'note', line.w);
      const what = { once: words.once, voice: words.voice, file: words.file, other: words.other }[line.x];
      const meta = [clock.format(line.at), line.e ? words.edited : '', line.u ? words.goes : '', line.me ? words.states[line.s ?? 1] : ''].filter(Boolean).join(' · ');
      return make(
        'div',
        `line${line.me ? ' me' : ''}`,
        line.by ? make('div', 'by', line.by) : null,
        line.re ? make('div', 're', line.re) : null,
        line.x === 'photo' ? photo(line) : null,
        line.w ? make('div', 'words', linked(line.w)) : null,
        what ? make('div', 'only', what) : null,
        make('div', 'meta', meta),
        model.ro ? null : button(words.answer, () => answerTo(line), 'answer'),
      );
    };
    // Whether the last line shows, so that new ones do too.
    let near = true;
    let first;
    lines.onscroll = () => (near = lines.scrollHeight - lines.scrollTop - lines.clientHeight < 80);

    return {
      i,
      draw() {
        title.textContent = model.chats.find((chat) => chat.i === i)?.n ?? '';
        const was = { top: lines.scrollTop, fromEnd: lines.scrollHeight - lines.scrollTop, first };
        first = model.lines[0]?.m;
        const all = [];
        const kept = new Set();
        const put = (key, text, build) => {
          kept.add(key);
          let one = nodes.get(key);
          if (one?.text !== text) {
            one = { text, node: build() };
            nodes.set(key, one);
          }
          all.push(one.node);
        };
        if (model.more) all.push(older);
        let last = 0;
        for (const line of model.lines) {
          if (!last || !sameDay(last, line.at)) put(`day ${new Date(line.at).toDateString()}`, '', () => make('p', 'day', day.format(line.at)));
          last = line.at;
          const has = line.x === 'photo' ? model.photos.get(line.m) : null;
          put(line.m, `${JSON.stringify(line)} ${has ? (has.url ?? (has.none ? 'none' : 'coming')) : ''} ${model.ro}`, () => lineNode(line));
        }
        for (const one of model.going) if (one.i === i) put(`going ${one.q}`, '', () => make('div', 'line me', make('div', 'words', one.text), make('div', 'meta', words.waits)));
        for (const key of [...nodes.keys()]) if (!kept.has(key)) nodes.delete(key);
        if (all.length !== lines.childNodes.length || all.some((node, at) => node !== lines.childNodes[at])) {
          lines.replaceChildren(...all);
          // Older ones came above: the same line stays in sight.
          const after = was.first === first ? was.top : lines.scrollHeight - was.fromEnd;
          lines.scrollTop = near ? lines.scrollHeight : after;
        }
        form.hidden = model.ro;
        readOnly.hidden = !model.ro;
        if (model.ro && answers) answerTo(null);
        const { refused } = model;
        say.hidden = !refused || refused.i !== i;
        if (refused && refused.i === i) {
          say.textContent = words.refused[refused.why] ?? words.refused.failed;
          // What did not go is written again in the box, unless something else is there by now.
          if (!refused.back && !box.value) {
            box.value = refused.text;
            grow();
          }
          refused.back = true;
        }
      },
      focus: () => !model.ro && box.focus(),
    };
  };

  return {
    late: (is) => {
      live.className = is ? 'live bad' : 'live';
      live.textContent = is ? words.late : words.live;
    },
    draw() {
      drawList();
      if (model.open === null) {
        shown = null;
        talk.replaceChildren(make('div', 'mid', make('p', 'muted', model.chats.length ? words.pick : words.noChats)));
        return;
      }
      if (shown?.i !== model.open) {
        shown = makeTalk(model.open);
        shown.draw();
        shown.focus();
      } else shown.draw();
    },
  };
}

// ---- The end ----

// Nothing of the chats stays: not in memory, and not on the page.
function end(me, why, error = '') {
  if (me.over) return;
  if (why === 'stopped') me.say?.({ t: 'stop' });
  me.over = true;
  for (const timer of me.timers) clearTimeout(timer);
  for (const socket of me.sockets.values()) socket.close();
  me.model?.clear();
  me.model = null;
  me.view = null;
  me.secretKey.fill(0);
  // A moment for the last word to go.
  setTimeout(() => me.connection?.close(), 200);
  document.title = 'Erevos';
  if (why === 'find' && me.hidden) why = 'hidden';
  const [title, more] = words.ends[why] ?? words.ends.failed;
  middle(title, [more, error].filter(Boolean).join(' ') || null, me.on ? make('p', 'muted', words.left) : null, button(words.again, start));
}

// Left, closed or gone back from: it closes, and what the browser may keep of the page is empty.
addEventListener('pagehide', () => run && end(run, 'stopped'));

try {
  if (!globalThis.RTCPeerConnection) throw new Error('WebRTC');
  middle(words.opening);
  core = await import(CORE);
  await core.default({ module_or_path: CORE_WASM });
  start();
} catch (error) {
  middle(words.cannot, String(error?.message ?? error));
}
