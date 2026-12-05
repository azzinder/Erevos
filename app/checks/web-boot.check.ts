// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The web app's first script (pwa/boot.js), once the worker serves the page: when the app's code
// does not load, when it throws or shows nothing as it starts, or when an error later takes it off
// the page, a screen says so in the phone's language, with the last error and the app's own
// 'Try again', and the page is never left blank. When the app shows, nothing is in its way.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';

import { LANGS, langOf, setLang, t } from '../lib/i18n';

const BOOT = readFileSync(join(import.meta.dirname, '../../pwa/boot.js'), 'utf8');
const ENTRY = '/_expo/static/js/web/entry-0123abcd.js';

type Watch = { target: El; subtree: boolean; observer: FakeObserver };
let watching: Watch[] = [];

/** As much of an element as boot.js and a test's app use. */
class El {
  tagName: string;
  className = '';
  id = '';
  children: El[] = [];
  parent: El | null = null;
  own = '';
  dataset: Record<string, string> = {};
  onclick: (() => void) | null = null;
  onerror: ((event: unknown) => void) | null = null;
  src = '';
  defer = false;
  constructor(tag: string) {
    this.tagName = tag.toUpperCase();
  }
  get textContent(): string {
    return this.own + this.children.map((c) => c.textContent).join('');
  }
  set textContent(text: string) {
    this.own = String(text);
    this.children = [];
    changed(this);
  }
  get childElementCount() {
    return this.children.length;
  }
  append(...nodes: El[]) {
    for (const node of nodes) {
      node.parent?.drop(node);
      node.parent = this;
      this.children.push(node);
    }
    changed(this);
  }
  drop(node: El) {
    this.children = this.children.filter((c) => c !== node);
    node.parent = null;
    changed(this);
  }
  remove() {
    this.parent?.drop(this);
  }
  all(): El[] {
    return this.children.flatMap((c) => [c, ...c.all()]);
  }
  querySelector(selector: string): El | null {
    const wanted = selector.split(',').map((s) => s.trim());
    return this.all().find((e) => wanted.some((w) => (w.startsWith('.') ? e.className.split(' ').includes(w.slice(1)) : e.tagName === w.toUpperCase()))) ?? null;
  }
}

class FakeObserver {
  due = false;
  callback: () => void;
  constructor(callback: () => void) {
    this.callback = callback;
  }
  observe(target: El, options: { subtree?: boolean }) {
    watching.push({ target, subtree: options.subtree === true, observer: this });
  }
  disconnect() {
    watching = watching.filter((w) => w.observer !== this);
  }
  fire() {
    if (!this.due) return;
    this.due = false;
    this.callback();
  }
}

/** Like the DOM: whoever watches `node`, or a part of the page above it with subtree, hears of it soon after. */
function changed(node: El) {
  for (const w of watching) {
    let at: El | null = node;
    while (at && at !== w.target && w.subtree) at = at.parent;
    if (at !== w.target || w.observer.due) continue;
    w.observer.due = true;
    queueMicrotask(() => w.observer.fire());
  }
}

const settle = async () => {
  for (let i = 0; i < 10; i++) await new Promise<void>((resolve) => setImmediate(resolve));
};

