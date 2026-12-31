// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { utf8Decode, utf8Encode } from './crypto';

// The few messages of the Meshtastic client protocol that Erevos needs to send its packets over a
// Meshtastic LoRa radio (lib/lora.ts), as protobuf bytes: what the phone writes to the radio
// (ToRadio) and what it reads from it (FromRadio). The field numbers are Meshtastic's
// (meshtastic/protobufs: mesh.proto, config.proto, portnums.proto). Anything else in the
// messages is skipped.

/** Meshtastic's port for an app's own data, which other Meshtastic apps leave alone. */
export const PRIVATE_APP = 256;
/** Meshtastic's port for what a radio says of a packet: passed on by another radio, or not (Routing). */
export const ROUTING_APP = 5;
/** Meshtastic's port for a radio's settings: to the phone's own radio, it needs no key. */
export const ADMIN_APP = 6;
// The role of a radio that says nothing of itself unless asked (Config.DeviceConfig.Role), and
// GPS modes (Config.PositionConfig.GpsMode).
const CLIENT_HIDDEN = 8;
const GPS_ENABLED = 1;
export const GPS_NOT_PRESENT = 2;
/**
 * The role of a radio left up high to pass on what it hears (Role.ROUTER_LATE): it always passes a
 * packet on, after the others had their turn, whatever its port. Not REPEATER, which firmware 2.7
 * turns into CLIENT, nor ROUTER, which passes on only Meshtastic's own ports, never Erevos's.
 */
export const REPEATER = 11;
// Its name said to all in reach once a week, no more often (DeviceConfig.node_info_broadcast_secs).
const REPEATER_NAME_EVERY = 7 * 24 * 3600;
/** The Heltec Mesh Node T114's hardware (HardwareModel.HELTEC_MESH_NODE_T114): the only radio whose firmware Erevos updates. */
export const T114 = 69;
/** Meshtastic's port for where a radio is (Position). */
export const POSITION_APP = 3;
/** A plain text message, as every Meshtastic app shows it (PortNum.TEXT_MESSAGE_APP). */
export const TEXT_APP = 1;
/** Every bit of a place kept, on a channel (ModuleSettings.position_precision); 0: none said. */
const FULL_PRECISION = 32;
// Channel roles (Channel.Role).
const DISABLED = 0;
const SECONDARY = 2;
/** The node number a packet to every radio in reach goes to. */
export const BROADCAST = 0xffffffff;
/**
 * The most a packet's data carries here, so that with its port number (3 bytes for one over 127)
 * and the bitfield the radio adds it fits the 239 bytes after the header on the air: 231, less a
 * few bytes spare. Meshtastic's DATA_PAYLOAD_LEN (233) counts on a smaller port number.
 */
export const MAX_PAYLOAD = 228;
/** Asks the radio for its settings without the nodes it heard of, which can be many (firmware 2.7 on; older ones send all). */
export const CONFIG_ONLY = 69420;

/** A packet to send on the mesh: to every radio, on a channel, with data for an app's port. */
export type Outgoing = { id: number; channel: number; portnum: number; payload: Uint8Array; hopLimit: number; wantAck: boolean };

/** What a FromRadio says, of what Erevos needs. */
export type FromRadio =
  | { kind: 'myInfo'; node: number }
  | { kind: 'nodeInfo'; node: number; longName: string; shortName: string }
  | { kind: 'lora'; bytes: Uint8Array; region: number; hopLimit: number; txEnabled: boolean; txPower: number }
  | { kind: 'device'; bytes: Uint8Array; role: number }
  | { kind: 'position'; bytes: Uint8Array; gpsMode: number; fixed: boolean }
  | { kind: 'configComplete'; id: number }
  | { kind: 'queue'; res: number; free: number; packetId: number }
  | { kind: 'packet'; from: number; to: number; channel: number; id: number; portnum: number; payload: Uint8Array; snr?: number }
  | { kind: 'routing'; from: number; requestId: number; error: number }
  | { kind: 'channel'; index: number; role: number; bytes: Uint8Array; name: string; precision: number }
  | { kind: 'metadata'; version: string; hwModel: number }
  | { kind: 'rebooted' }
  | { kind: 'other' };

// Writing.

function varint(out: number[], value: number) {
  let v = Math.max(0, Math.floor(value));
  while (v >= 0x80) {
    out.push((v % 0x80) | 0x80);
    v = Math.floor(v / 0x80);
  }
  out.push(v);
}

