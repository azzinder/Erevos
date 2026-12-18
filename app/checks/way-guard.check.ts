// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How each way to a person keeps their messages on a contact's card (lib/way-guard.ts): one word
// for each, and the safest way first, Erevos's own before another as safe.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { safestFirst, WAY_TONE, wayWord, type WayGuard } from '../lib/way-guard';

test('a word for each, naming the service that reads them', () => {
  assert.equal(wayWord('encrypted', 'Signal'), 'Encrypted');
  assert.equal(wayWord('none', 'SMS'), 'Not encrypted');
  assert.equal(wayWord('service', 'Telegram'), 'Telegram sees them');
  assert.equal(wayWord('meta', 'Messenger'), "Meta's encryption");
  assert.equal(WAY_TONE.encrypted, 'success');
  assert.equal(WAY_TONE.none, 'danger');
});

test('the safest first, Erevos before another as safe, and one not known yet before one not encrypted', () => {
  const ways: { network: string; guard: WayGuard | null }[] = [
    { network: 'sms', guard: 'none' },
    { network: 'telegram', guard: 'service' },
    { network: 'matrix', guard: 'encrypted' },
    { network: 'xmpp', guard: null },
    { network: 'erevos', guard: 'encrypted' },
    { network: 'messenger', guard: 'meta' },
  ];
  assert.deepEqual(safestFirst(ways).map((w) => w.network), ['erevos', 'matrix', 'messenger', 'telegram', 'xmpp', 'sms']);
  // As safe and neither Erevos: as given.
  assert.deepEqual(safestFirst([{ network: 'nostr', guard: 'encrypted' }, { network: 'matrix', guard: 'encrypted' }]).map((w) => w.network), ['nostr', 'matrix']);
  assert.deepEqual(safestFirst([]), []);
});

test("each of Erevos's own ways says how it keeps their messages", () => {
  const ways = readFileSync(new URL('../lib/person-ways.ts', import.meta.url), 'utf8');
  for (const network of ['erevos', 'sms', 'matrix', 'xmpp', 'nostr']) {
    const start = ways.indexOf(`addPersonWay('${network}', {`);
    assert.ok(start >= 0, network);
    const end = ways.indexOf('\n  });', start);
    assert.ok(ways.slice(start, end).includes('    guard: '), network);
  }
  const shown = readFileSync(new URL('../components/other-networks.tsx', import.meta.url), 'utf8');
  assert.ok(shown.includes('guard: guardOf(key)') && shown.includes('wayWord(item.guard'));
});

test("a contact's card says in how many ways you talk, and Message takes the safest", () => {
  const card = readFileSync(new URL('../app/contact-card.tsx', import.meta.url), 'utf8');
  assert.ok(card.includes("const message = safestFirst(ways.filter((way) => way.open))[0]?.open ?? null;"));
  assert.ok(card.includes("plural(ways.length, '{n} way', '{n} ways')"));
  // A hidden card counts no chat of the space's other networks.
  assert.ok(card.includes('...(hidden || contactsOnly ? [] : joinedWays.filter('));
  // Mute at the top, the space's Erevos chat only, as muting it from the list does.
  assert.ok(card.includes('const space = erevosWay && !hidden ? spaceChatsNow() : null;'));
  assert.ok(card.includes('const chats = space?.e2e.contacts().some((c) => c.identity === card.erevos) ? space : null;'));
  assert.ok(card.includes('mutedNotify(chats.e2e.notifyOf(card.erevos), !muted)'));
  // Its own ways first in the one list «Where you talk», each with its word.
  const shown = readFileSync(new URL('../components/other-networks.tsx', import.meta.url), 'utf8');
  assert.ok(shown.includes("{own ? t('Where you talk') : t('On other networks')}"));
  assert.ok(shown.includes('if (nothing && !own?.length) return alone;'));
  // In parts, each under its heading; Delete alone under Dangerous.
  for (const part of ['Details', 'Notifications and look', 'Keeping and moving', 'Dangerous']) assert.ok(card.includes(`<Section title={t('${part}')} />`), part);
  assert.ok(card.includes(`<Section title={t('Dangerous')} />
          <Row wrap>
            <Button title={t('Delete')} kind="danger" compact onPress={() => void remove()} />
          </Row>`));
  // Its Erevos chat's own settings: the chat opens with its details, once it is open.
  assert.ok(card.includes('router.push(`/chat?contact=${card.erevos}&setup=details`)'));
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  assert.ok(chat.includes("detailsNow={!!initial && setup === 'details'}"));
  assert.ok(chat.includes('const pendingDetails = useRef(initial && detailsNow ? initial : null);'));
  // Only for a contact of the space's chats, and closing them goes back to the card.
  assert.ok(card.includes("{chats ? (\n            <Button title={t('Settings of the Erevos chat')}"));
  assert.ok(chat.includes('detailsFromCard.current = true;') && chat.includes('onRequestClose={() => closeDetails()}'));
  // Joining shows what it makes first: one card and how many ways, then Join into one card.
  assert.ok(shown.includes("<Button title={t('This is them')} compact onPress={() => setPicked(chat.key)} />"));
  assert.ok(shown.includes("<Button title={t('Join into one card')} compact onPress={() => void join(picked)} />"));
  // Its photo may be its Erevos chat's, not among the hidden chats; the preview counts as the top does.
  assert.ok(card.includes("const erevosPhoto = !hidden && chats?.e2e.contacts().find((c) => c.identity === card.erevos)?.avatar?.kind === 'photo';"));
  assert.ok(shown.includes("const smsJoined = [...joinedThen].some((other) => networkOf(other) === 'sms');"));
});
