// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { canTorHttp, torHttp } from './core';
import { t } from './i18n';
import { streamingFetch } from './net-fetch';
import { throughTor, torFor, torForChat } from './relay';
import { vpnHolds, vpnOn } from './vpn-now';

// HTTPS for the other networks' files (lib/nostr-files.ts, lib/xmpp-files.ts), the relay's Matrix
// push gateway (lib/matrix-push.ts) and backups to a server (lib/backup-cloud.ts): through Tor as
// the space's Tor way says, as their chats go. What has a Tor switch of its own (httpFor) goes
// only through Tor while it is on, whatever the way.
// With Messages, straight while Tor is not ready or when it fails; with Everything, only through
// Tor. In the web app and on a computer, straight.
//
// No answer is taken whole into memory unweighed: a contact picks a file's address, and a server
// that answered without end would fill the phone's memory. Each request takes at most `most`
// bytes, HTTP_MOST unless the caller asks for less. Straight, a length the server says that is too
// large stops it before anything is read, and the answer is read as a stream that stops as soon as
// it passes `most` (also with no length, in chunks). GETs on the phone go through Expo's fetch
// (lib/net-fetch.native.ts), which streams. Since Expo 58 the phone's plain `fetch`, which the other
// requests (PUT, POST, PROPFIND) go through, is Expo's too; it takes no form that holds a file by
// its link, so those go through lib/file-upload.ts. Where a fetch has no stream, only the length the
// server says is weighed before the whole answer is. Through Tor the core takes 64 MB at most
// (crates/erevos-tor), and the answer is weighed against `most` after.

/** The most bytes any answer may have, unless its caller asks for less: 100 MB. */
export const HTTP_MOST = 100 * 1024 * 1024;

export type HttpMethod = 'GET' | 'PUT' | 'POST' | 'DELETE' | 'PROPFIND' | 'MKCOL';
export type HttpAnswer = { status: number; bytes: Uint8Array; reason?: string; location?: string };

/** How a request is watched by one who waits for it only so long (lib/backup-cloud.ts): `signal`
 *  ends it, `alive` is told each time something of the answer came, or it begins anew another way,
 *  and `bounded` that from here the way it goes ends one that got no answer by itself, as the core
 *  does through Tor (crates/erevos-tor) and the desktop app's shell. */
export type Watch = { signal: AbortSignal; alive(): void; bounded(): void };

export type Http = (method: HttpMethod, url: string, headers: Record<string, string>, body?: Uint8Array, most?: number, watch?: Watch) => Promise<HttpAnswer>;

const megabytes = (bytes: number) => String(Math.floor(bytes / (1024 * 1024)));

/** An answer larger than its request takes. */
export class HttpTooLargeError extends Error {
  readonly most: number;
  constructor(most: number) {
    super(t('The answer was larger than {size} MB, the most Erevos takes, so it was stopped.', { size: megabytes(most) }));
    this.most = most;
    this.name = 'HttpTooLargeError';
  }
}

/**
 * The body of `response`, `most` bytes at most: throws HttpTooLargeError as soon as the length the
 * server says, or the bytes read so far, pass it, and calls `stop` (which aborts the request) so
 * no more comes. With no stream to read, the length said is weighed, then the whole body. `alive`
 * is told of each piece that came.
 */
export async function readCapped(response: Response, most: number, stop?: () => void, alive?: () => void): Promise<Uint8Array> {
  const reader = response.body && typeof response.body.getReader === 'function' ? response.body.getReader() : null;
  const tooLarge = () => {
    if (reader) void reader.cancel().catch(() => undefined);
    stop?.();
    return new HttpTooLargeError(most);
  };
  const said = Number(response.headers.get('content-length') ?? '');
  if (Number.isFinite(said) && said > most) throw tooLarge();
  if (!reader) {
    const whole = new Uint8Array(await response.arrayBuffer());
    if (whole.length > most) throw tooLarge();
    return whole;
  }
  const chunks: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    alive?.();
    if (!value?.length) continue;
    got += value.length;
    if (got > most) throw tooLarge();
    chunks.push(value);
  }
  if (chunks.length === 1) return chunks[0];
  const bytes = new Uint8Array(got);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.length;
  }
  return bytes;
}

/** A request straight, its answer read with readCapped. GETs go through the fetch that streams. */
export async function fetchCapped(url: string, init: RequestInit, most: number = HTTP_MOST, alive?: () => void): Promise<{ response: Response; bytes: Uint8Array }> {
  const stop = new AbortController();
  const outer = init.signal;
  if (outer) {
    if (outer.aborted) stop.abort();
    else outer.addEventListener('abort', () => stop.abort(), { once: true });
  }
  const method = (init.method ?? 'GET').toUpperCase();
  const response = await (method === 'GET' ? streamingFetch : fetch)(url, { ...init, signal: stop.signal });
  alive?.();
  return { response, bytes: await readCapped(response, most, () => stop.abort(), alive) };
}

// Straight, an answer keeps the address it names (Location), as a resumable upload to Google Drive
// is given its own (lib/google-drive.ts); through Tor the core gives no headers back.
async function straight(method: HttpMethod, url: string, headers: Record<string, string>, body: Uint8Array | undefined, most: number, watch?: Watch): Promise<HttpAnswer> {
  try {
    const { response, bytes } = await fetchCapped(url, { method, headers, body: body as unknown as BodyInit | undefined, signal: watch?.signal }, most, watch?.alive);
    return { status: response.status, bytes, reason: response.headers.get('x-reason') ?? undefined, location: response.headers.get('location') ?? undefined };
  } catch (error) {
    throw heldOr(error);
  }
}