const key = (out: number[], field: number, wire: number) => varint(out, field * 8 + wire);

function uintField(out: number[], field: number, value: number) {
  if (!value) return;
  key(out, field, 0);
  varint(out, value);
}

function fixed32Field(out: number[], field: number, value: number) {
  key(out, field, 5);
  const v = value >>> 0;
  out.push(v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, v >>> 24);
}

function bytesField(out: number[], field: number, bytes: ArrayLike<number>) {
  key(out, field, 2);
  varint(out, bytes.length);
  for (let i = 0; i < bytes.length; i++) out.push(bytes[i]);
}

/** ToRadio asking for the radio's settings, answered with config_complete_id `id` at their end. */
export function wantConfig(id: number): Uint8Array {
  const out: number[] = [];
  key(out, 3, 0);
  varint(out, id >>> 0);
  return Uint8Array.from(out);
}

/** ToRadio with a packet to every radio in reach (MeshPacket to BROADCAST, decoded Data). */
export function toRadioPacket(outgoing: Outgoing): Uint8Array {
  return toRadio(BROADCAST, outgoing);
}

/** ToRadio with a packet to one radio, `wantResponse` asking it to answer (Data.want_response). */
export function toRadioTo(to: number, outgoing: Outgoing, wantResponse = false): Uint8Array {
  return toRadio(to, outgoing, wantResponse);
}

function toRadio(to: number, { id, channel, portnum, payload, hopLimit, wantAck }: Outgoing, wantResponse = false): Uint8Array {
  const data: number[] = [];
  uintField(data, 1, portnum);
  bytesField(data, 2, payload);
  if (wantResponse) uintField(data, 3, 1);
  const packet: number[] = [];
  fixed32Field(packet, 2, to);
  uintField(packet, 3, channel);
  bytesField(packet, 4, data);
  fixed32Field(packet, 6, id);
  uintField(packet, 9, hopLimit);
  if (wantAck) uintField(packet, 10, 1);
  const out: number[] = [];
  bytesField(out, 1, packet);
  return Uint8Array.from(out);
}

// Reading.

type Field = { field: number; wire: number; value: number; bytes: Uint8Array | null };

class Reader {
  private at = 0;
  private readonly bytes: Uint8Array;

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
  }

  done() {
    return this.at >= this.bytes.length;
  }

  position() {
    return this.at;
  }

  // A varint as a number: exact up to 2^53, which covers every field read here. A negative int32
  // comes as ten bytes, and reads as a large number.
  varint(): number {
    let value = 0;
    let scale = 1;
    for (let i = 0; i < 10; i++) {
      if (this.at >= this.bytes.length) throw new Error('Cut short');
      const byte = this.bytes[this.at++];
      if (scale < 2 ** 53) value += (byte & 0x7f) * scale;
      scale *= 0x80;
      if (byte < 0x80) return value;
    }
    throw new Error('Varint too long');
  }

  take(length: number): Uint8Array {
    if (length > this.bytes.length - this.at) throw new Error('Cut short');
    const out = this.bytes.subarray(this.at, this.at + length);
    this.at += length;
    return out;
  }

  next(): Field {
    const tag = this.varint();
    const field = Math.floor(tag / 8);
    const wire = tag % 8;
    if (wire === 0) return { field, wire, value: this.varint(), bytes: null };
    if (wire === 1) {
      const b = this.take(8);
      return { field, wire, value: (b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24)) >>> 0, bytes: b };
    }
    if (wire === 2) return { field, wire, value: 0, bytes: this.take(this.varint()) };
    if (wire === 5) {
      const b = this.take(4);
      return { field, wire, value: (b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24)) >>> 0, bytes: b };
    }
    throw new Error('Unknown wire type');
  }
}

function fields(bytes: Uint8Array): Field[] {
  const reader = new Reader(bytes);
  const out: Field[] = [];
  while (!reader.done()) out.push(reader.next());
  return out;
}

const first = (list: Field[], field: number) => list.find((f) => f.field === field);
const text = (f: Field | undefined) => (f?.bytes ? utf8Decode(f.bytes) : '');

