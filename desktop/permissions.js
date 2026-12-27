// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

'use strict';

// What the window's pages may use, asked (setPermissionRequestHandler) or checked
// (setPermissionCheckHandler), by where it is asked from. Erevos's own page (`app`): the microphone,
// for voice messages, while Voice is held, and for calls; the camera for its own video calls
// (app/lib/webrtc.web.ts); the notice that messages came (app/lib/desktop.ts); copying a contact
// link; and a screen shown in a call, only while one its person chose waits to be given (`screen`,
// desktop/screen.js). Element Call's frame (`call`), for a Matrix call: the microphone and camera, and copying.
// Anything else, and anything asked from somewhere else or from nowhere said, is refused without a
// prompt (12-20 AI-assisted security review: audio, notices and copying were given to any origin).
function permissions(app, call, screen = () => false) {
  const of = (origin) => (url) => typeof url === 'string' && (url === origin || url.startsWith(`${origin}/`));
  const fromApp = of(app);
  const fromCall = of(call);
  // Every place the request names must be one of the two, and at least one must be named.
  const where = (details) => {
    const named = [details.requestingUrl, details.securityOrigin, details.requestingOrigin, details.embeddingOrigin].filter((url) => url !== undefined && url !== '');
    if (named.length === 0) return null;
    if (named.every(fromApp)) return 'app';
    if (named.every((url) => fromApp(url) || fromCall(url)) && named.some(fromCall)) return 'call';
    return null;
  };
  return (permission, details = {}) => {
    const from = where(details);
    if (!from) return false;
    if (permission === 'clipboard-sanitized-write') return true;
    if (permission === 'notifications') return from === 'app';
    if (permission === 'display-capture') return from === 'app' && screen();
    // Asked: the kinds wanted (mediaTypes); checked: the one kind, or 'unknown' as when the devices
    // are listed (mediaType).
    if (permission === 'media') return (details.mediaTypes ?? [details.mediaType ?? 'audio']).every((type) => type === 'audio' || type === 'video' || type === 'unknown');
    return false;
  };
}

module.exports = { permissions };
