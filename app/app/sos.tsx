// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Vibration, View } from 'react-native';

import { Button, Card, Chip, Field, Input, Page, Row, SectionTitle, Text } from '../components/ui';
import { plural, t } from '../lib/i18n';
import { askPlace, CAN_PLACE, placeAllowed } from '../lib/place';
import { cancelSos, onSosCount, sosCount, sosSeen, startSos, type SosCount } from '../lib/sos-count';
import { MAX_SOS_CONTACTS, MAX_SOS_WORDS, NO_SOS, SOS_WAITS, sosContacts, usualSosWords, type SosSettings } from '../lib/sos';
import { loadSos, saveSos } from '../lib/sos-run';
import { spaceChatsNow } from '../lib/space-chats';
import { inkOn, radius, space } from '../theme/colors';
import { useColors } from '../theme/context';
import { plainError } from '../lib/error-text';

// SOS (Settings → Privacy and security → SOS, lib/sos.ts): the contacts it goes to, its words,
// whether where the phone is goes with it, and how long the count before it goes is; and the SOS
// button itself. Pressed, it counts down, with Cancel, while the phone looks for where it is; then
// it goes. Only the space's own contacts show here, never a hidden chat's.

const errorText = (error: unknown) => plainError(error);

export default function SosScreen() {
  const colors = useColors();
  const [settings, setSettings] = useState<SosSettings>(NO_SOS);
  const [loaded, setLoaded] = useState(false);
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null);
  // Whether Android lets Erevos see where the phone is: asked as «With where I am» is chosen, never
  // as SOS is pressed, as Android's question would send it at once (lib/sos-count.ts).
  const [placeOk, setPlaceOk] = useState<boolean | null>(null);
  // The count, kept outside this screen (lib/sos-count.ts): leaving the screen does not stop it.
  const [count, setCount] = useState<SosCount>(() => sosCount());
  const left = count.left;

  useEffect(() => {
    void loadSos().then(
      (kept) => {
        setSettings(kept);
        setLoaded(true);
        if (kept.place && CAN_PLACE) void placeAllowed().then(setPlaceOk);
      },
      () => setLoaded(true),
    );
    const stop = onSosCount(setCount);
    return () => {
      stop();
      sosSeen();
    };
  }, []);

  // How the last count went, said under the button.
  useEffect(() => {
    if (count.cancelled) setNote({ text: t('SOS cancelled. Nothing went.'), bad: false });
    else if (count.error) setNote({ text: t('The SOS did not go. {error}', { error: count.error }), bad: true });
    else if (count.sent && count.sent.count + count.sent.waits === 0) setNote({ text: t('Choose first who gets your SOS.'), bad: true });
    else if (count.sent) {
      const { count: n, waits, place, unsaved } = count.sent;
      // Felt only once it left for someone.
      if (n > 0) Vibration.vibrate([0, 300, 150, 300]);
      const said: string[] = [];
      if (n > 0) said.push(place ? plural(n, 'SOS sent to {n} contact, with where you are.', 'SOS sent to {n} contacts, with where you are.') : plural(n, 'SOS sent to {n} contact.', 'SOS sent to {n} contacts.'));
      if (waits > 0) {
        said.push(
          plural(
            waits,
            'For {n} contact the SOS has not left this phone yet: it goes by itself as soon as a way is open, while Erevos is open. In danger, call 112.',
            'For {n} contacts the SOS has not left this phone yet: it goes by itself as soon as a way is open, while Erevos is open. In danger, call 112.',
          ),
        );
        if (unsaved) said.push(t('The phone could not save it, so do not close or lock Erevos before it goes. {error}', { error: plainError(unsaved) }));
      }
      setNote({ text: said.join(' '), bad: waits > 0 });
    }
  }, [count]);

  const contacts = (spaceChatsNow()?.e2e.contacts() ?? []).filter((c) => !c.request);
  const chosen = sosContacts(settings, contacts);
  const nameOf = (identity: string) => contacts.find((c) => c.identity === identity)?.name || identity.slice(0, 8);

  function change(next: SosSettings) {
    setSettings(next);
    saveSos(next).catch((error) => setNote({ text: t('Not saved. {error}', { error: errorText(error) }), bad: true }));
  }

  // «With where I am»: Android is asked now, while nothing counts.
  function withPlace() {
    change({ ...settings, place: true });
    void askPlace().then(setPlaceOk);
  }

  function toggle(identity: string) {
    const has = settings.to.includes(identity);
    if (!has && settings.to.length >= MAX_SOS_CONTACTS) {
      setNote({ text: t('An SOS goes to {count} contacts at most.', { count: MAX_SOS_CONTACTS }), bad: true });
      return;
    }
    change({ ...settings, to: has ? settings.to.filter((x) => x !== identity) : [...settings.to, identity] });
  }

  // Pressed: the count starts, and the phone looks for where it is meanwhile. Only Cancel stops it.
  async function press() {
    if (left !== null) return;
    if (chosen.length === 0) {
      setNote({ text: t('Choose first who gets your SOS.'), bad: true });
      return;
    }
    setNote(null);
    Vibration.vibrate(200);
    try {
      if (!(await startSos(settings))) setNote({ text: t('Choose first who gets your SOS.'), bad: true });
    } catch (error) {
      setNote({ text: t('The SOS did not go. {error}', { error: errorText(error) }), bad: true });
    }
  }

  return (
    <Page>
      <Text variant="title">{t('SOS')}</Text>
      <Text tone="muted">
        {t('Press SOS and, after a short count you can cancel, the contacts you chose get your words in their chat, encrypted, with where you are when the phone finds it. Nothing goes to anyone else, and nothing goes by itself. In danger, call 112 first if you can.')}
      </Text>

      <Card>
        {left !== null ? (
          <View style={{ gap: space.md, alignItems: 'center' }}>
            <Text variant="title" style={{ color: colors.danger }}>
              {left > 0 ? t('SOS goes in {seconds}', { seconds: left }) : t('Sending the SOS…')}
            </Text>
            {left > 0 ? <Button kind="secondary" title={t('Cancel')} onPress={cancelSos} /> : null}
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('SOS')}
            accessibilityHint={t('Counts down, then sends your SOS to the contacts you chose')}
            disabled={!loaded}
            onPress={() => void press()}
            style={({ pressed }) => [styles.button, { backgroundColor: pressed ? colors.text : colors.danger }]}
          >
            {({ pressed }) => (
              <Text variant="title" style={{ color: inkOn(pressed ? colors.text : colors.danger) }}>
                {t('SOS')}
              </Text>
            )}
          </Pressable>
        )}
        {note ? <Text style={{ color: note.bad ? colors.danger : colors.text }}>{note.text}</Text> : null}
        <Text variant="caption" tone="muted">
          {t('Once pressed, only Cancel stops it: leaving this screen does not, and if Erevos goes away from the front or locks during the count, it goes at once.')}
        </Text>
        <Text variant="caption" tone="muted">
          {chosen.length === 0 ? t('No one gets it yet: choose below.') : t('It goes to {names}.', { names: chosen.map(nameOf).join(', ') })}
        </Text>
      </Card>

      <SectionTitle title={t('Who gets it')} />
      <Card>
        {contacts.length === 0 ? <Text tone="muted">{t('You have no contacts in this space yet.')}</Text> : null}
        <Row wrap>
          {contacts.map((c) => (
            <Chip key={c.identity} label={nameOf(c.identity)} selected={settings.to.includes(c.identity)} onPress={() => toggle(c.identity)} />
          ))}
        </Row>
      </Card>

      <SectionTitle title={t('What it says')} />
      <Card>
        <Field hint={t('Empty, it says: {words}', { words: usualSosWords() })}>
          <Input
            value={settings.words}
            placeholder={usualSosWords()}
            maxLength={MAX_SOS_WORDS}
            multiline
            onChangeText={(words) => setSettings({ ...settings, words })}
            onEndEditing={() => change(settings)}
          />
        </Field>
        {CAN_PLACE ? (
          <Row wrap>
            <Chip label={t('With where I am')} selected={settings.place} onPress={withPlace} />
            <Chip label={t('Without where I am')} selected={!settings.place} onPress={() => change({ ...settings, place: false })} />
          </Row>
        ) : null}
        {CAN_PLACE && settings.place && placeOk === false ? (
          <Text variant="caption" style={{ color: colors.danger }}>
            {t('Erevos may not see where you are yet: tap “With where I am” to let it. Until then your SOS goes without it.')}
          </Text>
        ) : null}
        {CAN_PLACE ? null : (
          <Text variant="caption" tone="muted">
            {t('Here it goes without where you are: only the Android app can find it.')}
          </Text>
        )}
      </Card>

      <SectionTitle title={t('Count before it goes')} />
      <Card>
        <Row wrap>
          {SOS_WAITS.map((wait) => (
            <Chip key={wait} label={plural(wait, '{n} second', '{n} seconds')} selected={settings.wait === wait} onPress={() => change({ ...settings, wait })} />
          ))}
        </Row>
      </Card>

      <SectionTitle title={t('From the panic password')} />
      <Card>
        <Text variant="caption" tone="muted">
          {t('A panic password set while this space is open sends this SOS too, quietly, before it wipes Erevos, with where Erevos last found you in the last 6 hours, if it did. Erevos makes it ready beforehand, as you use this space. Set it under Panic button.')}
        </Text>
        <Text variant="caption" tone="muted">
          {t('With Erevos locked, Tor does not run: in a space set to go through Tor, and for chats set to “Through Tor”, the panic password sends nothing. The SOS says when the phone was where it says.')}
        </Text>
      </Card>

      {Platform.OS === 'android' ? (
        <>
          <SectionTitle title={t('When an SOS comes to you')} />
          <Card>
            <Text variant="caption" tone="muted">
              {t('An SOS from a contact rings as an alarm, even with the ringer silent. To hear it through Do Not Disturb too, let it through once: Android Settings → Apps → Erevos → Notifications → {channel} → Override Do Not Disturb.', { channel: t('Erevos: someone needs you') })}
            </Text>
          </Card>
        </>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 120, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
});
