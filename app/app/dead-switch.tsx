// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';

import { Button, Card, Chip, Field, Input, Page, Row, SectionTitle, Text } from '../components/ui';
import { confirm } from '../lib/alert';
import type { Place } from '../lib/chat-parts';
import { CAN_WIPE } from '../lib/panic';
import { DEAD_WIPE_HOURS, deadText, deadWipeHours, keepDeadSwitch, MAX_DEAD_CONTACTS, MAX_DEAD_WORDS, setDeadWipe, usualDeadWords } from '../lib/dead-switch';
import { deadSwitchMessages, stopDeadSwitch } from '../lib/dead-switch-run';
import { plural, t } from '../lib/i18n';
import { lookNow } from '../lib/look-now';
import { askPlace, CAN_PLACE, findPlace } from '../lib/place';
import { announceReceived, onReceived } from '../lib/receiver';
import { SAFETY_HOURS } from '../lib/safety';
import { spaceChatsNow } from '../lib/space-chats';
import { useColors } from '../theme/context';
import { plainError } from '../lib/error-text';

// The person-in-danger switch (lib/dead-switch.ts): a safety message to several contacts at once, which
// goes by itself unless the owner opens Erevos before its time; and, if the owner wants, this phone
// wiping itself after a time unopened. Only the space's own contacts show here, never a hidden chat's.

const errorText = (error: unknown) => plainError(error);