// How clearly the radio heard a packet (MeshPacket.rx_snr, a float), in dB, when it says.
function snrOf(f: Field | undefined): { snr?: number } {
  if (!f?.bytes || f.wire !== 5) return {};
  const snr = new DataView(f.bytes.buffer, f.bytes.byteOffset, 4).getFloat32(0, true);
  return Number.isFinite(snr) && snr !== 0 ? { snr: Math.round(snr * 4) / 4 } : {};
}

function packetOf(bytes: Uint8Array): FromRadio {
  const packet = fields(bytes);
  const decoded = first(packet, 4)?.bytes;
  // One the radio could not open, on a channel it does not have, comes as `encrypted` (5): not for us.
  if (!decoded) return { kind: 'other' };
  const data = fields(decoded);
  const portnum = first(data, 1)?.value ?? 0;
  // What the radio says of a packet it sent (Data.request_id, Routing.error_reason; none: passed on).
  if (portnum === ROUTING_APP) {
    const routing = fields(first(data, 2)?.bytes ?? new Uint8Array(0));
    return { kind: 'routing', from: first(packet, 1)?.value ?? 0, requestId: first(data, 6)?.value ?? 0, error: first(routing, 3)?.value ?? 0 };
  }
  return {
    kind: 'packet',
    from: first(packet, 1)?.value ?? 0,
    to: first(packet, 2)?.value ?? 0,
    channel: first(packet, 3)?.value ?? 0,
    id: first(packet, 6)?.value ?? 0,
    portnum,
    payload: first(data, 2)?.bytes?.slice() ?? new Uint8Array(0),
    ...snrOf(first(packet, 8)),
  };
}

/** Reads a FromRadio, or says it was nothing Erevos uses. Throws on bytes that are no protobuf. */
export function readFromRadio(bytes: Uint8Array): FromRadio {
  for (const f of fields(bytes)) {
    if (f.field === 2 && f.bytes) return packetOf(f.bytes);
    if (f.field === 3 && f.bytes) return { kind: 'myInfo', node: first(fields(f.bytes), 1)?.value ?? 0 };
    if (f.field === 4 && f.bytes) {
      const info = fields(f.bytes);
      const user = first(info, 2)?.bytes;
      const said = user ? fields(user) : [];
      return { kind: 'nodeInfo', node: first(info, 1)?.value ?? 0, longName: text(first(said, 2)), shortName: text(first(said, 3)) };
    }
    if (f.field === 5 && f.bytes) {
      // Config: of its settings, the LoRa ones (6), and those that say who and where it is.
      const config = fields(f.bytes);
      const lora = first(config, 6)?.bytes;
      const device = first(config, 1)?.bytes;
      const position = first(config, 2)?.bytes;
      if (lora) {
        const set = fields(lora);
        // tx_enabled (9) is false unless set, and the Meshtastic app sets it when it sets the region.
        // tx_power (10) is an int32: 0 is the most the region allows, and a negative one reads large.
        const power = first(set, 10)?.value ?? 0;
        return {
          kind: 'lora',
          bytes: lora.slice(),
          region: first(set, 7)?.value ?? 0,
          hopLimit: first(set, 8)?.value ?? 0,
          txEnabled: first(set, 9)?.value === 1,
          txPower: power > 0x7fffffff ? 0 : power,
        };
      }
      if (device) return { kind: 'device', bytes: device.slice(), role: first(fields(device), 1)?.value ?? 0 };
      if (position) {
        const set = fields(position);
        return { kind: 'position', bytes: position.slice(), gpsMode: first(set, 13)?.value ?? 0, fixed: first(set, 3)?.value === 1 };
      }
      return { kind: 'other' };
    }
    if (f.field === 10 && f.bytes) {
      // A channel (Channel): its index, role, name and how much of a place it says.
      const channel = fields(f.bytes);
      const settings = fields(first(channel, 2)?.bytes ?? new Uint8Array(0));
      const module = fields(first(settings, 7)?.bytes ?? new Uint8Array(0));
      return { kind: 'channel', index: first(channel, 1)?.value ?? 0, role: first(channel, 3)?.value ?? 0, bytes: f.bytes.slice(), name: text(first(settings, 3)), precision: first(module, 1)?.value ?? 0 };
    }
    if (f.field === 13 && f.bytes) {
      // What the radio is (DeviceMetadata): its firmware's version, and its hardware.
      const meta = fields(f.bytes);
      return { kind: 'metadata', version: text(first(meta, 1)), hwModel: first(meta, 9)?.value ?? 0 };
    }
    if (f.field === 7 && f.wire === 0) return { kind: 'configComplete', id: f.value };
    if (f.field === 8) return { kind: 'rebooted' };
    if (f.field === 11 && f.bytes) {
      const queue = fields(f.bytes);
      const res = first(queue, 1)?.value ?? 0;
      return { kind: 'queue', res: res > 0x7fffffff ? -1 : res, free: first(queue, 2)?.value ?? 0, packetId: first(queue, 4)?.value ?? 0 };
    }
  }
  return { kind: 'other' };
}

