// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, Share, useWindowDimensions, View } from 'react-native';

import { QrCode } from '../components/QrCode';
import { useOwnerCheck } from '../components/owner-check';
import { QuickFromComputer, QuickToPhone } from '../components/quick-link';
import { ScreenState } from '../components/screen-state';
import { DeviceStatusChip, ToldLines } from '../components/device-status';
import { BackIcon, ChevronIcon, LockIcon, SearchIcon } from '../components/icons';
import { CodeBoxes, DeviceCard, LinkStep, MoreRow, ShareRow } from '../components/my-devices';
import { RelaySignIn } from '../components/relay-signin';
import { Button, Card, Chip, Field, Input, Page, Row, SectionTitle, Text, TextButton } from '../components/ui';
import { ask } from '../lib/alert';
import { GroupsHeldError, onLinked, placeLinks, spaceLinks, type AccountsHere, type AgainInfo, type AskedHere, type DeviceInfo, type HistoryChoice, type Links } from '../lib/devices';
import { clockOf, moodOf, overallOf, SHARE_NAMES, sharesOf, type ShareKind, type ShareState } from '../lib/device-state';
import { EDITION } from '../lib/edition';
import { tap } from '../lib/haptics';
import { lostDeviceTold, lostPhoneTold, type GoneDevice } from '../lib/lost-device';
import { useModules } from '../lib/modules';
import { canTouch, touchText } from '../lib/nfc-touch';
import { SmsLink } from '../lib/sms-link';
import { smsDevicesChanged } from '../lib/sms-share';
import { enterHiddenScreen, useOpenHiddenPlace } from '../lib/hidden-contacts';
import { mark, t } from '../lib/i18n';
import { checkLinkCode, linkCodeLink } from '../lib/link-code';
import { canQuickLink } from '../lib/link-nostr';
import { checkQuick, parseQuick, type QuickCode } from '../lib/link-quick';
import { matrixWaiting } from '../lib/linked-accounts';
import { canShowOnPc } from '../lib/pc-session';
import { placeChanged } from '../lib/receiver';
import { createQueue, toHex } from '../lib/relay';
import { relayFor } from '../lib/space-chats';
import { ownToken } from '../lib/relay-signin';
import { SHELL } from '../lib/shell';
import { setSettingsShared, settingsShared } from '../lib/sync/settings';
import { START_RELAY } from '../lib/welcome';
import { loadCollection, setCollectionOption } from '../lock/collection-data';
import { currentSpace } from '../lock/keys';
import { loadCurrentSpaceData, loadHiddenData, updateCurrentSpaceData, updateHiddenData } from '../lock/space-data';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { BottomBar, useBarRoom } from '../components/bottom-bar';
import { TouchFlow } from '../components/touch-phones';
import { plainError } from '../lib/error-text';

// Settings → Data and devices → Linked devices (lib/devices.ts, docs/linked-devices.md). On a computer or in a browser:
// Link to my phone shows a code for the phone to read, then the code both show, to compare. On the
// phone: the code read (the camera opens erevos://link?... here, see app/link.tsx) or pasted, the
// code to compare, what of the history goes, and Link; then the devices linked, each with Unlink.
// Nothing goes anywhere until Link is tapped on the phone, and the chats only once They match is
// tapped on the computer. On a computer or in a browser Link to my phone comes first, with LPHL's
// relay filled in and its sign-in under the token, so a token never has to be copied over. The
// space's Matrix, XMPP and Nostr accounts go with every link, follow as they change, or go again
// with Send the accounts (lib/linked-accounts.ts); the linked device says which it has from the phone, and asks
// for the Matrix sign-in when the homeserver gave no token for it.
//
// On a phone a backup was put back on, From the backup lists the devices of the phone it was made
// on: Ask to link again asks one, which shows the ask, and links to this phone once Link again is
// tapped there, keeping its chats (lib/link-again.ts). Nothing is asked until it is tapped here, and
// nothing links until it is tapped there too.
//
// Opened from hidden chats (`hidden=1`, or a code the camera opened while they are open beneath,
// app/link.tsx) it is theirs: the place's own links (lib/devices.ts, placeLinks), its own accounts,
// and nothing once they close (lib/hidden-contacts.ts). The phone answers on the place's own relay
// queue, made in the hidden chats under For advanced users, which keep it themselves (app/chat.tsx),
// so this screen makes none for them.

const errorText = (error: unknown) => plainError(error);
const DAY = 24 * 3600 * 1000;
type Period = 'all' | 'month' | 'week' | 'none';
/** How long a phone may go unheard before a linked device says it seems to be off (#135): more than
 *  the device's beat (lib/devices.ts BEAT_EVERY, 30 min), which the phone answers. */
const PHONE_QUIET = 45 * 60_000;

const PERIODS: { period: Period; label: string }[] = [
  { period: 'all', label: mark('All of it') },
  { period: 'month', label: mark('The last month') },
  { period: 'week', label: mark('The last week') },
  { period: 'none', label: mark('None') },
];

function sinceOf(period: Period): number | null {
  if (period === 'none') return null;
  if (period === 'all') return 0;
  return Date.now() - (period === 'month' ? 30 : 7) * DAY;
}

// What a device is called unless it is given a name.
function ownName(): string {
  if (SHELL === 'electron') return t('Computer');
  if (Platform.OS === 'web') return t('Web browser');
  return t('Phone');
}

// A computer or a browser, where Link to my phone is what is usually wanted.
const ON_COMPUTER = SHELL === 'electron' || Platform.OS === 'web';

