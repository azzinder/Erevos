// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';

import { TorSwitch } from '../components/tor-switch';
import { Button, Card, Chip, Page, Row, Text, Toggle } from '../components/ui';
import { ask } from '../lib/alert';
import { onNotInstalled } from '../lib/android-installer';
import { tap } from '../lib/haptics';
import { EDITION, editionName, type Edition } from '../lib/edition';
import { t, tFor } from '../lib/i18n';
import { FDROID } from '../lib/distribution';
import { CAN_GIVE, CAN_TAKE, takeFromNearby } from '../lib/give-app';
import { canInstall, clearDownloads, downloadAndInstall, keepForMove } from '../lib/install-update';
import type { AskedBy } from '../lib/install-way';
import { readNearbyLink } from '../lib/nearby-link';
import { applyStick, dropStick, isPortable, prepareStick } from '../lib/portable-update';
import { readQrPhoto } from '../lib/read-qr';
import { throughTor } from '../lib/relay';
import { SHELL, shellFetch, shellSystem } from '../lib/shell';
import { latestToldIn, loadNotice, noticeAnew, noticeSeen, onNotice, setNoticeOn, setUpdatesTor, torGet, type Told } from '../lib/release-notice';
import { announceMovedOut, CAN_MOVE, clearStaleMove, editionInstalled, ownPackage, prepareMove } from '../lib/edition-move';
import { channelOf, INSTALLED_EDITION, loadChannel, onChannel, PACKAGES, packageOf, setChannel, updateEditionName, type Channel, type UpdateEdition } from '../lib/update-channel';
import { fetchStatement, releaseSigning, signingOf } from '../lib/update-signature';
import { buildNumber, channelPage, fetchChannelRelease, fetchLatestRelease, formatSize, isNewer, packageFile, RELEASES_PAGE, type ChannelRelease, type Release } from '../lib/updates';
import { loadCurrentSpaceData } from '../lock/space-data';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { plainError } from '../lib/error-text';

// Updates (Settings → General → Updates), as in LPHL FASOULI: the installed version and Check for updates.
// Only this button asks GitHub (lib/updates.ts); by itself, on Android, Erevos asks LPHL's server once
// a day whether a new version is out, and says so at the top of the chats (lib/release-notice.ts),
// which can be turned off here. On Android the new
// version downloads, is checked and installs over this one; on a computer and Sailfish OS the
// download page opens, and the note says which file there updates this one. The web app updates
// itself (pwa/), so it has no button, nor has the F-Droid build, which F-Droid updates.
// On Android, Updates has a Tor switch of its own (lib/release-notice.ts), off unless turned on:
// with it on, the daily notice and Check for updates go only through Tor, whatever the space's Tor
// way, so they work with Everything through Tor too. Through Tor Check for updates asks the web
// app's server, not GitHub, whose answers send the asker on elsewhere, which Erevos's Tor does not
// follow; and the package does not download through it, being larger than Erevos's Tor takes, so
// the note says how to install it.

const supported = (Platform.OS === 'android' && !FDROID) || SHELL !== null;
// Erevos+ needs Android 8.0 (API 26): its Session library does not install on older phones.
const PLUS_FITS = Platform.OS !== 'android' || Number(Platform.Version) >= 26;
// This app's version and its build number (app.config.js sets both for releases).
const VERSION = Constants.expoConfig?.version ?? '0.0.0';
const CURRENT_BUILD = buildNumber(Constants.expoConfig?.extra?.build, VERSION);
// A page cannot read GitHub's downloads itself, so on a computer and Sailfish OS the shell asks.
const isChannelRelease = (release: Release | ChannelRelease): release is ChannelRelease => 'channel' in release;
const latestFrom = (SHELL ? (_url: unknown, init?: RequestInit) => shellFetch('/__latest', init) : fetch) as typeof fetch;