// The radio's own settings.

// A message as it was, but with a varint field set anew: left out when 0, as protobuf has it.
function withVarint(bytes: Uint8Array, field: number, value: number): Uint8Array {
  const reader = new Reader(bytes);
  const out: number[] = [];
  while (!reader.done()) {
    const start = reader.position();
    const f = reader.next();
    if (f.field !== field) for (const b of bytes.subarray(start, reader.position())) out.push(b);
  }
  uintField(out, field, value);
  return Uint8Array.from(out);
}

// A message as it was, but with a message field made anew from what it was (empty when it was not there).
function withMessage(bytes: Uint8Array, field: number, change: (inner: Uint8Array) => Uint8Array): Uint8Array {
  const reader = new Reader(bytes);
  const out: number[] = [];
  let inner: Uint8Array = new Uint8Array(0);
  while (!reader.done()) {
    const start = reader.position();
    const f = reader.next();
    if (f.field === field && f.bytes) inner = f.bytes;
    else for (const b of bytes.subarray(start, reader.position())) out.push(b);
  }
  bytesField(out, field, change(inner));
  return Uint8Array.from(out);
}

/** A setting for the phone's own radio, in an AdminMessage. */
export type Admin = { begin: true } | { commit: true } | { removeFixedPosition: true } | { device: Uint8Array } | { position: Uint8Array } | { lora: Uint8Array } | { channel: Uint8Array };

/** A channel (Channel) as it was, saying no place on it (position_precision 0): the public one. */
export function channelWithoutPlace(channel: Uint8Array): Uint8Array {
  return withMessage(channel, 2, (settings) => withMessage(settings, 7, (module) => withVarint(module, 1, 0)));
}

/** An outing's channel (lib/outing.ts), at `index`: its key and name, places said whole on it, so a radio can be asked where it is there. */
export function outingChannel(index: number, psk: Uint8Array, name: string): Uint8Array {
  const module: number[] = [];
  uintField(module, 1, FULL_PRECISION);
  const settings: number[] = [];
  bytesField(settings, 2, psk);
  bytesField(settings, 3, utf8Encode(name));
  bytesField(settings, 7, module);
  const channel: number[] = [];
  uintField(channel, 1, index);
  bytesField(channel, 2, settings);
  uintField(channel, 3, SECONDARY);
  return Uint8Array.from(channel);
}

/** No channel at `index` any more. */
export function noChannel(index: number): Uint8Array {
  const channel: number[] = [];
  uintField(channel, 1, index);
  uintField(channel, 3, DISABLED);
  return Uint8Array.from(channel);
}

/** A place as Meshtastic says it (Position): degrees × 10⁷, metres, seconds. */
export function positionBytes(place: { lat: number; lon: number; alt?: number; at: number }): Uint8Array {
  const out: number[] = [];
  key(out, 1, 5);
  const lat = Math.round(place.lat * 1e7) >>> 0;
  out.push(lat & 0xff, (lat >>> 8) & 0xff, (lat >>> 16) & 0xff, lat >>> 24);
  key(out, 2, 5);
  const lon = Math.round(place.lon * 1e7) >>> 0;
  out.push(lon & 0xff, (lon >>> 8) & 0xff, (lon >>> 16) & 0xff, lon >>> 24);
  if (place.alt !== undefined && place.alt > 0) uintField(out, 3, Math.round(place.alt));
  fixed32Field(out, 4, Math.floor(place.at / 1000));
  return Uint8Array.from(out);
}