function whenText(ms: number): string {
  return new Date(ms).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function Devices() {
  const params = useLocalSearchParams<{ hidden?: string }>();
  return <LinkedDevices hidden={params.hidden === '1'} />;
}

/** Linked devices of the open space, or of the open hidden chats (`hidden`). */
export function LinkedDevices({ hidden }: { hidden: boolean }) {
  // The bar's room at the foot: taller in Clear view (Κ2).
  const barRoom = useBarRoom();
  const router = useRouter();
  const params = useLocalSearchParams<{ key?: string; id?: string; relay?: string; rk?: string; s?: string; name?: string; n?: string }>();
  const hiddenOpen = useOpenHiddenPlace();
  const place = hidden ? hiddenOpen : null;
  const [links, setLinks] = useState<Links | null>(null);
  // Not read (#144): why, and Try again; `tries` reads again.
  const [linksError, setLinksError] = useState<unknown>(null);
  const [tries, setTries] = useState(0);
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  // On a linked device: the messages brought over from the phone so far (#135).
  const [coming, setComing] = useState<ReturnType<Links['coming']>>(null);
  const [role, setRole] = useState<ReturnType<Links['role']>>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  // On a computer: its relay, when the space has none yet, and the code it shows.
  const [relayUrl, setRelayUrl] = useState('');
  const [relayToken, setRelayToken] = useState('');
  const [hasQueue, setHasQueue] = useState(false);
  const [name, setName] = useState(ownName);
  const [offer, setOffer] = useState<string | null>(null);
  // On the phone: the code read or pasted, what it asks, and what of the history goes.
  const [pasted, setPasted] = useState('');
  // A tablet or another Android phone, linked by touching (#216): on the phone, while it is held to it.
  const [touching, setTouching] = useState(false);
  const [asked, setAsked] = useState<{ name: string; code: string } | null>(null);
  // On the phone: a computer's short code read (lib/link-quick.ts); on a computer: the way before
  // it, with the relay typed, chosen or fallen back to.
  const [quick, setQuick] = useState<QuickCode | null>(null);
  const [another, setAnother] = useState(false);
  // From now on, unless its owner chooses more: what a link tapped by mistake hands over is then
  // nothing of what was written before (12-21 AI-assisted security review).
  const [period, setPeriod] = useState<Period>('none');
  const owner = useOwnerCheck();
  const [files, setFiles] = useState(true);
  // On the phone, as a computer links (#135): the Collection and the SMS go to the linked devices
  // too, chosen here, on unless the owner turns them off; the space's only, not a hidden place's.
  const modules = useModules();
  const [alsoCollection, setAlsoCollection] = useState(true);
  const [alsoSms, setAlsoSms] = useState(true);
  // Read when the link is said by the computer, after the codes matched, not as Link is tapped.
  const also = useRef({ collection: true, sms: true });
  also.current = { collection: alsoCollection, sms: alsoSms };
  // When Link was tapped with the full code: set once the computer shows as linked since then.
  const alsoWaits = useRef(0);
  const [again, setAgain] = useState<string | null>(null);
  // Whether this device has the same settings as the account's other devices (lib/sync/settings.ts).
  const [shared, setShared] = useState(settingsShared);
  const [copied, setCopied] = useState(false);
  // On a linked device: the accounts from the phone.
  const [here, setHere] = useState<AccountsHere | null>(null);
  // Where the groups are held (docs/sync.md, S6), and where they go while they move.
  const [holder, setHolder] = useState<ReturnType<Links['groupsHolder']>>({ on: null, to: undefined, can: [], problem: null });
  // On a phone a backup was put back on: the devices of the phone it was made on. On a linked device:
  // its phone, put back from a backup, asking it to link again.
  const [back, setBack] = useState<AgainInfo[]>([]);
  // A lost device (#137): the devices unlinked lately; on the phone, the steps of I lost a device
  // ('what' was lost, 'which' computer, then that one's 'device' id); on a computer, I lost my phone.
  const [gone, setGone] = useState<GoneDevice[]>([]);
  const [lost, setLost] = useState<{ step: 'what' | 'which' | 'phone' } | { step: 'device'; id: string } | null>(null);
  const [lostPhone, setLostPhone] = useState(false);
  const [asking, setAsking] = useState<AskedHere | null>(null);
  // My devices (his card 12-13): the device whose page is open, its Security and advanced page and
  // what is folded there, and Link a new device with, on the phone, the other way under it.
  const [open, setOpen] = useState<string | null>(null);
  const [advanced, setAdvanced] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [linkingView, setLinkingView] = useState(false);
  const [otherWay, setOtherWay] = useState(false);
  const windowWidth = useWindowDimensions().width;
  const colors = useColors();

  const refresh = (l: Links) => {
    setDevices(l.devices());
    // The computer of the full code said the codes matched: what goes too is set now.
    const waits = alsoWaits.current;
    if (waits && l.role() === 'primary' && l.devices().some((d) => d.linked && d.since >= waits)) {
      alsoWaits.current = 0;
      void alsoOn();
    }
    setComing(l.coming());
    setRole(l.role());
    setAnswer(l.answerCode());
    setCopied(l.copied());
    setHere(l.accountsHere());
    setHolder(l.groupsHolder());
    setBack(l.fromBackup());
    setGone(l.gone());
    setAsking(l.askedHere());
    // A code gone meanwhile, as when a phone's space read a place's: Link to my phone starts again.
    if (!l.offered()) setOffer(null);
  };

  useEffect(() => (hidden ? enterHiddenScreen() : undefined), [hidden]);

  useEffect(() => {
    let active = true;
    let stop: () => void = () => undefined;
    setLinks(null);
    setLinksError(null);
    if (hidden && !place) return;
    (place ? placeLinks(place.space, place.pocket, place.key) : spaceLinks())
      .then(async (l) => {
        if (!active) return;
        setLinks(l);
        refresh(l);
        stop = onLinked(() => active && refresh(l), place ? { space: place.space, pocket: place.pocket } : null);
        const data = place ? await loadHiddenData(place.space, place.pocket, place.key) : await loadCurrentSpaceData();
        if (!active) return;
        setRelayUrl(data.url || START_RELAY);
        setRelayToken(data.token);
        setHasQueue(!!data.ownQueue);
        const shown = await l.shownOffer().catch(() => null);
        if (active) setOffer(shown);
      })
      .catch((error) => {
        if (active) setLinksError(error ?? new Error(''));
      });
    return () => {
      active = false;
      stop();
    };
  }, [hidden, place, tries]);

  // A code the camera opened Erevos with: read at once, but nothing goes until Link is tapped.
  const opened = checkLinkCode(params.key, params.id, params.relay, params.rk ?? '', params.s, params.name ?? '');
  useEffect(() => {
    if (!links || !opened) return;
    void read(linkCodeLink(opened));
  }, [links, params.key]);

  // A computer's short code: the space's only, as hidden chats link with the full code.
  useEffect(() => {
    if (!links || params.key !== undefined) return;
    const short = checkQuick(params.n, params.s, params.name ?? '');
    if (!short) return;
    if (place) setNote(t('Inside hidden chats, link with the code Link to my phone shows inside the same hidden chats on the computer.'));
    else setQuick(short);
  }, [links, params.n]);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setNote('');
    try {
      await work();
    } catch (error) {
      setNote(errorText(error));
    } finally {
      setBusy(false);
      if (links) refresh(links);
    }
  }

  // ---- On a computer ----

  const showCode = () =>
    run(async () => {
      if (!links) return;
      const url = relayUrl.trim();
      // Hidden chats keep their relay and queue themselves, which the phone answers on: with none
      // yet, a queue of their own is made now (#135), on their server or else the space's, as a
      // chat moved into them gets one (app/chat.tsx), with nothing to type under For advanced users.
      if (place && !hasQueue) {
        const data = await loadHiddenData(place.space, place.pocket, place.key);
        const spaceData = data.url.trim() ? null : await loadCurrentSpaceData();
        const settings = spaceData
          ? { url: spaceData.url, token: spaceData.token, via: spaceData.via, viaToken: spaceData.viaToken }
          : { url: data.url, token: data.token, via: data.via, viaToken: data.viaToken };
        const target = relayFor(settings.url, settings.token, settings.via, settings.viaToken);
        if (!target) throw new Error(t('Type the server address in Server first.'));
        const ids = await createQueue(target);
        await updateHiddenData(place.space, place.pocket, place.key, { ...settings, ownQueue: { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) } });
        placeChanged();
        setHasQueue(true);
        setOffer(await links.makeOffer(name));
        return;
      }
      if (!/^wss?:\/\/[^\s/?#]+(\/[^\s]*)?$/i.test(url)) throw new Error(t('A server address starts with ws:// or wss://.'));
      // The phone answers on this space's queue, so there has to be one.
      if (!hasQueue) {
        const ids = await createQueue({ url, token: relayToken.trim() || undefined });
        await updateCurrentSpaceData({ url, token: relayToken.trim(), ownQueue: { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) } });
        // Read from at once: the phone answers on it.
        placeChanged();
        setHasQueue(true);
      }
      setOffer(await links.makeOffer(name));
    });

  // Signed in to the relay for a token of this device's own: kept at once with the relay, so the
  // token is not lost when the screen is left before Link to my phone.
  async function signedIn(token: string, who: string) {
    const url = relayUrl.trim();
    setRelayToken(token);
    try {
      await updateCurrentSpaceData({ url, token, ownToken: ownToken(url, token) });
      placeChanged();
      setNote(t('Signed in as {name}: this device has a token of its own there. Now tap Link to my phone.', { name: who }));
    } catch (error) {
      setNote(errorText(error));
    }
  }

  async function copy(text: string) {
    try {
      if (Platform.OS === 'web') {
        await navigator.clipboard.writeText(text);
        setNote(place ? t('Code copied. Paste it on the phone, in Linked devices of the same hidden chats.') : t('Code copied. Paste it on the phone in Settings → Data and devices → Linked devices.'));
        return;
      }
      await Share.share({ message: text });
    } catch (error) {
      setNote(errorText(error));
    }
  }

  const confirm = () =>
    run(async () => {
      if (!links || !answer) return;
      await links.confirm(answer);
      setOffer(null);
      setNote(t('Linked. The chats come from the phone, and with them the messages it chose to bring over.'));
    });

  // On a computer linking with the short code: the code to compare came from the phone itself.
  const quickConfirm = async (code: string) => {
    if (!links) return;
    await links.confirm(code);
    setOffer(null);
    setNote(t('Linked. The chats come from the phone, and with them the messages it chose to bring over.'));
    refresh(links);
  };

  // On a computer linking with the short code, checked by eye (#140): the codes differ.
  const quickDiffer = async () => {
    if (!links) return;
    await links.refuse();
    setOffer(null);
    setNote(t('Not linked. Someone else may have read the code. Make a new one, and link again.'));
  };

  // On a computer: back to the way before, with why, and the phone's relay when one came.
  const quickFallback = (why: string, relay?: string) => {
    setAnother(true);
    if (relay) setRelayUrl(relay);
    setNote(t('{why} Link this way instead: sign in to the server below, then tap Link to my phone.', { why }));
  };

  const differ = () =>
    run(async () => {
      if (!links) return;
      await links.refuse();
      setOffer(null);
      setNote(t('Not linked. Someone else may have read the code. Make a new one, and link again.'));
    });

  // ---- On the phone ----

  async function read(text: string) {
    // A computer's short code pasted, not read by the camera: the same way as when the camera opens it.
    const short = parseQuick(text);
    if (short) {
      setPasted('');
      if (place) setNote(t('Inside hidden chats, link with the code Link to my phone shows inside the same hidden chats on the computer.'));
      else setQuick(short);
      return;
    }
    await run(async () => {
      if (!links) return;
      setAsked(await links.prepare(text));
    });
  }

  // What was chosen to go too, set once linked: on or off, as the chips say. The setting is the
  // space's, for all its devices, so with one linked already the chips start as it is (below).
  // Not when a device is brought messages again, where the chips do not show.
  async function alsoOn() {
    if (place) return;
    const chosen = also.current;
    const { space: at, key } = currentSpace();
    if (modules.has('collection')) {
      const was = (await loadCollection({ holder: 'space', space: at, key }).catch(() => null))?.devices === true;
      if (was !== chosen.collection) await setCollectionOption({ holder: 'space', space: at, key }, 'devices', chosen.collection).catch(() => undefined);
    }
    if (modules.has('sms')) {
      const sms = await SmsLink.open(at, key).catch(() => null);
      if (sms && sms.devices !== chosen.sms) {
        await sms.setDevices(chosen.sms).catch(() => undefined);
        smsDevicesChanged();
      }
    }
  }

  // With a device linked already, the chips start as the space has it now; else both on.
  const anyLinked = devices.some((d) => d.linked);

  /** The Collection or SMS sent to the linked devices too, or no longer (#139 Δ8), as the setting for all of them. */
  async function goesToo(what: 'collection' | 'sms', on: boolean) {
    const { space: at, key } = currentSpace();
    try {
      if (what === 'collection') {
        await setCollectionOption({ holder: 'space', space: at, key }, 'devices', on);
        setAlsoCollection(on);
      } else {
        const sms = await SmsLink.open(at, key);
        await sms.setDevices(on);
        smsDevicesChanged();
        setAlsoSms(on);
      }
    } catch (error) {
      setNote(errorText(error));
    }
  }
  useEffect(() => {
    if (place || !anyLinked) return;
    let active = true;
    const { space: at, key } = currentSpace();
    void Promise.all([
      modules.has('collection') ? loadCollection({ holder: 'space', space: at, key }).then((c) => c.devices === true, () => true) : Promise.resolve(true),
      modules.has('sms') ? SmsLink.open(at, key).then((sms) => sms.devices, () => true) : Promise.resolve(true),
    ]).then(([collection, sms]) => {
      if (!active) return;
      setAlsoCollection(collection);
      setAlsoSms(sms);
    });
    return () => {
      active = false;
    };
  }, [place, anyLinked]);

  const link = () =>
    run(async () => {
      if (!links || !asked) return;
      if (!(await owner.passes())) return;
      alsoWaits.current = Date.now();
      await links.link({ since: sinceOf(period), files }, t('Phone'));
      setAsked(null);
      setPasted('');
      setNote(t('Now the computer shows a code too. If it is {code}, tap They match there.', { code: asked.code }));
    });

  function unlink(device: DeviceInfo) {
    const own = role === 'linked';
    ask(
      own ? t('Unlink this device') : t('Unlink {name}', { name: device.name }),
      own
        ? t("The account's chats leave this device, messages and all, and so do the accounts it brought over from the phone. The phone keeps them.")
        : t('Nothing more goes to it, and nothing it sends is taken. What it has stays on it, behind its own lock.'),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Unlink'),
          style: 'destructive',
          onPress: () =>
            void run(async () => {
              if (!links) return;
              let told: boolean;
              try {
                told = await links.unlink(device.id);
              } catch (error) {
                // The groups are held there (or here): unlinked all the same only once asked again.
                if (error instanceof GroupsHeldError) return unlinkHolding(device, error.message);
                throw error;
              }
              unlinked(told, own);
            }),
        },
      ],
    );
  }

  function unlinked(told: boolean, own: boolean) {
    setNote(told ? t('Unlinked.') : own ? t('Unlinked here. The phone was not told: unlink this device there too.') : t('Unlinked: it gets nothing more. The server did not answer, so the device was not told yet. Erevos tells it again by itself for two weeks.'));
  }

  // The groups are held on the device unlinked, or on this one: unlinked all the same, they show as
  // left on the phone (a lost device), and go with the account's chats here.
  function unlinkHolding(device: DeviceInfo, why: string) {
    const own = role === 'linked';
    ask(t('Unlink all the same?'), `${why} ${own ? t('Unlinked now, the groups go from this device, and the phone shows each as left.') : t('Unlinked now, this phone shows each of the groups as left, unless they are still on their way to it: those stay here. Do it if the device is lost.')}`, [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('Unlink'),
        style: 'destructive',
        onPress: () =>
          void run(async () => {
            if (!links) return;
            unlinked(await links.unlink(device.id, true), own);
          }),
      },
    ]);
  }

  // A lost computer or tablet (#137): unlinked at once, the groups held there all the same (it is lost).
  const unlinkLost = (device: DeviceInfo) =>
    run(async () => {
      if (!links) return;
      const told = await links.unlink(device.id, true);
      setLost(null);
      unlinked(told, false);
    });

  // On a phone a backup was put back on: a device of the phone it was made on, asked to link again, or let go of.
  const askAgain = (device: AgainInfo) =>
    run(async () => {
      if (!links) return;
      await links.askAgain(device.id);
      setNote(t('Asked. On {name}, tap Link again: it links to this phone and keeps its chats.', { name: device.name }));
    });

  function forgetAgain(device: AgainInfo) {
    ask(t('Let go of {name}', { name: device.name }), t('It is asked nothing from this phone. To link it later, link it as the first time.'), [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('Let go'),
        style: 'destructive',
        onPress: () =>
          void run(async () => {
            if (links) await links.forgetAgain(device.id);
          }),
      },
    ]);
  }

  // On a linked device: yes, or not now, to its phone asking it to link again.
  const linkAgain = () =>
    run(async () => {
      if (!links) return;
      await links.linkAgain();
      setNote(t('Said yes. Once the phone hears it, this device is linked to it again.'));
    });

  const notAgain = () =>
    run(async () => {
      if (links) await links.notAgain();
    });

  // What one device was brought is never the start of the next one's choice: from now on again
  // (`period`) once a link or «Bring over messages again» is over, done or cancelled, and as a new
  // link is read, which closes the other.
  useEffect(() => {
    if (!again) setPeriod('none');
  }, [again]);
  useEffect(() => {
    setAgain(null);
    setPeriod('none');
  }, [asked, quick]);

  const bringAgain = (id: string) =>
    run(async () => {
      if (!links) return;
      const choice: HistoryChoice = { since: sinceOf(period), files };
      await links.bringAgain(id, choice);
      setAgain(null);
      setNote(t('The messages go to it now. What it has already is not kept twice.'));
    });

  // On the phone: the space's Matrix, XMPP and Nostr accounts to a device linked already, or the hidden chats' own.
  function sendAccounts(device: DeviceInfo) {
    ask(
      t('Send the accounts to {name}', { name: device.name }),
      place
        ? t("These hidden chats' own Matrix, XMPP and Nostr accounts go to it, end-to-end encrypted, into the same hidden chats there, and it signs in to each as a new device. Once unlinked, it signs out of them.")
        : t("This space's Matrix, XMPP and Nostr accounts go to it, end-to-end encrypted, and it signs in to each as a new device. Once unlinked, it signs out of them."),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Send'),
          onPress: () =>
            void run(async () => {
              if (!links) return;
              const sent = await links.giveAccounts(device.id);
              const names = sent.map((n) => (n === 'matrix' ? 'Matrix' : n === 'xmpp' ? 'XMPP' : 'Nostr')).join(', ');
              const none = place
                ? t('Nothing went: these hidden chats have no Matrix, XMPP or Nostr account of their own, or too much waits for that device already.')
                : t('Nothing went: this space has no Matrix, XMPP or Nostr account, or too much waits for that device already.');
              setNote(sent.length > 0 ? t('Sent to {name}: {accounts}.', { name: device.name, accounts: names }) : none);
            }),
        },
      ],
    );
  }

  // Said wherever a code was read, as a link from anyone opens this screen with one read.
  const linkWarning = (
    <Text variant="caption" color={colors.danger}>
      {EDITION === 'plus' && !place ? `${t('This space’s Matrix, XMPP and Nostr accounts go to it too, always, and it signs in to them.')} ` : ''}
      {t('Linking gives the other device this space’s chats, and all that comes from now on. Link only a computer of your own, on which you opened Erevos yourself just now. Nobody needs this from you: not to join a group, not to help you.')}
    </Text>
  );

  const choosing = (
    <>
      <Field label={t('Messages to bring over')}>
        <Row wrap>
          {PERIODS.filter((p) => p.period !== 'none' || !again).map((p) => (
            <Chip key={p.period} label={t(p.label)} selected={period === p.period} onPress={() => setPeriod(p.period)} />
          ))}
        </Row>
      </Field>
      <Row wrap>
        <Chip label={t('Photos and files too')} selected={files} onPress={() => setFiles(!files)} />
        {!place && !again && modules.has('collection') ? <Chip label={t('The Collection too')} selected={alsoCollection} onPress={() => setAlsoCollection(!alsoCollection)} /> : null}
        {!place && !again && modules.has('sms') ? <Chip label={t('SMS too')} selected={alsoSms} onPress={() => setAlsoSms(!alsoSms)} /> : null}
      </Row>
      {!place && !again ? (
        <Text variant="caption" tone="muted">
          {t('Your PIN, fingerprint, the phone’s permissions and LoRa stay on each device. Signal, Telegram, Messenger and Session keep their own rules.')}
        </Text>
      ) : null}
    </>
  );

  // On the phone: a computer's code, read or pasted.
  const fromComputer = !asked ? (
    <Card>
      <Text variant="heading">{t('Link a computer to this phone')}</Text>
      <Text tone="muted">
        {place
          ? t('On the computer, open the same hidden chats with their PIN, then Linked devices → Link to my phone in them. Then scan its code with this phone\'s camera while these hidden chats are open, or copy it there and paste it here.')
          : t('On the computer, open Settings → Data and devices → Linked devices → Link to my phone. Then scan its code with this phone\'s camera, or copy it there and paste it here.')}
      </Text>
      <Field label={t('Code from the computer')}>
        <Input value={pasted} onChangeText={setPasted} placeholder="erevos://link?…" autoCapitalize="none" autoCorrect={false} />
      </Field>
      <Button title={t('Next')} kind="secondary" disabled={busy || !pasted.trim()} onPress={() => void read(pasted)} />
    </Card>
  ) : null;

  // On a computer: a relay queue of its own if it has none, then the code for the phone.
  const quickHere = ON_COMPUTER && !place && !another && links !== null && canQuickLink();
  const toPhone = role === null && !asked ? (
    <Card>
      <Text variant="heading">{t('Link to my phone')}</Text>
      {quickHere && links ? (
        <>
          <QuickToPhone links={links} name={name} answer={answer} confirm={quickConfirm} differ={quickDiffer} fallback={quickFallback} onNote={setNote} />
          <TextButton title={t('Link another way')} onPress={() => setAnother(true)} />
        </>
      ) : answer ? (
        <>
          <Text tone="muted">{t('The phone read the code. Does it show this one too?')}</Text>
          <Text variant="mono" selectable style={{ fontSize: 20 }}>
            {answer}
          </Text>
          <Button title={t('They match')} disabled={busy} onPress={() => void confirm()} />
          <Button title={t('They differ')} kind="secondary" disabled={busy} onPress={() => void differ()} />
        </>
      ) : offer ? (
        <>
          <Text tone="muted">
            {place
              ? t('On the phone that holds the account, open the same hidden chats with their PIN, then scan this code with the camera, or paste it in Linked devices in them. These hidden chats must have no chats of their own.')
              : t('On the phone that holds the account, scan this code with the camera, or paste it in Settings → Data and devices → Linked devices. This space must have no chats of its own.')}
          </Text>
          {canTouch() ? (
            // #216: an Android tablet gives its code by touching the phone too; the numbers are compared as ever.
            <TouchFlow
              text={touchText('d', offer)}
              want={['p']}
              onDone={() => setNote(t('The phone took the code. Compare the numbers on both.'))}
              other={t('On the phone: My devices → Link a new device → Touch the phones.')}
              mine={() => t('The phone is here')}
              theirs={() => t('The phone is taking the code…')}
            />
          ) : null}
          <QrCode text={offer} size={240} />
          <Button title={Platform.OS === 'web' ? t('Copy the code') : t('Share the code')} kind="secondary" onPress={() => void copy(offer)} />
          <Text variant="caption" tone="faint">
            {t('Waiting for the phone. The code works for half an hour.')}
          </Text>
        </>
      ) : (
        <>
          <Text tone="muted">
            {place
              ? t('Use this when this device is the computer: these hidden chats become those of the same hidden chats on the phone that holds the account.')
              : t('Use this when this device is the computer: its chats become those of the phone that holds the account.')}
          </Text>
          {copied ? <Text>{t('These chats came from a linked device’s backup: you can read them here, but not write in them. To write, link this device to the phone again, in Linked devices.')}</Text> : null}
          {place && !hasQueue ? <Text variant="caption" tone="muted">{t('These hidden chats get a server queue of their own as you tap Link to my phone: nothing to set first.')}</Text> : null}
          {!hasQueue && !place ? (
            <>
              <Field label={t('Server address')}>
                <Input value={relayUrl} onChangeText={setRelayUrl} placeholder="wss://relay.example" autoCapitalize="none" autoCorrect={false} keyboardType="url" />
              </Field>
              <Field label={t('Token (optional)')}>
                <Input value={relayToken} onChangeText={setRelayToken} placeholder={t('Token, if the server needs one')} autoCapitalize="none" autoCorrect={false} secureTextEntry />
              </Field>
              <RelaySignIn url={relayUrl.trim()} token={relayToken} onToken={(token, who) => void signedIn(token, who)} onNote={setNote} />
              <Text variant="caption" tone="muted">
                {t('The phone answers on a queue of this device on a server: the one the phone uses, or any other. If the server asks for a token, sign in when it offers that, or type one.')}
              </Text>
            </>
          ) : null}
          <Field label={t('Name of this device')}>
            <Input value={name} onChangeText={setName} maxLength={40} />
          </Field>
          <Text variant="caption" tone="muted">
            {t('Tap Link to my phone, and a QR code for the phone shows here.')}
          </Text>
          <Button title={t('Link to my phone')} disabled={busy} onPress={() => void showCode()} />
        </>
      )}
    </Card>
  ) : null;

  async function turnShared() {
    tap();
    const next = !shared;
    setShared(next);
    await setSettingsShared(next);
    // On again: this device takes the account's settings as they are now.
    if (next && links) await links.takeSettings().catch(() => undefined);
  }

  // On the phone: which one device holds the groups' keys, this phone or a linked device.
  const linkedNow = devices.filter((d) => d.linked);
  const moveGroups = (to: string | null) =>
    run(async () => {
      tap();
      if (!links) return;
      await links.moveGroups(to);
      setNote(to === null ? t('The groups come back to this phone once the device that holds them hears it.') : t('The groups go to {name} once it hears it.', { name: linkedNow.find((d) => d.id === to)?.name ?? '' }));
    });
  // I lost a device (#137): what was lost; a computer or tablet, which, and what unlinking it does at
  // once and what it cannot; or this phone, and what to do from another device.
  const lostDevice = lost?.step === 'device' ? devices.find((d) => d.id === lost.id) : undefined;
  const lostCard = lost ? (
    <Card>
      <Text variant="heading">{lostDevice ? t('Unlink {name}', { name: lostDevice.name }) : t('I lost a device')}</Text>
      {lost.step === 'what' ? (
        <>
          <Text variant="bodyStrong">{t('What was lost?')}</Text>
          <Pressable accessibilityRole="button" onPress={() => setLost({ step: 'which' })} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1, gap: 2 })}>
            <Text variant="bodyStrong">{`${t('A computer or tablet')} ›`}</Text>
            <Text variant="caption" tone="muted">
              {t('You unlink it from here, now.')}
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => setLost({ step: 'phone' })} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1, gap: 2 })}>
            <Text variant="bodyStrong">{`${t('My phone')} ›`}</Text>
            <Text variant="caption" tone="muted">
              {t('What happens, and what you do from another device.')}
            </Text>
          </Pressable>
        </>
      ) : lost.step === 'which' ? (
        <>
          <Text variant="bodyStrong">{t('Which one?')}</Text>
          {devices.map((device) => (
            <Button key={device.id} title={device.name} kind="secondary" disabled={busy} onPress={() => setLost({ step: 'device', id: device.id })} />
          ))}
        </>
      ) : lost.step === 'phone' ? (
        <>
          <Text tone="muted">{t('This phone holds the account. If you lose it, open Linked devices on a linked computer and tap I lost my phone. Then:')}</Text>
          {lostPhoneTold().steps.map((step, i) => (
            <Text key={step}>{`${i + 1}. ${step}`}</Text>
          ))}
          <ToldLines bad={lostPhoneTold().no.slice(2)} />
        </>
      ) : lostDevice ? (
        <>
          <Text variant="bodyStrong">{t('Happens at once')}</Text>
          <ToldLines good={lostDeviceTold().now} />
          <Text variant="bodyStrong">{t('Does not happen')}</Text>
          <ToldLines bad={holder.on === lostDevice.id ? [...lostDeviceTold().not, t('Unlinked now, this phone shows each of the groups as left, unless they are still on their way to it: those stay here. Do it if the device is lost.')] : lostDeviceTold().not} />
          <Button title={t('Unlink now')} kind="danger" disabled={busy} onPress={() => void unlinkLost(lostDevice)} />
        </>
      ) : null}
      <TextButton title={t('Cancel')} onPress={() => setLost(null)} />
    </Card>
  ) : null;

  const holding =
    role === 'primary' && linkedNow.length > 0 ? (
      <Card>
        <Text variant="heading">{t('Groups stay on')}</Text>
        <Row wrap>
          <Chip label={t('This phone')} selected={holder.on === null} onPress={() => void moveGroups(null)} />
          {linkedNow.map((d) => (
            <Chip key={d.id} label={d.name} selected={holder.on === d.id} disabled={!holder.can.includes(d.id) && holder.on !== d.id} onPress={() => void moveGroups(d.id)} />
          ))}
        </Row>
        {holder.to !== undefined ? <Text tone="muted">{t('Moving: both devices have to be on.')}</Text> : null}
        {holder.problem ? <Text>{holder.problem}</Text> : null}
        {linkedNow.some((d) => !holder.can.includes(d.id)) ? <Text variant="caption" tone="muted">{t('A device whose Erevos is older cannot hold them: update it there first.')}</Text> : null}
        <Text variant="caption" tone="muted">
          {t('The keys of the groups are on one device at a time, never copied. There, groups work with the phone off; the other devices write in them through it, so it has to be on. Moving them needs both on, and the server. Public groups stay on the phone.')}
        </Text>
      </Card>
    ) : null;

  // A code read or pasted, or the camera's: Link a new device stands open on it.
  const linkingNow = linkingView || !!asked || !!quick;

  // On the phone, as My devices opens (12-13): each linked device is asked whether it has all;
  // one that is open answers at once, and its card then says «The same».
  useEffect(() => {
    if (links && role === 'primary') void links.askSame().catch(() => undefined);
  }, [links, role]);

  if (hidden && !place) {
    return (
      <Page>
        <Text tone="muted">{t('The hidden chats are closed.')}</Text>
      </Page>
    );
  }

  const now = Date.now();
  const narrow = windowWidth < 400;
  const shareOpts = {
    settings: !place && shared,
    sms: !place && modules.has('sms') ? alsoSms : null,
    collection: !place && modules.has('collection') ? alsoCollection : null,
    accounts: EDITION === 'plus',
  };
  const lockedHere = (
    <Card>
      <Row>
        <LockIcon color={colors.textMuted} size={16} />
        <Text variant="caption" tone="muted" style={{ flex: 1 }}>
          {t('Only on each phone: the PIN, fingerprint, permissions, LoRa and the contacts you verified in person. Never copied.')}
        </Text>
      </Row>
    </Card>
  );

  if (role === 'linked') {
    const phone = devices[0];
    const waiting = matrixWaiting(here?.left);
    const notYet = [here?.left.matrix && !waiting ? 'Matrix' : '', here?.left.xmpp ? 'XMPP' : '', here?.left.nostr ? 'Nostr' : ''].filter(Boolean).join(', ');
    const fromPhone = here ? (
      <Card>
        <Text variant="heading">{t('Accounts from the phone')}</Text>
        {here.brought.matrix ? <Text tone="muted">{t('Matrix: {id}, signed in here as a new device.', { id: here.brought.matrix.userId })}</Text> : null}
        {waiting ? (
          <>
            <Text>
              {t('Matrix: sign in to {id} here once, with its password. Its keys come from the phone, so no Security Key or check by emoji is needed.', { id: waiting.userId })}
            </Text>
            <Button title={t('Sign in to Matrix')} kind="secondary" onPress={() => router.push({ pathname: '/matrix', params: { user: waiting.userId, ...(place ? { hidden: '1' } : {}) } })} />
          </>
        ) : null}
        {here.brought.xmpp ? <Text tone="muted">{t('XMPP: {id}, signed in here as a new device.', { id: here.brought.xmpp })}</Text> : null}
        {here.brought.nostr ? <Text tone="muted">{t('Nostr: the key of the Nostr chats is here too.')}</Text> : null}
        {here.left.xmpp || here.left.nostr || (here.left.matrix && !waiting) ? (
          <Text tone="muted">
            {place
              ? t('Not brought over yet: {accounts}. Tried again each time these hidden chats open.', { accounts: notYet })
              : t('Not brought over yet: {accounts}. Tried again each time this space opens.', { accounts: notYet })}
          </Text>
        ) : null}
        {here.problems.map((problem) => (
          <Text key={problem} variant="caption" tone="faint">
            {problem}
          </Text>
        ))}
        <Text variant="caption" tone="faint">
          {t('Once this device is unlinked, it signs out of the accounts it brought over.')}
        </Text>
      </Card>
    ) : null;
    // Not heard from for a while: what still works here, and what waits for it (#135).
    const quiet = !!phone && now - phone.heard > PHONE_QUIET;
    // What is the same here (12-13): the same as on the phone when it last asked, all it sent before having come.
    const sameHere = (kind: ShareKind): ShareState =>
      coming && !coming.done && kind === 'chats'
        ? { kind, tone: 'coming', words: t('Coming · {n} so far', { n: coming.n }) }
        : coming?.lost && kind === 'chats'
          ? { kind, tone: 'warn', words: t('Some older messages did not come') }
        : phone && phone.same > 0
          ? { kind, tone: 'ok', words: t('The same · {time}', { time: clockOf(phone.same) }) }
          : { kind, tone: 'waits', words: t('Waiting for the phone to confirm') };
    const accountsHere: ShareState | null =
      EDITION !== 'plus' || !here
        ? null
        : waiting || notYet
          ? { kind: 'accounts', tone: 'warn', words: waiting ? t('Matrix needs signing in here') : t('Not brought over yet: {accounts}', { accounts: notYet }) }
          : { kind: 'accounts', tone: 'ok', words: t('Matrix, XMPP and Nostr from the phone; Telegram, Signal, Messenger and Session sign in here') };
    return (
      <>
        <Page>
        <Text variant="title">{t('My devices')}</Text>
        <Text tone="muted">{t('Your chats, the same on phone and computer. The account stays on the phone {name}.', { name: phone?.name || t('Phone') })}</Text>
        {quiet && phone ? (
          <Card>
            <Text variant="heading">{t('{name} seems to be off', { name: phone.name || t('Phone') })}</Text>
            <Text tone="muted">
              {t('Last heard from {last}. Contacts on this version of Erevos still write to you here, and you to them. Contacts on older versions, public groups and linking a new device wait until it is on.', { last: whenText(phone.heard) })}
            </Text>
          </Card>
        ) : null}
        {coming ? (
          <Card>
            <Text variant="heading">{coming.done ? (coming.lost ? t('Some older messages did not come') : t('Your messages are here')) : t('Bringing over your messages…')}</Text>
            <Text tone="muted">
              {coming.done && coming.lost
                ? t('{n} messages came from the phone. Others were lost on the way, and are still on the phone. To bring them, open there {devices} → this device → {security} → {advanced} → {again}, and choose «{all}». What is here already is not kept twice.', { n: coming.n, devices: t('My devices'), security: t('Security and advanced'), advanced: t('Advanced options'), again: t('Bring over messages again'), all: t('All of it') })
                : coming.done
                ? t('{n} messages came from the phone. From now on everything comes here as it does there.', { n: coming.n })
                : t('{n} so far. You can use Erevos meanwhile: what is new comes at once, the older messages follow.', { n: coming.n })}
            </Text>
          </Card>
        ) : null}
        <SectionTitle title={t('What is the same on this device')} />
        <Card>
          <ShareRow share={sameHere('chats')} />
          <ShareRow share={sameHere('contacts')} />
          <ShareRow share={sameHere('files')} />
          {place ? null : <ShareRow share={shared ? sameHere('settings') : { kind: 'settings', tone: 'off', words: t('Not sent to this device') }} note={t('Language, look and Last seen.')} toggle={{ on: shared, onPress: () => void turnShared() }} />}
          {accountsHere ? (
            <ShareRow share={accountsHere}>
              {waiting ? <Button title={t('Sign in to Matrix')} kind="secondary" compact onPress={() => router.push({ pathname: '/matrix', params: { user: waiting.userId, ...(place ? { hidden: '1' } : {}) } })} /> : null}
            </ShareRow>
          ) : null}
        </Card>
        <SectionTitle title={t('The phone')} />
        <Card>
          <DeviceCard
            phone
            name={phone?.name || t('Phone')}
            line={phone ? t('Holds the account · last heard {last}', { last: whenText(phone.heard) }) : t('Holds the account')}
            mood={quiet ? 'closed' : 'holds'}
            badge={t('Main')}
            narrow={narrow}
          />
          <Text tone="muted">
            {place
              ? t(
                  'These hidden chats have the chats and groups of the same hidden chats on the phone that holds the account. What you write here goes through the phone, which has to be on and reach the server, with these hidden chats open or receiving while closed there. Calls ring here too. New groups and group calls stay on the phone for now.',
                )
              : t(
                  "This device has the chats and groups of the phone that holds the account. What you write here goes through the phone, which has to be on and reach the server. Calls ring here too. New groups, public groups and group calls stay on the phone for now.",
                )}
          </Text>
        </Card>
        {lockedHere}
        {asking ? (
          <Card>
            <Text variant="heading">{t('{name} asks to link again', { name: asking.name })}</Text>
            <Text tone="muted">
              {t('A backup of the phone was put back on {name}, which asked {when}. If you did that, link this device to it: it keeps its chats and gets what came since, and the phone before gets nothing more from it. If not, tap Not now: it stays linked as it is.', {
                name: asking.name,
                when: whenText(asking.made),
              })}
            </Text>
            {asking.said ? (
              <Text variant="caption" tone="faint">
                {t('Waiting for {name}: it has to be on.', { name: asking.name })}
              </Text>
            ) : (
              <Row wrap>
                <Button title={t('Link again')} disabled={busy} onPress={() => void linkAgain()} />
                <Button title={t('Not now')} kind="secondary" disabled={busy} onPress={() => void notAgain()} />
              </Row>
            )}
          </Card>
        ) : null}
        {holder.on === 'here' ? (
          <Card>
            <Text variant="heading">{t('The groups are held here')}</Text>
            <Text tone="muted">{t('Groups work on this device with the phone off, and you can make new ones here. The phone and the other devices write in them through this one, so it has to be on.')}</Text>
          </Card>
        ) : null}
        {fromPhone}
        <Card>
          {phone ? <MoreRow title={t('Unlink this device')} danger onPress={() => unlink(phone)} /> : null}
          {place ? null : <MoreRow title={t('I lost my phone')} onPress={() => setLostPhone(!lostPhone)} />}
        </Card>
        {lostPhone && !place ? (
          <Card>
            <Text variant="heading">{t('I lost my phone')}</Text>
            <ToldLines good={lostPhoneTold().yes} bad={lostPhoneTold().no} />
            <Text variant="bodyStrong">{t('What you do')}</Text>
            {lostPhoneTold().steps.map((step, i) => (
              <Text key={step}>{`${i + 1}. ${step}`}</Text>
            ))}
            <TextButton title={t('Close')} onPress={() => setLostPhone(false)} />
          </Card>
        ) : null}
        {note ? <Text tone="muted">{note}</Text> : null}
        {place ? null : <View style={{ height: barRoom }} />}
        </Page>
        {/* The bar at the foot (#139); not in hidden chats. */}
        {place ? null : <BottomBar current="devices" />}
      </>
    );
  }

  const page = (body: ReactNode) => (
    <>
      <Page>
        {body}
        {note ? <Text tone="muted">{note}</Text> : null}
        {place ? null : <View style={{ height: barRoom }} />}
      </Page>
      {/* The bar at the foot (#139); not in hidden chats. */}
      {place ? null : <BottomBar current="devices" />}
    </>
  );
  const backTo = (title: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} hitSlop={8} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', opacity: pressed ? 0.6 : 1 })}>
      <BackIcon color={colors.textMuted} size={18} />
      <Text variant="caption" tone="muted">
        {title}
      </Text>
    </Pressable>
  );

  // ---- Link a new device (Σ4): on the phone the steps, the code read, compared, and what goes; on a computer, Link to my phone ----
  if (linkingNow) {
    const codeRead = !!asked || !!quick;
    return page(
      <>
        {backTo(t('My devices'), () => {
          setLinkingView(false);
          setTouching(false);
          setAsked(null);
          setQuick(null);
        })}
        <Text variant="title">{t('Link a new device')}</Text>
        {ON_COMPUTER ? (
          <>
            {toPhone}
            {fromComputer}
          </>
        ) : (
          <>
            {/* #216: an Android tablet or another phone, by touch first; a computer keeps the QR code. */}
            {canTouch() && !codeRead ? (
              touching ? (
                <TouchFlow
                  text={touchText('p', '')}
                  want={['d']}
                  onDone={(touched) => {
                    setTouching(false);
                    void read(touched.what);
                  }}
                  other={t('On the tablet: Erevos → Link to my phone. Hold them together for 2-3 seconds.')}
                  mine={() => t('This phone has its code')}
                  theirs={() => t('The tablet is giving its code…')}
                  onQr={() => setTouching(false)}
                  qrLine={t('For a computer or a browser: scan the code it shows.')}
                />
              ) : (
                <Card>
                  <Text variant="heading">{t('Tablet or another phone: touch them')}</Text>
                  <Text tone="muted">{t('Hold them back to back. On the tablet open Erevos → Link to my phone. For a computer or a browser, the QR code stays.')}</Text>
                  <Button title={t('Touch the phones')} onPress={() => setTouching(true)} />
                </Card>
              )
            ) : null}
            <LinkStep n={1} done={codeRead} now={!codeRead}>
              <Text>{place ? t('On the computer, open the same hidden chats, then Link to my phone in them.') : t('On the computer, open Erevos and tap Link to my phone.')}</Text>
            </LinkStep>
            <LinkStep n={2} done={codeRead} now={!codeRead}>
              <Text>{t('Scan its code with this phone, or copy it there and paste it here.')}</Text>
              {fromComputer}
            </LinkStep>
            <LinkStep n={3} done={false} now={codeRead}>
              <Text>{t('Compare the numbers: link only if the computer shows the same.')}</Text>
              {quick && links && !asked ? (
                <QuickFromComputer
                  links={links}
                  code={quick}
                  history={() => ({ since: sinceOf(period), files })}
                  choosing={
                    <>
                      {linkWarning}
                      {choosing}
                      {owner.field}
                    </>
                  }
                  allow={owner.passes}
                  linked={alsoOn}
                  done={() => {
                    setQuick(null);
                    setLinkingView(false);
                    refresh(links);
                  }}
                  onNote={setNote}
                />
              ) : null}
              {asked ? (
                <Card>
                  <Text tone="muted">{t('Once you tap Link, {name} shows this code. Link only if it shows the same:', { name: asked.name || t('Computer') })}</Text>
                  <CodeBoxes code={asked.code} />
                  {linkWarning}
                  <SectionTitle title={t('What goes to the computer')} />
                  {choosing}
                  {owner.field}
                  <Button title={t('Link')} disabled={busy} onPress={() => void link()} />
                  <TextButton title={t('Cancel')} onPress={() => setAsked(null)} />
                </Card>
              ) : null}
            </LinkStep>
            {toPhone ? (
              <>
                <TextButton title={t('Link another way')} onPress={() => setOtherWay(!otherWay)} />
                {otherWay ? toPhone : null}
              </>
            ) : null}
          </>
        )}
      </>,
    );
  }

  // ---- One device (Σ2) and its security and advanced page (Σ5) ----
  const openDevice = open ? devices.find((d) => d.id === open) : undefined;
  if (openDevice && advanced) {
    const device = openDevice;
    return page(
      <>
        {backTo(device.name, () => {
          setAdvanced(false);
          setAgain(null);
        })}
        <Text variant="title">{t('Security and advanced')}</Text>
        {lockedHere}
        {holding}
        <Card>
          <Pressable onPress={() => setMoreOpen(!moreOpen)} accessibilityRole="button" accessibilityState={{ expanded: moreOpen }} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm }}>
            <Text variant="bodyStrong" style={{ flex: 1 }}>
              {t('Advanced options')}
            </Text>
            <ChevronIcon color={colors.textFaint} size={14} down={!moreOpen} />
          </Pressable>
          {moreOpen ? (
            <>
              {again === device.id ? (
                <>
                  {choosing}
                  <Button title={t('Bring over')} disabled={busy} onPress={() => void bringAgain(device.id)} />
                  <TextButton title={t('Cancel')} onPress={() => setAgain(null)} />
                </>
              ) : device.linked ? (
                <MoreRow
                  title={t('Bring over messages again')}
                  onPress={() => {
                    // None is no choice here.
                    if (period === 'none') setPeriod('all');
                    setAgain(device.id);
                  }}
                />
              ) : null}
              {device.linked && EDITION === 'plus' ? <MoreRow title={t('Send the accounts')} onPress={() => sendAccounts(device)} /> : null}
            </>
          ) : null}
        </Card>
        <Card>
          <MoreRow title={t('Unlink this device')} danger onPress={() => unlink(device)} />
        </Card>
      </>,
    );
  }
  if (openDevice) {
    const device = openDevice;
    const shares = sharesOf(device, shareOpts);
    const warn = shares.filter((s) => s.tone === 'warn');
    const mood = moodOf(device, now);
    const when = device.linked
      ? mood === 'open'
        ? t('Linked {when} · open now', { when: whenText(device.since) })
        : device.heard
          ? t('Linked {when} · last open {last}', { when: whenText(device.since), last: whenText(device.heard) })
          : t('Linked {when}.', { when: whenText(device.since) })
      : t('Waiting for They match to be tapped on it.');
    return page(
      <>
        {backTo(t('My devices'), () => setOpen(null))}
        <DeviceCard name={device.name} line={when} mood={mood} narrow={narrow} />
        {warn.length > 0 ? (
          <Card style={{ borderWidth: 1, borderColor: colors.warning }}>
            <Text variant="heading">{t('Not everything came')}</Text>
            <Text tone="muted">
              {/* «The same» only where it is (FABLE! φ2): said of the rest only when all the rest is. */}
              {shares.every((s) => s.tone === 'warn' || s.tone === 'ok' || s.tone === 'off' || s.tone === 'info') && shares.some((s) => s.tone === 'ok')
                ? t('{what}. Everything else is the same, and you can use it as usual.', { what: warn.map((s) => `${t(SHARE_NAMES[s.kind])}: ${s.words}`).join('; ') })
                : `${warn.map((s) => `${t(SHARE_NAMES[s.kind])}: ${s.words}`).join('; ')}.`}
            </Text>
          </Card>
        ) : null}
        <SectionTitle title={t('What is the same on this device')} />
        <Card>
          {shares.map((share) =>
            share.kind === 'sms' ? (
              <ShareRow key={share.kind} share={share} toggle={{ on: alsoSms, onPress: () => void goesToo('sms', !alsoSms) }} note={t('For all linked devices.')} />
            ) : share.kind === 'collection' ? (
              <ShareRow key={share.kind} share={share} toggle={{ on: alsoCollection, onPress: () => void goesToo('collection', !alsoCollection) }} note={t('For all linked devices.')} />
            ) : share.kind === 'settings' && !place ? (
              <ShareRow key={share.kind} share={share} toggle={{ on: shared, onPress: () => void turnShared() }} note={`${t('Language, look and Last seen.')} ${t('For all linked devices.')}`} />
            ) : (
              <ShareRow key={share.kind} share={share}>
                {share.tone === 'warn' ? <Button title={t('Try again')} compact disabled={busy} onPress={() => void run(async () => links?.askSame(device.id))} /> : null}
              </ShareRow>
            ),
          )}
        </Card>
        {device.linked && device.same === 0 && !device.history ? (
          <Text variant="caption" tone="faint">
            {t('It says what it has once it is open. An Erevos older than this one never says, so it shows only what went.')}
          </Text>
        ) : null}
        <Card>
          <MoreRow title={t('Security and advanced')} sign={<LockIcon color={colors.textMuted} size={16} />} onPress={() => setAdvanced(true)} />
          <MoreRow title={t('Unlink this device')} danger onPress={() => unlink(device)} />
        </Card>
      </>,
    );
  }

  // ---- My devices (Σ1) ----
  return page(
    <>
      <Text variant="title">{t('My devices')}</Text>
      {links ? null : <ScreenState state={linksError ? 'error' : 'loading'} what={t('Reading the linked devices…')} error={linksError} sensitive onRetry={() => setTries((n) => n + 1)} />}
      <Text tone="muted">
        {place
          ? t('These hidden chats on a computer or in a browser, linked on their own. Nothing of it shows in the space, nor goes to its linked devices.')
          : ON_COMPUTER
            ? t('Your chats, the same on phone and computer. The account stays on the phone.')
            : t('Your chats, the same on phone and computer. The account stays on this phone.')}
      </Text>
      <Button title={ON_COMPUTER ? t('Link to my phone') : t('Link a new device')} disabled={!links} onPress={() => setLinkingView(true)} />
      {!place && canShowOnPc && modules.has('erevos') ? (
        <Card>
          <MoreRow title={t('On a computer for a while')} onPress={() => router.push('/on-computer')} />
          <Text variant="caption" tone="muted">
            {t('Chats you pick show in its browser, and nothing stays there.')}
          </Text>
        </Card>
      ) : null}

      {place ? null : (
        <>
          <SectionTitle title={ON_COMPUTER ? t('This device') : t('This phone')} />
          <Card>
            <DeviceCard phone={!ON_COMPUTER} name={ON_COMPUTER ? name : t('This phone')} line={role === 'primary' ? t('Holds the account') : t('Not linked yet')} mood="holds" badge={role === 'primary' ? t('Main') : undefined} narrow={narrow} />
          </Card>
        </>
      )}

      {devices.length > 0 ? (
        <>
          <SectionTitle title={t('Linked')} />
          {devices.map((device) => {
            const shares = sharesOf(device, shareOpts);
            const mood = moodOf(device, now);
            const line = !device.linked
              ? t('Waiting for They match to be tapped on it.')
              : device.same > 0
                ? t('Same as here at {time}', { time: clockOf(device.same) })
                : mood === 'open'
                  ? t('Open now')
                  : device.heard
                    ? t('Closed since {when}', { when: whenText(device.heard) })
                    : t('Linked {when}.', { when: whenText(device.since) });
            return (
              <Card key={device.id}>
                <DeviceCard name={device.name} line={line} mood={mood} overall={overallOf(device, shares, now)} shares={device.linked ? shares : undefined} narrow={narrow} onPress={() => setOpen(device.id)} />
              </Card>
            );
          })}
        </>
      ) : null}

      {gone.map((device) => (
        <Card key={device.id}>
          <Text variant="heading" tone="muted">
            {device.name}
          </Text>
          <DeviceStatusChip status="unlinked" />
          <Text variant="caption" tone="muted">
            {t('Unlinked {when}. It gets nothing new.', { when: whenText(device.at) })}
          </Text>
        </Card>
      ))}

      {back.length > 0 ? (
        <>
          <SectionTitle title={t('From the backup')} />
          <Text tone="muted">
            {t('These devices were linked to the phone this backup was made on. Ask only those that are still yours: each shows the ask, and links to this phone once Link again is tapped on it. It keeps its chats, and gets what came since.')}
          </Text>
          {back.map((device) => (
            <Card key={device.id}>
              <Text variant="heading">{device.name}</Text>
              <Text tone="muted">
                {device.said
                  ? t('It said yes. Linking…')
                  : device.asked
                    ? t('Asked {when}. Waiting for Link again to be tapped on it.', { when: whenText(device.asked) })
                    : device.since
                      ? t('Linked there {when}.', { when: whenText(device.since) })
                      : t('Not asked yet.')}
              </Text>
              <Row wrap>
                <Button title={device.asked ? t('Ask again') : t('Ask to link again')} kind="secondary" compact disabled={busy} onPress={() => void askAgain(device)} />
                <Button title={t('Let go')} kind="danger" compact disabled={busy} onPress={() => forgetAgain(device)} />
              </Row>
            </Card>
          ))}
        </>
      ) : null}

      {devices.length > 0 && !lost ? (
        <Card>
          <MoreRow title={t('I lost a device')} sign={<SearchIcon color={colors.textMuted} size={16} />} onPress={() => setLost({ step: 'what' })} />
        </Card>
      ) : null}
      {lostCard}
      {place && devices.length > 0 ? (
        <Text variant="caption" tone="muted">
          {t('Hidden chats link on their own, from inside them, with their own PIN: they do not show here. The PIN, fingerprint, permissions and LoRa stay on each device.')}
        </Text>
      ) : null}
    </>,
  );
}
