// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState } from 'react';
import { AppState, Image, Keyboard, Platform, StyleSheet, View } from 'react-native';

import { gradientStyle } from '../components/glass';
import { KeyboardAvoidingView } from '../components/keyboard';
import { PatternPad } from '../components/pattern-pad';
import { useScreenReader } from '../components/people-map';
import { Segments } from '../components/segments';
import { Button, Input, Text, TextButton } from '../components/ui';
import { mixHex, withAlpha } from '../theme/colors';
import { withLightness } from '../theme/bubbles';
import { useColors, useTheme } from '../theme/context';

import { BiometricError, biometricAwayWhileOn, biometricOffered, biometricOfferedBefore, biometricRenewWanted, renewBiometric, skipBiometricRenew, unlockWithBiometric } from './biometric';
import { PanicPasswordError, unlock, type LockConfig, type Unlocked } from './config';
import type { HiddenPlace } from './hidden';
import { openPattern, openWay, SPACE_WAY, WAY_PIN_LEAST } from './hidden-way';
import { currentSpace } from './keys';
import { sendPanicSends } from './panic-sends';
import { LockedOutError, lockedOutMessage } from './tries';
import { editionName, named } from '../lib/edition';
import { t } from '../lib/i18n';
import { moduleOn } from '../lib/modules';
import { PATTERN_LEAST } from '../lib/pattern';
import { wipeNow } from '../lib/panic';
import { openKey } from '../lib/store-key';
import { hiddenSigns, NO_SIGNS, onSignsChange } from '../lib/unread-signs';
import { biometricSealer } from '../modules/erevos-biometric';
import { openEmergencyDial, phoneStatus } from '../modules/erevos-phone';