export default function UpdatesScreen() {
  const colors = useColors();
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState('');
  const [progress, setProgress] = useState<{ received: number; total: number; unpacking?: boolean } | null>(null);
  // A move to another edition being made (lib/edition-move.ts): how far, in percent; null when none.
  const [moving, setMoving] = useState<number | null>(null);
  const abort = useRef<AbortController | null>(null);
  // Whether a new version is told at the top of the chats; null until read, and where none is told.
  const [telling, setTelling] = useState<boolean | null>(null);
  // Whether updates go only through Tor (Kept.tor); null until read, and where they never do.
  const [torOn, setTorOn] = useState<boolean | null>(null);
  // Which releases are offered (lib/update-channel.ts): Erevos or Erevos+, betas or not; null until
  // read, and where Erevos does not install its updates itself.
  const [channel, setChannelShown] = useState<Channel | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'android' || FDROID) return;
    const read = () => void loadChannel().then((kept) => setChannelShown(channelOf(kept, VERSION)), () => undefined);
    read();
    return onChannel(read);
  }, []);

  function choose(change: Partial<Channel>) {
    if (!channel) return;
    tap();
    setNote('');
    setChannelShown({ ...channel, ...change });
    void setChannel(change)
      .then(() => noticeAnew())
      .catch(() => setChannelShown(channel));
  }

  // A new version told of is seen once this opens.
  useEffect(() => {
    if (Platform.OS !== 'android' || FDROID) return;
    const read = () =>
      void loadNotice().then(
        (kept) => {
          setTelling(kept.on);
          setTorOn(kept.tor === true);
        },
        () => undefined,
      );
    read();
    noticeSeen().catch(() => undefined);
    return onNotice(read);
  }, []);

  // A package downloaded earlier is installed by now, or was not wanted; a move older than a day was not taken.
  useEffect(() => {
    try {
      clearDownloads();
      clearStaleMove();
    } catch {
      // Tried again next time.
    }
    return () => abort.current?.abort();
  }, []);

  // What Android was asked to install did not go in: the owner said no, or Android would not.
  useEffect(() => onNotInstalled(setNote), []);

  // Whether Android's installer was opened with it.
  async function install(release: Release, onlyDownload = false): Promise<boolean> {
    const controller = new AbortController();
    abort.current = controller;
    setProgress({ received: 0, total: release.apk?.size ?? 0 });
    try {
      const by = await downloadAndInstall(release, (received, total) => setProgress({ received, total }), controller.signal, onlyDownload);
      if (by) setNote(howItGoes(by));
      return true;
    } catch (error) {
      if (!controller.signal.aborted) setNote(plainError(error));
      return false;
    } finally {
      abort.current = null;
      setProgress(null);
    }
  }

  // The portable app (lib/portable-update.ts): downloaded and checked onto the stick, then, when the
  // owner says so, put in place for Windows and Linux together, and Erevos opens again.
  async function updateStick(release: Release) {
    const controller = new AbortController();
    abort.current = controller;
    setProgress({ received: 0, total: 0 });
    try {
      await prepareStick(release.version, (shown) => setProgress(shown), controller.signal);
    } catch (error) {
      setNote(plainError(error));
      return;
    } finally {
      abort.current = null;
      setProgress(null);
    }
    ask(
      t('Update the stick'),
      t('Erevos {version} is downloaded and checked against the release key. Erevos now closes, puts it in place for Windows and Linux together and opens again: the data folder, with your chats, is not touched.', { version: release.version }),
      [
        { text: t('Not now'), style: 'cancel', onPress: () => void dropStick() },
        { text: t('Restart now'), onPress: () => void applyStick().catch((error: unknown) => setNote(plainError(error))) },
      ],
    );
  }

  // Another edition (lib/edition-move.ts): its app is downloaded and checked first, unless it is on
  // the phone already, then everything is handed over here, and this app moves out at once, before
  // Android installs the other beside it (components/moved-out.tsx). Once opened, the other takes
  // what was handed over.
  async function move(release: Release, edition: UpdateEdition, installable: boolean) {
    const name = updateEditionName(edition);
    const download = installable && !editionInstalled(edition);
    // Nothing is handed over before the package is here and is the release's.
    if (download) {
      if (!(await install(release, true))) return;
      keepForMove(release, edition);
    }
    setMoving(0);
    try {
      await prepareMove(edition, (done, all) => setMoving(Math.floor((done * 100) / Math.max(1, all))));
    } catch (error) {
      setNote(t('The move to {edition} could not be made ready: {error}', { edition: name, error: plainError(error) }));
      return;
    } finally {
      setMoving(null);
    }
    // From here this app receives nothing, and shows only the move (components/moved-out.tsx).
    announceMovedOut();
    if (!editionInstalled(edition)) {
      if (!installable) {
        const page = isChannelRelease(release) ? channelPage(release.channel) : RELEASES_PAGE;
        void Linking.openURL(page).catch(() => undefined);
      } else {
        // Downloaded and checked already: only Android's installer now. Should it not install, the
        // move waits all the same: its screen offers to install it again, the download page, or to call it off.
        await install(release);
      }
    }
  }

  // Erevos from a phone nearby with no internet (lib/give-app.ts): its QR code names the package's
  // SHA-256, and Erevos installs it only when it is Erevos signed as this one is, and newer.
  async function fromNearby() {
    setNote('');
    let text: string | null;
    try {
      text = await readQrPhoto('camera');
    } catch (error) {
      setNote(plainError(error));
      return;
    }
    if (text === null) return;
    const link = readNearbyLink(text);
    if (!link) {
      setNote(t('That is not the code of a phone giving Erevos.'));
      return;
    }
    const controller = new AbortController();
    abort.current = controller;
    setProgress({ received: 0, total: 0 });
    try {
      const { version, by } = await takeFromNearby(link, (received, total) => setProgress({ received, total }), controller.signal);
      setNote(`${t('Erevos {version} came whole and is signed as this one is.', { version })} ${howItGoes(by)}`);
    } catch (error) {
      if (!controller.signal.aborted) setNote(plainError(error));
    } finally {
      abort.current = null;
      setProgress(null);
    }
  }

  // With Updates' own Tor switch on: the web app's server, only through Tor, for the release the
  // release computer signed (lib/release-notice.ts latestTold). Nothing downloads through Tor.
  async function checkThroughTor() {
    setChecking(true);
    let told: Told | null;
    try {
      told = channel ? await latestToldIn(torGet, channel) : null;
    } catch (error) {
      setNote(t("The web app's server could not be reached through Tor ({error}). Tor may still be starting: try again in a while.", { error: plainError(error) }));
      return;
    } finally {
      setChecking(false);
    }
    if (!told) {
      setNote(t("The web app's server told of no release signed by the release computer. Try again later."));
      return;
    }
    if (!CURRENT_BUILD) {
      setNote(t('This Erevos was built on a computer, so it does not update itself. The newest release is {version}: User guide → Updates says how to switch to it.', { version: told.name }));
      return;
    }
    if (told.build <= CURRENT_BUILD) {
      setNote(t('Erevos is up to date ({version}).', { version: VERSION }));
      return;
    }
    setNote(tFor(releaseEdition(channel), 'Erevos {version} is out. Through Tor it does not download here, as its package is larger than Erevos’s Tor takes: turn Through Tor off for a moment to install it, or download it from the releases page in Tor Browser.', { version: told.name }));
  }

  async function check() {
    setNote('');
    if (torOn) return checkThroughTor();
    // A check outside Tor would show GitHub this device's internet address while the owner asked
    // for it to be hidden.
    const data = await loadCurrentSpaceData().catch(() => null);
    if (data?.tor === 'all') {
      setNote(
        t('Everything in this space goes through Tor, and this check would go to GitHub without it, showing your internet address. Choose Messages under Tor for a moment to check, or open the releases page in Tor Browser.'),
      );
      return;
    }
    setChecking(true);
    let release: Release | ChannelRelease | null;
    try {
      // On Android, the channel chosen; on a computer and Sailfish OS, Erevos's own releases.
      release = channel ? await fetchChannelRelease(channel) : await fetchLatestRelease(latestFrom);
    } catch {
      setNote(t('GitHub could not be reached. Check the internet connection and try again.'));
      return;
    } finally {
      setChecking(false);
    }
    if (!release) {
      setNote(
        channel?.edition === 'plus' && INSTALLED_EDITION !== 'plus'
          ? t('Erevos+ is not out yet, so this phone stays on Erevos for now. Check again later.')
          : channel?.edition === 'lite' && INSTALLED_EDITION !== 'lite'
            ? t('Erevos Lite is not out yet, so this phone stays as it is for now. Check again later.')
            : t('No release was found yet.'),
      );
      return;
    }
    // Another edition's app (lib/update-channel.ts packageOf): a move, not an update.
    const target = channel?.edition ?? INSTALLED_EDITION;
    const moveTo = CAN_MOVE && packageOf(target, release.version, release.package) !== (ownPackage() || PACKAGES[INSTALLED_EDITION]) ? target : null;
    if (!moveTo && !CURRENT_BUILD) {
      setNote(t('This Erevos was built on a computer, so it does not update itself. The newest release is {version}: User guide → Updates says how to switch to it.', { version: release.version }));
      return;
    }
    if (!moveTo && !isNewer(release, CURRENT_BUILD)) {
      setNote(t('Erevos is up to date ({version}).', { version: VERSION }));
      return;
    }
    const found = release;
    const installable = canInstall && found.apk !== null;
    // An APK installs only once the release computer signed it (lib/update-signature.ts).
    // The note says which of the three stopped it, so that a server out of reach is not taken for a
    // bad signature.
    if (installable) {
      setChecking(true);
      let signing: Awaited<ReturnType<typeof releaseSigning>>;
      try {
        signing = isChannelRelease(found) ? await releaseSigning(found) : await signingOf(await fetchStatement(), found);
      } catch (error) {
        setNote(
          tFor(releaseEdition(channel), "Erevos {version} is out, but the web app's server, which holds the release computer's signature of it, could not be reached ({error}), so it does not install. Check the internet connection and try again.", {
            version: found.version,
            error: plainError(error),
          }),
        );
        return;
      } finally {
        setChecking(false);
      }
      if (signing === 'not yet') {
        setNote(tFor(releaseEdition(channel), 'Erevos {version} is out, but the release computer has not signed it yet, so it does not install. Try again later.', { version: found.version }));
        return;
      }
      if (signing === 'refused') {
        setNote(
          tFor(releaseEdition(channel), "Erevos {version} is out, but the signature on the web app's server does not match it, or this Erevos could not check it, so it does not install. Try again later.", { version: found.version }),
        );
        return;
      }
    }
    if (moveTo) {
      const name = updateEditionName(moveTo);
      ask(
        t('Move to {edition}', { edition: name }),
        [
          t('{edition} {version} is an app of its own, beside this one.', { edition: name, version: found.version }),
          // The order of move(): the package first, then the copy, then Android's installer.
          installable && !editionInstalled(moveTo) ? t('It downloads first ({size}) and is checked against the release; if that fails, nothing changes.', { size: formatSize(found.apk!.size) }) : '',
          t('This Erevos then makes a copy of everything for it, encrypted, here on the phone: every space, with its contacts, messages and settings. Open {edition} within a day and it asks whether to bring them; nothing leaves the phone.', { edition: name }),
          installable && !editionInstalled(moveTo) ? t('Android then installs it.') : '',
          t("The phone's SMS and calls stay in the phone: make {edition} the SMS and phone app afterwards, if you use them. This Erevos stays until you uninstall it.", { edition: name }),
          t('From then on this Erevos receives and sends nothing, so that no message stays here that {edition} does not have, unless you call the move off.', { edition: name }),
        ]
          .filter(Boolean)
          .join('\n\n'),
        [
          { text: t('Not now'), style: 'cancel' },
          { text: t('Move'), onPress: () => void move(found, moveTo, installable) },
        ],
      );
      return;
    }
    const file = packageFile(SHELL, shellSystem());
    const stick = isPortable();
    ask(
      tFor(releaseEdition(channel), 'Erevos {version} is out', { version: found.version }),
      [
        found.date ? t('Released {date}.', { date: found.date }) : '',
        t('Updating keeps your contacts, chats and settings. A backup first (Settings → Data and devices → Backups → Make a backup) covers any surprise.'),
        installable
          ? t('It downloads ({size}), is checked against the release and installs over this one.', { size: formatSize(found.apk!.size) })
          : stick
            ? t('It downloads onto the stick, only once the release key has signed it, for Windows and Linux together; then Erevos opens again as the new version.')
            : file
            ? t('The download page opens: take {file}, see User guide → Updates.', { file })
            : t('The download page opens: take the file for this system, see User guide → Updates.'),
      ]
        .filter(Boolean)
        .join('\n\n'),
      [
        { text: t('Not now'), style: 'cancel' },
        { text: t('Backups'), onPress: () => router.push('/backup') },
        {
          text: installable ? t('Install') : stick ? t('Update the stick') : t('Open download page'),
          onPress: () => {
            if (installable) void install(found);
            else if (stick) void updateStick(found);
            else {
              const page = isChannelRelease(found) ? channelPage(found.channel) : RELEASES_PAGE;
              void Linking.openURL(page).catch(() => setNote(t('Open {url} in a browser.', { url: page })));
            }
          },
        },
      ],
    );
  }

  const share = progress && progress.total > 0 ? Math.min(1, progress.received / progress.total) : 0;
  return (
    <Page>
      <Text variant="title">{t('Updates')}</Text>
      <Card>
        <Text variant="caption" tone="muted">
          {t('Installed')}
        </Text>
        <Text variant="heading">{editionName()} {VERSION}</Text>
        <Button title={t("What's new")} kind="secondary" onPress={() => router.push('/whats-new')} />
      </Card>
      {supported ? (
        <Card>
          <Text tone="muted">
            {torOn
              ? t("Erevos asks for updates only when you tap the button. Through Tor it asks the web app's server, which holds the release computer's signature of each update, and not GitHub: the server does not see this device's internet address.")
              : t("Erevos asks GitHub for updates only when you tap the button: a regular check would tell GitHub that this device has Erevos. GitHub then sees this device's internet address, nothing else, and on Android so does the web app's server, which holds the release computer's signature of the update.")}
          </Text>
          {telling !== null ? (
            <>
              <Pressable
                onPress={() => {
                  tap();
                  void setNoticeOn(!telling).catch(() => undefined);
                }}
                accessibilityRole="switch"
                accessibilityState={{ checked: telling }} aria-checked={telling}
                style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}
              >
                <Text variant="bodyStrong" style={{ flex: 1 }}>
                  {t('Tell me when a new version is out')}
                </Text>
                <Toggle on={telling} />
              </Pressable>
              <Text variant="caption" tone="muted">
                {telling
                  ? torOn
                    ? t("Once a day Erevos asks LPHL's server through Tor whether a new version is out, and says so at the top of the chats and in a notice. It asks only while this space uses LPHL's server. The answer counts only when signed by the release computer.")
                    : t("Once a day Erevos asks LPHL's server whether a new version is out, and says so at the top of the chats and in a notice. It asks only while this space uses LPHL's server and does not send everything through Tor, so the server learns nothing it did not know. The answer counts only when signed by the release computer.")
                  : t('Erevos does not ask whether a new version is out: only Check for updates tells you.')}
              </Text>
            </>
          ) : null}
          {torOn !== null ? (
            <TorSwitch
              on={torOn}
              onChange={(on) => {
                setTorOn(on);
                void setUpdatesTor(on).catch(() => setTorOn(!on));
              }}
              said={
                torOn
                  ? t('Through Tor: the servers do not see this phone’s internet address. It is slower, and waits while Tor starts. A new version is told, but it does not download through Tor: to install it, turn this off for a moment.')
                  : throughTor()
                    ? t('Off, nothing here goes while this space sends everything through Tor.')
                    : t('Straight: GitHub and the web app’s server see this phone’s internet address.')
              }
            />
          ) : null}
          {channel ? (
            <View style={{ gap: space.xs }}>
              <Text variant="bodyStrong">{t('Next update')}</Text>
              <Row wrap>
                <Chip label="Erevos Lite" selected={channel.edition === 'lite'} onPress={() => choose({ edition: 'lite' })} />
                <Chip label="Erevos" selected={channel.edition === 'erevos'} onPress={() => choose({ edition: 'erevos' })} />
                <Chip label="Erevos+" selected={channel.edition === 'plus'} disabled={!PLUS_FITS && channel.edition !== 'plus'} onPress={() => choose({ edition: 'plus' })} />
              </Row>
              <Text variant="caption" tone="muted">
                {channel.edition === INSTALLED_EDITION
                  ? channel.edition === 'plus'
                    ? t('Erevos+ updates as Erevos+: with Telegram, Messenger, Signal, Session, Matrix, XMPP and Nostr. Choose Erevos or Erevos Lite to move to it.')
                    : channel.edition === 'lite'
                      ? t("Erevos Lite updates as Erevos Lite: Erevos's own chats and calls, nothing else. Choose Erevos or Erevos+ to move to it.")
                      : t('Erevos updates as Erevos: its own chats, the Phone, SMS and the Collection. Choose Erevos+ to move to it, with Telegram, Messenger, Signal, Session, Matrix, XMPP and Nostr too, or Erevos Lite, with only the chats.')
                  : t('{edition} is an app of its own: Check for updates finds it, this Erevos hands it everything here on the phone, and Android installs it beside this one. Once opened, it brings your chats.', { edition: updateEditionName(channel.edition) })}
              </Text>
              {PLUS_FITS ? null : (
                <Text variant="caption" tone="muted">
                  {t('Erevos+ needs Android 8.0 or newer, so this phone stays on Erevos.')}
                </Text>
              )}
              <Pressable
                onPress={() => choose({ beta: !channel.beta })}
                accessibilityRole="switch"
                accessibilityState={{ checked: channel.beta }} aria-checked={channel.beta}
                style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}
              >
                <Text variant="bodyStrong" style={{ flex: 1 }}>
                  {t('Beta versions')}
                </Text>
                <Toggle on={channel.beta} />
              </Pressable>
              <Text variant="caption" tone="muted">
                {channel.beta
                  ? t('Betas are offered too: they come out first, for trying, and may have problems. Turn this off to leave: the next regular version with a build number above this one installs over the beta and keeps everything.')
                  : t('Only regular versions are offered. Turn this on to join the betas: they come out first, for trying, and may have problems.')}
              </Text>
            </View>
          ) : null}
          {moving !== null ? (
            <View style={{ gap: space.sm }}>
              <Text variant="bodyStrong">{t('Making everything ready for the move… {percent}%', { percent: moving })}</Text>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' }}>
                <View style={{ width: `${moving}%`, height: 8, backgroundColor: colors.primary }} />
              </View>
            </View>
          ) : progress ? (
            <View style={{ gap: space.sm }}>
              <Text variant="bodyStrong">{progress.unpacking ? t('Unpacking onto the stick…') : t('Downloading…')}</Text>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' }}>
                <View style={{ width: `${Math.round(share * 100)}%`, height: 8, backgroundColor: colors.primary }} />
              </View>
              <Text variant="caption" tone="muted">
                {formatSize(progress.received)} / {formatSize(progress.total)}
              </Text>
              <Button title={t('Cancel')} kind="secondary" onPress={() => abort.current?.abort()} />
            </View>
          ) : (
            <>
              <Button title={t('Check for updates')} onPress={() => void check()} loading={checking} />
              {CAN_TAKE ? <Button title={t('From a phone nearby')} kind="secondary" onPress={() => void fromNearby()} /> : null}
            </>
          )}
          {note ? <Text tone="muted">{note}</Text> : null}
        </Card>
      ) : FDROID ? (
        <Card>
          <Text tone="muted">{t('This Erevos comes from F-Droid, which updates it: a new version shows in F-Droid, under Updates.')}</Text>
        </Card>
      ) : (
        <Card>
          <Text tone="muted">{t('This web app updates itself: a new signed version is taken the next time Erevos opens.')}</Text>
        </Card>
      )}
      {CAN_GIVE ? <Button title={t('Give Erevos to a phone nearby')} kind="secondary" onPress={() => router.push('/give-app')} /> : null}
      <Button title={t('How updating works')} kind="secondary" onPress={() => router.push({ pathname: '/guide/[id]', params: { id: 'updates' } })} />
    </Page>
  );
}

/** What comes next, once Android asks (lib/install-way.ts). */
function howItGoes(by: AskedBy): string {
  return by === 'session'
    ? t('Android asks whether to install it: say yes. Erevos closes, and a notice says when the new version is in. Open Erevos again then, with everything kept. With the calculator in place of Erevos, or its notifications off, no notice comes: open it a little later.')
    : t('Android shows its installer: tap Install. Erevos closes and opens as the new version, with everything kept.');
}

/** The edition whose release a channel brings (lib/update-channel.ts): Erevos+ says the plain Erevos's
 *  name for a release of it (tFor). */
function releaseEdition(channel: Channel | null): Edition {
  return channel?.edition ?? EDITION;
}
