// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

'use strict';

// What of the computer Erevos's page may show in a call (app/lib/screen-sources.ts, /__screen). The
// page asks for the list, its person chooses, and only what was chosen is then given to the page's
// next question for a screen (getDisplayMedia), once, within ANSWER_MS; anything else that asks for a
// screen, at any other time or from any other page, gets nothing.
//
// On Linux with Wayland no app sees the screens by itself: the system asks its own question as the
// list is made (PipeWire's portal), so the list is made only then, and what was chosen there is given.
// A Mac lets Erevos see them only once it is allowed in its settings.

const ANSWER_MS = 15_000;
const PICTURE = { width: 320, height: 200 };

class Screens {
  /**
   * `capturer` is Electron's desktopCapturer; `ask`: whether the system asks itself; `refused`: whether
   * it lets Erevos see no screen; `own`: the window of Erevos, which is not offered.
   */
  constructor({ capturer, ask, refused = () => false, own = () => '', now = Date.now }) {
    this.capturer = capturer;
    this.ask = ask;
    this.refused = refused;
    this.own = own;
    this.now = now;
    this.listed = new Map();
    this.chosen = null;
  }

  async list() {
    if (this.ask) return { system: true };
    if (this.refused()) return { refused: true };
    const found = (await this.capturer.getSources({ types: ['screen', 'window'], thumbnailSize: PICTURE })).filter((source) => source.id !== this.own());
    this.listed = new Map(found.map((source) => [source.id, source]));
    return { sources: found.map((source) => ({ id: source.id, name: source.name, screen: source.id.startsWith('screen:'), picture: source.thumbnail.isEmpty() ? '' : source.thumbnail.toDataURL() })) };
  }

  /** What the page's next question gets. False for what was not in the list. */
  choose(id) {
    const source = this.ask && id === '' ? 'system' : this.listed.get(id);
    this.listed = new Map();
    if (!source) return false;
    this.chosen = { source, until: this.now() + ANSWER_MS };
    return true;
  }

  /** Whether the page may ask for a screen now. */
  get waiting() {
    return this.chosen !== null && this.now() < this.chosen.until;
  }

  /** What was chosen, once; null for nothing. */
  async take() {
    const chosen = this.waiting ? this.chosen.source : null;
    this.chosen = null;
    if (chosen !== 'system') return chosen;
    return (await this.capturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 0, height: 0 } }).catch(() => []))[0] ?? null;
  }
}

/** Whether this Linux session is Wayland's, where the system asks. */
const systemAsks = (platform, env) => platform === 'linux' && (env.XDG_SESSION_TYPE === 'wayland' || (!env.XDG_SESSION_TYPE && !!env.WAYLAND_DISPLAY));

module.exports = { Screens, systemAsks, ANSWER_MS };
