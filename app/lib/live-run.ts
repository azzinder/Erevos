// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Vibration } from 'react-native';

import { currentSpace } from '../lock/keys';
import { device } from '../modules/erevos-device';
import { loadExtra, prepareExtras, saveExtra } from '../lock/space-extra';
import { ask } from './alert';
import { t } from './i18n';
import { hiddenLive, live, liveGroupOf, NET_EVERY, takenAt, type Mine } from './live-place';
import { nearby } from './nearby';
import { holdNearbyLinks } from './nearby-links';
import { OUTING_CHANNEL, outingChannelOf, outings, type Outing } from './outing';
import { closeMaps, keepGivenMap, keptMaps, mapSource, openMaps } from './maps';
import { chunkChannel } from './chunk-channel';
import { outingShare } from './outing-share';
import { prepareOutingMaps } from './outing-maps-run';
import { loadTracks, saveTracks, tracks, type Track } from './outing-tracks';
import { lora, setRadioGps } from './radio';
import { cameOver, tellContact } from './receiver';
import type { Small } from './small-packet';
import { SmallWay } from './small-way';
import { spaceChatsNow } from './space-chats';
import { spaceGroupTransport, spaceGroups, spaceGroupsNow } from './space-groups';
import { followGroupMap, tellGroup } from './group-live';
import { joinedWhileSharing } from './group-live-ask';
import { canGroup } from './core';
import { freeRoom } from './files';

// Live location and the small packets of the space open (lib/live-place.ts, lib/small-way.ts), from
// when it opens until it closes (app/_layout.tsx): what this phone shares, kept encrypted with the
// space's key so it goes on after Erevos restarts; the phone's place followed while it shares
// (LivePlace.kt); and what comes in small packets, handed on.

/** How long a place that came over LoRa shows, with nothing newer (ms): a share's end is not said there. */
const LORA_SHOWS = 30 * 60_000;

/** The app's small packets. */
export const smallWay = new SmallWay(lora, () => spaceChatsNow()?.e2e ?? null, heardSmall);

function heardSmall(identity: string, small: Small, _node: number, snr: number | undefined): void {
  if (small.kind === 'place') {
    const now = Date.now();
    live.heard(identity, { lat: small.lat, lon: small.lon, ...(small.acc !== undefined ? { acc: small.acc } : {}), ...(small.alt !== undefined ? { alt: small.alt } : {}), at: small.at, until: takenAt(small.at, now) + LORA_SHOWS }, 'lora', now, {
      ...(snr !== undefined ? { snr } : {}),
      ...(small.battery !== undefined ? { battery: small.battery } : {}),
    });
    // Heard over LoRa: what goes to them goes over it too a while (lib/nearby.ts).
    const link = lora.link();
    if (link) nearby.heardOn(identity, link);
  } else if (small.kind === 'came') {
    void cameOver(identity, [small.tag]).catch(() => undefined);
  }
}

/**
 * Says over LoRa, in small packets, that messages of a contact's came, when theirs came over LoRa
 * lately and the chat has a key of small packets: about 0.6 s on the air each, where a whole
 * message would take 6.6 s. Says whether all went so.
 */
export async function cameByLora(identity: string, tags: string[]): Promise<boolean> {
  const e2e = spaceChatsNow()?.e2e;
  if (!e2e || tags.length === 0 || !nearby.hasSlow() || !nearby.alsoSlow(identity) || !e2e.smallReady(identity)) return false;
  let all = true;
  for (const tag of tags) if (!(await smallWay.toContact(identity, { kind: 'came', tag }))) all = false;
  return all;
}

// One notice for each kind, outing and member, made new when said again: 0 to 255 (LivePlace.kt),
// each new one the next free, so two never share one until 256 were said.
const alarmIds = new Map<string, number>();
function alarmIdOf(what: string): number {
  const was = alarmIds.get(what);
  if (was !== undefined) return was;
  const id = alarmIds.size % 256;
  if (alarmIds.size >= 256) alarmIds.clear();
  alarmIds.set(what, id);
  return id;
}

