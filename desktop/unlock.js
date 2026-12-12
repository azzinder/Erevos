// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The portable Windows app's lock (main.js unlockRequest): asks the shell what to show, then gives
// it the passphrase. Nothing is kept here: the page goes as soon as Erevos opens.
'use strict';

const token = (/[#&]erevos-token=([\w-]+)/.exec(location.hash) || [])[1] || '';
history.replaceState(null, '', location.pathname);
const $ = (id) => document.getElementById(id);
let state = null;
let timer = 0;

const ask = (path, init = {}) => fetch(path, { ...init, headers: { 'X-Erevos-Token': token, 'Content-Type': 'application/json' } });

function say(text) {
  $('note').textContent = text || '';
}

/** Waits `ms` before the next try, saying how long is left. */
function waitFor(ms) {
  clearInterval(timer);
  const until = Date.now() + ms;
  $('go').disabled = true;
  const tick = () => {
    const left = Math.ceil((until - Date.now()) / 1000);
    if (left <= 0) {
      clearInterval(timer);
      $('go').disabled = false;
      say(state.words.wrong);
      return;
    }
    say(`${state.words.wrong} ${state.words.wait.replace('{seconds}', String(left))}`);
  };
  tick();
  timer = setInterval(tick, 500);
}

function show() {
  const w = state.words;
  const fresh = state.mode === 'new';
  document.documentElement.lang = w.lang;
  const newer = state.mode === 'newer';
  $('title').textContent = newer ? w.titleNewer : fresh ? w.titleNew : w.titleUnlock;
  $('intro').textContent = newer
    ? w.newer.replace('{version}', state.version)
    : state.mode === 'broken'
      ? w.broken.replace('{folder}', state.folder)
      : fresh
        ? w.introNew
        : w.introUnlock;
  $('passphrase-label').textContent = w.passphrase;
  $('again-label').textContent = w.again;
  $('show').textContent = w.show;
  $('go').textContent = fresh ? w.create : w.unlock;
  $('hint').textContent = fresh ? w.hint.replace('{least}', String(state.least)) : '';
  $('warn').textContent = fresh ? w.warn : w.forgot;
  $('again-box').hidden = !fresh;
  $('form').hidden = state.mode === 'broken' || newer;
  if (newer) $('warn').textContent = '';
  if (state.wait > 0) waitFor(state.wait);
  $('passphrase').focus();
}

$('show').addEventListener('click', () => {
  const hidden = $('passphrase').type === 'password';
  $('passphrase').type = hidden ? 'text' : 'password';
  $('again').type = hidden ? 'text' : 'password';
  $('show').textContent = hidden ? state.words.hide : state.words.show;
});

$('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!state || $('go').disabled) return;
  const w = state.words;
  const passphrase = $('passphrase').value;
  const fresh = state.mode === 'new';
  if (fresh) {
    if ([...passphrase.normalize('NFC')].length < state.least) return say(w.short.replace('{least}', String(state.least)));
    if (passphrase !== $('again').value) return say(w.differ);
  } else if (!passphrase) {
    return;
  }
  $('go').disabled = true;
  say(w.working);
  let answer = null;
  try {
    answer = await ask(fresh ? '/__create' : '/__unlock', { method: 'POST', body: JSON.stringify({ passphrase }) });
  } catch {
    answer = null;
  }
  // Opened: the shell closes this window.
  if (answer && answer.status === 204) return;
  $('go').disabled = false;
  const told = answer ? await answer.json().catch(() => ({})) : {};
  if (answer && (answer.status === 403 || answer.status === 429)) {
    $('passphrase').value = '';
    $('passphrase').focus();
    if (told.wait > 0) waitFor(told.wait);
    else say(w.wrong);
  } else if (answer && answer.status === 400 && told.why === 'short') {
    say(w.short.replace('{least}', String(state.least)));
  } else {
    say(w.failed);
  }
});

ask('/__state')
  .then((answer) => answer.json())
  .then((told) => {
    state = told;
    show();
  })
  .catch(() => say('Erevos could not start its lock. Close it and open it again.'));
