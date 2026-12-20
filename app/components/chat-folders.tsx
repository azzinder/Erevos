// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { deleteFolder, folderName, makeFolder, putInFolder, renameFolder, type ChatListPlace } from '../lib/chat-list';
import { t } from '../lib/i18n';
import { MAX_FOLDER_NAME, MAX_FOLDERS, type ChatListData } from '../lock/chat-list-data';
import { radius, space, type Colors } from '../theme/colors';
import { useColors, useStyles } from '../theme/context';

import { Button, Chip, Input, Row, Sheet, Text } from './ui';

// The owner's folders of chats (#188, an idea seen in Wire, none of its code): kept with the list's
// order (lib/chat-list.ts), on this phone only. Home shows them as chips under the services once
// there is one, «All» first; a chat's menu puts it in one or more, or makes a new one; a folder's
// chip held down names it anew or deletes it, its chats staying as they were.

/** The chips: All, then each folder with its chats not read; held down, a folder can be changed. */
export function FolderChips({ data, current, unreadIn, onPick, onEdit }: {
  data: ChatListData | null;
  current: number | null;
  /** Messages not read in a folder's chats, for its chip's number. */
  unreadIn: (index: number) => number;
  onPick: (index: number | null) => void;
  onEdit: (index: number) => void;
}) {
  const folders = data?.folders ?? [];
  if (folders.length === 0) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs, paddingVertical: space.xs }} accessibilityRole="tablist">
      <Chip label={t('All')} selected={current === null} onPress={() => onPick(null)} />
      {folders.map((folder, index) => (
        <Chip key={`${index}:${folder.name}`} label={folder.name} count={unreadIn(index)} selected={current === index} onPress={() => onPick(index)} onLongPress={() => onEdit(index)} />
      ))}
    </ScrollView>
  );
}

/** A folder held down: its name changed, or the folder deleted (its chats stay). */
export function FolderEdit({ place, data, index, onClose, onDeleted }: { place: ChatListPlace; data: ChatListData; index: number; onClose: () => void; onDeleted: () => void }) {
  const folder = data.folders?.[index];
  const [name, setName] = useState(folder?.name ?? '');
  const [problem, setProblem] = useState('');
  if (!folder) return null;
  const save = () =>
    void renameFolder(place, index, name).then((done) => {
      if (done || folderName(name) === folder.name) onClose();
      else setProblem(t('Give it a name no other folder has.'));
    }, () => setProblem(t('Could not change the folder.')));
  return (
    <Sheet visible onClose={onClose} title={t('Folder')}>
      <View style={{ gap: space.sm }}>
        <Input value={name} onChangeText={setName} maxLength={MAX_FOLDER_NAME} accessibilityLabel={t('Folder name')} onSubmitEditing={save} />
        {problem ? <Text tone="muted">{problem}</Text> : null}
        <Row wrap>
          <Button title={t('Save')} compact onPress={save} />
          <Button
            title={t('Delete folder')}
            kind="danger"
            compact
            onPress={() =>
              void deleteFolder(place, index).then(() => {
                onDeleted();
                onClose();
              }, () => setProblem(t('Could not change the folder.')))
            }
          />
        </Row>
        <Text variant="caption" tone="muted">
          {t('Deleting a folder leaves its chats as they are.')}
        </Text>
      </View>
    </Sheet>
  );
}

/** A chat's folders, from its menu: a tap puts it in one or takes it out; a new one can be made with it in. */
export function FolderPick({ place, data, id, title, onClose }: { place: ChatListPlace; data: ChatListData; id: string; title: string; onClose: () => void }) {
  const styles = useStyles(makeStyles);
  const colors = useColors();
  const [name, setName] = useState('');
  const [problem, setProblem] = useState('');
  const folders = data.folders ?? [];
  const make = () =>
    void makeFolder(place, name, id).then((done) => {
      if (done) setName('');
      else setProblem(folders.length >= MAX_FOLDERS ? t('At most {n} folders.', { n: MAX_FOLDERS }) : t('Give it a name no other folder has.'));
    }, () => setProblem(t('Could not change the folder.')));
  return (
    <Sheet visible onClose={onClose} title={title}>
      <View style={{ gap: space.sm }}>
        {folders.map((folder, index) => {
          const inIt = folder.ids.includes(id);
          return (
            <Pressable
              key={`${index}:${folder.name}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: inIt }} aria-checked={inIt}
              onPress={() => void putInFolder(place, index, id, !inIt).catch(() => setProblem(t('Could not change the folder.')))}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <Text variant="bodyStrong" style={{ flex: 1 }}>
                {folder.name}
              </Text>
              <Text color={inIt ? colors.accentText : colors.textFaint}>{inIt ? '✓' : '+'}</Text>
            </Pressable>
          );
        })}
        {folders.length < MAX_FOLDERS ? (
          <Row style={{ alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Input value={name} onChangeText={setName} maxLength={MAX_FOLDER_NAME} placeholder={t('New folder')} accessibilityLabel={t('New folder')} onSubmitEditing={make} />
            </View>
            <Button title={t('Make')} compact disabled={!folderName(name)} onPress={make} />
          </Row>
        ) : null}
        {problem ? <Text tone="muted">{problem}</Text> : null}
        <Text variant="caption" tone="muted">
          {t('Folders show as chips at the top of home. They stay on this device only.')}
        </Text>
      </View>
    </Sheet>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.md, paddingHorizontal: space.sm, borderRadius: radius.md, gap: space.sm },
    pressed: { backgroundColor: colors.surfacePressed },
  });