/** A page the worker already serves, in a browser whose locale is `locale` (or whose Intl throws). */
function page(locale: string | null = 'en-US', answer: () => Promise<Response> = async () => new Response('app code')) {
  watching = [];
  const body = new El('body');
  const root = new El('div');
  root.id = 'root';
  body.append(root);
  const script = new El('script');
  script.dataset.entry = ENTRY;
  const listeners: Record<string, ((event: unknown) => void)[]> = {};
  const opened = { again: 0 };
  let now = 0;
  let timers: { at: number; id: number; run: () => void }[] = [];
  let ids = 0;
  const fetched: string[] = [];
  const window = {
    addEventListener: (type: string, listener: (event: unknown) => void) => void (listeners[type] ??= []).push(listener),
    dispatchEvent: () => true,
    matchMedia: () => ({ matches: true }),
    isSecureContext: true,
    location: { reload: () => void opened.again++ },
  } as Record<string, unknown>;
  const document = {
    currentScript: script,
    body,
    createElement: (tag: string) => new El(tag),
    getElementById: (id: string) => body.all().find((e) => e.id === id) ?? null,
    querySelector: (selector: string) => body.querySelector(selector),
  };
  const navigator = {
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64)',
    platform: 'Linux x86_64',
    maxTouchPoints: 0,
    serviceWorker: {
      controller: { postMessage: () => undefined },
      addEventListener: () => undefined,
      register: async () => ({ addEventListener: () => undefined, installing: null, waiting: null }),
    },
  };
  const Intl = {
    DateTimeFormat: () => {
      if (locale === null) throw new RangeError('no locale');
      return { resolvedOptions: () => ({ locale }) };
    },
  };
  vm.runInNewContext(BOOT, {
    window,
    document,
    navigator,
    Intl,
    sessionStorage: { getItem: () => null, setItem: () => undefined },
    CustomEvent: class {
      type: string;
      constructor(type: string) {
        this.type = type;
      }
    },
    MutationObserver: FakeObserver,
    setTimeout: (run: () => void, ms: number) => (timers.push({ at: now + ms, id: ++ids, run }), ids),
    clearTimeout: (id: number) => void (timers = timers.filter((x) => x.id !== id)),
    fetch: (url: string) => (fetched.push(url), answer()),
  });
  const app = body.children.find((e) => e.tagName === 'SCRIPT');
  assert.ok(app, 'the app’s script goes on the page');
  assert.equal(app.src, ENTRY);
  return {
    root,
    app,
    opened,
    fetched,
    /** Time passing on the page: the timers that fall due run, in turn. */
    async wait(ms: number) {
      const until = now + ms;
      for (;;) {
        const next = timers.filter((x) => x.at <= until).sort((a, b) => a.at - b.at || a.id - b.id)[0];
        if (!next) break;
        timers = timers.filter((x) => x !== next);
        now = next.at;
        next.run();
        await settle();
      }
      now = until;
      await settle();
    },
    fire(type: string, event: unknown) {
      for (const listener of listeners[type] ?? []) listener(event);
    },
    /** What the page says, if it says anything: its title, lines and button. */
    said() {
      const box = body.querySelector('.erevos-boot');
      if (!box) return null;
      return {
        title: box.children.find((e) => e.tagName === 'H1')?.textContent,
        lines: box.children.filter((e) => e.tagName === 'P').map((e) => e.textContent),
        button: box.children.find((e) => e.tagName === 'BUTTON'),
      };
    },
    /** The app's first screen, as React Native Web puts it in #root. */
    async show(what = 'Chats') {
      const container = new El('div');
      root.append(container);
      await settle();
      const screen = new El('div');
      if (what === 'svg') screen.append(new El('svg'));
      else screen.textContent = what;
      container.append(screen);
      await settle();
    },
  };
}

test('the app shows: nothing is in its way, then or later, whatever errors it meets', async () => {
  const p = page();
  await p.wait(5_000);
  await p.show();
  assert.equal(p.said(), null);
  p.fire('error', { message: 'ResizeObserver loop completed with undelivered notifications.' });
  p.fire('unhandledrejection', { reason: new Error('offline') });
  await p.wait(120_000);
  assert.equal(p.said(), null);
  // The app changes its screens as it goes: only an empty #root says it is gone.
  const screen = p.root.children[0].children[0];
  screen.remove();
  p.root.children[0].append(new El('div'));
  const beside = new El('div');
  p.root.append(beside);
  await settle();
  beside.remove();
  await settle();
  assert.equal(p.said(), null);
  assert.equal(p.opened.again, 0);
});

test('its code does not load: it says so at once, then what the worker answered, and Try again opens Erevos again', async () => {
  const p = page('en-GB', async () => new Response('Not in the signed release', { status: 502 }));
  p.app.onerror?.({ type: 'error' });
  const first = p.said();
  assert.ok(first);
  assert.equal(first.title, 'Erevos did not start');
  assert.deepEqual(first.lines, ['Its code did not load on this device.', 'Nothing is lost: your chats stay on this device, and trying again deletes nothing.']);
  await settle();
  assert.deepEqual(p.fetched, [ENTRY]);
  const then = p.said();
  assert.ok(then?.button);
  assert.deepEqual(then.lines.slice(-1), ['Details: 502 Not in the signed release']);
  assert.equal(then.button.textContent, 'Try again');
  then.button.onclick?.();
  assert.equal(p.opened.again, 1);
  assert.equal(p.said(), null);
  // It stays said: the half minute's own screen does not come over it.
  const q = page('en', async () => {
    throw new TypeError('Load failed');
  });
  q.app.onerror?.({ type: 'error' });
  await q.wait(60_000);
  assert.equal(q.said()?.title, 'Erevos did not start');
  assert.deepEqual(q.said()?.lines.slice(-1), ['Details: Load failed']);
  // The worker serves it after all, as when the browser only lost it on the way: the first lines stay.
  const r = page();
  r.app.onerror?.({ type: 'error' });
  await settle();
  assert.equal(r.said()?.lines.length, 2);
});

