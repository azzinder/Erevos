// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { ContactPicker } from '../components/contact-picker';
import { SquareFace } from '../components/channel-face';
import { ChevronIcon, EyeIcon, PersonIcon, PlusIcon } from '../components/icons';
import { KeyFace } from '../components/key-face';
import { ScreenState } from '../components/screen-state';
import { SettingsCard } from '../components/settings-list';
import { Button, Field, Input, Page, Row, SectionTitle, Text, TextButton } from '../components/ui';
import { WallRow } from '../components/wall';
import { ask } from '../lib/alert';
import { plainError } from '../lib/error-text';
import { goBack } from '../lib/go-back';
import { plural, t } from '../lib/i18n';
import { useWall } from '../lib/use-wall';
import { MAX_NAME } from '../lock/e2e-data';
import { useColors } from '../theme/context';

// My people (docs/channels.md): the lists one's own posts go to, and the contacts there are. A list
// is known on this phone alone, its name too. With `list`, one list, its name and who is in it
// ('new' for one to make).

const HUES = [340, 205, 262, 140, 24, 292, 42, 172];

export default function MyPeople() {
  const { list = '' } = useLocalSearchParams<{ list?: string }>();
  const view = useWall();
  const colors = useColors();
  const { it, people } = view;
  const [note, setNote] = useState('');
  if (!it) {
    return (
      <Page>
        <ScreenState state={view.error ? 'error' : 'loading'} error={view.error} />
      </Page>
    );
  }
  if (list) return <ListPage key={list} id={list === 'new' ? '' : list} view={view} />;
  const lists = it.people.lists();
  const muted = people.filter((p) => it.people.muted(p.identity));
  const inLists = (identity: string) => lists.filter((l) => l.people.includes(identity)).map((l) => l.name).join(', ');
  return (
    <Page>
      <Text variant="title">{t('My people')}</Text>
      <Text tone="muted">{t('Your contacts in Erevos, and the lists you choose from when you write for them.')}</Text>
      <SectionTitle title={t('Lists')} />
      <SettingsCard>
        {[
          ...lists.map((l, i) => (
            <WallRow
              key={l.id}
              face={<SquareFace hue={HUES[i % HUES.length]} size={44}><PersonIcon color="#FFFFFF" size={22} /></SquareFace>}
              title={l.name}
              line={plural(l.people.length, '{n} person', '{n} people')}
              end={<ChevronIcon color={colors.accentText} size={18} />}
              onPress={() => router.push({ pathname: '/my-people', params: { list: l.id } })}
            />
          )),
          <WallRow key="new" face={<SquareFace hue={250} size={44}><PlusIcon color="#FFFFFF" /></SquareFace>} title={t('New list')} end={<ChevronIcon color={colors.accentText} size={18} />} onPress={() => router.push({ pathname: '/my-people', params: { list: 'new' } })} />,
        ]}
      </SettingsCard>
      <SectionTitle title={t('All contacts')} />
      {people.length === 0 ? <Text tone="muted">{t('You have no contacts in Erevos yet.')}</Text> : null}
      {people.length > 0 ? (
        <SettingsCard>
          {people.map((p) => (
            <WallRow key={p.identity} face={<KeyFace identity={p.identity} name={p.name} avatar={p.avatar} size={44} />} title={p.name} line={inLists(p.identity) || undefined} onPress={() => router.push({ pathname: '/chat', params: { contact: p.identity } })} />
          ))}
        </SettingsCard>
      ) : null}
      {muted.length > 0 ? (
        <>
          <SectionTitle title={t('Their posts do not show')} />
          {muted.map((p) => (
            <Row key={p.identity}>
              <Text style={{ flex: 1 }} numberOfLines={1}>
                {p.name}
              </Text>
              <TextButton title={t('Show again')} onPress={() => void it.people.mute(p.identity, false).catch((error: unknown) => setNote(plainError(error)))} />
            </Row>
          ))}
        </>
      ) : null}
      {note ? <Text color={colors.danger}>{note}</Text> : null}
      <Row>
        <EyeIcon color={colors.accentText} crossed size={18} />
        <Text variant="caption" tone="muted" style={{ flex: 1 }}>
          {t('The lists and their names are seen by you alone.')}
        </Text>
      </Row>
    </Page>
  );
}

function ListPage({ id, view }: { id: string; view: ReturnType<typeof useWall> }) {
  const colors = useColors();
  const it = view.it!;
  const was = it.people.lists().find((l) => l.id === id);
  const [name, setName] = useState(was?.name ?? '');
  const [chosen, setChosen] = useState<Set<string>>(new Set(was?.people));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const gone = !!id && !was;
  useEffect(() => {
    if (gone) goBack();
  }, [gone]);
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setNote('');
    try {
      await action();
      goBack();
    } catch (error) {
      setNote(plainError(error));
      setBusy(false);
    }
  };
  const drop = () =>
    ask(t('Delete this list?'), t('Only the list goes. Its people stay your contacts, and what you wrote for them stays.'), [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Delete'), style: 'destructive', onPress: () => void it.people.dropList(id).catch((error: unknown) => setNote(plainError(error))) },
    ]);
  return (
    <Page>
      <Text variant="title">{id ? t('List') : t('New list')}</Text>
      <Field label={t('Name')} hint={t('Seen by you alone.')}>
        <Input value={name} onChangeText={setName} maxLength={MAX_NAME} placeholder={t('Family')} autoFocus={!id} />
      </Field>
      <SectionTitle title={plural(chosen.size, '{n} person', '{n} people')} />
      {view.people.length === 0 ? <Text tone="muted">{t('You have no contacts in Erevos yet.')}</Text> : null}
      <ContactPicker
        contacts={view.people}
        chosen={chosen}
        onToggle={(identity) =>
          setChosen((now) => {
            const next = new Set(now);
            if (!next.delete(identity)) next.add(identity);
            return next;
          })
        }
      />
      {note ? <Text color={colors.danger}>{note}</Text> : null}
      <Button title={t('Save')} onPress={() => void run(() => it.people.setList(name, [...chosen], id || undefined))} disabled={busy || !name.trim()} loading={busy} />
      {id ? <TextButton title={t('Delete the list')} onPress={drop} /> : null}
    </Page>
  );
}
