// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { Call } from '../lib/call';
import type { CheckFail } from '../lib/call-check';
import { t } from '../lib/i18n';
import { sasEmoji } from '../lib/sas-emoji';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';
import { Button, Row, Sheet, Text } from './ui';

// Checking who is on the other side of a call by six pictures (lib/call-check.ts): both phones open
// this by themselves once either side taps Verify, and it says what to do and how it went.

function failSays(why: CheckFail | null): string {
  switch (why) {
    case 'there':
      return t('The other side closed it, or it cannot be done on that device.');
    case 'here':
      return t('This cannot be done on a linked device. Do it in a call from your phone.');
    case 'wrong':
      return t('What came from the other side was not right, so no pictures are shown. Try again; if it happens again, do not trust this call.');
    default:
      return t('Nothing came from the other phone in time. Try again when the call is clear.');
  }
}

/** Whether it is open over the call: on, or its end not put away yet; `old`: the owner asked, and their Erevos is too old. */
export const checkShows = (call: Call, old: boolean): boolean => call.state === 'connected' && (old || (call.check.state !== 'no' && !call.check.hidden));

export function CheckSheet({ call, name, old, onOld }: { call: Call; name: string; old: boolean; onOld: () => void }) {
  const colors = useColors();
  const { check } = call;
  const close = () => {
    onOld();
    check.close();
  };
  const again = check.canAsk ? <Button title={t('Try again')} onPress={() => void check.ask()} /> : null;
  const body = () => {
    if (check.state === 'no')
      return (
        <>
          <Text>{t('The Erevos of {name} is too old for this. Once it is updated, you can verify each other in a call.', { name })}</Text>
          <Button title={t('OK')} onPress={close} />
        </>
      );
    if (check.state === 'waiting')
      return (
        <>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.center}>{t('Six pictures are about to show on both phones.')}</Text>
          <Button title={t('Cancel')} kind="secondary" onPress={close} />
        </>
      );
    if (check.state === 'pictures')
      return (
        <>
          <Text>{t('Read them aloud to each other, in this order. {name} must see the same six.', { name })}</Text>
          <View style={styles.pictures}>
            {check.pictures.map((index, n) => {
              const { emoji, name: what } = sasEmoji(index);
              return (
                <View key={n} style={[styles.picture, { borderRadius: radius.lg, backgroundColor: colors.surfaceAlt }]} accessible accessibilityLabel={`${n + 1}. ${what}`}>
                  <Text style={styles.emoji}>{emoji}</Text>
                  <Text variant="label" style={styles.center}>
                    {`${n + 1}. ${what}`}
                  </Text>
                </View>
              );
            })}
          </View>
          {check.theirs === 'same' ? <Text color={colors.success}>{t('{name} says they are the same.', { name })}</Text> : null}
          <Row wrap style={styles.buttons}>
            <Button title={t('They are not the same')} kind="secondary" disabled={!check.seen} onPress={() => check.answer(false)} />
            <Button title={t('They are the same')} disabled={!check.seen} onPress={() => check.answer(true)} />
          </Row>
          <Text variant="caption" tone="muted">
            {t('Say yes only if you know this voice. A voice can be faked: if in doubt, ask something only they would know.')}
          </Text>
        </>
      );
    if (check.state === 'same')
      return (
        <>
          <Text>
            {check.keeping === 'failed'
              ? t('The pictures were the same, but this could not be kept on this phone. Try again.')
              : t('No one is in between your phones. {name} is now verified on this phone.', { name })}
          </Text>
          {check.keeping === 'failed' ? again : null}
          <Button title={t('Done')} kind={check.keeping === 'failed' ? 'secondary' : undefined} disabled={check.keeping === 'yes'} onPress={close} />
        </>
      );
    if (check.state === 'differ')
      return (
        <>
          <Text>{t('Someone may be in between, or one of you looked wrong. This call did not verify {name}.', { name })}</Text>
          <Text>{t('Say nothing private here. Try once more, and if they differ again, verify when you meet.')}</Text>
          {again}
          <Button title={t('Close')} kind="secondary" onPress={close} />
        </>
      );
    return (
      <>
        <Text>{failSays(check.failed)}</Text>
        {check.failed === 'here' ? null : again}
        <Button title={t('Close')} kind="secondary" onPress={close} />
      </>
    );
  };
  const title =
    check.state === 'same' && check.keeping !== 'failed'
      ? `✓ ${t('Verified')}`
      : check.state === 'pictures'
        ? t('Do you both see the same?')
        : check.state === 'differ'
          ? t('The pictures are not the same')
          : check.state === 'failed'
            ? t('Not verified')
            : t('Verify {name}', { name });
  return (
    <Sheet visible={checkShows(call, old)} onClose={close} title={title}>
      <View style={styles.body} accessibilityLiveRegion="polite">
        {body()}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  center: { textAlign: 'center' },
  pictures: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
  // Three in a row, so the order is plain.
  picture: { width: '31%', alignItems: 'center', paddingVertical: space.sm, paddingHorizontal: 4 },
  emoji: { fontSize: 44, lineHeight: 54 },
  buttons: { justifyContent: 'center' },
});
