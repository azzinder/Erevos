// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Card, Chip, Field, Input, Page, Row, SectionTitle, Text, Toggle } from '../components/ui';
import { confirm } from '../lib/alert';
import { canTor } from '../lib/core';
import { mark, t } from '../lib/i18n';
import { pickFile, TooLargeError } from '../lib/pick-file';
import { readQrPhoto } from '../lib/read-qr';
import { callRelay, onTorWay, torOff } from '../lib/relay';
import { OUR_ROAD } from '../lib/road-auto';
import { bytesSaid, checkedSpare, choosePart, hostFine, keepVpn, keptParts, loadVpn, NO_VPN, partOf, roadAutoSet, roadHeldBy, roadKeyFine, seenAddress, setRoadAuto, setVpn, stunPlace, usable, vpnAgain, vpnCan, vpnChoice, vpnLive, vpnName, withoutPart, zoneFine, type VpnLive, type VpnPart, type VpnSetting } from '../lib/vpn';
import { LINK_REFUSALS, readProxyLink, SS_METHODS, ssKeyFine } from '../lib/proxy-link';
import { CONF_ERRORS, confName, readConf } from '../lib/vpn-conf';
import { onVpnNow, vpnCallsCan, vpnNow, type VpnState } from '../lib/vpn-now';
import { loadCurrentSpaceData } from '../lock/space-data';
import { space } from '../theme/colors';
import { plainError } from '../lib/error-text';

// The VPN of the app (lib/vpn.ts, #218): what Erevos sends goes out through the person's own VPN
// provider (a WireGuard file, or a SOCKS5 or HTTPS proxy), and the rest of the phone goes on as it
// was. One setting for the whole app: every space goes the same way.

const LOOK_EVERY = 2000;
const CONF_MOST = 8192;
// How long the call server may take to say which address it sees.
const SEEN_WAIT = 8000;
// How long the DNS road may take to reach the space's server, as it is slow by its nature.
const ROAD_WAIT = 45_000;

const STATE_TITLES: Record<VpnState, string> = {
  off: mark('The VPN is off'),
  starting: mark('Connecting…'),
  up: mark('Connected'),
  down: mark('The VPN is down'),
};

// What goes through it once it is up: said only of what does.
const CARRIED = [mark('Messages'), mark('Photos and files'), mark('Maps'), mark('Backup'), mark('Updates')];

const soon = <T,>(work: Promise<T>, ms: number): Promise<T> =>
  Promise.race([work, new Promise<T>((_, no) => setTimeout(() => no(new Error('late')), ms))]);

// `unread`: its choice is not read yet, and it shows neither on nor off until it is: shown off meanwhile,
// it jumped to on for whoever has a VPN (#226).
function Switch({ title, text, on, disabled, unread, onPress }: { title: string; text: string; on: boolean; disabled?: boolean; unread?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="switch" accessibilityState={unread ? { disabled: true, busy: true } : { checked: on, disabled: !!disabled }} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.xs, opacity: disabled ? 0.5 : 1 }}>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{title}</Text>
        {text ? (
          <Text variant="caption" tone="muted">
            {text}
          </Text>
        ) : null}
      </View>
      <View style={unread ? { opacity: 0 } : undefined}>
        <Toggle on={on} />
      </View>
    </Pressable>
  );
}

// A Shadowsocks server's cipher and key, for the VPN's own proxy and for the backup one.
function ShadowsocksFields({ method, secret, label, onMethod, onSecret }: { method: string; secret: string; label: string; onMethod: (next: string) => void; onSecret: (next: string) => void }) {
  return (
    <>
      <Field label={t('Cipher')}>
        <Row wrap>
          {SS_METHODS.map((one) => (
            <Chip key={one} label={one.replace('2022-blake3-', '')} selected={method === one} onPress={() => onMethod(one)} />
          ))}
        </Row>
      </Field>
      <Field label={t('Key')}>
        <Input value={secret} onChangeText={onSecret} secureTextEntry autoCapitalize="none" autoCorrect={false} accessibilityLabel={label} />
      </Field>
      {secret && !ssKeyFine(method, secret) ? <Text variant="caption" tone="muted">{t('The key is not one of this cipher: the server gives it in base64.')}</Text> : null}
    </>
  );
}

// The name field as the kind of proxy changes: Shadowsocks keeps its cipher there, the 2022 one with
// AES-256 unless another is chosen, and no cipher stays behind as another proxy's name.
function nameFor(kind: 'socks5' | 'https' | 'ss', name: string): string {
  const cipher = (SS_METHODS as readonly string[]).includes(name);
  if (kind === 'ss') return cipher ? name : '2022-blake3-aes-256-gcm';
  return cipher ? '' : name;
}

