// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';

import { Button, Card, Chip, Page, Row, Text } from '../components/ui';
import { ask } from '../lib/alert';
import { mark, plural, t } from '../lib/i18n';
import { canLora, findRadios, lora, resumeLora, savedRadio, setMostPower, setPower, setRadio, setSharing, type SavedRadio } from '../lib/radio';
import { atMostPower, type LoraState } from '../lib/lora';
import type { LoraChange } from '../lib/meshtastic';
import { COMMON_REGIONS, REGIONS, suggestion } from '../lib/lora-region';

// LoRa through a Meshtastic radio (lib/lora.ts), by Bluetooth or a USB cable, off unless a radio
// is set here: finding one, what it means for privacy before it is on, whether the radio may say
// its name and where it is, how the radio is, and its few settings, each said in plain words.

// A radio on a cable has an address `usb:…` (modules/erevos-radio, UsbMeshLink).
const onCable = (address: string) => address.startsWith('usb:');
// The lower power offered, in dBm (10 mW), which still reaches some kilometres in the open.
const LOW_POWER = 10;

const SHOWN: Record<LoraState['status'], string> = {
  off: mark('Off'),
  connecting: mark('Linking to the radio…'),
  starting: mark('Linked, reading its settings…'),
  up: mark('Linked'),
  down: mark('Not linked'),
};