test('an error as it starts: a screen a few seconds later, unless the app shows by then', async () => {
  const p = page();
  p.fire('error', { message: 'TypeError: undefined is not an object (evaluating \'a.b\')' });
  await p.wait(2_999);
  assert.equal(p.said(), null);
  await p.wait(1);
  assert.equal(p.said()?.title, 'Erevos did not start');
  assert.deepEqual(p.said()?.lines, [
    'It ran into an error as it started.',
    'Nothing is lost: your chats stay on this device, and trying again deletes nothing.',
    "Details: TypeError: undefined is not an object (evaluating 'a.b')",
  ]);
  // Late, but there: the screen goes, and the app is in charge.
  await p.show();
  assert.equal(p.said(), null);
  await p.wait(60_000);
  assert.equal(p.said(), null);

  const q = page();
  q.fire('error', { error: new Error('a font did not load') });
  await q.wait(1_000);
  await q.show();
  await q.wait(60_000);
  assert.equal(q.said(), null);

  // A long error is cut to fit the screen.
  const r = page();
  r.fire('error', { message: 'x'.repeat(1000) });
  await r.wait(3_000);
  assert.equal(r.said()?.lines[2], `Details: ${'x'.repeat(300)}`);
});

test('nothing for half a minute: it says so, and the screen goes when the app shows after all', async () => {
  const p = page();
  // React Native Web's empty container is not a screen yet.
  p.root.append(new El('div'));
  await p.wait(29_999);
  assert.equal(p.said(), null);
  await p.wait(1);
  assert.equal(p.said()?.title, 'Erevos did not start');
  assert.deepEqual(p.said()?.lines, ['It has shown nothing for half a minute.', 'Nothing is lost: your chats stay on this device, and trying again deletes nothing.']);
  await p.show('svg');
  assert.equal(p.said(), null);
  assert.equal(p.opened.again, 0);
});

test('an error takes the app off the page: Erevos stopped, with the error, and Try again', async () => {
  const p = page('el-GR');
  await p.show('Συνομιλίες');
  p.fire('error', { message: 'Maximum update depth exceeded.' });
  await p.wait(10_000);
  assert.equal(p.said(), null);
  // React, on an error no boundary catches, takes everything out of #root.
  p.root.children[0].remove();
  await settle();
  const said = p.said();
  assert.ok(said?.button);
  assert.equal(said.title, 'Το Erevos σταμάτησε');
  assert.equal(said.lines[0], 'Ένα σφάλμα το έκλεισε.');
  assert.equal(said.lines[2], 'Λεπτομέρειες: Maximum update depth exceeded.');
  assert.equal(said.button.textContent, 'Δοκίμασε ξανά');
  // Once is enough, however the rest goes.
  p.root.append(new El('div'));
  p.root.children[0].remove();
  await settle();
  assert.equal(p.said()?.title, 'Το Erevos σταμάτησε');
  said.button.onclick?.();
  assert.equal(p.opened.again, 1);
});

/** What the page says in `locale`, for each way the app fails to show. */
async function sayings(locale: string | null) {
  const slow = page(locale);
  await slow.wait(30_000);
  const threw = page(locale);
  threw.fire('error', { message: 'boom' });
  await threw.wait(3_000);
  const missing = page(locale, async () => new Response('gone', { status: 404 }));
  missing.app.onerror?.({ type: 'error' });
  await settle();
  const stopped = page(locale);
  await stopped.show('1');
  stopped.fire('error', { message: 'boom' });
  stopped.root.children[0].remove();
  await settle();
  return [slow, threw, missing, stopped].map((p) => {
    const said = p.said();
    assert.ok(said?.button, `${locale}: a screen with a button`);
    for (const line of [said.title, ...said.lines, said.button.textContent]) assert.ok(line && !/\bundefined\b|\bnull\b/.test(line), `${locale}: ${line}`);
    return { title: said.title, lines: said.lines, button: said.button.textContent };
  });
}

test('in the phone’s language, as the app takes it at its first start, with the app’s own Try again', async () => {
  const by = new Map<string, Awaited<ReturnType<typeof sayings>>>();
  for (const l of LANGS) {
    const said = await sayings(l);
    by.set(l, said);
    await setLang(l);
    for (const s of said) assert.equal(s.button, t('Try again'), l);
  }
  await setLang('en');
  const english = by.get('en')!;
  for (const l of LANGS) {
    if (l === 'en') continue;
    const own = by.get(l)!;
    // Each its own words, not English left in.
    own.forEach((s, i) => {
      assert.notEqual(s.title, english[i].title, l);
      assert.notEqual(s.lines[0], english[i].lines[0], l);
      assert.notEqual(s.lines[1], english[i].lines[1], l);
    });
  }
  assert.equal(new Set(LANGS.map((l) => by.get(l)![0].title)).size, LANGS.length);
  for (const locale of ['el-GR', 'EL', 'hr-HR', 'sr-Latn-RS', 'sr-Cyrl', 'bs-BA', 'cnr', 'de-AT', 'pt-BR', 'pt_PT', 'fr-CA', 'es-419', 'it-CH', 'ja-JP', 'zh-Hant-TW', 'constructor', '']) {
    assert.deepEqual(await sayings(locale), by.get(langOf(locale)), locale);
  }
  // A browser that will not say its locale gets English.
  assert.deepEqual(await sayings(null), english);
});