export default function VpnScreen() {
  const can = vpnCan();
  const [setting, setSettingShown] = useState<VpnSetting | null>(null);
  // The setting as last kept: an answer that comes late is not written over a newer one.
  const latest = useRef<VpnSetting | null>(null);
  const setSetting = useCallback((next: VpnSetting) => {
    latest.current = next;
    setSettingShown(next);
  }, []);
  const [now, setNow] = useState(vpnNow);
  const [live, setLive] = useState<VpnLive | null>(null);
  // What is said of the last thing done: under the button that scanned when that was a scan, as the end of
  // the page is out of sight from there (#268), else at the end.
  const [told, setTold] = useState<{ text: string; by: 'scan' | 'spare' | 'end' }>({ text: '', by: 'end' });
  const setNote = useCallback((text: string, by: 'scan' | 'spare' | 'end' = 'end') => setTold({ text, by }), []);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<'wire' | 'proxy' | 'road'>(can === 'proxy' ? 'proxy' : 'wire');
  // The DNS road, as typed: kept only with Test and save.
  // Erevos's own Soar server, ready (lib/road-auto.ts): what is typed in its place is the person's.
  const [zone, setZone] = useState<string>(OUR_ROAD.zone);
  const [roadKey, setRoadKey] = useState<string>(OUR_ROAD.key);
  // The DNS road that opens by itself when nothing else gets out: on unless turned off (null until read).
  const [roadAuto, setRoadAutoShown] = useState<boolean | null>(null);
  const [roadUnasked, setRoadUnasked] = useState(false);
  useEffect(() => {
    void roadAutoSet().then(
      (set) => {
        setRoadAutoShown(set === 'on');
        setRoadUnasked(set === 'ask');
      },
      () => setRoadAutoShown(false),
    );
  }, []);
  const [kind, setKind] = useState<'socks5' | 'https' | 'ss'>('socks5');
  const [host, setHost] = useState('');
  const [port, setPort] = useState('');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [asking, setAsking] = useState(false);
  // The spare proxy, as typed: kept only with Save.
  const [spareKind, setSpareKind] = useState<'socks5' | 'https' | 'ss'>('socks5');
  const [spareHost, setSpareHost] = useState('');
  const [sparePort, setSparePort] = useState('');
  const [spareUser, setSpareUser] = useState('');
  const [sparePass, setSparePass] = useState('');
  const shown = useRef(true);

  useEffect(() => onVpnNow(() => setNow(vpnNow())), []);
  // A space that sends anything through Tor: its server sees neither address, so it is never asked for one.
  const [torSpace, setTorSpace] = useState(() => !torOff());
  useEffect(() => onTorWay(() => setTorSpace(!torOff())), []);
  useEffect(
    () => () => {
      shown.current = false;
    },
    [],
  );

  useEffect(() => {
    if (can === 'none') return;
    loadVpn()
      .then((kept) => {
        setSetting(kept);
        if (kept.spare) {
          setSpareKind(kept.spare.kind);
          setSpareHost(kept.spare.host);
          setSparePort(String(kept.spare.port));
          setSpareUser(kept.spare.user);
          setSparePass(kept.spare.pass);
        }
        if (kept.kind !== 'wire') setTab(partOf(kept.kind));
        // What is kept shows in its own fields, whichever of it is in use (#272).
        if (kept.zone) {
          setZone(kept.zone);
          setRoadKey(kept.key);
        }
        if (kept.proxy) {
          setKind(kept.proxy);
          setHost(kept.host);
          setPort(kept.port ? String(kept.port) : '');
          setUser(kept.user);
          setPass(kept.pass);
        }
      })
      .catch(() => setSetting(NO_VPN));
  }, [can, setSetting]);

  // While the road runs by itself, the person's own VPN does not: it shows as down if set, off if not.
  const personState: VpnState = now.road ? (setting?.on ? 'down' : 'off') : now.state;
  const on = personState !== 'off';
  useEffect(() => {
    if (!on || now.road) {
      setLive(null);
      return;
    }
    let stopped = false;
    const look = () =>
      vpnLive()
        .then((next) => !stopped && setLive(next))
        .catch(() => undefined);
    look();
    const timer = setInterval(look, LOOK_EVERY);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [on, now.road]);

  // Where the call server of this space answers which address it sees; null where it cannot be asked.
  const place = useCallback(async () => {
    if (can !== 'full' || !torOff()) return null;
    const data = await loadCurrentSpaceData();
    const url = data.url.trim();
    if (!url) return null;
    const relay = await soon(callRelay({ url, token: data.token.trim() || undefined }), SEEN_WAIT);
    return relay ? stunPlace(relay.urls) : null;
  }, [can]);

  const keep = useCallback(async (next: VpnSetting) => {
    await setVpn(next);
    if (shown.current) setSetting(next);
  }, [setSetting]);

  function said(error: unknown): string {
    const word = plainError(error);
    if (word in CONF_ERRORS) return t(CONF_ERRORS[word as keyof typeof CONF_ERRORS]);
    if (word === 'socks5-auth') return t('On a computer a SOCKS5 proxy with a name and password cannot be used. Choose HTTPS, or a SOCKS5 proxy that asks for none.');
    if (word === 'no-wireguard') return t('The desktop app has no WireGuard yet: use a proxy here.');
    if (word === 'bad-key') return t('The key is not one of this cipher: the server gives it in base64.');
    if (word === 'bad-method') return t('This Shadowsocks server uses an older cipher. Erevos takes the 2022 ones (2022-blake3-…).');
    if (word.startsWith('soar ')) {
      if (word === 'soar zone') return t('That is not a zone: it is a name such as t.example.org.');
      if (word === 'soar key') return t('That is not a Soar server key: it is 44 letters, as the server gives it.');
      return t('This build of Erevos has no DNS road yet.');
    }
    return word;
  }

  /** Asks the call server which address it sees through the VPN, and keeps the answer. */
  async function askSeen(of: VpnSetting): Promise<string | null> {
    setAsking(true);
    try {
      const where = await place();
      if (!where) return null;
      const seen = await soon(seenAddress(where, true), SEEN_WAIT);
      // Changed while it was asked: the answer was of what ran before, and is not kept.
      if (latest.current === of) await keepQuietly({ ...of, seen, seenAt: Date.now() });
      return seen;
    } catch {
      return null;
    } finally {
      if (shown.current) setAsking(false);
    }
  }

  // The answer kept without starting the VPN again.
  async function keepQuietly(next: VpnSetting) {
    await keepVpn(next);
    if (shown.current) setSetting(next);
  }

  async function turn(next: boolean) {
    if (!setting || busy) return;
    setNote('');
    if (next && !usable(setting)) {
      setNote(can === 'proxy' ? t('Add a proxy first, below.') : t('Add a WireGuard file or a proxy first, below.'));
      return;
    }
    setBusy(true);
    try {
      let own = setting.own;
      // Not for the DNS road: where it is needed nothing else gets out, and a try straight is only seen.
      if (next && can === 'full' && setting.kind !== 'soar') {
        // Asked once, straight, before the VPN is on: to tell later that the address seen is not this one.
        try {
          const where = await place();
          if (where) own = await soon(seenAddress(where, false), SEEN_WAIT);
        } catch {
          // Not known, then: nothing is claimed of it.
        }
      }
      const kept = { ...setting, on: next, own, seen: '', seenAt: 0 };
      await keep(kept);
      if (!next) setNote(t('The VPN is off: Erevos reaches its servers straight again.'));
    } catch (error) {
      setNote(said(error));
    } finally {
      if (shown.current) setBusy(false);
    }
  }

  async function turnNever() {
    if (!setting || busy || !usable(setting)) return;
    if (setting.never) {
      const ok = await confirm(
        t('Go without the VPN when it is down?'),
        t('Then, whenever the VPN is down, Erevos reaches its servers straight, and they see your internet address, with no warning each time.'),
        t('Turn off'),
      );
      if (!ok) return;
    }
    setBusy(true);
    try {
      await keep({ ...setting, never: !setting.never });
    } catch (error) {
      setNote(said(error));
    } finally {
      if (shown.current) setBusy(false);
    }
  }

  async function turnHome() {
    if (!setting || busy || !usable(setting)) return;
    setBusy(true);
    try {
      await keep({ ...setting, home: !setting.home });
    } catch (error) {
      setNote(said(error));
    } finally {
      if (shown.current) setBusy(false);
    }
  }

  async function takeConf(text: string, fileName: string, by: 'scan' | 'end' = 'end') {
    if (!setting) return;
    const read = readConf(text);
    if (typeof read === 'string') {
      setNote(t(CONF_ERRORS[read]), by);
      return;
    }
    if (text.length > CONF_MOST) {
      setNote(t('The file is too large to be a WireGuard file.'), by);
      return;
    }
    setBusy(true);
    try {
      await keep({ ...setting, kind: 'wire', conf: text, name: confName(fileName, read), seen: '', seenAt: 0 });
      setNote(
        read.everything
          ? t('Saved, encrypted, on this device only. Turn the VPN on above.')
          : t('Saved. This file sends only some networks through the VPN: the rest goes straight. For everything, ask your provider for a file with AllowedIPs 0.0.0.0/0.'),
        by,
      );
    } catch (error) {
      setNote(said(error), by);
    } finally {
      if (shown.current) setBusy(false);
    }
  }

  async function chooseFile() {
    setNote('');
    try {
      const picked = await pickFile(CONF_MOST);
      if (!picked) return;
      let text = '';
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(picked.bytes);
      } catch {
        setNote(t(CONF_ERRORS['no-interface']));
        return;
      }
      await takeConf(text, picked.name);
    } catch (error) {
      setNote(error instanceof TooLargeError ? t('The file is too large to be a WireGuard file.') : said(error));
    }
  }

  // A QR code (#247): a WireGuard file, or a proxy's link (socks5://, https://, ss://), which fills
  // the proxy's fields; nothing is saved or reached before Test and save.
  async function scan() {
    setNote('');
    try {
      const text = await readQrPhoto('camera');
      if (text === null) return;
      if (/^\s*\[Interface\]/i.test(text)) {
        setTab('wire');
        await takeConf(text, '', 'scan');
        return;
      }
      const got = readProxyLink(text);
      if (typeof got === 'string') {
        setNote(t(LINK_REFUSALS[got]), 'scan');
        return;
      }
      if (got.kind === 'ss' && can !== 'full') {
        setNote(t('A Shadowsocks server works only in the Android app.'), 'scan');
        return;
      }
      setTab('proxy');
      setKind(got.kind);
      setHost(got.host);
      setPort(String(got.port));
      setUser(got.kind === 'ss' ? got.method : got.user);
      setPass(got.kind === 'ss' ? got.password : got.pass);
      setNote(t('Filled in from the code. Check it, then Test and save.'), 'scan');
    } catch (error) {
      setNote(said(error), 'scan');
    }
  }

  const portNumber = /^\d{1,5}$/.test(port.trim()) ? Number(port.trim()) : 0;
  const proxyFine = hostFine(host.trim()) && portNumber > 0 && portNumber < 65536 && (kind !== 'ss' || ssKeyFine(user, pass));
  const chooseKind = (next: 'socks5' | 'https' | 'ss') => {
    setUser(nameFor(next, user));
    setKind(next);
  };

  /** The proxy typed, saved and turned on, then asked for; when it does not answer, what was there before is put back, running if it ran. */
  async function tryProxy() {
    if (!setting || busy || !proxyFine) return;
    setNote('');
    setBusy(true);
    const was = setting;
    const next: VpnSetting = { ...setting, on: true, kind, proxy: kind, host: host.trim(), port: portNumber, user, pass, seen: '', seenAt: 0 };
    try {
      let own = setting.own;
      if (can === 'full' && !setting.on) {
        try {
          const where = await place();
          if (where) own = await soon(seenAddress(where, false), SEEN_WAIT);
        } catch {
          // Not known, then.
        }
      }
      await keep({ ...next, own });
      const answered = await proxyAnswers({ ...next, own });
      if (answered === false) {
        // A test that failed takes nothing away: the VPN there was runs again, as it was.
        await keep(was);
        setNote(
          next.kind === 'ss'
            ? was.on
              ? t('The Shadowsocks server did not answer, or the key or cipher is not its own, or this phone’s clock is off. Nothing was changed: the VPN you had is on again.')
              : t('The Shadowsocks server did not answer, or the key or cipher is not its own, or this phone’s clock is off. Nothing was changed: the VPN is off.')
            : was.on
              ? t('The proxy did not answer, or refused the name and password. Nothing was changed: the VPN you had is on again.')
              : t('The proxy did not answer, or refused the name and password. Nothing was changed: the VPN is off.'),
        );
      } else if (typeof answered === 'string') {
        setNote(t('The proxy works, and the VPN is on: the call server sees {address}.', { address: answered }));
      } else {
        setNote(t('Saved, and the VPN is on.'));
      }
    } catch (error) {
      await keep(was).catch(() => undefined);
      setNote(said(error));
    } finally {
      if (shown.current) setBusy(false);
    }
  }

  const sparePortNumber = /^\d{1,5}$/.test(sparePort.trim()) ? Number(sparePort.trim()) : 0;
  // As it would be kept; null while it is not whole.
  const spareTyped = checkedSpare({ kind: spareKind, host: spareHost.trim(), port: sparePortNumber, user: spareUser, pass: sparePass });
  const chooseSpareKind = (next: 'socks5' | 'https' | 'ss') => {
    setSpareUser(nameFor(next, spareUser));
    setSpareKind(next);
  };

  /** A proxy's QR code, as the proxy of an Erevos server gives, fills in the backup proxy's fields (#270); nothing is kept before Save. */
  async function scanSpare() {
    setNote('');
    try {
      const text = await readQrPhoto('camera');
      if (text === null) return;
      if (/^\s*\[Interface\]/i.test(text)) {
        setNote(t('This code is a WireGuard file, not a proxy: scan it with the button beside the .conf file, above.'), 'spare');
        return;
      }
      const got = readProxyLink(text);
      if (typeof got === 'string') {
        setNote(t(LINK_REFUSALS[got]), 'spare');
        return;
      }
      setSpareKind(got.kind);
      setSpareHost(got.host);
      setSparePort(String(got.port));
      setSpareUser(got.kind === 'ss' ? got.method : got.user);
      setSparePass(got.kind === 'ss' ? got.password : got.pass);
      setNote(t('Filled in from the code. Check it, then Save the backup proxy.'), 'spare');
    } catch (error) {
      setNote(said(error), 'spare');
    }
  }

  /** The spare proxy kept beside the file, or taken away; a VPN that runs starts again with it. */
  async function keepSpare(spare: VpnSetting['spare']) {
    if (!setting || busy) return;
    setNote('');
    setBusy(true);
    try {
      const next = { ...setting, spare };
      // Beside a file that is not in use now: kept, and what runs goes on.
      if (setting.kind === 'wire') await keep(next);
      else await keepQuietly(next);
      if (!spare) {
        setSpareHost('');
        setSparePort('');
        setSpareUser(nameFor(spareKind, ''));
        setSparePass('');
      }
      setNote(spare ? t('Saved. The backup proxy is used only while WireGuard does not answer, and is not tried before then.') : t('The backup proxy was removed.'));
    } catch (error) {
      setNote(said(error));
    } finally {
      if (shown.current) setBusy(false);
    }
  }

  /** The address seen through the proxy; true where it answers but nobody can be asked; false when it does not. */
  async function proxyAnswers(of: VpnSetting): Promise<string | boolean> {
    if (can === 'full') {
      const where = await place().catch(() => null);
      if (!where) return true;
      try {
        const seen = await soon(seenAddress(where, true), SEEN_WAIT);
        await keepQuietly({ ...of, seen, seenAt: Date.now() });
        return seen;
      } catch {
        return false;
      }
    }
    // The desktop app: the space's own server, asked for nothing, through the proxy; never outside Tor where the space goes through it.
    if (!torOff()) return true;
    const data = await loadCurrentSpaceData().catch(() => null);
    const url = data?.url.trim().replace(/^ws/, 'http');
    if (!url) return true;
    try {
      await soon(fetch(url, { method: 'HEAD', mode: 'no-cors', cache: 'no-store' }), SEEN_WAIT);
      return true;
    } catch {
      return false;
    }
  }

  const roadFine = zoneFine(zone) && roadKeyFine(roadKey);

  /**
   * The DNS road typed, saved and turned on, then tried: the space's server asked for nothing
   * through it, as no call server can be asked over it (that needs UDP). When it does not get
   * there, what was there before is put back, running if it ran.
   */
  async function tryRoad() {
    if (!setting || busy || !roadFine) return;
    setNote('');
    setBusy(true);
    const was = setting;
    const name = zone.trim().toLowerCase().replace(/\.$/, '');
    const next: VpnSetting = { ...setting, on: true, kind: 'soar', zone: name, key: roadKey.trim(), seen: '', seenAt: 0 };
    try {
      await keep(next);
      // In a space that goes through Tor its server is never asked outside Tor, the road included.
      const data = torOff() ? await loadCurrentSpaceData().catch(() => null) : null;
      const url = data?.url.trim().replace(/^ws/, 'http');
      let reached = true;
      if (url) {
        try {
          await soon(fetch(url, { method: 'HEAD', cache: 'no-store' }), ROAD_WAIT);
        } catch {
          reached = false;
        }
      }
      if (!reached) {
        await keep(was);
        setNote(
          was.on
            ? t('The DNS road did not reach your server. Nothing was changed: the VPN you had is on again.')
            : t('The DNS road did not reach your server. Nothing was changed: the VPN is off.'),
        );
      } else {
        setNote(url ? t('The DNS road reached your server, and is on.') : t('Saved, and the VPN is on.'));
      }
    } catch (error) {
      await keep(was).catch(() => undefined);
      setNote(said(error));
    } finally {
      if (shown.current) setBusy(false);
    }
  }

  /** Uses another of what is kept (#272), as the VPN is now: on, it runs at once; off, it waits for the switch. */
  async function choose(part: VpnPart) {
    if (!setting || busy || part === partOf(setting.kind)) return;
    const next = choosePart(setting, part);
    if (!next) return;
    setNote('');
    setBusy(true);
    try {
      await keep(next);
      setTab(part);
    } catch (error) {
      // It could not start: what was there before is put back.
      await keep(setting).catch(() => undefined);
      setNote(said(error));
    } finally {
      if (shown.current) setBusy(false);
    }
  }

  /** Deletes what the open tab keeps; what is in use goes on when it is another. */
  async function remove(part: VpnPart) {
    if (!setting || busy) return;
    const inUse = part === partOf(setting.kind);
    const ok = await confirm(
      t('Remove this VPN?'),
      inUse
        ? t('Its file, or its address and password, are deleted from this device, and Erevos reaches its servers straight again.')
        : t('Its file, or its address and password, are deleted from this device. What Erevos uses now stays as it is.'),
      t('Remove'),
    );
    if (!ok) return;
    setBusy(true);
    try {
      const next = withoutPart(setting, part);
      if (inUse) await keep(next);
      else await keepQuietly(next);
      if (part === 'proxy') {
        setHost('');
        setPort('');
        setUser(nameFor(kind, ''));
        setPass('');
      } else if (part === 'road') {
        setZone(OUR_ROAD.zone);
        setRoadKey(OUR_ROAD.key);
      } else {
        setSpareHost('');
        setSparePort('');
        setSpareUser(nameFor(spareKind, ''));
        setSparePass('');
      }
      setNote(inUse && usable(next) ? t('Removed. The VPN is off, and {name} is still saved.', { name: vpnName(next) }) : t('Removed.'));
    } catch (error) {
      setNote(said(error));
    } finally {
      if (shown.current) setBusy(false);
    }
  }

  if (can === 'none') {
    return (
      <Page>
        <Text variant="title">{t('VPN of the app')}</Text>
        <Card>
          <Text variant="bodyStrong">{t('In a browser, the VPN is the browser’s')}</Text>
          <Text tone="muted">
            {t(
              'Here Erevos runs inside a browser, which decides how everything goes out: Erevos cannot set a VPN for itself. Use the browser extension of your VPN provider (Proton VPN, Mullvad and others have one): it does the same, for the browser alone. The Android app and the desktop app have this setting of their own.',
            )}
          </Text>
        </Card>
      </Page>
    );
  }

  const have = setting !== null && usable(setting);
  const roadHeld = roadHeldBy();
  // What is kept, and which of it is in use: the file's own words are said of the tunnel only while it is.
  const kept = setting ? keptParts(setting) : [];
  const using = setting ? partOf(setting.kind) : null;
  const file = setting?.conf ? readConf(setting.conf) : null;
  const read = using === 'wire' ? file : null;
  const partLabel = (part: VpnPart) => (setting ? `${part === 'wire' ? 'WireGuard' : part === 'proxy' ? t('Proxy') : t('DNS road')} · ${vpnName(setting, part)}` : '');
  const savedLine = (part: VpnPart) =>
    setting && kept.includes(part) ? (
      <Text variant="caption" tone="faint">
        {part === using ? t('In use: {name}.', { name: vpnName(setting, part) }) : t('Saved, not in use: {name}.', { name: vpnName(setting, part) })}
      </Text>
    ) : null;
  const state = personState;
  const seenIsOwn = !!setting?.seen && !!setting.own && setting.seen === setting.own;

  return (
    <Page>
      <Text variant="title">{t('VPN of the app')}</Text>
      <Card>
        <Switch
          title={t(STATE_TITLES[state])}
          text={
            have && setting
              ? state === 'up' && live?.spare
                ? t('{name} · backup proxy', { name: vpnName(setting) })
                : state === 'up' && live?.rtt != null
                  ? `${vpnName(setting)} · ${live.rtt} ms`
                  : vpnName(setting)
              : t('None set yet.')
          }
          on={on}
          disabled={setting === null || busy}
          onPress={() => void turn(!on)}
        />
        <Text tone="muted">
          {t(
            'What Erevos sends goes out through your own VPN provider, and the rest of the phone goes on as it was: no VPN for the whole phone is needed, and none is replaced. The servers then see the address of the VPN, not yours.',
          )}
        </Text>
        {state === 'down' ? (
          <>
            <Text>
              {now.road
                ? t('The VPN does not answer: Erevos goes through the DNS road meanwhile, and the Soar server sees which servers it reaches.')
                : now.never
                ? t('The VPN does not answer. Nothing goes out without it: what you send waits here until it is back.')
                : live?.spare && setting?.spare?.kind === 'ss'
                ? t('Neither WireGuard nor the backup proxy answers. If the proxy cannot be reached, Erevos goes straight meanwhile, and servers see your internet address. If it is reached and says nothing, nothing goes out: check its key and this phone’s clock.')
                : t('The VPN does not answer. Erevos goes straight meanwhile, and servers see your internet address.')}
            </Text>
            <Row wrap>
              <Button title={t('Connect again')} kind="secondary" compact onPress={() => vpnAgain()} />
            </Row>
          </>
        ) : null}
        {state === 'up' && live?.spare ? (
          <>
            <Text>{t('WireGuard does not answer: Erevos goes through the backup proxy, and back by itself once WireGuard answers.')}</Text>
            <Row wrap>
              <Button title={t('Connect again')} kind="secondary" compact onPress={() => vpnAgain()} />
            </Row>
          </>
        ) : null}
        {state === 'up' && live && !live.spare && setting?.kind === 'wire' ? (
          <Text variant="caption" tone="faint">
            {[live.endpoint ? t('Server: {where}', { where: live.endpoint }) : '', t('{sent} sent, {received} received', { sent: bytesSaid(live.sent), received: bytesSaid(live.received) })].filter(Boolean).join(' · ')}
          </Text>
        ) : null}
      </Card>

      {on ? (
        <Card>
          <Text variant="bodyStrong">{t('What goes through the VPN')}</Text>
          <Row wrap>
            {CARRIED.map((label) => (
              <Chip key={label} label={t(label)} selected={state === 'up'} />
            ))}
            {vpnCallsCan() ? <Chip label={t('Calls')} selected={state === 'up'} /> : <Chip label={t('Calls')} disabled />}
          </Row>
          <Text variant="caption" tone="muted">
            {vpnCallsCan()
              ? t('Calls go through the VPN too: only through the call server, never straight between the two phones, so the other side and the call server see the address of the VPN. A call may take a moment longer to connect.')
              : t('Calls do not go through the VPN yet. So that a call never shows your internet address, there are no calls while the VPN is on: to call, turn it off first.')}
          </Text>
          {canTor() ? (
            <Text variant="caption" tone="muted">
              {t('Tor goes through the VPN too: in a space where Tor is on, Tor reaches its own network and its bridges through it. Snowflake bridges are not used while the VPN is on, as they need UDP, which it does not carry.')}
            </Text>
          ) : null}
          <Text variant="caption" tone="muted">
            {t('Phones nearby, your own devices on the same Wi-Fi, LoRa and SMS do not use the internet, so the VPN has nothing to do with them.')}
          </Text>
          {/* Post-quantum or not (#228): WireGuard's own keys are classical; Mullvad's servers agree one that is not (crates/erevos-vpn/src/agree.rs). */}
          {read && typeof read === 'object' ? (
            <Text variant="caption" tone="muted">
              {live?.quantum && !live.spare
                ? t('The tunnel to your provider has a key that was agreed post-quantum: someone who records it now could not open it with a quantum computer built later. What Erevos sends inside is encrypted on its own as well.')
                : read.preshared
                  ? t('The file gives a PresharedKey: someone who records the tunnel now needs that key too, not only a quantum computer built later, to open it. What Erevos sends inside is encrypted on its own as well.')
                  : t('The tunnel to your provider is not post-quantum: someone who records it now could open it with a quantum computer built later, down to what Erevos sends inside, which is encrypted on its own, post-quantum in chats and small groups.')}
            </Text>
          ) : null}
        </Card>
      ) : null}

      {can === 'full' && on ? (
        <Card>
          <Text variant="bodyStrong">{t('What address the server sees')}</Text>
          {torSpace ? (
            <Text tone="muted">{t('In this space Tor is on, and the server sees neither address: Erevos does not ask it here.')}</Text>
          ) : setting?.kind === 'soar' ? (
            <Text tone="muted">{t('Through the DNS road your server sees the address of the Soar server, never yours. The call server cannot be asked over it.')}</Text>
          ) : (
            <>
              <Text tone="muted">
                {setting?.seen
                  ? seenIsOwn
                    ? t('The call server sees {address}, which is your own address: this VPN does not hide it.', { address: setting.seen })
                    : setting.own
                      ? t('The call server sees {address}. Not yours: checked.', { address: setting.seen })
                      : t('The call server sees {address}.', { address: setting.seen })
                  : t('Not asked yet. Erevos asks the call server of this space which address it sees, through the VPN.')}
              </Text>
              <Row wrap>
                <Button
                  title={asking ? t('Checking…') : t('Check now')}
                  kind="secondary"
                  compact
                  disabled={asking || state !== 'up' || !setting}
                  onPress={() =>
                    void (async () => {
                      setNote('');
                      if (setting && (await askSeen(setting)) === null) setNote(t('The call server did not answer through the VPN. Is this space connected to a server?'));
                    })()
                  }
                />
              </Row>
            </>
          )}
        </Card>
      ) : null}

      <Card>
        {can === 'full' ? (
          <Switch
            title={t('Never without the VPN')}
            text={
              setting === null
                ? ''
                : !have
                  ? t('Turns on by itself once you add a VPN, below: then, when the VPN is down, nothing goes out. You can turn it off after that.')
                  : setting.never
                    ? t('When the VPN is down nothing goes out: what you send waits here until it is back.')
                    : t('Off: when the VPN is down Erevos goes straight, and servers see your internet address.')
            }
            on={vpnChoice(have, setting?.never === true)}
            // With no VPN added it has nothing to act on: off, paler, not to be changed (#226).
            disabled={!have || busy}
            unread={setting === null}
            onPress={() => void turnNever()}
          />
        ) : (
          <>
            <Text variant="bodyStrong">{t('Never without the VPN')}</Text>
            <Text variant="caption" tone="muted">
              {t('Always so on a computer: when the proxy does not answer nothing goes out, and nothing goes around it.')}
            </Text>
          </>
        )}
        <Switch
          title={t('Home devices outside the VPN')}
          text={
            setting !== null && !have
              ? t('Yours to choose once you add a VPN, below.')
              : t('On, addresses of your home network (192.168…, 10…) are reached straight: a server or a disk at home. Off, they too go through the VPN, which usually cannot reach them.')
          }
          on={vpnChoice(have, setting?.home === true)}
          disabled={!have || busy}
          unread={setting === null}
          onPress={() => void turnHome()}
        />
      </Card>

      {can === 'full' ? (
        <Card>
          <Switch
            title={t('DNS road when nothing gets out')}
            text={
              roadAuto === null
                ? ''
                : roadUnasked
                  ? t('Not answered yet: the first time neither your server nor Nostr can be reached, Erevos asks you on the home screen before it opens the road.')
                  : !roadAuto
                  ? t('Off: when neither your server nor Nostr can be reached, Erevos waits for the usual way.')
                  : now.road
                    ? t('Open now: neither your server nor Nostr could be reached the usual way. It closes by itself once they can.')
                    : roadHeld === 'tor'
                      ? t('Not in this space: Tor is on here, and the road would go outside it.')
                      : roadHeld === 'never'
                        ? t('Not with Never without the VPN: nothing goes out except through your VPN.')
                        : roadHeld === 'own'
                          ? t('Your own DNS road is set below: it is used instead.')
                          : t('On: when neither your server nor Nostr can be reached for two minutes, and your VPN is not up, Erevos goes through the Erevos DNS road by itself, and back once the usual way is open again.')
            }
            on={roadAuto === true}
            disabled={roadAuto === null || busy}
            unread={roadAuto === null}
            onPress={() =>
              void (async () => {
                const next = !roadAuto;
                setRoadUnasked(false);
                setRoadAutoShown(next);
                await setRoadAuto(next).catch(() => setRoadAutoShown(!next));
              })()
            }
          />
          <Text variant="caption" tone="muted">
            {t('The DNS road of Erevos goes inside DNS questions to the Erevos Soar server, which opens it from there: the network sees only that a name of its zone is asked, never what is said, and what Erevos sends stays end-to-end encrypted inside. It is slow, for messages rather than files. Never in a space where Tor is on, nor with Never without the VPN.')}
          </Text>
          <Text variant="caption" tone="muted">
            {t('A network that watches can tell from those DNS questions that this phone has Erevos.')}
          </Text>
        </Card>
      ) : null}

      {kept.length > 1 ? (
        <Card>
          <Text variant="bodyStrong">{t('Which one Erevos uses')}</Text>
          <Row wrap>
            {kept.map((part) => (
              <Chip key={part} label={partLabel(part)} selected={part === using} disabled={busy} onPress={() => void choose(part)} />
            ))}
          </Row>
          <Text variant="caption" tone="muted">
            {t('They all stay saved, encrypted, on this device only. Tap one and Erevos uses that; the others wait, and nothing goes through them.')}
          </Text>
        </Card>
      ) : null}

      <SectionTitle title={kept.length > 0 ? t('Change it') : t('Add yours')} />
      {can === 'full' ? (
        <Row wrap>
          <Chip label="WireGuard" selected={tab === 'wire'} onPress={() => setTab('wire')} />
          <Chip label={t('Proxy')} selected={tab === 'proxy'} onPress={() => setTab('proxy')} />
          <Chip label={t('DNS road')} selected={tab === 'road'} onPress={() => setTab('road')} />
        </Row>
      ) : null}
      {tab === 'wire' && can === 'full' ? (
        <Card>
          {read && typeof read === 'object' && setting ? (
            <Text variant="caption" tone="faint">
              {t('In use: {name}, server {where}.', { name: setting.name, where: `${read.host}:${read.port}` })}
            </Text>
          ) : (
            savedLine('wire')
          )}
          <Row wrap>
            <Button title={t('Choose a .conf file')} kind="secondary" compact disabled={busy} onPress={() => void chooseFile()} />
            <Button title={t('Scan a QR code')} kind="secondary" compact disabled={busy} onPress={() => void scan()} />
          </Row>
          {told.text && told.by === 'scan' ? <Text accessibilityLiveRegion="polite">{told.text}</Text> : null}
          <Text variant="bodyStrong">{t('Where do I find it?')}</Text>
          <Text variant="caption" tone="muted">
            {t(
              'Your VPN provider gives it as a WireGuard configuration: a small .conf file, or a QR code. Proton VPN: Downloads, WireGuard configuration. Mullvad: WireGuard configuration, in your account. Your own server: the file it made for this phone. The file holds your key, so Erevos keeps it encrypted, on this device only, and no backup carries it.',
            )}
          </Text>
        </Card>
      ) : null}
      {tab === 'wire' && can === 'full' && file && typeof file === 'object' && setting ? (
        <Card>
          <Text variant="bodyStrong">{t('Backup proxy')}</Text>
          <Text variant="caption" tone="muted">
            {t('When the WireGuard server does not answer, Erevos goes through this proxy instead, and back to WireGuard by itself once it answers again. With Never without the VPN on, nothing goes straight even if both are down.')}
          </Text>
          {setting.spare ? (
            <Text variant="caption" tone="faint">
              {t('Backup proxy set: {where}.', { where: `${setting.spare.host}:${setting.spare.port}` })}
            </Text>
          ) : null}
          <Row wrap>
            <Chip label="SOCKS5" selected={spareKind === 'socks5'} onPress={() => chooseSpareKind('socks5')} />
            <Chip label="HTTPS" selected={spareKind === 'https'} onPress={() => chooseSpareKind('https')} />
            <Chip label="Shadowsocks" selected={spareKind === 'ss'} onPress={() => chooseSpareKind('ss')} />
          </Row>
          <Row wrap>
            <Button title={t('Scan a QR code')} kind="secondary" compact disabled={busy} onPress={() => void scanSpare()} />
          </Row>
          {told.text && told.by === 'spare' ? <Text accessibilityLiveRegion="polite">{told.text}</Text> : null}
          <Field label={t('Address')}>
            <Input value={spareHost} onChangeText={setSpareHost} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="proxy.example.org" accessibilityLabel={t('Backup proxy address')} />
          </Field>
          <Field label={t('Port')}>
            <Input value={sparePort} onChangeText={setSparePort} keyboardType="number-pad" placeholder={spareKind === 'socks5' ? '1080' : spareKind === 'ss' ? '8388' : '443'} accessibilityLabel={t('Backup proxy port')} />
          </Field>
          {spareKind === 'ss' ? (
            <>
              <ShadowsocksFields method={spareUser} secret={sparePass} label={t('Backup proxy key')} onMethod={setSpareUser} onSecret={setSparePass} />
              <Text variant="caption" tone="muted">
                {t('A Shadowsocks server sees which servers Erevos reaches, never what is said: that stays encrypted. The way to it is encrypted too, with the key, and the clock of this phone must be right within 30 seconds.')}
              </Text>
            </>
          ) : (
            <>
              <Field label={t('Name (if it asks for one)')}>
                <Input value={spareUser} onChangeText={setSpareUser} autoCapitalize="none" autoCorrect={false} accessibilityLabel={t('Backup proxy name')} />
              </Field>
              <Field label={t('Password (if it asks for one)')}>
                <Input value={sparePass} onChangeText={setSparePass} secureTextEntry autoCapitalize="none" autoCorrect={false} accessibilityLabel={t('Backup proxy password')} />
              </Field>
            </>
          )}
          <Row wrap>
            <Button
              title={t('Save the backup proxy')}
              kind="secondary"
              compact
              disabled={busy || !spareTyped}
              onPress={() => void keepSpare(spareTyped)}
            />
            {setting.spare ? <Button title={t('Remove the backup proxy')} kind="secondary" compact disabled={busy} onPress={() => void keepSpare(null)} /> : null}
          </Row>
        </Card>
      ) : null}
      {tab === 'road' && can === 'full' ? (
        <Card>
          {savedLine('road')}
          <Text variant="caption" tone="muted">
            {t(
              'For a network that lets nothing out but name lookups: what Erevos sends goes inside DNS questions and answers, through the name servers of the network and public ones, to a Soar server, which opens it from there. It is slow, for messages rather than files, and calls may not go through it. Use it only when nothing else gets out.',
            )}
          </Text>
          <Field label={t('Zone')}>
            <Input value={zone} onChangeText={setZone} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="t.example.org" accessibilityLabel={t('Zone of the Soar server')} />
          </Field>
          <Field label={t('Server key')}>
            <Input value={roadKey} onChangeText={setRoadKey} autoCapitalize="none" autoCorrect={false} accessibilityLabel={t('Key of the Soar server')} />
          </Field>
          <Row wrap>
            <Button title={busy ? t('Checking…') : t('Test and save')} kind="secondary" compact disabled={busy || !roadFine} onPress={() => void tryRoad()} />
          </Row>
          <Text variant="caption" tone="muted">
            {t(
              'Whoever runs the Soar server gives you its zone and key. The name servers on the way see that a name of that zone is asked, never what is said: the road is encrypted up to the server, and what Erevos sends stays end-to-end encrypted inside it. The server sees which servers Erevos reaches, as a proxy does.',
            )}
          </Text>
        </Card>
      ) : null}
      {(tab === 'wire' || tab === 'road') && can === 'full' ? null : (
        <Card>
          {savedLine('proxy')}
          <Row wrap>
            <Chip label="SOCKS5" selected={kind === 'socks5'} onPress={() => chooseKind('socks5')} />
            <Chip label="HTTPS" selected={kind === 'https'} onPress={() => chooseKind('https')} />
            {can === 'full' ? <Chip label="Shadowsocks" selected={kind === 'ss'} onPress={() => chooseKind('ss')} /> : null}
          </Row>
          <Row wrap>
            <Button title={t('Scan a QR code')} kind="secondary" compact disabled={busy} onPress={() => void scan()} />
          </Row>
          {told.text && told.by === 'scan' ? <Text accessibilityLiveRegion="polite">{told.text}</Text> : null}
          <Field label={t('Address')}>
            <Input value={host} onChangeText={setHost} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="proxy.example.org" accessibilityLabel={t('Proxy address')} />
          </Field>
          <Field label={t('Port')}>
            <Input value={port} onChangeText={setPort} keyboardType="number-pad" placeholder={kind === 'socks5' ? '1080' : kind === 'ss' ? '8388' : '443'} accessibilityLabel={t('Proxy port')} />
          </Field>
          {kind === 'ss' ? (
            <ShadowsocksFields method={user} secret={pass} label={t('Shadowsocks key')} onMethod={setUser} onSecret={setPass} />
          ) : (
            <>
              <Field label={t('Name (if it asks for one)')}>
                <Input value={user} onChangeText={setUser} autoCapitalize="none" autoCorrect={false} accessibilityLabel={t('Proxy name')} />
              </Field>
              <Field label={t('Password (if it asks for one)')}>
                <Input value={pass} onChangeText={setPass} secureTextEntry autoCapitalize="none" autoCorrect={false} accessibilityLabel={t('Proxy password')} />
              </Field>
            </>
          )}
          <Row wrap>
            <Button title={busy ? t('Checking…') : t('Test and save')} kind="secondary" compact disabled={busy || !proxyFine} onPress={() => void tryProxy()} />
          </Row>
          <Text variant="caption" tone="muted">
            {kind === 'ss'
              ? t('A Shadowsocks server sees which servers Erevos reaches, never what is said: that stays encrypted. The way to it is encrypted too, with the key, and the clock of this phone must be right within 30 seconds.')
              : kind === 'socks5'
              ? t('A SOCKS5 proxy sees which servers Erevos reaches, never what is said: that stays encrypted. The way to the proxy itself is not encrypted by SOCKS5.')
              : t('An HTTPS proxy sees which servers Erevos reaches, never what is said: that stays encrypted. The way to the proxy is encrypted too.')}
          </Text>
        </Card>
      )}
      {kept.includes(tab) ? (
        <Row wrap>
          <Button title={t('Remove this VPN')} kind="secondary" compact disabled={busy} onPress={() => void remove(tab)} />
        </Row>
      ) : null}
      {told.text && told.by === 'end' ? <Text tone="muted">{told.text}</Text> : null}
    </Page>
  );
}
