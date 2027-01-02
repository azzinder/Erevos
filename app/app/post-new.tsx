// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, View } from 'react-native';

import { Radio } from '../components/choice-rows';
import { ContactPicker } from '../components/contact-picker';
import { CloseIcon, EyeIcon } from '../components/icons';
import { SettingsCard } from '../components/settings-list';
import { Button, Card, Chip, Input, Page, Row, SectionTitle, Sheet, Text, TextButton } from '../components/ui';
import { wallIpGate } from '../components/wall-gate';
import { plainError } from '../lib/error-text';
import { goBack } from '../lib/go-back';
import { plural, t } from '../lib/i18n';
import { DAY, LASTS, LASTS_MOSTLY, type Audience } from '../lib/people-posts';
import { CAN_TAKE_PHOTOS, choosePhotos, type ChosenPhoto } from '../lib/pick-photo';
import { publicFilesFrom } from '../lib/public-channels';
import { canWall } from '../lib/space-channels';
import { useWall } from '../lib/use-wall';
import { fromOwn } from '../lib/wall';
import { MAX_POST_FILES, MAX_POST_TEXT } from '../lib/wall-items';
import { withPhotos } from '../lib/write-post';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';

// A new post: for an own channel (`channel`), or for one's own people, all of them, a list, or
// those chosen here (docs/channels.md). The button says again to how many it goes. With `edit`, the
// words of a channel's post are changed.

const lastsLabel = (ms: number) => (ms === 0 ? t('Never') : plural(ms / DAY, '{n} day', '{n} days'));
const NO_ONE: Audience = { all: false, lists: [], people: [] };

