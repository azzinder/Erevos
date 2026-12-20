// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';

import { t } from '../lib/i18n';
import { checksOf, continueList, hasLayout, noteLines, setLineStart, wrapMarks, type LineStart } from '../lib/note-text';
import { MAX_NOTE_TEXT } from '../lock/myself-data';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';

import { LinkedText } from './linked-text';
import { Button, Input, Sheet, Text } from './ui';

// A note of Chat with myself as it shows (#231, lib/note-text.ts): headings, boxes ticked with a
// tap, items of a list, and the words between, each with the marks of a message. A note with none
// shows as a message does. And the sheet a note is written or changed in, with buttons over the
// keyboard for a box, an item, a heading, bold and italic.

/** A note's words, laid out; a box's tap ticks it (`onToggle`, the line it is on), where it may be. */
export function NoteText({ text, ink, onToggle }: { text: string; ink: StyleProp<TextStyle>; onToggle?: (line: number) => void }) {
  if (!hasLayout(text)) {
    return (
      <Text style={ink}>
        <LinkedText text={text} />
      </Text>
    );
  }
  const { done, all } = checksOf(text);
  return (
    <View style={styles.lines}>
      {noteLines(text).map((part, i) => {
        if (part.kind === 'heading') {
          return (
            <Text key={i} accessibilityRole="header" style={[ink, part.level === 1 ? styles.h1 : part.level === 2 ? styles.h2 : styles.h3]}>
              <LinkedText text={part.text} />
            </Text>
          );
        }
        if (part.kind === 'check') {
          return (
            <Pressable
              key={i}
              disabled={!onToggle}
              onPress={() => onToggle?.(part.line)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: part.done }} aria-checked={part.done}
              accessibilityLabel={part.text}
              hitSlop={10}
              style={styles.row}
            >
              <Text style={[ink, styles.box]}>{part.done ? '☑' : '☐'}</Text>
              <Text style={[ink, styles.rowText, part.done && styles.done]}>
                <LinkedText text={part.text} />
              </Text>
            </Pressable>
          );
        }
        if (part.kind === 'item') {
          return (
            <View key={i} style={styles.row}>
              <Text style={[ink, styles.dot]}>•</Text>
              <Text style={[ink, styles.rowText]}>
                <LinkedText text={part.text} />
              </Text>
            </View>
          );
        }
        return (
          <Text key={i} style={ink}>
            <LinkedText text={part.text} />
          </Text>
        );
      })}
      {all > 1 ? <Text style={[ink, styles.count]}>{t('{done} of {all} done', { done, all })}</Text> : null}
    </View>
  );
}

/** What the sheet is for: a new note (`id` null), with words to start with, or a note's words changed. */
/** A note written (id null) or changed; `bare`: one with a photo, file or voice message, whose words may go; `sealed`: a locked note's, opened. */
export type NoteEdit = { id: string | null; text: string; bare?: boolean; sealed?: true };

/** The sheet a note is written or changed in; `onSave` takes the words, trimmed at the end. */
export function NoteEditor({ edit, onSave, onClose }: { edit: NoteEdit | null; onSave: (edit: NoteEdit, text: string) => void; onClose: () => void }) {
  return (
    <Sheet visible={edit !== null} onClose={onClose} title={edit?.id ? t('Change the note') : t('New note')}>
      {edit ? <EditorBody key={edit.id ?? 'new'} edit={edit} onSave={onSave} /> : null}
    </Sheet>
  );
}

function EditorBody({ edit, onSave }: { edit: NoteEdit; onSave: (edit: NoteEdit, text: string) => void }) {
  const colors = useColors();
  const [text, setText] = useState(edit.text);
  const [selection, setSelection] = useState({ start: edit.text.length, end: edit.text.length });
  // Where the cursor goes after a button, once the field has the new words.
  const [put, setPut] = useState<{ start: number; end: number } | undefined>(undefined);

  const change = (next: string) => {
    // Enter at the end of a box or an item starts the next one; on an empty one, ends the list.
    const listed = continueList(text, next, selection.start);
    setText((listed ?? next).slice(0, MAX_NOTE_TEXT));
    setPut(undefined);
  };
  const lineStart = (kind: LineStart) => {
    const done = setLineStart(text, selection.start, kind);
    setText(done.text.slice(0, MAX_NOTE_TEXT));
    setPut({ start: done.at, end: done.at });
    setSelection({ start: done.at, end: done.at });
  };
  const marks = (mark: '*' | '_') => {
    const done = wrapMarks(text, selection.start, selection.end, mark);
    setText(done.text.slice(0, MAX_NOTE_TEXT));
    setPut({ start: done.start, end: done.end });
    setSelection({ start: done.start, end: done.end });
  };
  const tools: { key: string; label: string; glyph: string; onPress: () => void; style?: TextStyle }[] = [
    { key: 'check', label: t('Box to tick'), glyph: '☐', onPress: () => lineStart('check') },
    { key: 'item', label: t('Item of a list'), glyph: '•', onPress: () => lineStart('item') },
    { key: 'heading', label: t('Heading'), glyph: 'H', onPress: () => lineStart('heading'), style: { fontWeight: '800' } },
    { key: 'bold', label: t('Bold'), glyph: 'B', onPress: () => marks('*'), style: { fontWeight: '800' } },
    { key: 'italic', label: t('Italic'), glyph: 'I', onPress: () => marks('_'), style: { fontStyle: 'italic' } },
  ];
  const words = text.trimEnd();
  // Boxes, items and headings with no words in them are not a note yet.
  const empty = !edit.bare && !words.replace(/^\s*([-*•]\s+(\[[ xX]\])?|#{1,3})\s*$/gm, '').trim();
  return (
    <View style={{ gap: space.md }}>
      <View style={styles.tools}>
        {tools.map((tool) => (
          <Pressable
            key={tool.key}
            onPress={tool.onPress}
            accessibilityRole="button"
            accessibilityLabel={tool.label}
            style={({ pressed }) => [styles.tool, { backgroundColor: pressed ? colors.surfacePressed : colors.surface, borderColor: colors.border }]}
          >
            <Text style={[styles.toolGlyph, tool.style]}>{tool.glyph}</Text>
          </Pressable>
        ))}
      </View>
      <Input
        value={text}
        onChangeText={change}
        onSelectionChange={(event) => setSelection(event.nativeEvent.selection)}
        selection={put}
        multiline
        autoFocus
        maxLength={MAX_NOTE_TEXT}
        placeholder={t('Write your note')}
        accessibilityLabel={t('Note')}
        style={styles.field}
      />
      <Button title={t('Save')} disabled={empty || (edit.id !== null && words === edit.text)} onPress={() => onSave(edit, words)} />
    </View>
  );
}

const styles = StyleSheet.create({
  lines: { gap: 2 },
  h1: { fontSize: 20, lineHeight: 26, fontWeight: '800' },
  h2: { fontSize: 17, lineHeight: 23, fontWeight: '800' },
  h3: { fontSize: 15, lineHeight: 21, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, minHeight: 28, paddingVertical: 2 },
  box: { fontSize: 20, lineHeight: 24 },
  dot: { fontSize: 16, lineHeight: 22, width: 12, textAlign: 'center' },
  rowText: { flex: 1, flexShrink: 1 },
  done: { textDecorationLine: 'line-through', opacity: 0.6 },
  count: { fontSize: 12, opacity: 0.75, marginTop: 2 },
  tools: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  tool: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 1 },
  toolGlyph: { fontSize: 18 },
  field: { minHeight: 160, maxHeight: 360, textAlignVertical: 'top' },
});
