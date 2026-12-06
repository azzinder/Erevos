// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { E2E } from './e2e';
import type { SmallLevel } from './lora';
import { isSmall, keyName, openSmall, Seen, type Opened, type Small } from './small-packet';

// The small packets of the space open (lib/small-packet.ts), over the LoRa radio: sealed with the key
// of a chat (Contact.sk) or of an outing (lib/outing.ts), and what comes opened with those keys and
// handed on: a place to the live shares, that a message came to the history, an outing's to the
// outing. A packet that comes twice is taken once (Seen).

/** Where small packets go and come from: the radio (lib/lora.ts sendSmall, onSmall). */
export type SmallRadio = {
  sendSmall(bytes: Uint8Array, level: SmallLevel): boolean;
  onSmall(listener: (from: number, bytes: Uint8Array, snr?: number) => void): () => void;
  link(): string | null;
};

/** Another set of keys small packets may be sealed with, besides the chats': an outing's. */
export type SmallKeys = { keys(): { key: Uint8Array; of: string }[]; heard(opened: Opened<string>, node: number, snr: number | undefined, bytes: Uint8Array): void };

/** What a small packet of a chat says, handed on. */
export type SmallHeard = (identity: string, small: Small, node: number, snr: number | undefined) => void;

/** The level each kind of small packet goes at (lib/lora.ts SmallLevel). */
export function levelOf(small: Small): SmallLevel {
  if (small.kind === 'sos' || small.kind === 'seen') return 'sos';
  if (small.kind === 'place') return 'place';
  return 'chat';
}

/** Small packets while a space is open. */
export class SmallWay {
  private seen = new Seen();
  private readonly others = new Set<SmallKeys>();
  /** Keeps what came (Seen), a few seconds after, so a packet sent again after Erevos restarts is not taken twice. Set while a space is open. */
  keep: ((saved: [string, number, string][]) => void) | null = null;
  private keepTimer: ReturnType<typeof setTimeout> | null = null;
  private stopRadio: (() => void) | null = null;

  private readonly radio: SmallRadio;
  private readonly e2e: () => E2E | null;
  private readonly heardOf: SmallHeard;

  constructor(radio: SmallRadio, e2e: () => E2E | null, heardOf: SmallHeard) {
    this.radio = radio;
    this.e2e = e2e;
    this.heardOf = heardOf;
  }

  /** Listens to the radio, until stop. */
  start(): void {
    this.stopRadio?.();
    this.stopRadio = this.radio.onSmall((node, bytes, snr) => this.came(node, bytes, snr));
  }

  stop(): void {
    this.stopRadio?.();
    this.stopRadio = null;
    if (this.keepTimer) {
      clearTimeout(this.keepTimer);
      this.keepTimer = null;
      this.keep?.(this.seen.save());
    }
    this.keep = null;
    this.seen = new Seen();
  }

  /** What came before, as kept (keep): taken in besides what came since. */
  load(saved: unknown): void {
    this.seen.add(saved);
  }

  private taken() {
    if (!this.keep || this.keepTimer) return;
    this.keepTimer = setTimeout(() => {
      this.keepTimer = null;
      this.keep?.(this.seen.save());
    }, 5000);
    (this.keepTimer as { unref?: () => void }).unref?.();
  }

  /** More keys to open with (an outing's), until the function it gives is called. */
  addKeys(keys: SmallKeys): () => void {
    this.others.add(keys);
    return () => {
      this.others.delete(keys);
    };
  }

  /** Sends a small packet to a contact, sealed with the chat's key. False when there is no key they have, no radio, or no air time for it. */
  async toContact(identity: string, small: Small): Promise<boolean> {
    const e2e = this.e2e();
    if (!e2e || !this.radio.link() || !e2e.smallReady(identity)) return false;
    const bytes = await e2e.sealSmall(identity, small);
    return !!bytes && this.radio.sendSmall(bytes, levelOf(small));
  }

  /** Sends sealed bytes as they are (an outing's), at the level of what they say. */
  sendSealed(bytes: Uint8Array, level: SmallLevel): boolean {
    return !!this.radio.link() && this.radio.sendSmall(bytes, level);
  }

  /** A small packet another radio sent (`node` 0: carried through the internet): opened with the chats' keys, then the others'. */
  came(node: number, bytes: Uint8Array, snr?: number, now = Date.now()): void {
    if (!isSmall(bytes)) return;
    const e2e = this.e2e();
    const chats = e2e?.smallKeys() ?? [];
    const opened = openSmall(bytes, chats, now);
    if (opened) {
      const key = chats.find((k) => k.of === opened.with)!.key;
      if (this.seen.take(keyName(key), opened.from, opened.count)) {
        this.taken();
        this.heardOf(opened.with, opened.small, node, snr);
      }
      return;
    }
    for (const other of this.others) {
      const keys = other.keys();
      const theirs = openSmall(bytes, keys, now);
      if (!theirs) continue;
      const key = keys.find((k) => k.of === theirs.with)!.key;
      if (this.seen.take(keyName(key), theirs.from, theirs.count)) {
        this.taken();
        other.heard(theirs, node, snr, bytes);
      }
      return;
    }
  }
}
