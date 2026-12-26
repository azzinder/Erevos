// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The modules that, as they load, hook into others (a network added to the list of chats, Tor's
// starter given, what a space's chats are joined with, what changes as the network or Tor does):
// each module runs the first time something uses it (metro.config.js), so these are run here, as
// Erevos starts (app/_layout.tsx) and as it starts with no screen (index.js), for their
// hooks to be there before what they hook into happens. A module that hooks in as it loads is
// added here (checks/startup-hooks.check.ts finds one left out).
import './calls';
import './camera-copies';
import './collection-immich';
import './collection-webdav';
import './contact-queues';
import './dead-switch';
import './devices';
import './direct';
import './group-calls';
import './immich-session';
import './linked-accounts';
import './matrix-calls';
import './matrix-store';
import './matrix-verify';
import './myself';
import './nostr';
import './nostr-dm-store';
import './open-place';
import './permissions';
import './place-groups';
import './place-receiver';
import './queue-move';
import './radio';
import './receiver';
import './safety';
import './share-rounds';
import './sms-share';
import './space-groups';
import './space-straight';
import './space-typing';
import './tor';
import './vpn';
import './web-push';
import './xmpp-calls';
import './xmpp-store';
import '../lock/damaged-files';
import '../lock/space-data';
import '../components/keyboard';
// The browser's and the computer's: the offer to install (permissions.web.ts) and the ring's sound
// readied by the first touch (page-ring.web.ts) are only there if listened for from the start.
import '../modules/erevos-call/page-ring';
import './panic-seal';