/** A Position read: null when it says no place. */
export function readPosition(bytes: Uint8Array): { lat: number; lon: number; alt?: number; at: number } | null {
  try {
    const list = fields(bytes);
    const lat = first(list, 1);
    const lon = first(list, 2);
    if (!lat?.bytes || !lon?.bytes) return null;
    const signed = (f: Field) => f.value | 0;
    const place = { lat: signed(lat) / 1e7, lon: signed(lon) / 1e7 };
    if ((place.lat === 0 && place.lon === 0) || Math.abs(place.lat) > 90 || Math.abs(place.lon) > 180) return null;
    const alt = first(list, 3)?.value;
    const time = first(list, 4)?.value ?? 0;
    return { ...place, ...(alt !== undefined && alt < 0x7fffffff ? { alt } : {}), at: time * 1000 };
  } catch {
    return null;
  }
}

/** What can be changed of the radio's LoRa settings here. */
export type LoraChange = { region?: number; hopLimit?: number; txPower?: number; transmits?: boolean; air?: LoraAir };

/**
 * What two radios must have alike to hear each other at all (LoRaConfig): the region, and how the
 * bytes are put on the air: a preset (`preset` 1, `modem` which), or its own bandwidth, spreading
 * factor and coding rate; and the frequency slot, 0 for the one the first channel's name gives.
 */
export type LoraAir = { region: number; preset: number; modem: number; bandwidth: number; spread: number; coding: number; slot: number };

/** What of a radio's LoRa settings (Config.lora, as it sent them) others must have alike. */
export function airOf(lora: Uint8Array): LoraAir {
  const set = fields(lora);
  const v = (field: number) => first(set, field)?.value ?? 0;
  return { region: v(7), preset: v(1), modem: v(2), bandwidth: v(3), spread: v(4), coding: v(5), slot: v(11) };
}

/**
 * The radio's LoRa settings (Config.lora, as it sent them) with these changed, the rest as it was.
 * A new region also sets the power to the most that region allows (0), as the radio keeps the old
 * region's limit otherwise, and lets it send, as Meshtastic's own app does when it sets the region.
 */
export function loraWith(lora: Uint8Array, change: LoraChange): Uint8Array {
  let out = lora;
  if (change.region !== undefined) {
    out = withVarint(withVarint(withVarint(out, 7, change.region), 10, 0), 9, 1);
  }
  if (change.air) {
    const { preset, modem, bandwidth, spread, coding, slot } = change.air;
    for (const [field, value] of [[1, preset], [2, modem], [3, bandwidth], [4, spread], [5, coding], [11, slot]] as const) out = withVarint(out, field, value);
  }
  if (change.hopLimit !== undefined) out = withVarint(out, 8, Math.min(7, Math.max(1, change.hopLimit)));
  if (change.txPower !== undefined) out = withVarint(out, 10, Math.min(30, Math.max(0, change.txPower)));
  if (change.transmits !== undefined) out = withVarint(out, 9, change.transmits ? 1 : 0);
  // The region's duty cycle is never overridden (LoRaConfig.override_duty_cycle): air is shared.
  return withVarint(out, 12, 0);
}

/**
 * The radio's device and position settings (Config.device, Config.position, as it sent them) made
 * quiet: the role that says nothing of itself unless asked (Client hidden), its GPS off and no fixed
 * position, the rest as it was. The settings to send, or null when it is quiet already.
 */
export function quieted(device: Uint8Array, position: Uint8Array, want: { repeater?: boolean; gps?: boolean } = {}): Admin[] | null {
  const role = first(fields(device), 1)?.value ?? 0;
  const set = fields(position);
  const gps = first(set, 13)?.value ?? 0;
  const fixed = first(set, 3)?.value === 1;
  // Its GPS on only while asked for (an outing), and never one it does not have.
  const gpsWanted = gps === GPS_NOT_PRESENT ? GPS_NOT_PRESENT : want.gps ? GPS_ENABLED : 0;
  const roleWanted = want.repeater ? REPEATER : CLIENT_HIDDEN;
  // A repeater passes on every packet (rebroadcast_mode ALL) and says its name seldom.
  const set6 = first(fields(device), 6)?.value ?? 0;
  const set7 = first(fields(device), 7)?.value ?? 0;
  const repeaterSet = !want.repeater || (set6 === 0 && set7 >= REPEATER_NAME_EVERY);
  if (role === roleWanted && repeaterSet && gps === gpsWanted && !fixed) return null;
  const quietPosition = withVarint(withVarint(position, 13, gpsWanted), 3, 0);
  const deviceWanted = want.repeater ? withVarint(withVarint(withVarint(device, 1, roleWanted), 6, 0), 7, REPEATER_NAME_EVERY) : withVarint(device, 1, roleWanted);
  // Position first: the role's own defaults, set with it, then stay.
  return [...(fixed ? [{ removeFixedPosition: true as const }] : []), { position: quietPosition }, { device: deviceWanted }];
}

