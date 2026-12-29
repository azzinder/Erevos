// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What the page of «On a computer for a while» (pc.js) does without showing anything: how it reads
// the phone's wrap and descriptions, how messages go over the channel in parts, and what it holds of
// the phone's chats, in memory alone. The phone's side: app/lib/pc-link.ts and app/lib/pc-chats.ts,
// which say what each message is. Apart from the page so app/checks/pc-page.check.ts can try it.

/** The most characters in one part, and in one whole message. */
export const PART = 12_000;
export const MOST = 4_000_000;
/** A message not answered for this long is asked again: the phone sends it once. */
export const AGAIN_MS = 10_000;
/** The most photo parts asked for at once. */
const AT_ONCE = 6;

export const isLocal = (address) => {
  const a = address.toLowerCase();
  if (a.endsWith('.local')) return true;
  const v4 = /^(\d+)\.(\d+)\.\d+\.\d+$/.exec(a);
  if (v4) {
    const [x, y] = [Number(v4[1]), Number(v4[2])];
    return x === 10 || x === 127 || (x === 172 && y >= 16 && y <= 31) || (x === 192 && y === 168) || (x === 169 && y === 254);
  }
  return a === '::1' || /^fe[89ab].*:/.test(a) || /^f[cd].*:/.test(a);
};
export const isRelayed = (line) => / typ relay\b/i.test(line);

/** A description with its addresses on the local network and at the call server alone, and no
 *  internet address of this computer anywhere else in it (app/lib/pc-link.ts pcSdp). */
export const pcSdp = (sdp) =>
  sdp
    .split(/\r?\n/)
    .filter((line) => !line.startsWith('a=candidate:') || isLocal(line.split(' ')[4] ?? '') || isRelayed(line))
    .map((line) => (line.startsWith('c=') ? 'c=IN IP4 0.0.0.0' : line.startsWith('a=candidate:') ? line.replace(/ raddr \S+ rport \d+/i, ' raddr 0.0.0.0 rport 0') : line))
    .join('\r\n');

/** The phone's call server, when it said one, and only in shape. */
export function turnOf(turn) {
  if (!turn || typeof turn.username !== 'string' || typeof turn.credential !== 'string' || !Array.isArray(turn.urls)) return null;
  const urls = turn.urls.filter((url) => typeof url === 'string' && /^turns?:[^\s]+$/.test(url)).slice(0, 4);
  return urls.length ? { urls, username: turn.username, credential: turn.credential } : null;
}

/** The phone's wrap, opened, when it is for this page and its secret; else null. */
export function readWrap(text, secret) {
  if (text.length > 16_384) return null;
  let message;
  try {
    message = JSON.parse(text);
  } catch {
    return null;
  }
  if (message?.v !== 1 || message.t !== 'pc' || message.s !== secret || typeof message.sdp !== 'string' || !/^[0-9a-f]{64}$/.test(message.to)) return null;
  return { sdp: message.sdp, to: message.to, turn: turnOf(message.turn) };
}

/** `text` in parts: '+' and a part when more follows, '.' and the last one. */
export function partsOf(text, size = PART) {
  const parts = [];
  let at = 0;
  while (text.length - at > size) {
    const last = text.charCodeAt(at + size - 1);
    const end = at + size - (last >= 0xd800 && last <= 0xdbff ? 1 : 0);
    parts.push(`+${text.slice(at, end)}`);
    at = end;
  }
  parts.push(`.${text.slice(at)}`);
  return parts;
}

/** Puts parts together, and hands each whole message to `take`. */
export function joiner(take, most = MOST) {
  let whole = [];
  let length = 0;
  return (part) => {
    if (typeof part !== 'string' || !part) return;
    length += part.length;
    if (length <= most) whole.push(part.slice(1));
    if (part[0] === '+') return;
    const text = length <= most && part[0] === '.' ? whole.join('') : '';
    whole = [];
    length = 0;
    let message;
    try {
      message = JSON.parse(text);
    } catch {
      return;
    }
    if (message && typeof message === 'object') take(message);
  };
}

const isText = (v) => typeof v === 'string';

/**
 * What the page holds of the phone's chats: `say` sends to the phone, `drawn` is called each time
 * something changed, `blob` makes an address for a photo's bytes and `drop` lets go of one. `clear`
 * leaves nothing of it.
 */
