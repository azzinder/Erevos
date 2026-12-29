// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { WEB_ORIGIN } from './servers';

// The page of «On a computer for a while» (pwa/pc/), as its owner types it, and whether it is there.
// It comes with the web app's release, which is put on its server after the phone's own: until then,
// or on a server with an older one, whoever opens it gets nothing, and the phone says so first.

export const PC_PAGE = `${WEB_ORIGIN}/pc`;
export const PC_ADDRESS = PC_PAGE.replace(/^https:\/\//, '');
const ASK_MS = 6_000;

/** Whether its server has no such page. A server with an older web app may say so, or give the app's
 *  own page in its place, as for any address it does not know (deploy/web/install.sh): so the page's
 *  script is asked for, and a page of HTML is not it. Not answered, or anything else: not known, so false. */
export async function pageMissing(fetchImpl: typeof fetch = fetch, ms = ASK_MS): Promise<boolean> {
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      stop.abort();
      resolve(null);
    }, ms);
  });
  try {
    const answer = await Promise.race([fetchImpl(`${PC_PAGE}/pc.js`, { method: 'HEAD', headers: { 'Cache-Control': 'no-cache' }, signal: stop.signal }), late]);
    return answer?.status === 404 || (answer?.status === 200 && /^text\/html\b/i.test(answer.headers.get('content-type') ?? ''));
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