/**
 * The settings to put back on a radio made quiet, as they were before (Config.device and
 * Config.position). A fixed position was removed with its place, so it stays off: it is set again
 * in the Meshtastic app.
 */
export function restored(device: Uint8Array, position: Uint8Array): Admin[] {
  // Position first, as the role, set back, may change it.
  return [{ position: withVarint(position, 3, 0) }, { device }];
}

/** ToRadio with a setting for the phone's own radio, node `node`, which takes it with no key. */
export function toRadioAdmin(node: number, id: number, admin: Admin): Uint8Array {
  const message: number[] = [];
  if ('begin' in admin) uintField(message, 64, 1);
  else if ('commit' in admin) uintField(message, 65, 1);
  else if ('removeFixedPosition' in admin) uintField(message, 42, 1);
  else if ('channel' in admin) bytesField(message, 33, admin.channel);
  else {
    const config: number[] = [];
    if ('lora' in admin) bytesField(config, 6, admin.lora);
    else bytesField(config, 'device' in admin ? 1 : 2, 'device' in admin ? admin.device : admin.position);
    bytesField(message, 34, config);
  }
  return toRadio(node, { id, channel: 0, portnum: ADMIN_APP, payload: Uint8Array.from(message), hopLimit: 0, wantAck: false });
}

// The other side, for the checks: what the radio sends to the phone.

