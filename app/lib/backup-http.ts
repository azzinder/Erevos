// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { httpFor, straightHttp, type HttpAnswer, type HttpMethod, type Watch } from './net-http';

// How a backup reaches a server (lib/backup-cloud.ts) on the phone: through lib/net-http.ts, so
// through Tor as the space's Tor way says, or, with `tor` (the Tor switch of what asks), only
// through Tor whatever the way. On a computer and in the web app, lib/backup-http.web.ts.

/** One request to the server; with `tor`, only through Tor. `watch`: who waits for it only so long. */
export function cloudRequest(method: HttpMethod, url: string, headers: Record<string, string>, body?: Uint8Array, most?: number, tor = false, watch?: Watch): Promise<HttpAnswer> {
  return httpFor(tor)(method, url, headers, body, most, watch);
}

/**
 * One request straight, never through Tor, as the owner asked once it did not go through Tor (a
 * pass's update, lib/collection-pass.ts); none while the space sends everything through Tor.
 */
export function straightRequest(method: HttpMethod, url: string, headers: Record<string, string>, body?: Uint8Array, most?: number): Promise<HttpAnswer> {
  return straightHttp(method, url, headers, body, most);
}