export function makeModel({ say, drawn, blob, drop, id, now = Date.now }) {
  const model = { stage: 'wait', number: '', ro: false, chats: [], open: null, lines: [], more: false, photos: new Map(), going: [], refused: null };
  // The photos asked for, one after another; the first is on its way.
  let wanted = [];
  let coming = null;

  const nextPhoto = () => {
    if (coming || wanted.length === 0) return;
    const { i, m } = wanted.shift();
    coming = { i, m, parts: [], n: 0, got: 0, asked: 1, at: now() };
    say({ t: 'photo', i, m, k: 0 });
  };
  const forgetPhoto = (m) => {
    const photo = model.photos.get(m);
    if (photo?.url) drop(photo.url);
    model.photos.delete(m);
  };
  const forgetPhotos = () => {
    for (const m of [...model.photos.keys()]) forgetPhoto(m);
    wanted = [];
    coming = null;
  };
  const shut = () => {
    forgetPhotos();
    model.open = null;
    model.lines = [];
    model.more = false;
  };
  const lineOk = (line) => line && isText(line.m) && isText(line.w) && Number.isFinite(line.at);

  const photoPart = (message) => {
    const c = coming;
    if (!c || message.i !== c.i || message.m !== c.m || !Number.isSafeInteger(message.k)) return;
    c.at = now();
    if (!Number.isSafeInteger(message.n) || message.n < 1 || message.n > 1000 || !isText(message.d) || !/^image\/(jpeg|png|webp|gif)$/.test(message.mime)) {
      model.photos.set(c.m, { none: true });
      coming = null;
      return nextPhoto();
    }
    c.n = message.n;
    if (c.parts[message.k] === undefined && message.k < c.n) {
      c.parts[message.k] = message.d;
      c.got += 1;
    }
    if (c.got === c.n) {
      model.photos.set(c.m, { url: blob(c.parts.join(''), message.mime) });
      coming = null;
      return nextPhoto();
    }
    while (c.asked < c.n && c.asked - c.got < AT_ONCE) {
      say({ t: 'photo', i: c.i, m: c.m, k: c.asked });
      c.asked += 1;
    }
  };

  return {
    model,
    came(message) {
      switch (message.t) {
        case 'check':
          model.stage = 'number';
          model.number = String(message.n ?? '').slice(0, 4);
          break;
        case 'choose':
          model.stage = 'choose';
          model.number = '';
          break;
        case 'chats':
          if (!Array.isArray(message.list)) return;
          model.stage = 'on';
          model.ro = message.ro === true;
          model.chats = message.list.filter((chat) => chat && isText(chat.i) && isText(chat.n));
          // The chat no longer shows: nothing of it stays here either.
          if (model.open && !model.chats.some((chat) => chat.i === model.open)) shut();
          break;
        case 'lines':
          if (message.i !== model.open || !Array.isArray(message.lines)) return;
          model.lines = message.lines.filter(lineOk);
          model.more = message.more === true;
          for (const m of [...model.photos.keys()]) if (!model.lines.some((line) => line.m === m)) forgetPhoto(m);
          break;
        case 'put':
          if (message.i !== model.open || !Array.isArray(message.lines)) return;
          for (const line of message.lines.filter(lineOk)) {
            const at = model.lines.findIndex((was) => was.m === line.m);
            if (at < 0) model.lines.push(line);
            else {
              if (line.x !== 'photo') forgetPhoto(line.m);
              model.lines[at] = line;
            }
          }
          break;
        case 'gone':
          if (message.i !== model.open || !Array.isArray(message.m)) return;
          model.lines = model.lines.filter((line) => !message.m.includes(line.m));
          message.m.forEach(forgetPhoto);
          break;
        case 'sent': {
          const one = model.going.find((going) => going.q === message.q);
          if (!one) return;
          model.going = model.going.filter((going) => going !== one);
          if (message.ok !== true) model.refused = { i: one.i, text: one.text, why: isText(message.why) ? message.why : 'failed' };
          break;
        }
        case 'photo':
          photoPart(message);
          break;
        default:
          return;
      }
      drawn();
    },
    open(i) {
      if (model.open === i) return;
      shut();
      model.open = i;
      say({ t: 'open', i });
      drawn();
    },
    older() {
      if (model.open && model.more) say({ t: 'older', i: model.open });
    },
    photo(m) {
      if (!model.open || model.photos.has(m)) return;
      model.photos.set(m, {});
      wanted.push({ i: model.open, m });
      nextPhoto();
    },
    send(text, re) {
      const words = text.trim();
      if (!words || !model.open || model.ro) return false;
      const one = { q: id(), i: model.open, text: words, re, at: now() };
      model.going.push(one);
      model.refused = null;
      say({ t: 'send', q: one.q, i: one.i, text: words, ...(re ? { re } : {}) });
      drawn();
      return true;
    },
    /** Now and then: what was not answered is asked again. */
    again() {
      for (const one of model.going) {
        if (now() - one.at < AGAIN_MS) continue;
        one.at = now();
        say({ t: 'send', q: one.q, i: one.i, text: one.text, ...(one.re ? { re: one.re } : {}) });
      }
      if (coming && now() - coming.at >= AGAIN_MS) {
        const { i, m } = coming;
        coming = null;
        wanted.unshift({ i, m });
        nextPhoto();
      }
    },
    clear() {
      shut();
      Object.assign(model, { stage: 'wait', number: '', ro: false, chats: [], going: [], refused: null });
    },
  };
}