export default function LoraScreen() {
  const [radio, setRadioShown] = useState<SavedRadio | null | undefined>(undefined);
  const [state, setState] = useState<LoraState>(lora.state());
  // The radios found so far while looking, or null when not looking; and which look this is.
  const [found, setFound] = useState<SavedRadio[] | null>(null);
  const [round, setRound] = useState(0);
  const [note, setNote] = useState('');
  // The list of every region, shown on asking.
  const [allRegions, setAllRegions] = useState(false);

  useEffect(() => {
    savedRadio()
      .then(setRadioShown)
      .catch(() => setRadioShown(null));
    // Set already, as before Erevos last closed: it links now, if Chat did not yet.
    resumeLora();
    return lora.onChange(() => setState(lora.state()));
  }, []);

  // Looks for radios while the list shows, a few seconds each look.
  const looking = found !== null;
  useEffect(() => {
    if (!looking) return;
    return findRadios((radio) => setFound((list) => (list && !list.some((r) => r.address === radio.address) ? [...list, radio] : list)));
  }, [looking, round]);

  if (!canLora()) {
    return (
      <Page>
        <Text variant="title">{t('LoRa radio')}</Text>
        <Text tone="muted">{t('This build of Erevos has no LoRa yet. It comes with the next build of the app, on Android.')}</Text>
      </Page>
    );
  }

  function look() {
    ask(
      t('Before LoRa is on'),
      [
        t(
          'A LoRa radio is heard kilometres away, and it can be found by its signal. What Erevos sends stays end-to-end encrypted, but anyone with a radio can tell that yours sends, when and how much.',
        ),
        t(
          'Meshtastic radios also say their name to every radio in reach now and then, and where they are if they have GPS or a fixed position. Erevos keeps yours from doing so: it sets its role to Client hidden, turns its GPS off and removes a fixed position, and puts the role and GPS back when you turn LoRa off while it is linked. It still answers a radio that asks its name, so give it a name that says nothing of you, in the Meshtastic app.',
        ),
        t(
          'LoRa takes only text. Photos, voice messages and files do not go over it: they wait in the chat, marked Waiting, and go by themselves once the server or the phone nearby can take them.',
        ),
      ].join('\n\n'),
      [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Find my radio'), onPress: () => setFound([]) },
      ],
    );
  }

  async function use(picked: SavedRadio) {
    setNote('');
    try {
      await setRadio(picked);
      setRadioShown(picked);
      setFound(null);
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
    }
  }

  function share(on: boolean) {
    if (!radio || on === (radio.shares === true)) return;
    const change = () => {
      setNote('');
      setSharing(on)
        .then(() => setRadioShown({ ...radio, shares: on }))
        .catch((error: unknown) => setNote(error instanceof Error ? error.message : String(error)));
    };
    if (!on) {
      change();
      return;
    }
    ask(
      t('Let the radio say where it is?'),
      t(
        'Your radio then says its name to every radio in reach now and then, kilometres away, and where it is if its GPS is on. It says them in the clear, as Meshtastic does: anyone with a radio can read them, without Erevos. They can show where you are, and tie the radio to you.',
      ) +
        '\n\n' +
        t('Even with this off, a radio that sends can be found by its signal, by someone with the gear to look for it.'),
      [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Let it say them'), style: 'destructive', onPress: change },
      ],
    );
  }

  // Why a change did not go to the radio.
  const notChanged = () =>
    setNote(lora.busy() ? t('The radio is sending a message now. Try again in a moment.') : t('The radio is not linked now. Try again once it is.'));

  function change(what: LoraChange) {
    setNote('');
    if (!lora.changeLora(what)) notChanged();
  }

  // The power, remembered as Erevos set it: the most allowed shows so whatever number the radio writes back for it.
  function power(most: boolean) {
    setNote('');
    (most ? setMostPower() : setPower(LOW_POWER))
      .then((done) => {
        if (!done) notChanged();
        else savedRadio().then(setRadioShown).catch(() => undefined);
      })
      .catch(notChanged);
  }

  function pickRegion(code: number) {
    if (code === state.region) return;
    ask(
      t('Set the region to {region}?', { region: REGIONS[code] ?? String(code) }),
      t(
        'The radio then sends only on the frequencies of that region, at the most power the region allows. Use the one for the country you are in: sending on another country\'s frequencies may be against its law, and radios set to another region do not hear yours. The radio restarts and links again.',
      ),
      [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Set the region'), onPress: () => change({ region: code }) },
      ],
    );
  }

  async function turnOff() {
    setNote('');
    try {
      await setRadio(null);
      setRadioShown(null);
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
    }
  }

  // Not linked, the radio cannot get back the settings Erevos changed: said first.
  function askTurnOff() {
    if (!radio?.kept || state.status === 'up') {
      void turnOff();
      return;
    }
    ask(
      t('The radio is not linked'),
      t('So it keeps the settings Erevos gave it: role Client hidden, GPS off. Set them back in the Meshtastic app if you want them, or turn LoRa off once the radio is linked.'),
      [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Turn LoRa off'), onPress: () => void turnOff() },
      ],
    );
  }

  const { status, detail, name, region, transmits, hopLimit, txPower, waiting, notQuiet } = state;
  const suggested = suggestion();
  // The region offered first: the time zone's, or both when it and the language say two.
  const first = suggested.region ? [suggested.region] : [suggested.zone, suggested.language].filter((code) => code > 0);
  const offered = allRegions
    ? REGIONS.map((_, code) => code).filter((code) => code > 0)
    : [...new Set([...first, ...COMMON_REGIONS, ...(region ? [region] : [])])];
  const most = atMostPower(txPower, region, radio ?? null);
  const hops = hopLimit || 3;
  return (
    <Page>
      <Text variant="title">{t('LoRa radio')}</Text>
      <Card>
        <Text variant="bodyStrong">{radio ? t('LoRa: on, {name}', { name: radio.name || radio.address }) : t('LoRa: off')}</Text>
        <Text tone="muted">
          {t(
            'With a Meshtastic LoRa radio linked to this phone by Bluetooth or a USB-C cable, Erevos reaches Erevos with a radio on the same mesh, kilometres away, with no internet, through the Meshtastic radios between too.',
          )}
        </Text>
        <Text tone="muted">
          {t(
            'It is slow: a message takes seconds on the air, and the law allows a radio only so much air time. So LoRa takes a message only when the server and the phones nearby cannot, and only text and deletes: not voice messages, photos, files, read marks or calls. Voice messages, photos and files wait in the chat, marked Waiting, until the server or a phone nearby can take them. Hidden chats never go over it.',
          )}
        </Text>
        <Text tone="muted">
          {t('While Erevos is linked to the radio, the Meshtastic app cannot be: close it, or disconnect it there first.')}
        </Text>
        {radio === undefined ? null : radio ? (
          <Button title={t('Turn LoRa off')} kind="secondary" onPress={askTurnOff} />
        ) : found === null ? (
          <Button title={t('Find my radio')} onPress={look} />
        ) : null}
      </Card>
      {!radio && found !== null ? (
        <Card>
          <Text variant="bodyStrong">{found.length > 0 ? t('Radios found') : t('Looking for Meshtastic radios…')}</Text>
          <Text tone="muted">{t('Turn the radio on and keep it near. A radio not paired yet asks for its PIN: it shows on its screen, or is 123456.')}</Text>
          <Text tone="muted">
            {t(
              'Or plug it into the phone with a USB-C cable: then nothing is paired, nothing about the link goes over the air, and the phone powers the radio. Android asks whether Erevos may use it: tick Always, or it asks again each time the radio restarts.',
            )}
          </Text>
          <Row wrap>
            {found.map((r) => (
              <Chip key={r.address} label={onCable(r.address) ? t('By cable: {name}', { name: r.name || t('radio') }) : r.name || r.address} onPress={() => void use(r)} />
            ))}
          </Row>
          <Row wrap>
            <Button title={t('Look again')} kind="secondary" compact onPress={() => setRound((n) => n + 1)} />
            <Button title={t('Cancel')} kind="secondary" compact onPress={() => setFound(null)} />
          </Row>
        </Card>
      ) : null}
      {radio ? (
        <Card>
          <Text variant="bodyStrong">{t(SHOWN[status])}</Text>
          {name ? <Text tone="muted">{t('The radio: {name}', { name })}</Text> : null}
          {status === 'down' && detail ? <Text tone="muted">{detail}</Text> : null}
          {status === 'down' ? <Text variant="caption" tone="faint">{t('Erevos tries again every half a minute while it is open.')}</Text> : null}
          {radio && onCable(radio.address) ? <Text variant="caption" tone="faint">{t('On the USB cable')}</Text> : null}
          {region === 0 ? <Text tone="muted">{t('Its region is not set, so it sends nothing. Choose it below.')}</Text> : null}
          {region ? <Text variant="caption" tone="faint">{t('Region: {region}', { region: REGIONS[region] ?? region })}</Text> : null}
          {!transmits ? <Text tone="muted">{t('It only listens: nothing you send goes out. Turn Transmitting on below.')}</Text> : null}
          {waiting > 0 ? <Text variant="caption" tone="faint">{plural(waiting, '{n} piece waiting to go', '{n} pieces waiting to go')}</Text> : null}
        </Card>
      ) : null}
      {radio && status === 'up' && region !== null ? (
        <Card>
          <Text variant="bodyStrong">{t('The radio\'s settings')}</Text>
          <Text variant="caption" tone="muted">{t('Each change is sent to the radio at once. It restarts with it, and links again in a few seconds.')}</Text>

          <Text variant="bodyStrong">{t('Region')}</Text>
          <Text variant="caption" tone="muted">
            {t(
              'Each country allows radios only some frequencies, and a new radio sends nothing until it knows which. Choose the region for where you are: EU_868 all over Europe.',
            )}
          </Text>
          {region === 0 && suggested.region ? (
            <Text variant="caption" tone="muted">{t('From the phone\'s time zone: {region}. Check that it is the country you are in.', { region: REGIONS[suggested.region] })}</Text>
          ) : null}
          {region === 0 && !suggested.region && suggested.zone && suggested.language ? (
            <Text variant="caption" tone="muted">
              {t('Which country are you in? The phone\'s time zone says {zone}, its language settings {language}. Choose the region of the country you are in now.', {
                zone: REGIONS[suggested.zone],
                language: REGIONS[suggested.language],
              })}
            </Text>
          ) : null}
          <Row wrap>
            {offered.map((code) => (
              <Chip key={code} label={REGIONS[code]} selected={region === code} onPress={() => pickRegion(code)} />
            ))}
          </Row>
          <Button title={allRegions ? t('Fewer regions') : t('All regions')} kind="secondary" compact onPress={() => setAllRegions((on) => !on)} />

          <Text variant="bodyStrong">{t('Hops')}</Text>
          <Text variant="caption" tone="muted">
            {t(
              'How many times a message may be passed on by the radios on its way. 3 is plenty for most meshes. More reaches farther through many radios, but every radio around then has more to send.',
            )}
          </Text>
          <Row wrap>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <Chip key={n} label={n === 3 ? t('{n} (usual)', { n }) : String(n)} selected={hops === n} onPress={() => n !== hops && change({ hopLimit: n })} />
            ))}
          </Row>

          <Text variant="bodyStrong">{t('Power')}</Text>
          <Text variant="caption" tone="muted">
            {t(
              'Most allowed sends as strongly as the law of the region and the radio allow, so it reaches farthest. Lower saves the radio\'s battery and is heard less far, by others too.',
            )}
          </Text>
          <Row wrap>
            <Chip label={t('Most allowed')} selected={most} onPress={() => !most && power(true)} />
            <Chip label={t('Lower')} selected={!most && txPower === LOW_POWER} onPress={() => (most || txPower !== LOW_POWER) && power(false)} />
          </Row>
          {!most && txPower !== LOW_POWER ? (
            <Text variant="caption" tone="faint">{t('Now: {n} dBm, set elsewhere.', { n: txPower })}</Text>
          ) : null}

          <Text variant="bodyStrong">{t('Transmitting')}</Text>
          <Text variant="caption" tone="muted">
            {t('Off, the radio only listens: messages still come, but nothing you send goes out, and the radio cannot be found by its signal.')}
          </Text>
          <Row wrap>
            <Chip label={t('On')} selected={transmits} onPress={() => !transmits && change({ transmits: true })} />
            <Chip label={t('Listens only')} selected={!transmits} onPress={() => transmits && change({ transmits: false })} />
          </Row>
        </Card>
      ) : null}
      {radio ? (
        <Card>
          <Text variant="bodyStrong">{t('Its name and where it is')}</Text>
          <Row wrap>
            <Chip label={t('Kept quiet')} selected={!radio.shares} onPress={() => share(false)} />
            <Chip label={t('Said to all in reach')} selected={radio.shares === true} onPress={() => share(true)} />
          </Row>
          <Text variant="caption" tone="muted">
            {radio.shares
              ? t('The radio says its name to every radio in reach now and then, and where it is if its GPS is on, in the clear, as Meshtastic does. A fixed position Erevos removed is set again in the Meshtastic app.')
              : t('Erevos keeps the radio from saying its name and where it is to the radios in reach: role Client hidden, GPS off, no fixed position. It still answers a radio that asks its name, so give it a name that says nothing of you, in the Meshtastic app.')}
          </Text>
          {!radio.shares && notQuiet ? (
            <Text tone="muted">
              {t(
                'The radio did not keep these settings, so it may still say its name and where it is. Set them in the Meshtastic app: Device role Client hidden, GPS off, no fixed position.',
              )}
            </Text>
          ) : null}
        </Card>
      ) : null}
      {note ? <Text tone="muted">{note}</Text> : null}
    </Page>
  );
}