/** Why nothing went out: the app's VPN is not up, and "Never without the VPN" holds everything back. */
export class VpnHeldError extends Error {
  constructor() {
    super(t('Nothing went out: the app’s VPN is not connected, and «Never without the VPN» is on. Try again once the VPN connects, or turn that off in Settings, Server and networks, VPN.'));
    this.name = 'VpnHeldError';
  }
}

// While the app's VPN holds everything back, Android sends each request to a door on this device
// where nothing listens (ErevosVpn.kt), and what fails says so in Java's words, naming 127.0.0.1
// (#232). That is said in the owner's words instead; any other failure stays as it was.
const AT_DOOR = /127\.0\.0\.1|localhost/i;

/** `error`, or VpnHeldError when it failed at the VPN's door while the VPN holds everything back. */
export function heldOr(error: unknown): unknown {
  if (error instanceof HttpTooLargeError || error instanceof VpnHeldError) return error;
  if (error instanceof Error && error.name === 'AbortError') return error;
  if (!vpnOn()) return error;
  const said = error instanceof Error ? error.message : String(error);
  return vpnHolds() || AT_DOOR.test(said) ? new VpnHeldError() : error;
}

async function viaTor(method: HttpMethod, url: string, headers: Record<string, string>, body: Uint8Array | undefined, most: number, watch?: Watch): Promise<HttpAnswer> {
  let answer: Uint8Array;
  // The core ends one that stalls, and any after ten minutes.
  watch?.bounded();
  try {
    answer = await torHttp(JSON.stringify({ method, url, headers }), body ?? new Uint8Array(0));
  } catch (error) {
    // Tor too goes through the VPN's door (ErevosVpn.kt via), shut while the VPN holds.
    throw heldOr(error);
  }
  if (answer.length - 2 > most) throw new HttpTooLargeError(most);
  return { status: (answer[0] << 8) | answer[1], bytes: answer.slice(2) };
}

export const netHttp: Http = async (method, url, headers, body, most = HTTP_MOST, watch) => {
  const cap = Math.min(most, HTTP_MOST);
  if (!(canTorHttp() && torFor(false))) {
    if (throughTor()) throw new Error(t('Tor is not ready.'));
    return straight(method, url, headers, body, cap, watch);
  }
  try {
    return await viaTor(method, url, headers, body, cap, watch);
  } catch (error) {
    // Too large through Tor is too large straight too.
    if (throughTor() || error instanceof HttpTooLargeError) throw error;
    watch?.alive();
    return straight(method, url, headers, body, cap, watch);
  }
};

/** Whether a request through netHttp goes through Tor now. */
export const netThroughTor = (): boolean => canTorHttp() && torFor(false);

/**
 * As netHttp, through Tor only: an error when it does not go through Tor now, and none straight
 * when Tor fails (the public feed's photos with "Only through Tor", lib/public-fetch.ts).
 */
export const torOnlyHttp: Http = async (method, url, headers, body, most = HTTP_MOST) => {
  if (!netThroughTor()) throw new Error(t('Tor is not ready.'));
  return viaTor(method, url, headers, body, Math.min(most, HTTP_MOST));
};

/** Why a request asked to go straight did not: the space sends everything through Tor. */
export class AllThroughTorError extends Error {
  constructor() {
    super(t('This space sends everything through Tor, so nothing goes straight.'));
    this.name = 'AllThroughTorError';
  }
}

/**
 * As netHttp, never through Tor, whatever the space's Tor way: only for what the owner asked to
 * send straight once it did not go through Tor (a pass's update, lib/collection-pass.ts), and
 * never while the space sends everything through Tor (AllThroughTorError).
 */
export const straightHttp: Http = async (method, url, headers, body, most = HTTP_MOST, watch) => {
  if (throughTor()) throw new AllThroughTorError();
  return straight(method, url, headers, body, Math.min(most, HTTP_MOST), watch);
};

/**
 * As netHttp for a chat that goes only through Tor (lib/relay.ts setTorChats), whatever the
 * space's Tor way: Tor is started for it, and nothing goes straight, should Tor fail or not be.
 */
export const torChatHttp: Http = async (method, url, headers, body, most = HTTP_MOST) => {
  if (!canTorHttp()) throw new Error(t('This chat goes only through Tor, which this build of Erevos does not have.'));
  await torForChat();
  return viaTor(method, url, headers, body, Math.min(most, HTTP_MOST));
};

/** Why a request whose own Tor switch is on did not go: this build of Erevos has no Tor for it. */
export class NoTorError extends Error {
  constructor() {
    super(t('This goes only through Tor, which this build of Erevos does not have.'));
    this.name = 'NoTorError';
  }
}

/**
 * As torChatHttp, for what has a Tor switch of its own besides the space's Tor way, turned on: a
 * backup to a server, the Collection's server, its radio and TV lists, link previews, updates.
 * Tor is started for it, whatever the space's way, and it waits while Tor starts; nothing goes
 * straight, should Tor fail or not be in this build (NoTorError).
 */
export const ownTorHttp: Http = async (method, url, headers, body, most = HTTP_MOST, watch) => {
  if (!canTorHttp()) throw new NoTorError();
  await torForChat();
  return viaTor(method, url, headers, body, Math.min(most, HTTP_MOST), watch);
};

/**
 * How something with a Tor switch of its own reaches its server: with the switch on only through
 * Tor (ownTorHttp), with it off as the space's Tor way says (netHttp), as it always did. So the
 * switch only ever adds Tor.
 */
export const httpFor = (tor: boolean): Http => (tor ? ownTorHttp : netHttp);

/** Whether a request through httpFor(tor) goes through Tor now, or, with the switch on, only through it. */
export const throughTorNow = (tor: boolean): boolean => tor || netThroughTor();
