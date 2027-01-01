// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Sends a form that holds a file by its link ({ uri, name, type }), read as it is sent
// (lib/collection-immich.ts sendStreamed). It goes through React Native's own XMLHttpRequest, never
// through `fetch`: since Expo 58 `fetch` on the phone is Expo's, which builds a form in memory and
// refuses a file given by its link ("Unsupported FormDataPart implementation"), so nothing left the
// phone. One in which nothing moves for STALLED_MS, sent or answered, is ended, so a server that
// went silent does not hold what waits behind it.

/** How long an upload may stand still, nothing more of it sent and no answer, before it ends. */
export const STALLED_MS = 2 * 60_000;

/** The upload was ended from outside (the space locked or closed). */
export class UploadStoppedError extends Error {
  constructor() {
    super('The upload was stopped');
    this.name = 'UploadStoppedError';
  }
}

/** An upload going: its answer's status once it came, or why it did not go; `stop` ends it. */
export type Upload = { done: Promise<number>; stop: () => void };

/**
 * POSTs `form` to `url` with `headers`, straight, with no cookies: what the server's own sign-in
 * left on the phone must not speak in place of the key in the headers.
 */
export function uploadForm(url: string, headers: Record<string, string>, form: FormData, stalled = STALLED_MS): Upload {
  const request = new XMLHttpRequest();
  let end: (error: Error) => void = () => undefined;
  const done = new Promise<number>((resolve, reject) => {
    let over = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const finish = (give: () => void) => {
      if (over) return;
      over = true;
      if (timer) clearTimeout(timer);
      give();
    };
    end = (error) =>
      finish(() => {
        reject(error);
        request.abort();
      });
    const moved = () => {
      if (over) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => end(new Error('Upload timed out')), stalled);
    };
    request.upload.onprogress = moved;
    request.onload = () => finish(() => resolve(request.status));
    // React Native gives the reason as the answer's text.
    request.onerror = () => finish(() => reject(new Error(request.responseText || 'Network request failed')));
    request.onabort = () => finish(() => reject(new UploadStoppedError()));
    request.open('POST', url);
    request.withCredentials = false;
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value);
    moved();
    try {
      request.send(form);
    } catch (error) {
      end(error instanceof Error ? error : new Error(String(error)));
    }
  });
  return { done, stop: () => end(new UploadStoppedError()) };
}