// The password screen shown before any space is opened. It looks the same whichever password is
// typed, and the password decides which space opens. Wrong passwords are counted on the phone
// (tries.ts): after a few, the next try must wait. It shows in the look last used (theme/look.ts).
// Where unlocking with a fingerprint or face is on (biometric.ts), a button offers it too; it
// opens only the first password's space, and the password field stays. The button is there with
// the screen: it shows as it last did, and what is read then puts it right, with nothing asked of
// the phone's Keystore until it is pressed. The panic password, when
// one is set (config.ts), wipes Erevos as the panic button does; until Erevos stops, the screen
// looks as after a wrong password.
// After the password, where an older fingerprint key was refused (#208), it offers a new one
// before Erevos opens: one tap, two prompts, or «Not now».
// Beside the password, a pattern can be drawn (WayGate below). The screen opens on the password
// every time, whichever was used last, so it says nothing of whether anyone uses patterns.
export function PasswordGate({ config, space, onUnlock, onHidden }: {
  config: LockConfig;
  /** The space that goes on behind the password screen, or none since Erevos started. */
  space?: number;
  onUnlock: (space: Unlocked) => Promise<void>;
  /** The hidden chats a pattern opened. One set for the space opens it as its password does. */
  onHidden: (place: HiddenPlace) => void;
}) {
  const [way, setWay] = useState<'password' | 'pattern'>('password');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [biometric, setBiometric] = useState(biometricOfferedBefore);
  // Turned on, and the phone offers none now: why, in place of the button (#287).
  const [away, setAway] = useState<string | null>(null);
  // The fingerprint was asked for, and Android's prompt has not shown yet: the button says so.
  const [asking, setAsking] = useState(false);
  // The space the password opened, held while the screen offers to renew the fingerprint key (#208).
  const [renewing, setRenewing] = useState<Unlocked | null>(null);
  // No new key was made, so fingerprint or face unlock went off: said before Erevos opens.
  const [renewOff, setRenewOff] = useState(false);
  // The password field takes the keyboard as the screen shows, and again each time this changes:
  // after a fingerprint that did not open Erevos, when the password is what is left to give.
  const [fieldTurn, setFieldTurn] = useState(0);
  const colors = useColors();
  const signs = useHiddenSigns(space);

  useEffect(() => {
    let live = true;
    const look = () => {
      biometricOffered(biometricSealer, config).then(
        (on) => live && setBiometric(on),
        () => live && setBiometric(false),
      );
      biometricAwayWhileOn(biometricSealer, config).then(
        (why) => live && setAway(why),
        () => live && setAway(null),
      );
    };
    look();
    // Again as Erevos comes to the front: the phone may offer one by then, or no more (#287).
    const front = AppState.addEventListener('change', (state) => state === 'active' && look());
    return () => {
      live = false;
      front.remove();
    };
    // As it shows: the lock it was given is the one it asks of.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fingerprint() {
    if (busy) return;
    setBusy(true);
    setAsking(true);
    setError(null);
    // The field lets go of the keyboard while the phone asks for the finger: left holding it, the
    // keyboard came up again as the phone's prompt closed, over a password screen that asked for
    // nothing more, until Erevos showed (#220).
    Keyboard.dismiss();
    let opened = false;
    try {
      const space = await unlockWithBiometric(biometricSealer, { title: named(t('Unlock Erevos')), cancel: t('Use password') });
      if (space) {
        setPassword('');
        await onUnlock(space);
        opened = true;
        return;
      }
      setBiometric(false);
      setError(t('Unlocking with a fingerprint or face stopped working, so it is off now. Type your password, and turn it on again in Lock.'));
    } catch (e) {
      if (!(e instanceof BiometricError && e.reason === 'cancelled')) setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      setAsking(false);
      // Not opened: the password is asked for, so its field takes the keyboard again.
      if (!opened) setFieldTurn((turn) => turn + 1);
    }
  }

  async function submit() {
    if (!password || busy) return;
    setBusy(true);
    setError(null);
    try {
      // Every slot is tried whatever the password, so the time says nothing about which one opened.
      const space = await unlock(config, password);
      if (space) {
        // The core keeps its key from here, however long what is asked next takes (lib/store-key.ts).
        openKey(space.key);
        setPassword('');
        if (await biometricRenewWanted(biometricSealer).catch(() => false)) {
          setRenewing(space);
          return;
        }
        await onUnlock(space);
        return;
      }
      setError(t('Wrong password'));
      setPassword('');
    } catch (e) {
      if (e instanceof PanicPasswordError) {
        setError(t('Wrong password'));
        setPassword('');
        // What the spaces sealed for it goes first, a few seconds at most (lock/panic-sends.ts);
        // then, on Android, Android stops Erevos; in the web app the page starts as new.
        await sendPanicSends(e.key, undefined, undefined, config.slots.length).catch(() => 0);
        await wipeNow().catch(() => undefined);
        return;
      }
      setError(e instanceof LockedOutError ? lockedOutMessage(e.until) : e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function renew(open: Unlocked) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const done = await renewBiometric(biometricSealer, open, { title: named(t('Renew fingerprint or face unlock')), cancel: t('Cancel') });
      if (done === 'off') {
        setBiometric(false);
        setRenewOff(true);
        return;
      }
    } catch {
      // Closed: nothing changed, and Erevos opens as it would have.
    } finally {
      setBusy(false);
    }
    setRenewing(null);
    await onUnlock(open);
  }

  async function openAfterOff(open: Unlocked) {
    setRenewOff(false);
    setRenewing(null);
    await onUnlock(open);
  }

  async function notNow(open: Unlocked) {
    if (busy) return;
    await skipBiometricRenew();
    setRenewing(null);
    await onUnlock(open);
  }

  if (renewing) {
    return (
      <View style={[styles.container, { backgroundColor: colors.ground }]}>
        <View style={styles.column}>
          <Orb>
            <Logo />
          </Orb>
          <Text variant="title">{t('Renew fingerprint or face unlock')}</Text>
          {renewOff ? (
            <>
              <Text tone="muted" style={styles.body}>
                {t('No new key was made, so fingerprint or face unlock is off now. You can turn it on again under Settings → Privacy and security → Lock and second password.')}
              </Text>
              <Button title={t('Open Erevos')} onPress={() => void openAfterOff(renewing)} style={styles.stretch} />
            </>
          ) : (
            <>
              <Text tone="muted" style={styles.body}>
                {t('The phone did not take your fingerprint or face, as its key in Erevos is of an older kind that the phone refuses after some ways of unlocking it, such as Smart Lock. A new key works every time. The phone asks for your fingerprint or face once or twice.')}
              </Text>
              <Button title={t('Renew the key')} onPress={() => void renew(renewing)} loading={busy} style={styles.stretch} />
              <TextButton title={t('Not now')} onPress={() => void notNow(renewing)} />
            </>
          )}
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.container, { backgroundColor: colors.ground }]}>
      <View style={styles.column}>
        <Orb turned={signs.light}>
          <Logo />
        </Orb>
        <Text variant="title">{editionName()}</Text>
        <View style={styles.stretch}>
          <Segments
            items={[
              { key: 'password', label: t('Password') },
              { key: 'pattern', label: t('Pattern'), dot: signs.dot ? t('Unread messages elsewhere') : null },
            ]}
            current={way}
            onPick={(next) => {
              // Not while a password is being checked, or the phone asks for the finger.
              if (busy) return;
              Keyboard.dismiss();
              setPassword('');
              setError(null);
              setWay(next);
            }}
          />
        </View>
        {way === 'pattern' ? (
          <WayGate space={space} onUnlock={onUnlock} onHidden={onHidden} />
        ) : (
          <>
            <Text tone="muted" style={styles.body}>
              {t('Enter your password')}
            </Text>
            <Input
              key={fieldTurn}
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={submit}
              secureTextEntry
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel={t('Password')}
              placeholder={t('Password')}
              style={styles.input}
            />
            {error ? (
              <Text variant="label" color={colors.danger} style={styles.stretch}>
                {error}
              </Text>
            ) : null}
            <Button title={t('Unlock')} onPress={submit} disabled={!password} loading={busy && !asking} style={styles.stretch} />
            {biometric ? (
              <Button title={t('Fingerprint or face')} kind="secondary" onPress={fingerprint} disabled={busy} loading={asking} style={styles.stretch} />
            ) : away ? (
              <Text variant="caption" tone="muted" style={styles.stretch}>
                {away}
              </Text>
            ) : null}
          </>
        )}
        {/* With Erevos the phone app, an emergency call is a tap away, with no password: Android's
            own emergency keypad, which calls only emergency numbers. */}
        {phoneStatus()?.isDefault ? (
          <TextButton
            title={t('Emergency call')}
            onPress={() => {
              if (!openEmergencyDial()) setError(t('Call emergency services from the phone’s own lock screen.'));
            }}
          />
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

/**
 * A pattern on the lock screen (lock/hidden-way.ts), the same in every Erevos, whether anything was
 * ever set for it or not: what it opens is not said here, and one that opens nothing is a wrong
 * pattern, checked as long and counted alike. With a screen reader on, a PIN is typed in its place;
 * a browser does not say whether one is on, so there a button changes to the PIN.
 * It takes none until the password, or the fingerprint, opened Erevos once since it started.
 */
function WayGate({ space, onUnlock, onHidden }: { space?: number; onUnlock: (space: Unlocked) => Promise<void>; onHidden: (place: HiddenPlace) => void }) {
  const heard = useScreenReader();
  const [typed, setTyped] = useState(false);
  const reader = Platform.OS === 'web' ? typed : heard;
  const colors = useColors();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ready = space !== undefined;
  // Gone to the password meanwhile: what is still being checked opens nothing.
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  async function check(kind: 'pattern' | 'pin', given: readonly number[] | string) {
    if (busy || !ready) return;
    if (typeof given !== 'string' && given.length < PATTERN_LEAST) return setError(t('Too short. Draw at least {n} dots.', { n: PATTERN_LEAST }));
    if (typeof given === 'string' && [...given].length < WAY_PIN_LEAST) return setError(t('Use at least {n} characters.', { n: WAY_PIN_LEAST }));
    setBusy(true);
    setError('');
    let place: HiddenPlace | null = null;
    let behind: Unlocked | null = null;
    try {
      const open = currentSpace();
      if (open.space === space) {
        const on = moduleOn('erevos');
        place = typeof given === 'string' ? await openWay(space, open.key, kind, given, on) : await openPattern(space, open.key, given, on);
        if (place?.pocket === SPACE_WAY) behind = { space, key: open.key };
      }
      if (!place) setError(kind === 'pin' ? t('Wrong PIN.') : t('Wrong pattern'));
    } catch (e) {
      setError(e instanceof LockedOutError ? lockedOutMessage(e.until) : e instanceof Error ? e.message : String(e));
    } finally {
      setPin('');
      setBusy(false);
    }
    if (!place || !live.current) return;
    if (!behind) return onHidden(place);
    setBusy(true);
    try {
      await onUnlock(behind);
    } catch (e) {
      // It stays locked, and can be tried again, as after a password.
      if (live.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (live.current) setBusy(false);
    }
  }

  if (!ready) {
    return (
      <>
        {reader ? null : (
          <View importantForAccessibility="no-hide-descendants">
            <PatternPad off onDone={() => undefined} />
          </View>
        )}
        <Text tone="muted" style={styles.center}>
          {reader
            ? t('The password first. A PIN works here after you open Erevos once with the password.')
            : t('The password first. The pattern works after you open Erevos once with the password.')}
        </Text>
      </>
    );
  }
  if (reader) {
    return (
      <>
        <Text tone="muted" style={styles.center}>
          {t('With a screen reader, type a PIN here instead of a pattern.')}
        </Text>
        <Input
          value={pin}
          onChangeText={setPin}
          onSubmitEditing={() => pin && void check('pin', pin)}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={t('PIN')}
          placeholder={t('PIN')}
          style={styles.input}
        />
        {error ? (
          <Text variant="label" color={colors.danger} style={styles.stretch} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        <Button title={t('Unlock')} onPress={() => void check('pin', pin)} disabled={!pin} loading={busy} style={styles.stretch} />
      </>
    );
  }
  return (
    <>
      <PatternPad off={busy} onStart={() => setError('')} onDone={(path) => void check('pattern', path)} />
      <Text variant="label" color={error ? colors.danger : undefined} tone={error ? undefined : 'muted'} style={styles.center}>
        {busy ? t('One moment…') : error || t('Draw your pattern')}
      </Text>
      {Platform.OS === 'web' ? (
        <TextButton
          title={t('PIN')}
          onPress={() => {
            if (busy) return;
            setError('');
            setTyped(true);
          }}
        />
      ) : null}
    </>
  );
}

/**
 * What the lock screen in front of `space` says of a message unread in hidden chats, for those that
 * asked for it (lib/unread-signs.ts): read again as messages come. Nothing before a space is open.
 */
function useHiddenSigns(space?: number) {
  const [signs, setSigns] = useState(NO_SIGNS);
  useEffect(() => {
    if (space === undefined) return;
    let live = true;
    // Only what was read last counts: messages may come while an earlier look still goes on.
    let turn = 0;
    const read = () => {
      const mine = ++turn;
      void hiddenSigns()
        .catch(() => NO_SIGNS)
        .then((next) => {
          if (live && mine === turn) setSigns((was) => (was.light === next.light && was.dot === next.dot ? was : next));
        });
    };
    read();
    const stop = onSignsChange(read);
    return () => {
      live = false;
      stop();
    };
  }, [space]);
  return signs;
}

/**
 * A sphere of light in the edition's colours behind the mark (#145 Η): lit from the top left,
 * glowing around. Behind the mark, so the mark keeps its own colours. `turned`: hidden chats that
 * asked for it have a message unread: another colour, lit from the right, so that it shows also to
 * whoever does not tell the colours apart. Nothing says it in words.
 */
function Orb({ turned = false, children }: { turned?: boolean; children: React.ReactNode }) {
  const colors = useColors();
  const light = turned ? withLightness(colors.primary, 0.14, 45) : colors.primary;
  const size = 112;
  const hi = mixHex(light, '#FFFFFF', 0.5);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        pointerEvents="none"
        style={[
          { position: 'absolute', width: size, height: size, borderRadius: size / 2, boxShadow: `0px 12px 40px -6px ${withAlpha(light, 0.7)}`, opacity: 0.9 },
          gradientStyle(`radial-gradient(circle at ${turned ? 70 : 30}% 25%, ${hi} 0%, ${light} 45%, ${mixHex(light, '#000000', 0.35)} 100%)`),
        ]}
      />
      {children}
    </View>
  );
}

// The Erevos mark (brand/), white on a dark look and black on a light one.
const MARK = {
  dark: require('../assets/icon/mark-on-dark.png'),
  light: require('../assets/icon/mark-on-light.png'),
};

export function Logo({ size = 56 }: { size?: number }) {
  const { scheme } = useTheme();
  return (
    <Image
      source={MARK[scheme]}
      style={{ width: size, height: size }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  column: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    alignItems: 'center',
    gap: 16,
  },
  body: {
    marginBottom: 12,
  },
  center: {
    textAlign: 'center',
  },
  input: {
    alignSelf: 'stretch',
    fontSize: 18,
  },
  stretch: {
    alignSelf: 'stretch',
  },
});