export default function DeadSwitchScreen() {
  const colors = useColors();
  const [to, setTo] = useState<string[]>([]);
  const [words, setWords] = useState('');
  const [hours, setHours] = useState<number>(24);
  const [withPlace, setWithPlace] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null);
  const [wipe, setWipe] = useState(0);
  // Redrawn as the chats change: what is set now, from them.
  const [, setTurn] = useState(0);

  useEffect(() => {
    void deadWipeHours().then(setWipe, () => setWipe(0));
    return onReceived(() => setTurn((n) => n + 1));
  }, []);

  const chats = spaceChatsNow();
  const contacts = (chats?.e2e.contacts() ?? []).filter((c) => !c.request);
  const nameOf = (identity: string) => contacts.find((c) => c.identity === identity)?.name || identity.slice(0, 8);
  const set = chats ? deadSwitchMessages(chats) : [];

  function toggle(identity: string) {
    if (to.includes(identity)) setTo(to.filter((x) => x !== identity));
    else if (to.length >= MAX_DEAD_CONTACTS) setNote({ text: t('It goes to {count} contacts at most.', { count: MAX_DEAD_CONTACTS }), bad: true });
    else setTo([...to, identity]);
  }

  async function start() {
    if (!chats || busy) return;
    const chosen = to.filter((identity) => contacts.some((c) => c.identity === identity));
    if (chosen.length === 0) {
      setNote({ text: t('Choose first who gets it.'), bad: true });
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      let place: Place | null = null;
      if (withPlace && CAN_PLACE) place = (await findPlace().catch(() => null))?.place ?? null;
      await keepDeadSwitch(chats.history, chosen, deadText(words, hours, place), hours, place);
      announceReceived();
      lookNow();
      setTo([]);
      setWords('');
      setNote({
        text: plural(
          chosen.length,
          'Set for {n} contact. It goes {hours} hours after you last open Erevos, unless you open it before. It is in their chat: delete it there, or stop it here.',
          'Set for {n} contacts. It goes {hours} hours after you last open Erevos, unless you open it before. It is in each of their chats: delete it there, or stop it here.',
          { hours },
        ),
        bad: false,
      });
    } catch (error) {
      setNote({ text: t('Not set. {error}', { error: errorText(error) }), bad: true });
    } finally {
      setBusy(false);
    }
  }

  async function stopAll() {
    if (!chats || busy) return;
    setBusy(true);
    try {
      const { stopped, of } = await stopDeadSwitch(chats);
      setNote(stopped === of ? { text: t('Stopped. Nothing of it will go.'), bad: false } : { text: t('{stopped} of {of} stopped. The others went already, or the server could not be asked: try again.', { stopped, of }), bad: true });
    } finally {
      setBusy(false);
    }
  }

  async function chooseWipe(next: number) {
    if (next === wipe) return;
    if (next > 0) {
      const sure = await confirm(
        t('Wipe this phone too'),
        t('If Erevos is not opened past its password for {hours} hours, it wipes itself on this phone as it next starts: every space, every chat, all it keeps and its keys. Only a backup brings anything back. A phone kept off, a trip without opening Erevos or a forgotten password wipe it too.', { hours: next }),
        t('Wipe after {hours} hours', { hours: next }),
      );
      if (!sure) return;
    }
    try {
      await setDeadWipe(next);
      setWipe(next);
      setNote({ text: next ? t('This phone wipes itself if Erevos is not opened for {hours} hours.', { hours: next }) : t('This phone no longer wipes itself.'), bad: false });
    } catch (error) {
      setNote({ text: t('Not saved. {error}', { error: errorText(error) }), bad: true });
    }
  }

  return (
    <Page>
      <Text variant="title">{t("Person-in-danger switch")}</Text>
      <Text tone="muted">
        {t('Your words go by themselves to the contacts you choose if you do not open Erevos for the hours you choose, end-to-end encrypted, from the server, even with this phone lost, broken or off. Each time you open Erevos, they are put off as many hours again.')}
      </Text>

      {set.length > 0 ? (
        <Card>
          <Text>
            {plural(set.length, 'Set now: {n} message, to {names}.', 'Set now: {n} messages, to {names}.', {
              names: [...new Set(set.map((m) => nameOf(m.peer.slice('contact:'.length))))].join(', '),
            })}
          </Text>
          <Text variant="caption" tone="muted">
            {set.some((m) => !m.held) ? t('Not all are on the server yet: they get there once one can be reached. Until then they cannot go without this phone.') : t('All are on the server.')}
          </Text>
          <Button kind="secondary" title={t('Stop all')} disabled={busy} onPress={() => void stopAll()} />
        </Card>
      ) : null}

      <SectionTitle title={t('Who gets it')} />
      <Card>
        {contacts.length === 0 ? <Text tone="muted">{t('You have no contacts in this space yet.')}</Text> : null}
        <Row wrap>
          {contacts.map((c) => (
            <Chip key={c.identity} label={nameOf(c.identity)} selected={to.includes(c.identity)} onPress={() => toggle(c.identity)} />
          ))}
        </Row>
      </Card>

      <SectionTitle title={t('What it says')} />
      <Card>
        <Field hint={t('Empty, it says: {words}', { words: usualDeadWords(hours) })}>
          <Input value={words} placeholder={usualDeadWords(hours)} maxLength={MAX_DEAD_WORDS} multiline onChangeText={setWords} />
        </Field>
        {CAN_PLACE ? (
          <Row wrap>
            <Chip
              label={t('With where I am now')}
              selected={withPlace}
              onPress={() => {
                setWithPlace(true);
                void askPlace();
              }}
            />
            <Chip label={t('Without where I am')} selected={!withPlace} onPress={() => setWithPlace(false)} />
          </Row>
        ) : null}
      </Card>

      <SectionTitle title={t('If I do not open Erevos for')} />
      <Card>
        <Row wrap>
          {SAFETY_HOURS.map((h) => (
            <Chip key={h} label={plural(h, '{n} hour', '{n} hours')} selected={hours === h} onPress={() => setHours(h)} />
          ))}
        </Row>
        <Button title={t('Set it')} disabled={busy || !chats} onPress={() => void start()} />
        {note ? <Text style={{ color: note.bad ? colors.danger : colors.text }}>{note.text}</Text> : null}
      </Card>

      {/* Only where Erevos can wipe itself (lib/panic.ts CAN_WIPE), as the panic button. */}
      {CAN_WIPE ? (
        <>
          <SectionTitle title={t('Wipe this phone too')} />
          <Card>
            <Text variant="caption" tone="muted">
              {t('Erevos can also wipe itself on this phone if it is not opened for a time, whichever space is opened. It is checked as Erevos starts, before its password. It is not in backups.')}
            </Text>
            <Row wrap>
              <Chip label={t('Off')} selected={wipe === 0} onPress={() => void chooseWipe(0)} />
              {DEAD_WIPE_HOURS.map((h) => (
                <Chip key={h} label={plural(h, '{n} hour', '{n} hours')} selected={wipe === h} onPress={() => void chooseWipe(h)} />
              ))}
            </Row>
          </Card>
        </>
      ) : null}
    </Page>
  );
}