/** Runs live location and small packets while a space is open. Returns how to stop. */
export function startLiveRun(): () => void {
  let stopped = false;
  const { space, key } = currentSpace();
  // The maps kept on the phone: their key read while the space is open (lib/maps.ts).
  void openMaps().catch(() => undefined);
  smallWay.start();
  // What small packets came, kept encrypted: one sent again after Erevos restarted is not taken twice.
  // Each kept as lock/space-extra.ts keeps what a space keeps: an entry for every slot, padded.
  const ready = prepareExtras(space, key).catch(() => undefined);
  smallWay.keep = (saved) => void ready.then(() => saveExtra('small-seen', space, key, JSON.stringify(saved))).catch(() => undefined);
  void ready
    .then(() => loadExtra('small-seen', space, key))
    .then((saved) => {
      if (!stopped && saved) smallWay.load(JSON.parse(saved));
    })
    .catch(() => undefined);
  nearby.cameSmall = cameByLora;
  // A share with a group goes inside the group's messages (lib/groups.ts live), never over LoRa.
  live.setWays({
    tell: async (identity, extra) => {
      const of = liveGroupOf(identity);
      if (!of) return tellContact(identity, extra);
      const said = extra.more?.live;
      if (said && canGroup()) await tellGroup(live, await spaceGroups(), of.group, said, spaceGroupTransport);
    },
    small: async (identity, small) => (liveGroupOf(identity) ? false : smallWay.toContact(identity, small)),
    loraUp: () => !!lora.link(),
    slowFor: (identity) => !liveGroupOf(identity) && nearby.alsoSlow(identity),
    wantSmall: async (identity) => {
      if (!liveGroupOf(identity)) await spaceChatsNow()?.e2e.wantSmall(identity);
    },
  });
  // The group map (lib/group-live.ts).
  const groupStops: (() => void)[] = [];
  if (canGroup()) {
    void spaceGroups()
      .then((groups) => {
        if (stopped) return;
        groupStops.push(followGroupMap(live, groups, (group, who) => joinedWhileSharing(live, groups, group, who, spaceChatsNow()?.e2e.contacts().find((c) => c.identity === who)?.name)));
      })
      .catch(() => undefined);
  }
  live.keep = (mine) => {
    if (stopped) return;
    void ready.then(() => saveExtra('live', space, key, Object.keys(mine).length === 0 ? null : JSON.stringify(mine))).catch(() => undefined);
  };
  void ready
    .then(() => loadExtra('live', space, key))
    .then((saved) => {
      if (stopped || !saved) return;
      live.load(JSON.parse(saved) as Record<string, Mine>);
    })
    .catch(() => undefined);

  // Outings (lib/outing.ts): kept encrypted too; their small packets opened with their keys; the
  // links to phones nearby kept up while one goes on; and what goes wrong said at once.
  outings.setWays({
    tell: (identity, extra) => tellContact(identity, extra),
    sendSealed: (bytes, level) => smallWay.sendSealed(bytes, level),
    takeIn: (bytes, node) => smallWay.came(node, bytes),
    isContact: (identity) => !!spaceChatsNow()?.e2e.contacts().some((c) => c.identity === identity),
    // The notices name a member as the Outings screen does: by the contact's name (#126).
    nameOfContact: (identity) => spaceChatsNow()?.e2e.contacts().find((c) => c.identity === identity && !c.request)?.name ?? '',
    air: () => lora.airShare(),
    radioUp: () => lora.state().status === 'up',
    tellRadio: (place) => void lora.tellOwnPlace(place),
    radioNode: () => lora.nodeOf(),
    sendPublic: (text) => lora.sendPublicText(text),
    askRadio: async (node, outing) => {
      const { index, there } = lora.channelFor(outingChannelOf(outing.key).name);
      return there ? lora.askPlace(node, index) : null;
    },
  });
  outings.keep = (all) => {
    if (stopped) return;
    void ready.then(() => saveExtra('outings', space, key, all.length === 0 ? null : JSON.stringify(all))).catch(() => undefined);
  };
  void ready
    .then(() => loadExtra('outings', space, key))
    .then((saved) => {
      if (stopped || !saved) return;
      outings.load(JSON.parse(saved) as Outing[]);
      // An outing going on gets its maps, as when the member said they are in (lib/outing-maps.ts).
      for (const outing of outings.active()) prepareOutingMaps(outing);
    })
    .catch(() => undefined);
  // What comes on the open channel, heard only while this phone's SOS to all goes (lib/outing.ts).
  const stopPublic = lora.onPublicText((from, text) => outings.publicCame(from, text));
  const stopKeys = smallWay.addKeys({ keys: () => outings.keys(), heard: (opened, node, snr, bytes) => outings.heardSmall(opened, bytes, node, snr) });
  // Each is a notice of the system's, so it is heard with the phone in a pocket: an SOS, one lost
  // or far, and the end near sound as an alarm; a text, Ready? and an invite as a message. Locked,
  // the screen shows only that an outing needs the owner, never who or where.
  outings.alarm = (what) => {
    if (stopped) return;
    const name = what.name;
    const outing = what.outing.name;
    const notice = (kind: string, title: string, text: string, loud: boolean) => {
      try {
        device?.outingAlarm?.(alarmIdOf(`${kind}:${what.outing.id}:${name}`), title, text, loud ? t('Erevos: an outing needs you') : t('Erevos: an outing'), loud);
      } catch {
        // A build from before the notice: the vibration alone.
      }
    };
    if (what.kind === 'sos') {
      Vibration.vibrate([0, 800, 300, 800, 300, 800], false);
      notice('sos', t('SOS from {name}', { name }), t("{name} asks for help in {outing}. See where on the outing's map.", { name, outing }), true);
      ask(t('SOS from {name}', { name }), t("{name} asks for help in {outing}. See where on the outing's map.", { name, outing }), [{ text: t('OK') }]);
    } else if (what.kind === 'lost' || what.kind === 'far') {
      Vibration.vibrate([0, 400, 200, 400], false);
      notice(
        what.kind,
        what.kind === 'lost' ? t('{name} is not heard', { name }) : t('{name} is far', { name }),
        what.kind === 'lost' ? t('Nothing came from {name} for over 15 minutes.', { name }) : t('{name} is further than the outing allows.', { name }),
        true,
      );
    } else if (what.kind === 'ending') {
      notice('ending', t('{outing} ends in 15 minutes', { outing }), t('The leader can give it more time. An SOS not seen yet goes on after the end.'), true);
    } else if (what.kind === 'invite') {
      notice('invite', t('An invite to {outing}', { outing }), t('Open Outings to say whether you are in.'), false);
    } else if (what.kind === 'ready') {
      notice('ready', outing, t('The leader asks: ready?'), false);
    } else if (what.kind === 'text') {
      notice('text', `${outing}: ${name}`, what.text ?? '', false);
    } else if (what.kind === 'check') {
      // I'm fine on a timer (#129): asked a while before; not said by then, the others are told.
      Vibration.vibrate([0, 400, 200, 400], false);
      notice('check', t("Say I'm fine in {outing}", { outing }), t('Within 10 minutes, or the others are told by themselves, with where you are.'), true);
    } else if (what.kind === 'unchecked') {
      notice('unchecked', t('{outing} was told', { outing }), t("You did not say I'm fine in time: the others were told, with where you are. Open the outing to say you are fine."), true);
    } else if (what.kind === 'late') {
      Vibration.vibrate([0, 600, 300, 600], false);
      notice('late', t("{name} did not say I'm fine", { name }), t("{name} did not say I'm fine in time in {outing}. See where they were last on the outing's map.", { name, outing }), true);
    } else if (what.kind === 'fine') {
      notice('late', t('{name} is fine', { name }), t("{name} said I'm fine after all.", { name }), false);
    }
  };
  let holdLinks: (() => void) | null = null;
  // The radio, as the outings want it: their channels on it, for the black box; its GPS on while
  // one goes on, where it has one; and both taken off after.
  const radioForOutings = () => {
    if (stopped || lora.state().status !== 'up' || lora.changing()) return;
    const active = outings.active();
    // In one change with the GPS: each change restarts the radio.
    void setRadioGps(active.length > 0, lora.outingChannelsChange(OUTING_CHANNEL, active.map((o) => outingChannelOf(o.key))));
  };
  const stopRadioWatch = lora.onChange(radioForOutings);
  const watchOutings = () => {
    if (stopped) return;
    radioForOutings();
    const on = outings.active().length > 0;
    if (on && !holdLinks) holdLinks = holdNearbyLinks();
    else if (!on && holdLinks) {
      holdLinks();
      holdLinks = null;
    }
  };
  const stopOutings = outings.onChange(watchOutings);
  // The routes of the outings (#131): this phone's own, sealed in the space, kept or deleted at the
  // end on the owner's word. Kept at most each minute while they grow, and as the space closes.
  let tracksDue: ReturnType<typeof setTimeout> | null = null;
  let tracksNow: Track[] | null = null;
  const saveTracksNow = () => {
    tracksDue = null;
    const all = tracksNow;
    tracksNow = null;
    if (all) void saveTracks(space, key, all).catch(() => undefined);
  };
  tracks.keep = (all) => {
    if (stopped) return;
    tracksNow = all;
    tracksDue ??= setTimeout(saveTracksNow, 60_000);
  };
  tracks.asks = (track) => {
    if (stopped) return;
    try {
      device?.outingAlarm?.(alarmIdOf(`route:${track.id}`), t('Keep the route of {outing}?', { outing: track.name }), t('Open Outings to keep it, encrypted, or delete it. Not answered within 7 days, it is deleted.'), t('Erevos: an outing'), false);
    } catch {
      // A build from before the notices.
    }
  };
  void loadTracks(space, key)
    .then((saved) => {
      if (!stopped) tracks.load(saved);
    })
    .catch(() => undefined);
  // Maps from phone to phone (#130): given by this phone while the outing goes on; brought from a
  // member who gives them, those the outing names that are missing here.
  outingShare.setWays({
    channel: chunkChannel,
    mapSource,
    keepMap: (map, bytes, until, progress, stopped) => keepGivenMap(map, bytes, until, (got) => progress(got), stopped),
    has: (id) => keptMaps().some((m) => m.id === id),
    free: () => freeRoom(),
  });
  outings.gift = (outing, from, give) => {
    if (!stopped) void outingShare.came(outing, from, give).catch(() => undefined);
  };
  const watchTracks = () => {
    const going = new Set(outings.active().map((o) => o.id));
    tracks.watch(going);
    for (const id of outingShare.givingFor()) if (!going.has(id)) void outingShare.stopGiving(id);
  };
  const stopTracks = outings.onChange(watchTracks);
  // A cry for help goes again every half a minute, whether the phone moved or not.
  const outingTick = setInterval(() => {
    const here = outings.herePlace();
    if (here && outings.active().length > 0) outings.moved(here);
    else outings.tick();
    watchTracks();
  }, 15_000);

  // The phone's place followed only while it shares, or is on an outing.
  let following = false;
  const any = () => live.any() || hiddenLive.any() || outings.open().some((o) => o.until > Date.now() || outings.mySosOf(o.id) !== null);
  const follow = () => {
    if (stopped) return;
    if (any() && !following) {
      const sharing = live.any() || hiddenLive.any();
      following = device?.startLivePlace?.(sharing ? t('You are sharing your location') : t('An outing sees where you are'), t('Tap to open Erevos.'), t('Stop sharing'), NET_EVERY) === true;
    } else if (!any() && following) {
      device?.stopLivePlace?.();
      following = false;
    }
  };
  const stopChanges = live.onChange(follow);
  const stopHidden = hiddenLive.onChange(follow);
  const stopOutingsFollow = outings.onChange(follow);
  const subscription = device?.addListener?.('onLivePlace', (event) => {
    if (event.stopped) {
      following = false;
      void live.stopAll();
      void hiddenLive.stopAll();
      // An outing still follows where the phone is, said so: it stops only by leaving it.
      if (any()) {
        follow();
        try {
          device?.outingAlarm?.(alarmIdOf('stop'), t('The outing still sees where you are'), t('Sharing with chats stopped. To stop this too, leave the outing in Outings.'), t('Erevos: an outing'), false);
        } catch {
          // A build from before the notices.
        }
      }
      return;
    }
    if (event.error) {
      following = false;
      return;
    }
    if (typeof event.lat !== 'number' || typeof event.lon !== 'number') return;
    const place = {
      lat: event.lat,
      lon: event.lon,
      ...(typeof event.acc === 'number' && event.acc >= 0 ? { acc: Math.round(event.acc) } : {}),
      ...(typeof event.alt === 'number' && event.alt > -99999 ? { alt: Math.round(event.alt) } : {}),
      at: typeof event.at === 'number' && event.at > 0 ? event.at : Date.now(),
    };
    void live.moved(place);
    void hiddenLive.moved(place);
    outings.moved(place);
    tracks.moved(outings.active(), place);
  });
  follow();
  // A share with no end asks each day whether it goes on: unanswered, it goes on, and asks again.
  const asked = new Set<string>();
  const askDue = () => {
    for (const identity of live.dueToAsk()) {
      if (asked.has(identity)) continue;
      asked.add(identity);
      const of = liveGroupOf(identity);
      const name = of ? spaceGroupsNow()?.list().find((g) => g.id === of.group)?.name || t('a group') : spaceChatsNow()?.e2e.contacts().find((c) => c.identity === identity)?.name || identity.slice(0, 8);
      ask(t('Still sharing your location?'), t('{name} has seen where you are for a day now. Go on sharing?', { name }), [
        {
          text: t('Stop sharing'),
          style: 'destructive',
          onPress: () => {
            asked.delete(identity);
            void live.stop(identity);
          },
        },
        {
          text: t('Go on'),
          onPress: () => {
            asked.delete(identity);
            live.confirm(identity);
          },
        },
      ]);
    }
  };
  const asking = setInterval(askDue, 10 * 60_000);
  return () => {
    stopped = true;
    groupStops.forEach((stop) => stop());
    stopChanges();
    stopHidden();
    stopOutingsFollow();
    stopOutings();
    stopTracks();
    if (tracksDue) clearTimeout(tracksDue);
    saveTracksNow();
    tracks.keep = null;
    tracks.asks = null;
    tracks.clear();
    outings.gift = null;
    void outingShare.clear();
    clearInterval(outingTick);
    stopRadioWatch();
    stopKeys();
    stopPublic();
    holdLinks?.();
    outings.keep = null;
    outings.alarm = null;
    try {
      device?.outingAlarmsGone?.();
    } catch {
      // A build from before the notices.
    }
    outings.setWays(null);
    outings.clear();
    subscription?.remove();
    clearInterval(asking);
    if (following) device?.stopLivePlace?.();
    live.keep = null;
    live.setWays(null);
    live.clear();
    closeMaps();
    if (nearby.cameSmall === cameByLora) nearby.cameSmall = null;
    smallWay.stop();
  };
}