export default function PostNew() {
  const { channel = '', edit = '', text: began = '', list = '' } = useLocalSearchParams<{ channel?: string; edit?: string; text?: string; list?: string }>();
  const colors = useColors();
  const { it, people } = useWall();
  const [text, setText] = useState(began);
  const [photos, setPhotos] = useState<ChosenPhoto[]>([]);
  const [audience, setAudience] = useState<Audience>(list ? { ...NO_ONE, lists: [list] } : NO_ONE);
  const [picking, setPicking] = useState(false);
  const [lasts, setLasts] = useState(LASTS_MOSTLY);
  const [busy, setBusy] = useState(false);
  const [far, setFar] = useState(0);
  const [note, setNote] = useState('');

  // The photos chosen are let go of as the screen goes, the space locking too.
  const held = useRef(photos);
  held.current = photos;
  useEffect(() => () => held.current.forEach((photo) => photo.drop()), []);

  const ready = !!it;
  useEffect(() => {
    if (edit && it) setText(it.wall.find(fromOwn(channel), edit)?.text ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, edit]);

  if (!canWall()) return <Page><Text tone="muted">{t('This build of Erevos has no wall yet. Update it to read and make channels.')}</Text></Page>;

  const openly = !!it?.open.isOwn(channel);
  const own = (openly ? it?.open : it?.channels)?.own().find((c) => c.id === channel);
  const lists = it?.people.lists() ?? [];
  const chosen = new Set([...audience.people, ...lists.filter((l) => audience.lists.includes(l.id)).flatMap((l) => l.people)]);
  const count = audience.all ? people.length : people.filter((p) => chosen.has(p.identity)).length;

  const add = async (from: 'photos' | 'camera') => {
    setNote('');
    try {
      const more = await choosePhotos(from, MAX_POST_FILES - photos.length);
      setPhotos((was) => [...was, ...more].slice(0, MAX_POST_FILES));
    } catch (error) {
      setNote(plainError(error));
    }
  };
  const takeOut = (photo: ChosenPhoto) => {
    photo.drop();
    setPhotos((was) => was.filter((p) => p !== photo));
  };

  const write = async () => {
    if (!it || !(await wallIpGate())) return;
    setBusy(true);
    setNote('');
    try {
      const where = openly ? it.open : it.channels;
      if (edit) await where.edit(channel, edit, text);
      else await withPhotos(photos, (files) => (channel ? where.post(channel, text, files) : it.people.post(text, files, audience, lasts)), setFar, openly ? publicFilesFrom() : undefined);
      goBack();
    } catch (error) {
      setNote(t('Not sent. {reason}', { reason: plainError(error) }));
      setBusy(false);
      setFar(0);
    }
  };

  const can = !!it && !busy && (!!text.trim() || photos.length > 0) && (!!channel || count > 0);
  const title = edit ? t('Change the post') : channel ? t('New post in {name}', { name: own?.name ?? t('Channel') }) : t('New post');
  return (
    <Page>
      <Text variant="title">{title}</Text>
      <Card style={{ padding: space.md, gap: space.md }}>
        {photos.length > 0 ? (
          <Row wrap>
            {photos.map((photo, i) => (
              <View key={photo.uri}>
                <Image source={{ uri: photo.uri }} style={{ width: 104, height: 104, borderRadius: radius.md }} accessibilityLabel={t('Photo {n} of {count}', { n: i + 1, count: photos.length })} />
                <Pressable onPress={() => takeOut(photo)} disabled={busy} accessibilityRole="button" accessibilityLabel={t('Take out photo {n}', { n: i + 1 })} hitSlop={8} style={{ position: 'absolute', right: 4, top: 4, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.6)' }}>
                  <CloseIcon color="#FFFFFF" size={14} />
                </Pressable>
              </View>
            ))}
          </Row>
        ) : null}
        <Input value={text} onChangeText={setText} placeholder={t('What is new?')} accessibilityLabel={t('What is new?')} maxLength={MAX_POST_TEXT} multiline autoFocus editable={!busy} style={{ minHeight: 110, textAlignVertical: 'top' }} />
        {edit || photos.length >= MAX_POST_FILES ? null : (
          <Row wrap>
            <Button title={t('Add photos')} kind="secondary" compact disabled={busy} onPress={() => void add('photos')} />
            {CAN_TAKE_PHOTOS ? <Button title={t('Take a photo')} kind="secondary" compact disabled={busy} onPress={() => void add('camera')} /> : null}
          </Row>
        )}
      </Card>

      {openly ? (
        <Text variant="caption" tone="muted">
          {t('Public: anyone may read it, and the server too.')}
        </Text>
      ) : null}
      {channel ? null : (
        <>
          <SectionTitle title={t('Who sees it')} />
          <SettingsCard>
            {[
              <Radio key="all" title={t('All my contacts')} line={plural(people.length, '{n} person', '{n} people')} on={audience.all} onPress={() => setAudience({ ...NO_ONE, all: true })} />,
              ...lists.map((l) => (
                <Radio key={l.id} title={l.name} line={plural(l.people.length, '{n} person', '{n} people')} on={audience.lists.includes(l.id)} onPress={() => setAudience({ ...NO_ONE, lists: [l.id] })} />
              )),
              <Radio key="some" title={t('Choose people')} line={audience.people.length > 0 ? plural(audience.people.length, '{n} person', '{n} people') : undefined} on={audience.people.length > 0} onPress={() => setPicking(true)} />,
            ]}
          </SettingsCard>
          <TextButton title={lists.length > 0 ? t('My lists') : t('Make a list, such as Family')} onPress={() => router.push(lists.length > 0 ? '/my-people' : '/my-people?list=new')} />

          <SectionTitle title={t('It goes after')} />
          <Row wrap>
            {LASTS.map((ms) => (
              <Chip key={ms} label={lastsLabel(ms)} selected={lasts === ms} onPress={() => setLasts(ms)} />
            ))}
          </Row>
          <Row>
            <EyeIcon color={colors.accentText} crossed size={18} />
            <Text variant="caption" tone="muted" style={{ flex: 1 }}>
              {t('No one sees who else got it. Answers come to you alone.')}
            </Text>
          </Row>
        </>
      )}

      {note ? <Text color={colors.danger}>{note}</Text> : null}
      {busy && photos.length > 0 ? <Text tone="muted" accessibilityLiveRegion="polite">{t('Encrypting and sending the photos, {percent}%', { percent: Math.floor(far * 100) })}</Text> : null}
      <Button
        title={edit ? t('Save') : channel ? t('Post it') : count > 0 ? plural(count, 'Post it to {n} person', 'Post it to {n} people') : t('Choose who sees it')}
        onPress={() => void write()}
        disabled={!can}
        loading={busy}
      />

      <Sheet visible={picking} onClose={() => setPicking(false)} title={t('Choose people')}>
        {people.length === 0 ? <Text tone="muted">{t('You have no contacts in Erevos yet.')}</Text> : null}
        <ContactPicker
          contacts={people}
          chosen={new Set(audience.people)}
          onToggle={(identity) => setAudience(({ people: was }) => ({ ...NO_ONE, people: was.includes(identity) ? was.filter((p) => p !== identity) : [...was, identity] }))}
        />
        <Button title={t('Done')} onPress={() => setPicking(false)} />
      </Sheet>
    </Page>
  );
}