/** FromRadio bytes as a Meshtastic radio sends them, for the checks' radio (checks/lora.check.ts). */
export const fromRadio = {
  myInfo(node: number): Uint8Array {
    const info: number[] = [];
    uintField(info, 1, node);
    const out: number[] = [];
    bytesField(out, 3, info);
    return Uint8Array.from(out);
  },
  nodeInfo(node: number, longName: string, shortName: string): Uint8Array {
    const user: number[] = [];
    bytesField(user, 1, utf8Encode(`!${node.toString(16).padStart(8, '0')}`));
    bytesField(user, 2, utf8Encode(longName));
    bytesField(user, 3, utf8Encode(shortName));
    const info: number[] = [];
    uintField(info, 1, node);
    bytesField(info, 2, user);
    const out: number[] = [];
    bytesField(out, 4, info);
    return Uint8Array.from(out);
  },
  lora(region: number, hopLimit: number, txEnabled = true, txPower = 0): Uint8Array {
    const lora: number[] = [];
    uintField(lora, 1, 1);
    uintField(lora, 7, region);
    uintField(lora, 8, hopLimit);
    if (txEnabled) uintField(lora, 9, 1);
    uintField(lora, 10, txPower);
    const config: number[] = [];
    bytesField(config, 6, lora);
    const out: number[] = [];
    bytesField(out, 5, config);
    return Uint8Array.from(out);
  },
  /** Config.device with a role and node_info_broadcast_secs, and Config.position with GPS mode and a fixed position. */
  device(role: number, nodeInfoSecs = 10800): Uint8Array {
    const device: number[] = [];
    uintField(device, 1, role);
    uintField(device, 7, nodeInfoSecs);
    const config: number[] = [];
    bytesField(config, 1, device);
    const out: number[] = [];
    bytesField(out, 5, config);
    return Uint8Array.from(out);
  },
  position(gpsMode: number, fixed: boolean, broadcastSecs = 900): Uint8Array {
    const position: number[] = [];
    uintField(position, 1, broadcastSecs);
    if (fixed) uintField(position, 3, 1);
    uintField(position, 13, gpsMode);
    const config: number[] = [];
    bytesField(config, 2, position);
    const out: number[] = [];
    bytesField(out, 5, config);
    return Uint8Array.from(out);
  },
  /** FromRadio with Config.device (1), Config.position (2) or Config.lora (6) as these bytes say it. */
  config(which: 1 | 2 | 6, bytes: Uint8Array): Uint8Array {
    const config: number[] = [];
    bytesField(config, which, bytes);
    const out: number[] = [];
    bytesField(out, 5, config);
    return Uint8Array.from(out);
  },
  /** A varint field of a message, 0 when left out. */
  field(bytes: Uint8Array, field: number): number {
    return first(fields(bytes), field)?.value ?? 0;
  },
  configComplete(id: number): Uint8Array {
    const out: number[] = [];
    key(out, 7, 0);
    varint(out, id >>> 0);
    return Uint8Array.from(out);
  },
  queue(res: number, free: number, packetId: number): Uint8Array {
    const queue: number[] = [];
    uintField(queue, 1, res);
    uintField(queue, 2, free);
    uintField(queue, 3, 16);
    uintField(queue, 4, packetId);
    const out: number[] = [];
    bytesField(out, 11, queue);
    return Uint8Array.from(out);
  },
  /** What a radio (`node`) says of the packet `requestId` it sent: error 0, another radio passed it on. */
  routing(node: number, requestId: number, error: number): Uint8Array {
    const routing: number[] = [];
    if (error) uintField(routing, 3, error);
    const data: number[] = [];
    uintField(data, 1, ROUTING_APP);
    bytesField(data, 2, routing);
    fixed32Field(data, 6, requestId);
    const packet: number[] = [];
    fixed32Field(packet, 1, node);
    fixed32Field(packet, 2, node);
    bytesField(packet, 4, data);
    const out: number[] = [];
    bytesField(out, 2, packet);
    return Uint8Array.from(out);
  },
  /** A packet the radio heard, from `from`, as ToRadio of the phone that sent it had it. */
  heard(from: number, toRadio: Uint8Array): Uint8Array {
    const sent = fields(toRadio);
    const packet = first(sent, 1)?.bytes;
    if (!packet) throw new Error('No packet in it');
    const out: number[] = [];
    const heard: number[] = [];
    fixed32Field(heard, 1, from);
    for (let i = 0; i < packet.length; i++) heard.push(packet[i]);
    bytesField(out, 2, heard);
    return Uint8Array.from(out);
  },
  /** What the phone wrote: a want_config_id, or a packet's id and data. */
  read(toRadio: Uint8Array): { wantConfig: number } | { to: number; id: number; channel: number; portnum: number; payload: Uint8Array; hopLimit: number; wantAck: boolean } {
    const sent = fields(toRadio);
    const want = first(sent, 3);
    if (want) return { wantConfig: want.value };
    const packet = fields(first(sent, 1)?.bytes ?? new Uint8Array(0));
    const data = fields(first(packet, 4)?.bytes ?? new Uint8Array(0));
    return {
      to: first(packet, 2)?.value ?? 0,
      id: first(packet, 6)?.value ?? 0,
      channel: first(packet, 3)?.value ?? 0,
      portnum: first(data, 1)?.value ?? 0,
      payload: first(data, 2)?.bytes?.slice() ?? new Uint8Array(0),
      hopLimit: first(packet, 9)?.value ?? 0,
      wantAck: first(packet, 10)?.value === 1,
    };
  },
  /** What an AdminMessage the phone wrote sets: as `Admin`, the configs' role, GPS mode and fixed position read. */
  admin(payload: Uint8Array): {
    begin?: true;
    commit?: true;
    removeFixedPosition?: true;
    role?: number;
    gpsMode?: number;
    fixed?: boolean;
    device?: Uint8Array;
    position?: Uint8Array;
    lora?: { bytes: Uint8Array; region: number; hopLimit: number; txPower: number; txEnabled: boolean; usePreset: number };
  } {
    const message = fields(payload);
    if (first(message, 64)) return { begin: true };
    if (first(message, 65)) return { commit: true };
    if (first(message, 42)) return { removeFixedPosition: true };
    const config = fields(first(message, 34)?.bytes ?? new Uint8Array(0));
    const device = first(config, 1)?.bytes;
    if (device) return { device: device.slice(), role: first(fields(device), 1)?.value ?? 0 };
    const lora = first(config, 6)?.bytes;
    if (lora) {
      const set = fields(lora);
      const v = (field: number) => first(set, field)?.value ?? 0;
      return { lora: { bytes: lora.slice(), region: v(7), hopLimit: v(8), txPower: v(10), txEnabled: v(9) === 1, usePreset: v(1) } };
    }
    const position = first(config, 2)?.bytes ?? new Uint8Array(0);
    const set = fields(position);
    return { position: position.slice(), gpsMode: first(set, 13)?.value ?? 0, fixed: first(set, 3)?.value === 1 };
  },
};
