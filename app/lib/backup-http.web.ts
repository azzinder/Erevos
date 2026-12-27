// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { t } from './i18n';
import { AllThroughTorError, HTTP_MOST, HttpTooLargeError, httpFor, netHttp, readCapped, type HttpAnswer, type HttpMethod, type Watch } from './net-http';
import { throughTor } from './relay';
import { SilenceError } from './server-silence';
import { SHELL, shellFetch } from './shell';

// How a backup reaches a server (lib/backup-cloud.ts) on a computer and in the web app. A page may
// read only the answers of a server that lets it (CORS), and WebDAV servers do not as they come,
// Nextcloud neither. So the desktop app asks its shell for each request (desktop/main.js /__webdav),
// which sends it from outside the page: only https, only WebDAV's few methods and headers. The web
// app in a plain browser has no such shell: it asks the server itself, which works only with a
// server set to let the web app's address in, and so does Sailfish OS's, whose shell has no such
// path: there too only a server that lets the page in answers, as the Collection's radio search
// (Radio Browser, which does) and its playlists ask through here. None of them has Tor for it
// (lib/backup-cloud.ts). So with `tor`, the Tor switch of what asks, nothing goes: the shell's way
// and the page's are both straight, and only a build with Tor for it would send it (httpFor).
// The shell stops an answer larger than 100 MB as it comes and says so with 413; the page weighs
// what the shell hands over against `most` as it reads it, as lib/net-http.ts does.

/** One request to the server; with `tor`, only through Tor. `watch`: who waits for it only so long. */
export async function cloudRequest(method: HttpMethod, url: string, headers: Record<string, string>, body?: Uint8Array, most: number = HTTP_MOST, tor = false, watch?: Watch): Promise<HttpAnswer> {
  const cap = Math.min(most, HTTP_MOST);
  if (tor) return httpFor(true)(method, url, headers, body, cap, watch);
  if (SHELL === 'electron') {
    const stop = new AbortController();
    // The shell ends one that got no answer (desktop/main.js webdav): it has the whole answer before the page has any.
    watch?.bounded();
    watch?.signal.addEventListener('abort', () => stop.abort(), { once: true });
    const response = await shellFetch(`/__webdav?method=${method}&url=${encodeURIComponent(url)}`, {
      method: 'POST',
      headers,
      body: body as BodyInit | undefined,
      signal: stop.signal,
    });
    if (response.status === 413) throw new HttpTooLargeError(cap);
    if (response.status === 504) throw new SilenceError(t('The server did not answer in time, so Erevos stopped waiting for it.'));
    const status = Number(response.headers.get('X-Erevos-Status'));
    if (!status) throw new Error(t('The desktop app answered {status}.', { status: response.status }));
    return { status, bytes: await readCapped(response, cap, () => stop.abort()) };
  }
  // A page cannot say its own User-Agent: Chromium and WebKit send theirs whatever it asks, and
  // Gecko (Firefox, Sailfish OS) would first ask the server whether it may, which few let it.
  const sent = Object.fromEntries(Object.entries(headers).filter(([name]) => name.toLowerCase() !== 'user-agent'));
  try {
    return await netHttp(method, url, sent, body, cap, watch);
  } catch (error) {
    if (error instanceof HttpTooLargeError) throw error;
    // A browser says no more of a server that did not let it in than of one it could not reach.
    if (error instanceof TypeError) throw new Error(t('In a browser the server has to let the web app in (CORS), and this one did not, or could not be reached.'));
    throw error;
  }
}

/**
 * One request straight, as the owner asked once it did not go through Tor (a pass's update,
 * lib/collection-pass.ts): here as every request without `tor`, none of them through Tor; none
 * while the space sends everything through Tor.
 */
export async function straightRequest(method: HttpMethod, url: string, headers: Record<string, string>, body?: Uint8Array, most: number = HTTP_MOST): Promise<HttpAnswer> {
  if (throughTor()) throw new AllThroughTorError();
  return cloudRequest(method, url, headers, body, most);
}
