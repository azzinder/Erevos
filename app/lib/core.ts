// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { setHardKey, sha256Bytes, utf8Decode, utf8Encode } from './crypto';
import { t } from './i18n';
import { KeptKey, type FileKeys, type StoreKey } from './store-key';
// The Erevos core (Rust, crates/erevos-ffi): PQXDH to start a conversation and the double ratchet
// for every message after it. The app plugs in the core at startup: the Android module
// (modules/erevos-core), or for checks under Node the same core built to WebAssembly. The core
// keeps nothing between calls. What it returns, the app keeps sealed and passes in again.
// Self-contained on purpose, so it can run under plain Node for checks.

/** The core's calls, as both the Android module and the WebAssembly build give them. */
export interface Core {
  accountNew(): Promise<Uint8Array>;
  accountBundle(account: Uint8Array): Promise<Uint8Array>;
  accountIdentity(account: Uint8Array): Promise<Uint8Array>;
  bundleIdentity(bundle: Uint8Array): Promise<Uint8Array>;
  conversationStart(account: Uint8Array, bundle: Uint8Array, plaintext: Uint8Array): Promise<Uint8Array>;
  conversationAccept(account: Uint8Array, packet: Uint8Array): Promise<Uint8Array>;
  conversationSeal(conversation: Uint8Array, plaintext: Uint8Array): Promise<Uint8Array>;
  conversationOpen(conversation: Uint8Array, packet: Uint8Array): Promise<Uint8Array>;
  conversationPeer(conversation: Uint8Array): Promise<Uint8Array>;
  /** Missing in a build made before conversations were made safe after a restore. */
  conversationRestored?(conversation: Uint8Array): Promise<Uint8Array>;
  /** Missing in a build made before a restored conversation could be held (conversation_hold). */
  conversationHold?(conversation: Uint8Array): Promise<Uint8Array>;
  /** The post-quantum ratchet (crates/erevos-core spqr). Missing in a build made before it. */
  conversationEnablePq?(conversation: Uint8Array): Promise<Uint8Array>;
  conversationPq?(conversation: Uint8Array): Promise<Uint8Array>;
  /** The vault (crates/erevos-ffi/src/vault.rs, docs/vault.md): the account's and conversations' secret
   *  keys kept in the core while a space is open, the app holding handles and sealed states only.
   *  Missing in a build made before it. */
  vaultOpen?(storageKey: Uint8Array): Promise<Uint8Array>;
  /** The same with a storage key kept in the core (lib/store-key.ts), by its number. */
  vaultOpenKept?(number: Uint8Array): Promise<Uint8Array>;
  vaultClose?(vault: Uint8Array): Promise<Uint8Array>;
  vaultCloseAll?(nothing: Uint8Array): Promise<Uint8Array>;
  vaultForget?(handle: Uint8Array): Promise<Uint8Array>;
  vaultAccountNew?(vault: Uint8Array): Promise<Uint8Array>;
  vaultAccountLoad?(vault: Uint8Array, sealed: Uint8Array): Promise<Uint8Array>;
  vaultAccountImport?(vault: Uint8Array, secret: Uint8Array): Promise<Uint8Array>;
  vaultAccountBundle?(account: Uint8Array): Promise<Uint8Array>;
  vaultAccountIdentity?(account: Uint8Array): Promise<Uint8Array>;
  vaultAccountSign?(account: Uint8Array, context: Uint8Array, message: Uint8Array): Promise<Uint8Array>;
  vaultAccountSignPq?(account: Uint8Array, context: Uint8Array, message: Uint8Array): Promise<Uint8Array>;
  vaultAccountPqKey?(account: Uint8Array): Promise<Uint8Array>;
  vaultAccountBind?(account: Uint8Array): Promise<Uint8Array>;
  vaultAccountPacketKey?(account: Uint8Array, identity: Uint8Array): Promise<Uint8Array>;
  vaultAccountPrekeys?(account: Uint8Array): Promise<Uint8Array>;
  vaultPrekeysImport?(account: Uint8Array, secret: Uint8Array): Promise<Uint8Array>;
  vaultConversationLoad?(vault: Uint8Array, sealed: Uint8Array): Promise<Uint8Array>;
  vaultConversationImport?(vault: Uint8Array, secret: Uint8Array): Promise<Uint8Array>;
  vaultConversationStart?(account: Uint8Array, bundle: Uint8Array, plaintext: Uint8Array): Promise<Uint8Array>;
  vaultConversationAccept?(account: Uint8Array, packet: Uint8Array): Promise<Uint8Array>;
  vaultConversationAcceptAny?(account: Uint8Array, prekeys: Uint8Array, packet: Uint8Array): Promise<Uint8Array>;
  vaultConversationSeal?(conversation: Uint8Array, plaintext: Uint8Array): Promise<Uint8Array>;
  vaultConversationOpen?(conversation: Uint8Array, packet: Uint8Array): Promise<Uint8Array>;
  vaultConversationRestored?(conversation: Uint8Array): Promise<Uint8Array>;
  vaultConversationHold?(conversation: Uint8Array): Promise<Uint8Array>;
  vaultConversationEnablePq?(conversation: Uint8Array): Promise<Uint8Array>;
  vaultConversationPq?(conversation: Uint8Array): Promise<Uint8Array>;
  vaultConversationPeer?(conversation: Uint8Array): Promise<Uint8Array>;
  vaultConversationReseal?(from: Uint8Array, sealed: Uint8Array, to: Uint8Array): Promise<Uint8Array>;
  vaultGroupNew?(vault: Uint8Array, about: Uint8Array): Promise<Uint8Array>;
  vaultGroupImport?(vault: Uint8Array, state: Uint8Array): Promise<Uint8Array>;
  vaultGroupExport?(vault: Uint8Array, sealed: Uint8Array): Promise<Uint8Array>;
  vaultGroup?(vault: Uint8Array, call: Uint8Array, sealed: Uint8Array, args: Uint8Array): Promise<Uint8Array>;
  packetKind(packet: Uint8Array): Promise<number>;
  firstMessageId(packet: Uint8Array): Promise<Uint8Array>;
  safetyNumber(ours: Uint8Array, theirs: Uint8Array): Promise<string>;
  importChats(name: Uint8Array, data: Uint8Array): Promise<Uint8Array>;
  /** Missing in a build made before two-hop sending. */
  relaySeal?(relayKey: Uint8Array, senderId: Uint8Array, message: Uint8Array): Promise<Uint8Array>;
  sealPublic?(secret: Uint8Array): Promise<Uint8Array>;
  /** Pairing by a short code (crates/erevos-core cpace, lib/pair-code.ts). Missing in a build made before it. */
  pairStart?(code: Uint8Array, channel: Uint8Array, session: Uint8Array): Promise<Uint8Array>;
  pairFinish?(secret: Uint8Array, session: Uint8Array, started: Uint8Array, answered: Uint8Array, ownStarted: Uint8Array): Promise<Uint8Array>;
  pairConfirm?(key: Uint8Array, started: Uint8Array): Promise<Uint8Array>;
  pairConfirmed?(key: Uint8Array, started: Uint8Array, tag: Uint8Array): Promise<Uint8Array>;
  /** A voice message's voice changed (crates/erevos-core voice_shift, lib/voice-change.ts). Missing in a build made before it. */
  voiceChange?(pcm: Uint8Array, rate: Uint8Array, kind: Uint8Array): Promise<Uint8Array>;
  /** A voice message written out (crates/erevos-speech, lib/speech.ts): Android only. Missing in a build made before it. */
  speechText?(path: Uint8Array, pcm: Uint8Array, rate: Uint8Array, language: Uint8Array): Promise<Uint8Array>;
  speechLetGo?(nothing: Uint8Array): Promise<Uint8Array>;
  /** A message translated (crates/erevos-speech marian.rs, lib/translate.ts): Android only. Missing in a build made before it. */
  translateText?(path: Uint8Array, from: Uint8Array, to: Uint8Array, text: Uint8Array): Promise<Uint8Array>;
  translateLetGo?(nothing: Uint8Array): Promise<Uint8Array>;
  sealOpen?(secret: Uint8Array, sealed: Uint8Array): Promise<Uint8Array>;
  /** The keys of a channel to a relay (crates/erevos-core relay_channel), phone to relay then relay
   *  to phone, 32 bytes each, once the relay's answer proves it holds `relayKey`'s secret; throws
   *  when it does not. Missing in a build made before the channel. */
  relayChannelKeys?(relayKey: Uint8Array, secret: Uint8Array, answer: Uint8Array): Promise<Uint8Array>;
  /** The ML-KEM key of a relay from its answer to PQ_KEY (crates/erevos-core relay_seal). Missing in a build made before it. */
  relayPqKey?(relayKey: Uint8Array, secret: Uint8Array, answer: Uint8Array): Promise<Uint8Array>;
  /** Argon2id for keys from passwords (lib/crypto.ts hardKey); `cost` is the memory in KiB and the
   *  passes, 4 bytes each, big-endian. Missing in a build made before it. */
  hardKey?(input: Uint8Array, salt: Uint8Array, cost: Uint8Array): Promise<Uint8Array>;
  /** AES-256-GCM, at once (not a promise): what was sealed, then the 16-byte tag. Android only,
   *  for lib/crypto-setup.native.ts; missing in a build made before it. */
  gcmSeal?(key: Uint8Array, nonce: Uint8Array, data: Uint8Array): Uint8Array;
  /** Opens what gcmSeal sealed, at once; throws when anything was changed. */
  gcmOpen?(key: Uint8Array, nonce: Uint8Array, sealed: Uint8Array): Uint8Array;
  /** One message of a channel to a relay sealed (`seal` [1]) or opened ([0]), at once; `count` is the
   *  8 bytes of how many went before it (crates/erevos-ffi channel_crypt). Android only; missing in
   *  a build made before it. */
  channelCrypt?(key: Uint8Array, count: Uint8Array, seal: Uint8Array, data: Uint8Array): Uint8Array;
  /** SHA-256, at once. */
  sha256?(data: Uint8Array): Uint8Array;
  /** SHA-256 of a large file piece by piece: a number to add pieces to, then the hash. */
  sha256Start?(): number;
  sha256Add?(id: number, data: Uint8Array): void;
  sha256End?(id: number): Uint8Array;
  /** PBKDF2-HMAC-SHA256; `cost` is the rounds and the bytes wanted, 4 bytes each, big-endian. */
  pbkdf2Sha256?(password: Uint8Array, salt: Uint8Array, cost: Uint8Array): Promise<Uint8Array>;
  /** One byte, 1 when `signature` is the Ed25519 signature of `message` by `key`. Missing in a build made before it. */
  signatureVerify?(key: Uint8Array, message: Uint8Array, signature: Uint8Array): Promise<Uint8Array>;
  /** Fresh prekeys signed by the account (their secret, then their bundle), and accepting a first
   *  packet with any of them or the contact link's: missing in a build made before prekeys changed. */
  accountPrekeys?(account: Uint8Array): Promise<Uint8Array>;
  conversationAcceptAny?(account: Uint8Array, prekeys: Uint8Array, packet: Uint8Array): Promise<Uint8Array>;
  /** An account's Ed25519 signature of `message` under `context`, and the check of one against a
   *  bundle (its identity key, or nothing when it does not hold): missing in a build made before
   *  linked devices that work with the primary off (docs/multi-device.md). */
  accountSign?(account: Uint8Array, context: Uint8Array, message: Uint8Array): Promise<Uint8Array>;
  bundleVerify?(bundle: Uint8Array, context: Uint8Array, message: Uint8Array, signature: Uint8Array): Promise<Uint8Array>;
  accountSignPq?(account: Uint8Array, context: Uint8Array, message: Uint8Array): Promise<Uint8Array>;
  accountPqKey?(account: Uint8Array): Promise<Uint8Array>;
  pqKeyOf?(identity: Uint8Array, statement: Uint8Array): Promise<Uint8Array>;
  pqVerify?(key: Uint8Array, context: Uint8Array, message: Uint8Array, signature: Uint8Array): Promise<Uint8Array>;
  accountBind?(account: Uint8Array): Promise<Uint8Array>;
  bundleBound?(bundle: Uint8Array, signature: Uint8Array): Promise<Uint8Array>;
  /** Coupons for a token on a second relay (crates/erevos-core/src/coupon.rs): missing in a build made before them. */
  couponBlind?(spki: Uint8Array, nonce: Uint8Array): Promise<Uint8Array>;
  couponFinalize?(spki: Uint8Array, blindSignature: Uint8Array, secret: Uint8Array, randomizer: Uint8Array, nonce: Uint8Array): Promise<Uint8Array>;
  /** Group chats (crates/erevos-group): missing in a build made before them. */
  groupNew?(about: Uint8Array): Promise<Uint8Array>;
  groupKeyPackage?(state: Uint8Array): Promise<Uint8Array>;
  groupSetAbout?(state: Uint8Array, about: Uint8Array): Promise<Uint8Array>;
  groupCreate?(state: Uint8Array): Promise<Uint8Array>;
  groupAdd?(state: Uint8Array, id: Uint8Array, keyPackage: Uint8Array): Promise<Uint8Array>;
  groupRemove?(state: Uint8Array, id: Uint8Array, leaf: Uint8Array): Promise<Uint8Array>;
  groupCommitPending?(state: Uint8Array, id: Uint8Array): Promise<Uint8Array>;
  groupJoin?(state: Uint8Array, welcome: Uint8Array): Promise<Uint8Array>;
  groupSeal?(state: Uint8Array, id: Uint8Array, text: Uint8Array): Promise<Uint8Array>;
  groupLeave?(state: Uint8Array, id: Uint8Array): Promise<Uint8Array>;
  groupForget?(state: Uint8Array, id: Uint8Array): Promise<Uint8Array>;
  groupMembers?(state: Uint8Array, id: Uint8Array): Promise<Uint8Array>;
  groupOf?(message: Uint8Array): Promise<Uint8Array>;
  groupOpen?(state: Uint8Array, message: Uint8Array): Promise<Uint8Array>;
  /** Public groups (docs/public-groups.md): missing in a build made before them. */
  groupNewSigner?(state: Uint8Array): Promise<Uint8Array>;
  groupKeyPackageAs?(state: Uint8Array, key: Uint8Array, about: Uint8Array): Promise<Uint8Array>;
  groupCreatePublic?(state: Uint8Array, key: Uint8Array, about: Uint8Array, rules: Uint8Array): Promise<Uint8Array>;
  groupRules?(state: Uint8Array, id: Uint8Array): Promise<Uint8Array>;
  groupCommit?(state: Uint8Array, id: Uint8Array, keyPackages: Uint8Array, removes: Uint8Array, rules: Uint8Array): Promise<Uint8Array>;
  groupPackageAbout?(keyPackage: Uint8Array): Promise<Uint8Array>;
  groupEpoch?(message: Uint8Array): Promise<Uint8Array>;
  /** New keys in groups (lib/groups.ts RENEW_EVERY): missing in a build made before them. */
  groupRenewal?(state: Uint8Array, id: Uint8Array, about: Uint8Array): Promise<Uint8Array>;
  groupRenew?(state: Uint8Array, id: Uint8Array, leaf: Uint8Array, keyPackage: Uint8Array): Promise<Uint8Array>;
  groupSelfUpdate?(state: Uint8Array, id: Uint8Array): Promise<Uint8Array>;
  /** The keeper's new keys saying a new `about` of its leaf: missing in a build made before queues moved (lib/queue-move.ts). */
  groupSelfUpdateAs?(state: Uint8Array, id: Uint8Array, about: Uint8Array): Promise<Uint8Array>;
  groupRejoin?(state: Uint8Array, id: Uint8Array, welcome: Uint8Array): Promise<Uint8Array>;
  /** Post-quantum groups (#228): missing in a build made before them. */
  groupKeyPackagePq?(state: Uint8Array): Promise<Uint8Array>;
  groupCreatePq?(state: Uint8Array): Promise<Uint8Array>;
  groupPq?(state: Uint8Array, id: Uint8Array): Promise<Uint8Array>;
  groupMove?(state: Uint8Array, id: Uint8Array, keyPackages: Uint8Array): Promise<Uint8Array>;
  groupJoinMoved?(state: Uint8Array, id: Uint8Array, welcome: Uint8Array): Promise<Uint8Array>;
  groupJoinAs?(state: Uint8Array, id: Uint8Array, welcome: Uint8Array): Promise<Uint8Array>;
  groupRenewalPq?(state: Uint8Array, id: Uint8Array, about: Uint8Array): Promise<Uint8Array>;
  groupSettle?(state: Uint8Array, id: Uint8Array): Promise<Uint8Array>;
  groupIn?(state: Uint8Array, message: Uint8Array): Promise<Uint8Array>;
  /** Public groups that are post-quantum, and a post-quantum group that grows to a classic one: missing in a build made before them. */
  groupKeyPackageAsPq?(state: Uint8Array, key: Uint8Array, about: Uint8Array): Promise<Uint8Array>;
  groupCreatePublicPq?(state: Uint8Array, key: Uint8Array, about: Uint8Array, rules: Uint8Array): Promise<Uint8Array>;
  groupGrow?(state: Uint8Array, id: Uint8Array, keyPackages: Uint8Array): Promise<Uint8Array>;
  groupJoinPublicAs?(state: Uint8Array, id: Uint8Array, welcome: Uint8Array): Promise<Uint8Array>;
  /** Relay requests through Tor: only in the Android app, and not in a build made before it. Bridges one per line. */
  torStart?(bridges: string): Promise<void>;
  torStatus?(): Promise<string>;
  torStop?(): Promise<void>;
  /** The VPN for the app alone (crates/erevos-vpn, lib/vpn.ts): only in the Android app, and not in a build made before it. Settings, status and the question are JSON. */
  vpnStart?(settings: string): Promise<void>;
  vpnStop?(forget: boolean): Promise<void>;
  vpnStatus?(): Promise<string>;
  vpnAgain?(): Promise<void>;
  vpnSeen?(ask: string): Promise<string>;
  /** The VPN's door for what speaks SOCKS5: JSON {port, password}, '' while no VPN is wanted; not in a build made before it. */
  vpnSocks?(): Promise<string>;
  /** A port on this device that leads to one call server through the VPN: `{host, port, tls}` as JSON gives `{port}`; fails with `off` when no VPN runs. Not in a build made before it. */
  vpnForward?(ask: string): Promise<string>;
  torRequest?(url: string, token: string, message: Uint8Array): Promise<Uint8Array>;
  torOpen?(url: string, token: string): Promise<Uint8Array>;
  torCall?(id: Uint8Array, message: Uint8Array): Promise<Uint8Array>;
  torClose?(id: Uint8Array): Promise<Uint8Array>;
  /** A relay connection through Tor that asks for a channel (lib/relay.ts), with no token: missing
   *  in a build made before the channel. */
  torOpenChannel?(url: string): Promise<Uint8Array>;
  /** A relay connection through Tor on the circuits named `way` (a channel when `channel`): every
   *  connection of one name goes the same way, and none of another's. Missing in a build from before. */
  torOpenOn?(url: string, token: string, way: string, channel: boolean): Promise<Uint8Array>;
  /** A Nostr relay's connection through Tor, text frames both ways: a frame waits until asked for
   *  (`torTextNext`, the wait in milliseconds, 8 bytes big-endian), '' when none came meanwhile.
   *  Missing in a build made before Nostr (lib/nostr.ts). */
  torTextOpen?(url: string): Promise<Uint8Array>;
  /** One HTTP request through Tor (a Matrix homeserver's, lib/matrix.ts): `head` is JSON, `{method,
   *  url, headers}`; answers the status in 2 bytes, big-endian, then the body. Missing in a build
   *  made before it. */
  torHttp?(head: string, body: Uint8Array): Promise<Uint8Array>;
  /** One thing asked of a folder on a server over SSH (SFTP), for backups to the owner's own server
   *  (lib/backup-sftp.ts): `head` is JSON, `{host, port, user, password, key, pin, folder, tor, op,
   *  name, most}`; answers the status in 2 bytes, big-endian, the length of the fingerprint of the
   *  server's key in 1 byte and the fingerprint, then what came. Missing in a build made before it. */
  sftp?(head: string, body: Uint8Array): Promise<Uint8Array>;
  /** A new SSH key for the phone, as JSON: `{private, public}`; `of` is not read. */
  sftpKey?(of: string): Promise<string>;
  /** An XMPP server's connection (lib/xmpp-net.ts), straight or through Tor: `head` is JSON,
   *  `{host, port, domain, tls: 'direct' | 'starttls', tor}`; answers its handle. What the server
   *  sent waits until asked for (`netRead`, the wait in milliseconds, 8 bytes big-endian), empty
   *  when nothing came meanwhile. Missing in a build made before it. */
  netOpen?(head: string): Promise<Uint8Array>;
  netWrite?(id: Uint8Array, bytes: Uint8Array): Promise<Uint8Array>;
  netRead?(id: Uint8Array, wait: Uint8Array): Promise<Uint8Array>;
  netClose?(id: Uint8Array): Promise<Uint8Array>;
  torTextSend?(id: Uint8Array, frame: string): Promise<Uint8Array>;
  torTextNext?(id: Uint8Array, wait: Uint8Array): Promise<string>;
  torTextClose?(id: Uint8Array): Promise<Uint8Array>;
  /** Nostr for message text (crates/erevos-nostr): a new secret key, its public key, an event
   *  carrying bytes to a public key (`now` seconds, 8 bytes big-endian) as JSON, and what one for
   *  a secret's key carried (its id, 32 bytes, its time, 8, then the bytes). Missing in a build
   *  made before Nostr. */
  nostrSecret?(): Promise<Uint8Array>;
  nostrPublic?(secret: Uint8Array): Promise<Uint8Array>;
  nostrWrap?(to: Uint8Array, bytes: Uint8Array, now: Uint8Array): Promise<string>;
  nostrUnwrap?(secret: Uint8Array, event: string): Promise<Uint8Array>;
  /** Set on the WebAssembly core (lib/core-guard.ts), which gives an event as its bytes and takes one
   *  so (crates/erevos-ffi/src/web.rs), where Android's gives and takes it as text, as Core says:
   *  nostrSeal turns them into text. */
  eventsAsBytes?: true;
  /** Matrix accounts (crates/erevos-matrix, lib/matrix.ts): the JSON of one request in, the JSON
   *  of its answer out. Missing in a build made before them. */
  matrix?(request: Uint8Array): Promise<Uint8Array>;
  /** XMPP accounts' OMEMO (crates/erevos-xmpp, lib/xmpp-omemo.ts): the JSON of one request in, the
   *  JSON of its answer out. Missing in a build made before them. */
  xmpp?(request: Uint8Array): Promise<Uint8Array>;
  /** Chats with other Nostr apps (crates/erevos-nostr chat, lib/nostr-dm.ts): the JSON of one
   *  request in, the JSON of its answer out. Missing in a build made before them. */
  nostrChat?(request: Uint8Array): Promise<Uint8Array>;
}

let core: Core | null = null;

export function setCore(next: Core | null): void {
  core = next;
  const hardKey = next?.hardKey?.bind(next);
  setHardKey(
    hardKey
      ? (input, salt, { m, t }) => {
          const cost = new Uint8Array(8);
          const view = new DataView(cost.buffer);
          view.setUint32(0, m);
          view.setUint32(4, t);
          return hardKey(input, salt, cost);
        }
      : null,
  );
}

/** Whether this build has the core, and so can encrypt. */
export function hasCore(): boolean {
  return core !== null;
}

export class NoCoreError extends Error {
  constructor() {
    super(t('This build has no Erevos core, so it cannot encrypt. Rebuild the app.'));
  }
}

function need(): Core {
  if (!core) throw new NoCoreError();
  return core;
}

/** The values of a call that returns several, each a 4-byte big-endian length and its bytes. */
export function splitParts(bytes: Uint8Array, count: number): Uint8Array[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out: Uint8Array[] = [];
  let at = 0;
  while (at < bytes.length) {
    if (at + 4 > bytes.length) break;
    const length = view.getUint32(at);
    if (at + 4 + length > bytes.length) break;
    out.push(bytes.slice(at + 4, at + 4 + length));
    at += 4 + length;
  }
  if (out.length !== count || at !== bytes.length) throw new Error(t('The Erevos core gave back something unexpected.'));
  return out;
}

export type Kind = 'first' | 'following' | 'other';

/** A conversation's secret state, and what a call made or opened with it. */
export type Sealed = { conversation: Uint8Array; packet: Uint8Array };
export type Opened = { conversation: Uint8Array; plaintext: Uint8Array };

export const newAccount = () => need().accountNew();
export const accountBundle = (account: Uint8Array) => need().accountBundle(account);
export const accountIdentity = (account: Uint8Array) => need().accountIdentity(account);
/** Checks the signatures of a bundle from a contact link, and returns its identity key. Throws if they do not hold. */
export const bundleIdentity = (bundle: Uint8Array) => need().bundleIdentity(bundle);
export const conversationPeer = (conversation: Uint8Array): Promise<Uint8Array> =>
  isSealedState(conversation) ? inVault(conversation, (it, handle) => it.vaultConversationPeer(handle)) : need().conversationPeer(conversation);
export const firstMessageId = (packet: Uint8Array) => need().firstMessageId(packet);
export const safetyNumber = (ours: Uint8Array, theirs: Uint8Array) => need().safetyNumber(ours, theirs);

/** Whether this build can seal a send for a contact's relay (two-hop sending). */
export function canRelaySeal(): boolean {
  return typeof core?.relaySeal === 'function';
}

/** Seals a send for the contact's relay, so this phone's own relay can carry it without reading it. */
export function relaySeal(relayKey: Uint8Array, senderId: Uint8Array, message: Uint8Array): Promise<Uint8Array> {
  const it = need();
  if (!it.relaySeal) throw new NoCoreError();
  return it.relaySeal(relayKey, senderId, message);
}

/** Whether this build can reach relays through Tor. */
export function canTor(): boolean {
  return typeof core?.torRequest === 'function';
}

/** The core's VPN calls (lib/vpn.ts), or null in a build that has none: any but the Android app. */
export function vpnCore(): (Required<Pick<Core, 'vpnStart' | 'vpnStop' | 'vpnStatus' | 'vpnAgain' | 'vpnSeen'>> & Pick<Core, 'vpnSocks' | 'vpnForward'>) | null {
  const it = core;
  if (!it?.vpnStart || !it.vpnStop || !it.vpnStatus || !it.vpnAgain || !it.vpnSeen) return null;
  return { vpnStart: it.vpnStart.bind(it), vpnStop: it.vpnStop.bind(it), vpnStatus: it.vpnStatus.bind(it), vpnAgain: it.vpnAgain.bind(it), vpnSeen: it.vpnSeen.bind(it), vpnSocks: it.vpnSocks?.bind(it), vpnForward: it.vpnForward?.bind(it) };
}

/** The core's Tor calls, or an error saying this build has none. */
export function tor(): Required<Pick<Core, 'torStart' | 'torStatus' | 'torStop' | 'torRequest' | 'torOpen' | 'torCall' | 'torClose'>> {
  const it = need();
  if (!it.torStart || !it.torStatus || !it.torStop || !it.torRequest || !it.torOpen || !it.torCall || !it.torClose) {
    throw new Error(t('This build of Erevos has no Tor.'));
  }
  return {
    torStart: it.torStart.bind(it),
    torStatus: it.torStatus.bind(it),
    torStop: it.torStop.bind(it),
    torRequest: it.torRequest.bind(it),
    torOpen: it.torOpen.bind(it),
    torCall: it.torCall.bind(it),
    torClose: it.torClose.bind(it),
  };
}

// Whether this build reaches Nostr relays straight over WebSocket, having no Tor of its own: the
// web app, the computer app and Sailfish OS's (lib/crypto-setup.ts). Off unless set, as in the
// checks, whose core has no Tor either.
let nostrStraightOnly = false;

/** Says that this build reaches Nostr relays straight over WebSocket, as it has no Tor (lib/crypto-setup.ts). */
export function setNostrStraight(on: boolean): void {
  nostrStraightOnly = on;
}

/** Whether this build can reach Nostr relays through Tor (crates/erevos-tor text_open): on Android. */
export function canNostrTor(): boolean {
  return canTor() && typeof core?.torTextOpen === 'function' && typeof core?.nostrWrap === 'function';
}

/** Whether this build can make and open Nostr events and reach Nostr relays: through Tor, or,
 *  where it has no Tor, straight over WebSocket (setNostrStraight). */
export function canNostr(): boolean {
  return canNostrTor() || (nostrStraightOnly && nostrKeys() !== null && typeof WebSocket === 'function');
}

/** The core's calls for Nostr through Tor, or an error saying this build has none. */
export function nostrCore(): Required<
  Pick<Core, 'torTextOpen' | 'torTextSend' | 'torTextNext' | 'torTextClose' | 'nostrSecret' | 'nostrPublic' | 'nostrWrap' | 'nostrUnwrap'>
> {
  const it = need();
  const { torTextOpen, torTextSend, torTextNext, torTextClose, nostrSecret, nostrPublic, nostrWrap, nostrUnwrap } = it;
  if (!torTextOpen || !torTextSend || !torTextNext || !torTextClose || !nostrSecret || !nostrPublic || !nostrWrap || !nostrUnwrap) {
    throw new Error(t('This build of Erevos has no Nostr.'));
  }
  return {
    torTextOpen: torTextOpen.bind(it),
    torTextSend: torTextSend.bind(it),
    torTextNext: torTextNext.bind(it),
    torTextClose: torTextClose.bind(it),
    nostrSecret: nostrSecret.bind(it),
    nostrPublic: nostrPublic.bind(it),
    nostrWrap: nostrWrap.bind(it),
    nostrUnwrap: nostrUnwrap.bind(it),
  };
}

/** The core's Nostr keys and wraps alone, without Tor: what linking with the short code needs
 *  (lib/link-nostr.ts), on a computer too. Null in a build without them. */
export function nostrKeys(): Required<Pick<Core, 'nostrSecret' | 'nostrPublic' | 'nostrWrap' | 'nostrUnwrap'>> | null {
  const it = core;
  if (!it?.nostrSecret || !it.nostrPublic || !it.nostrWrap || !it.nostrUnwrap) return null;
  return { nostrSecret: it.nostrSecret.bind(it), nostrPublic: it.nostrPublic.bind(it), nostrWrap: it.nostrWrap.bind(it), nostrUnwrap: it.nostrUnwrap.bind(it) };
}

/** The core's Nostr keys and wraps, with Tor or without (lib/nostr.ts, lib/e2e.ts), an event as
 *  text whichever core it is (Core.eventsAsBytes), or an error saying this build has none. */
export function nostrSeal(): Required<Pick<Core, 'nostrSecret' | 'nostrPublic' | 'nostrWrap' | 'nostrUnwrap'>> {
  const keys = nostrKeys();
  if (!keys) throw new Error(t('This build of Erevos has no Nostr.'));
  if (!core?.eventsAsBytes) return keys;
  return {
    ...keys,
    nostrWrap: async (to, bytes, now) => utf8Decode((await keys.nostrWrap(to, bytes, now)) as unknown as Uint8Array),
    nostrUnwrap: (secret, event) => keys.nostrUnwrap(secret, utf8Encode(event) as unknown as string),
  };
}

/** Whether this build can encrypt for Matrix accounts (lib/matrix.ts). */
export function canMatrix(): boolean {
  return typeof core?.matrix === 'function';
}

/** The core's Matrix call, or an error saying this build has none. */
export function matrixCore(): (request: Uint8Array) => Promise<Uint8Array> {
  const it = need();
  if (!it.matrix) throw new Error(t('This build of Erevos has no Matrix.'));
  return it.matrix.bind(it);
}

/** Whether this build has connections of its own to XMPP servers (lib/xmpp-net.ts). */
export function canNet(): boolean {
  return typeof core?.netOpen === 'function';
}

/** The core's XMPP connections, or an error saying this build has none. */
export function net(): Required<Pick<Core, 'netOpen' | 'netWrite' | 'netRead' | 'netClose'>> {
  const it = need();
  if (!it.netOpen || !it.netWrite || !it.netRead || !it.netClose) throw new Error(t('This build of Erevos has no XMPP.'));
  return { netOpen: it.netOpen.bind(it), netWrite: it.netWrite.bind(it), netRead: it.netRead.bind(it), netClose: it.netClose.bind(it) };
}

/** Whether this build can encrypt for XMPP accounts (lib/xmpp-omemo.ts). */
export function canXmpp(): boolean {
  return typeof core?.xmpp === 'function';
}

/** The core's XMPP call, or an error saying this build has none. */
export function xmppCore(): (request: Uint8Array) => Promise<Uint8Array> {
  const it = need();
  if (!it.xmpp) throw new Error(t('This build of Erevos has no XMPP.'));
  return it.xmpp.bind(it);
}

/** Whether this build can make Nostr keys and chat with other Nostr apps (lib/nostr-dm.ts). */
export function canNostrChat(): boolean {
  return typeof core?.nostrChat === 'function';
}

/** The core's call for chats with other Nostr apps, or an error saying this build has none. */
export function nostrChatCore(): (request: Uint8Array) => Promise<Uint8Array> {
  const it = need();
  if (!it.nostrChat) throw new Error(t('This build of Erevos has no Nostr chats.'));
  return it.nostrChat.bind(it);
}

/** Whether this build can pair by a short code (a core from before it cannot). */
export function canPairCode(): boolean {
  return typeof core?.pairStart === 'function' && typeof core?.pairFinish === 'function' && typeof core?.pairConfirm === 'function' && typeof core?.pairConfirmed === 'function';
}

/** The core's pairing by a short code, or NoCoreError in a build made before it. */
export function pairCore(): Required<Pick<Core, 'pairStart' | 'pairFinish' | 'pairConfirm' | 'pairConfirmed'>> {
  const it = need();
  if (!it.pairStart || !it.pairFinish || !it.pairConfirm || !it.pairConfirmed) throw new NoCoreError();
  return it as Required<Pick<Core, 'pairStart' | 'pairFinish' | 'pairConfirm' | 'pairConfirmed'>>;
}

/** The core's change of a voice, or null in a build made before it. */
export function voiceCore(): ((pcm: Uint8Array, rate: Uint8Array, kind: Uint8Array) => Promise<Uint8Array>) | null {
  return typeof core?.voiceChange === 'function' ? core.voiceChange.bind(core) : null;
}

/** The core's writing out of voice messages, or null where it has none (the web, a build before it). */
export function speechCore(): Required<Pick<Core, 'speechText' | 'speechLetGo'>> | null {
  return typeof core?.speechText === 'function' && typeof core.speechLetGo === 'function' ? (core as Required<Pick<Core, 'speechText' | 'speechLetGo'>>) : null;
}

/** The core's translation (lib/translate.ts), or null in a build without it. */
export function translateCore(): Required<Pick<Core, 'translateText' | 'translateLetGo'>> | null {
  return typeof core?.translateText === 'function' && typeof core.translateLetGo === 'function' ? (core as Required<Pick<Core, 'translateText' | 'translateLetGo'>>) : null;
}

/** Whether the core can make and open SMS invites (a core from before them cannot). */
export function canSealOpen(): boolean {
  return typeof core?.sealPublic === 'function' && typeof core?.sealOpen === 'function';
}

/**
 * The public key for a 32-byte secret, for others to seal to with `relaySeal`; for a secret of 96, an
 * X25519 one and the 64-byte seed of an ML-KEM key, both public keys (1216 bytes), so what is sealed is
 * post-quantum. A core from before that refuses it.
 */
export function sealPublic(secret: Uint8Array): Promise<Uint8Array> {
  const it = need();
  if (!it.sealPublic) throw new NoCoreError();
  return it.sealPublic(secret);
}

/** Whether this build can open a channel to a relay's own key (a core from before it cannot). */
export function canRelayChannel(): boolean {
  return typeof core?.relayChannelKeys === 'function' && typeof core?.sealPublic === 'function';
}

/** The keys of a channel to the relay whose public key is `relayKey`, phone to relay then relay to
 *  phone, once its answer proves it holds that key's secret; throws when it does not. */
export function relayChannelKeys(relayKey: Uint8Array, secret: Uint8Array, answer: Uint8Array): Promise<Uint8Array> {
  const it = need();
  if (!it.relayChannelKeys) throw new NoCoreError();
  return it.relayChannelKeys(relayKey, secret, answer);
}

/** Whether this build's core makes channels to relays and sealed sends post-quantum (crates/erevos-core
 *  relay_channel, relay_seal): it came with relayPqKey. */
export function canRelayPq(): boolean {
  return canRelayChannel() && typeof core?.relayPqKey === 'function';
}

/** The ML-KEM key of the relay whose X25519 key is `relayKey`, from its answer to PQ_KEY asked with
 *  the public key of `secret`, once the proof shows that relay gave it; throws when it does not. */
export function relayPqKey(relayKey: Uint8Array, secret: Uint8Array, answer: Uint8Array): Promise<Uint8Array> {
  const it = need();
  if (!it.relayPqKey) throw new NoCoreError();
  return it.relayPqKey(relayKey, secret, answer);
}

/** A relay connection through Tor that asks for a channel, or an error saying this build has none. */
export function torOpenChannel(url: string): Promise<Uint8Array> {
  const it = need();
  if (!it.torOpenChannel) throw new Error(t('This build of Erevos has no Tor.'));
  return it.torOpenChannel(url);
}

/** Whether this build's Tor sends HTTP requests (torHttp). */
export function canTorHttp(): boolean {
  return canTor() && typeof core?.torHttp === 'function';
}

/** One HTTP request through Tor, or an error saying this build has none. */
export function torHttp(head: string, body: Uint8Array): Promise<Uint8Array> {
  const it = need();
  if (!it.torHttp) throw new Error(t('This build of Erevos has no Tor.'));
  return it.torHttp(head, body);
}

/** Whether this build reaches a folder on a server over SSH (SFTP). */
export function canSftp(): boolean {
  return typeof core?.sftp === 'function' && typeof core?.sftpKey === 'function';
}

/** One thing asked of a folder over SFTP (Core.sftp), or an error saying this build has none. */
export function sftp(head: string, body: Uint8Array): Promise<Uint8Array> {
  const it = need();
  if (!it.sftp) throw new Error(t('This build of Erevos has no SFTP.'));
  return it.sftp(head, body);
}

/** A new SSH key for the phone: its private half, as OpenSSH writes it, and the line of its public half. */
export async function sftpKey(): Promise<{ private: string; public: string }> {
  const it = need();
  if (!it.sftpKey) throw new Error(t('This build of Erevos has no SFTP.'));
  return JSON.parse(await it.sftpKey('')) as { private: string; public: string };
}

/** Whether this build's Tor opens connections on circuits of a name (torOpenOn). */
export function canTorWays(): boolean {
  return typeof core?.torOpenOn === 'function';
}

/** A relay connection through Tor on the circuits named `way`, or an error saying this build has none. */
export function torOpenOn(url: string, token: string, way: string, channel: boolean): Promise<Uint8Array> {
  const it = need();
  if (!it.torOpenOn) throw new Error(t('This build of Erevos has no Tor.'));
  return it.torOpenOn(url, token, way, channel);
}

/** Opens what `relaySeal` sealed to the public key of `secret`: the sender id, then the message. */
export async function sealOpen(secret: Uint8Array, sealed: Uint8Array): Promise<{ senderId: Uint8Array; message: Uint8Array }> {
  const it = need();
  if (!it.sealOpen) throw new NoCoreError();
  const plain = await it.sealOpen(secret, sealed);
  return { senderId: plain.slice(0, 24), message: plain.slice(24) };
}

/**
 * What the core said when a call of it failed. On Android, Expo puts its own line first ("Call to
 * function 'ErevosCore.torRequest' has been rejected.") and the core's words after "→ Caused by: ",
 * with the name of the exception that carried them: only the core's words are kept.
 */
export function coreReason(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  const said = text.split('→ Caused by: ').pop()!.trim();
  return said.replace(/^(?:[A-Za-z_$][\w$]*\.)+[A-Za-z_$][\w$]*(?:Exception|Error): /, '') || text;
}

/** Whether the core can check Ed25519 signatures (a core from before them cannot). */
export function canVerify(): boolean {
  return typeof core?.signatureVerify === 'function';
}

/** Whether `signature` is the Ed25519 signature of `message` by the 32-byte public key `key`. */
export async function verifySignature(key: Uint8Array, message: Uint8Array, signature: Uint8Array): Promise<boolean> {
  const it = need();
  if (!it.signatureVerify) throw new NoCoreError();
  const answer = await it.signatureVerify(key, message, signature).catch(() => null);
  return answer?.length === 1 && answer[0] === 1;
}

/** Whether the core can sign as an account and check what an account signed (a core from before linked devices on their own cannot). */
export function canSign(): boolean {
  return typeof core?.accountSign === 'function' && typeof core?.bundleVerify === 'function';
}

/** The account's signature of `message` under `context` (a short name for what it is, such as "devices"). */
export function accountSign(account: Uint8Array, context: string, message: Uint8Array): Promise<Uint8Array> {
  const it = need();
  if (!it.accountSign) throw new NoCoreError();
  return it.accountSign(account, utf8(context), message);
}

/**
 * The identity key of the account whose bundle signed `message` under `context`, or null when it
 * did not (or the bundle does not hold). Only a bundle that came inside a conversation with that
 * identity says who signed: a bundle's signature does not prove it holds the identity it names.
 */
export async function bundleVerify(bundle: Uint8Array, context: string, message: Uint8Array, signature: Uint8Array): Promise<Uint8Array | null> {
  const it = need();
  if (!it.bundleVerify) throw new NoCoreError();
  const identity = await it.bundleVerify(bundle, utf8(context), message, signature).catch(() => null);
  return identity?.length === 32 ? identity : null;
}

/** Whether the core has the post-quantum half of an account's signatures (ML-DSA, #228): a core from before has not. */
export function canSignPq(): boolean {
  return typeof core?.accountSignPq === 'function' && typeof core?.accountPqKey === 'function' && typeof core?.pqKeyOf === 'function' && typeof core?.pqVerify === 'function';
}

/** The account's ML-DSA signature of `message` under `context`, beside accountSign's (#228). */
export function accountSignPq(account: Uint8Array, context: string, message: Uint8Array): Promise<Uint8Array> {
  const it = need();
  if (!it.accountSignPq) throw new NoCoreError();
  return it.accountSignPq(account, utf8(context), message);
}

/** The account's ML-DSA key, signed by itself for the account's identity, for its contacts to keep (pqKeyOf). */
export function accountPqKey(account: Uint8Array): Promise<Uint8Array> {
  const it = need();
  if (!it.accountPqKey) throw new NoCoreError();
  return it.accountPqKey(account);
}

/**
 * The ML-DSA key a key statement (accountPqKey) of the account whose identity is `identity` gives,
 * when it signed itself for that identity, or null. Only a statement that came inside a conversation
 * with that identity says it is that account's.
 */
export async function pqKeyOf(identity: Uint8Array, statement: Uint8Array): Promise<Uint8Array | null> {
  const it = need();
  if (!it.pqKeyOf) throw new NoCoreError();
  const key = await it.pqKeyOf(identity, statement).catch(() => null);
  return key && key.length > 0 ? key : null;
}

/** Whether `key` (from pqKeyOf) signed `message` under `context` (accountSignPq). */
export async function pqVerify(key: Uint8Array, context: string, message: Uint8Array, signature: Uint8Array): Promise<boolean> {
  const it = need();
  if (!it.pqVerify) throw new NoCoreError();
  const answer = await it.pqVerify(key, utf8(context), message, signature).catch(() => null);
  return answer?.length === 1 && answer[0] === 1;
}

/** Whether the core can say an account's bundle is its own identity's, and check that (docs/multi-device.md, S5): a core from before cannot. */
export function canBind(): boolean {
  return typeof core?.accountBind === 'function' && typeof core?.bundleBound === 'function';
}

/** The account's X25519 identity saying that its bundle's signing key is its own (XEdDSA), for a contact link or a linked device to give with the bundle. */
export function accountBind(account: Uint8Array): Promise<Uint8Array> {
  const it = need();
  if (!it.accountBind) throw new NoCoreError();
  return it.accountBind(account);
}

/**
 * The identity key of the bundle, when its X25519 identity said its signing key is its own
 * (`accountBind`), or null when it did not or the bundle does not hold. With this, a bundle that
 * did not come inside a conversation with its identity is that identity's all the same.
 */
export async function bundleBound(bundle: Uint8Array, signature: Uint8Array): Promise<Uint8Array | null> {
  const it = need();
  if (!it.bundleBound) throw new NoCoreError();
  const identity = await it.bundleBound(bundle, signature).catch(() => null);
  return identity?.length === 32 ? identity : null;
}

/** Whether the core makes coupons for a token on a second relay (lib/coupons.ts): a core from before cannot. */
export function canCoupons(): boolean {
  return typeof core?.couponBlind === 'function' && typeof core?.couponFinalize === 'function';
}

/** A coupon of `nonce` blinded for the issuer whose key is `spki`: the message to have signed, and the secret and randomizer to keep. */
export type BlindedCoupon = { message: Uint8Array; secret: Uint8Array; randomizer: Uint8Array };

export async function couponBlind(spki: Uint8Array, nonce: Uint8Array): Promise<BlindedCoupon> {
  const it = need();
  if (!it.couponBlind) throw new NoCoreError();
  const packed = await it.couponBlind(spki, nonce);
  const view = new DataView(packed.buffer, packed.byteOffset, packed.byteLength);
  const first = view.getUint16(0);
  const message = packed.slice(2, 2 + first);
  const second = view.getUint16(2 + first);
  const secret = packed.slice(4 + first, 4 + first + second);
  const randomizer = packed.slice(4 + first + second);
  if (randomizer.length !== 32) throw new Error('malformed coupon');
  return { message, secret, randomizer };
}

/** The coupon's signature from the issuer's blind one, checked against its key. */
export function couponFinalize(spki: Uint8Array, blindSignature: Uint8Array, coupon: BlindedCoupon, nonce: Uint8Array): Promise<Uint8Array> {
  const it = need();
  if (!it.couponFinalize) throw new NoCoreError();
  return it.couponFinalize(spki, blindSignature, coupon.secret, coupon.randomizer, nonce);
}

const utf8 = (text: string) => new TextEncoder().encode(text);

export async function packetKind(packet: Uint8Array): Promise<Kind> {
  const kind = await need().packetKind(packet);
  return kind === 1 ? 'first' : kind === 2 ? 'following' : 'other';
}

/** Starts a conversation with the account of a bundle: its first packet carries `plaintext`. */
export async function startConversation(account: Uint8Array, bundle: Uint8Array, plaintext: Uint8Array): Promise<Sealed> {
  const [conversation, packet] = splitParts(await need().conversationStart(account, bundle, plaintext), 2);
  return { conversation: await keptInVault(account, conversation), packet };
}

/**
 * Opens a first packet sent to this account: the conversation it starts, and its plaintext.
 * `prekeys` are the account's newer prekeys (`newPrekeys`), tried before its contact link's.
 */
export async function acceptConversation(account: Uint8Array, packet: Uint8Array, prekeys: Uint8Array[] = []): Promise<Opened> {
  const it = need();
  const opened = prekeys.length > 0 && it.conversationAcceptAny ? await it.conversationAcceptAny(account, joinParts(prekeys), packet) : await it.conversationAccept(account, packet);
  const [conversation, plaintext] = splitParts(opened, 2);
  return { conversation: await keptInVault(account, conversation), plaintext };
}

/** Whether the core can make newer prekeys for an account, and accept first packets with them. */
export function canRenewPrekeys(): boolean {
  return typeof core?.accountPrekeys === 'function' && typeof core?.conversationAcceptAny === 'function';
}

/** Fresh prekeys signed by the account: their secret, to keep, and their bundle, for its contacts. */
export async function newPrekeys(account: Uint8Array): Promise<{ secret: Uint8Array; bundle: Uint8Array }> {
  const it = need();
  if (!it.accountPrekeys) throw new NoCoreError();
  const [secret, bundle] = splitParts(await it.accountPrekeys(account), 2);
  return { secret, bundle };
}


export async function seal(conversation: Uint8Array, plaintext: Uint8Array): Promise<Sealed> {
  const [next, packet] = isSealedState(conversation)
    ? await inVault(conversation, async (it, handle) => splitParts(await it.vaultConversationSeal(handle, plaintext), 2), (out) => out[0])
    : splitParts(await need().conversationSeal(conversation, plaintext), 2);
  return { conversation: next, packet };
}

/** The vault's calls (crates/erevos-ffi/src/vault.rs, docs/vault.md). */
export const VAULT_CALLS = [
  'vaultOpen',
  'vaultOpenKept',
  'vaultClose',
  'vaultCloseAll',
  'vaultForget',
  'vaultAccountNew',
  'vaultAccountLoad',
  'vaultAccountImport',
  'vaultAccountBundle',
  'vaultAccountIdentity',
  'vaultAccountSign',
  'vaultAccountSignPq',
  'vaultAccountPqKey',
  'vaultAccountBind',
  'vaultAccountPacketKey',
  'vaultAccountPrekeys',
  'vaultPrekeysImport',
  'vaultConversationLoad',
  'vaultConversationImport',
  'vaultConversationStart',
  'vaultConversationAccept',
  'vaultConversationAcceptAny',
  'vaultConversationSeal',
  'vaultConversationOpen',
  'vaultConversationRestored',
  'vaultConversationHold',
  'vaultConversationEnablePq',
  'vaultConversationPq',
  'vaultConversationPeer',
  'vaultConversationReseal',
  'vaultGroupNew',
  'vaultGroupImport',
  'vaultGroupExport',
  'vaultGroup',
] as const;

export type VaultCore = Required<Pick<Core, (typeof VAULT_CALLS)[number]>>;

/** Whether this build's core has the vault: every one of its calls, so a build with only some
 *  of them (none such was made) never counts. */
export function canVault(): boolean {
  return core !== null && VAULT_CALLS.every((name) => typeof core?.[name] === 'function');
}

/** The vault's calls, bound to the core; null in a build made before the vault, which keeps
 *  conversations as bytes in the app as before. */
export function vaultCore(): VaultCore | null {
  const it = core;
  if (!it || !canVault()) return null;
  const out: Partial<Record<(typeof VAULT_CALLS)[number], unknown>> = {};
  for (const name of VAULT_CALLS) out[name] = (it[name] as (...args: Uint8Array[]) => Promise<Uint8Array>).bind(it);
  return out as VaultCore;
}

// The vaults the app has open (docs/vault.md): one for each place whose chats are open (`tag`, as
// lib/e2e.ts E2E.open names it), opened with that place's key. A conversation kept sealed by one
// (its first byte SEALED_STATE) goes through it: `seal`, `open`, `restored`, `hold`, `enablePq`,
// `pqOn` and `conversationPeer` take it and give it back sealed, as they took and gave a
// conversation's bytes before, and still do for one kept as bytes. So what the app keeps is the
// same in kind: a conversation in, the conversation as it is now out.

/** The first byte of a state the vault sealed (crates/erevos-ffi/src/vault.rs SEALED_VERSION). */
export const SEALED_STATE = 0xe7;

/** Whether `state` is one the vault sealed, not one kept as bytes (those start with 1). */
export const isSealedState = (state: Uint8Array): boolean => state.length > 0 && state[0] === SEALED_STATE;

// An open vault: its number in the core, what tells its key and its accounts apart (a hash, never
// the bytes), and, only where the core may be set up again and lose it (the web, lib/core-guard.ts),
// its key to open it anew.
type OpenVault = { tag: string; id: Uint8Array; keyMark: string; key: Uint8Array | null; accounts: Set<string> };
const vaults = new Map<string, OpenVault>();
let vaultCount = 0;
// The handle of each conversation in an open vault, by its state as last sealed: the app passes
// that state in again, and the vault already holds it. One the app passes in that is not here (an
// older copy, or the vault opened anew) is loaded from what it says.
const handles = new Map<string, { tag: string; handle: Uint8Array }>();
// The most handles kept at once; past it the oldest is let go of in the vault too.
const MOST_HANDLES = 4096;

function stateKey(state: Uint8Array): string {
  let out = '';
  for (let i = 0; i < state.length; i += 8192) out += String.fromCharCode(...state.subarray(i, i + 8192));
  return out;
}

const MARK = utf8Encode('Erevos vault mark 1 ');

/** What tells secret bytes apart without keeping them: a SHA-256 of them, hex. */
function markOf(secret: Uint8Array): string {
  const joined = new Uint8Array(MARK.length + secret.length);
  joined.set(MARK);
  joined.set(secret, MARK.length);
  const mark = Array.from(sha256Bytes(joined), (b) => b.toString(16).padStart(2, '0')).join('');
  joined.fill(0);
  return mark;
}

const sameBytes = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * Opens the vault of a place (`tag`) with its key, once: its name, for the calls below, or null when
 * this build has no vault (conversations then stay bytes, as before). `accounts` are the place's
 * accounts as bytes: a conversation one of them starts or takes is kept sealed in this vault from
 * then on. A place opened with another key (its key changed) has a vault of its own beside the
 * other, so what still holds the other goes on; all close with the space (closeVaults). Neither
 * the key nor the accounts are kept here, only marks of them; the key is kept only where the
 * core may lose its vaults (the web), to open them anew.
 */
export async function openVault(tag: string, key: StoreKey, accounts: Uint8Array[] = []): Promise<string | null> {
  const it = vaultCore();
  if (!it) return null;
  const keyMark = key instanceof KeptKey ? key.name : markOf(key);
  let name = [...vaults].find(([, open]) => open.tag === tag && open.keyMark === keyMark)?.[0];
  if (!name) {
    const id = key instanceof KeptKey ? await it.vaultOpenKept(key.number) : await it.vaultOpen(key);
    name = `${tag}\u0000${++vaultCount}`;
    vaults.set(name, { tag, id, keyMark, key: core?.eventsAsBytes && !(key instanceof KeptKey) ? key.slice() : null, accounts: new Set<string>() });
  }
  const open = vaults.get(name)!;
  for (const account of accounts) open.accounts.add(markOf(account));
  return name;
}

/** The place (`tag`) a vault's name is of. */
export const vaultTagOf = (name: string): string => name.split('\u0000')[0];

/** Whether a vault of the place `tag` is open. */
export const vaultOpen = (tag: string): boolean => [...vaults.keys()].some((name) => vaultTagOf(name) === tag);

/** The number of the vault of this name (openVault), for the calls of the vault itself; null when it is not open. */
export const vaultOf = (name: string): Uint8Array | null => vaults.get(name)?.id ?? null;

function letGo(tag: string): void {
  for (const [state, held] of handles) if (held.tag === tag) handles.delete(state);
  vaults.get(tag)?.key?.fill(0);
  vaults.delete(tag);
}

/** Closes a vault (by its name): what it held is wiped in the core, and its handles are gone. */
export async function closeVault(tag: string): Promise<void> {
  const open = vaults.get(tag);
  if (!open) return;
  letGo(tag);
  await vaultCore()?.vaultClose(open.id).catch(() => undefined);
}

/** Closes every vault whose name `which` takes (all of them without it), as a space closes. */
export async function closeVaults(which: (tag: string) => boolean = () => true): Promise<void> {
  const tags = [...vaults.keys()];
  const chosen = tags.filter(which);
  const ids = chosen.map((tag) => vaults.get(tag)!.id);
  chosen.forEach(letGo);
  const it = vaultCore();
  if (!it) return;
  if (chosen.length === tags.length) await it.vaultCloseAll(new Uint8Array(0)).catch(() => undefined);
  else for (const id of ids) await it.vaultClose(id).catch(() => undefined);
}

function remember(state: Uint8Array, tag: string, handle: Uint8Array): void {
  handles.set(stateKey(state), { tag, handle });
  while (handles.size > MOST_HANDLES) {
    const [oldest, held] = handles.entries().next().value as [string, { tag: string; handle: Uint8Array }];
    handles.delete(oldest);
    // Another state may name the same handle: only one not named any more is let go of.
    if (![...handles.values()].some((h) => sameBytes(h.handle, held.handle))) void vaultCore()?.vaultForget(held.handle).catch(() => undefined);
  }
}

// What the core says when it no longer has a vault or a handle the app knows of: the web's core set
// up again after a trap (lib/core-guard.ts) starts with none.
const GONE = /that vault is closed|that handle is gone/;

/** Runs `run`; when the core lost the open vaults, opens each anew with its key and runs it once more. */
async function revived<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    const it = vaultCore();
    const kept = [...vaults.values()];
    if (!it || !(error instanceof Error && GONE.test(error.message)) || kept.length === 0 || kept.some((open) => !open.key)) throw error;
    handles.clear();
    for (const open of kept) {
      // Any the core still holds goes first, so none is left open behind the new one.
      await it.vaultClose(open.id).catch(() => undefined);
      open.id = await it.vaultOpen(open.key!);
    }
    return run();
  }
}

/** The vault and handle a sealed conversation is in: from those known, or loaded in the open vault it opens in. */
async function heldState(it: VaultCore, state: Uint8Array): Promise<{ tag: string; handle: Uint8Array }> {
  const known = handles.get(stateKey(state));
  if (known && vaults.has(known.tag)) return known;
  for (const [tag, open] of vaults) {
    const handle = await it.vaultConversationLoad(open.id, state).catch(() => null);
    if (handle) {
      remember(state, tag, handle);
      return { tag, handle };
    }
  }
  throw new Error('That conversation is kept in a place that is not open.');
}

/** Runs `call` on the handle of a sealed conversation; when it gives a new sealed state (`next`), keeps it in place of the old. */
async function inVault<T>(state: Uint8Array, call: (it: VaultCore, handle: Uint8Array) => Promise<T>, next?: (out: T) => Uint8Array): Promise<T> {
  const it = vaultCore();
  if (!it) throw new NoCoreError();
  return revived(async () => {
    const held = await heldState(it, state);
    const out = await call(it, held.handle);
    if (next) {
      handles.delete(stateKey(state));
      remember(next(out), held.tag, held.handle);
    }
    return out;
  });
}

/** A conversation an account of an open vault just started or took, as bytes: brought into that vault and kept sealed there; as it was when the account is in none. */
async function keptInVault(account: Uint8Array, conversation: Uint8Array): Promise<Uint8Array> {
  const it = vaultCore();
  if (!it || isSealedState(conversation)) return conversation;
  const mark = markOf(account);
  for (const [tag, open] of vaults) {
    if (!open.accounts.has(mark)) continue;
    const [handle, sealed] = splitParts(await revived(() => it.vaultConversationImport(open.id, conversation)), 2);
    conversation.fill(0);
    remember(sealed, tag, handle);
    return sealed;
  }
  return conversation;
}

/**
 * A place's conversations kept as bytes, sealed in its open vault (`tag`) once: each sealed one as
 * it is, each kept as bytes sealed, in order. Null when that vault is not open; a state that does
 * not load (damaged) stays as it was.
 */
export async function sealInVault(tag: string, states: Uint8Array[]): Promise<Uint8Array[] | null> {
  const it = vaultCore();
  const open = vaults.get(tag);
  if (!it || !open) return null;
  const out: Uint8Array[] = [];
  for (const state of states) {
    if (isSealedState(state)) {
      out.push(state);
      continue;
    }
    const made = await revived(() => it.vaultConversationImport(open.id, state)).catch(() => null);
    if (!made) {
      out.push(state);
      continue;
    }
    const [handle, sealed] = splitParts(made, 2);
    remember(sealed, tag, handle);
    out.push(sealed);
  }
  return out;
}

/**
 * A conversation moved into the place of `tag` from another (a chat moved into hidden chats, or
 * back): sealed again for that place's vault when another open vault sealed it. As it is when it
 * is that vault's already, kept as bytes, or that vault is not open.
 */
export async function moveToVault(tag: string, state: Uint8Array): Promise<Uint8Array> {
  const it = vaultCore();
  const to = vaults.get(tag);
  if (!it || !to || !isSealedState(state)) return state;
  return revived(async () => {
    const from = await heldState(it, state);
    if (from.tag === tag) return state;
    const sealed = await it.vaultConversationReseal(vaults.get(from.tag)!.id, state, to.id);
    remember(sealed, tag, await it.vaultConversationLoad(to.id, sealed));
    return sealed;
  });
}

// The accounts of the open vaults (docs/vault.md, step 5): an account kept sealed by its place's
// vault (its first byte SEALED_STATE) is used by its handle, as a sealed conversation is; its
// secret bytes stay in the core. lib/account-keys.ts vaultAccountKeys goes through these.

/** The handle of a sealed account: from those known, or loaded in the open vault (`tag`) it opens in. */
async function heldAccount(it: VaultCore, tag: string, sealed: Uint8Array): Promise<Uint8Array> {
  const known = handles.get(stateKey(sealed));
  if (known && known.tag === tag && vaults.has(tag)) return known.handle;
  const open = vaults.get(tag);
  if (!open) throw new Error('That account is kept in a place that is not open.');
  const handle = await it.vaultAccountLoad(open.id, sealed);
  remember(sealed, tag, handle);
  return handle;
}

/**
 * A place's account, sealed in its open vault (`tag`): as it is when sealed already, brought in
 * once when kept as bytes from before (the bytes kept as given, so the keys made from them are the
 * same). Null when that vault is not open or this build has none.
 */
export async function accountInVault(tag: string, account: Uint8Array): Promise<Uint8Array | null> {
  const it = vaultCore();
  const open = vaults.get(tag);
  if (!it || !open) return null;
  if (isSealedState(account)) return revived(async () => (await heldAccount(it, tag, account), account));
  const [handle, sealed] = splitParts(await revived(() => it.vaultAccountImport(open.id, account)), 2);
  remember(sealed, tag, handle);
  return sealed;
}

/** Prekeys kept as bytes from before, sealed for the sealed account's vault once; sealed ones as they are. */
export async function prekeysInVault(tag: string, account: Uint8Array, prekeys: Uint8Array[]): Promise<Uint8Array[]> {
  const it = vaultCore();
  if (!it || !prekeys.some((p) => !isSealedState(p))) return prekeys;
  return revived(async () => {
    const handle = await heldAccount(it, tag, account);
    return Promise.all(prekeys.map((p) => (isSealedState(p) ? p : it.vaultPrekeysImport(handle, p))));
  });
}

/** Runs `call` on the handle of the sealed account of the vault `tag`. */
export async function withAccount<T>(tag: string, account: Uint8Array, call: (it: VaultCore, handle: Uint8Array) => Promise<T>): Promise<T> {
  const it = vaultCore();
  if (!it) throw new NoCoreError();
  return revived(async () => call(it, await heldAccount(it, tag, account)));
}

/** A conversation the vault `tag` just made (parts: handle, sealed state, then what came with it): its sealed state kept by its handle. */
export function keptNew(tag: string, made: Uint8Array): { conversation: Uint8Array; rest: Uint8Array } {
  const [handle, conversation, rest] = splitParts(made, 3);
  remember(conversation, tag, handle);
  return { conversation, rest };
}

/** Whether this build can make a conversation put back from a backup safe to seal in again. */
export function canRestore(): boolean {
  return typeof core?.conversationRestored === 'function';
}

/** A conversation put back from a backup, moved past the message keys it may have used since
 *  that backup was made, so none is used twice. */
export function restored(conversation: Uint8Array): Promise<Uint8Array> {
  if (isSealedState(conversation)) return inVault(conversation, (it, handle) => it.vaultConversationRestored(handle), (out) => out);
  const it = need();
  if (!it.conversationRestored) throw new NoCoreError();
  return it.conversationRestored(conversation);
}

/** Whether this build can hold a conversation put back from a backup (`hold`). */
export function canHold(): boolean {
  return typeof core?.conversationHold === 'function';
}

/** A conversation put back from a backup that seals nothing more in the chain put back, until the
 *  other side's next ratchet key comes: sealing in it fails with HELD meanwhile. */
export function hold(conversation: Uint8Array): Promise<Uint8Array> {
  if (isSealedState(conversation)) return inVault(conversation, (it, handle) => it.vaultConversationHold(handle), (out) => out);
  const it = need();
  if (!it.conversationHold) throw new NoCoreError();
  return it.conversationHold(conversation);
}

/** Whether `error` is a seal refused as the conversation is held (`hold`). */
export function isHeld(error: unknown): boolean {
  return /sealing is held/.test(error instanceof Error ? error.message : String(error));
}

/** Whether this build's core seals and opens messages with the post-quantum ratchet as well
 *  (docs/spqr.md): its messages say so, and a contact's conversation turns it on on hearing it. */
export function canPq(): boolean {
  return typeof core?.conversationEnablePq === 'function';
}

/** The conversation with the post-quantum ratchet on, once the other side says it reads its messages. */
export function enablePq(conversation: Uint8Array): Promise<Uint8Array> {
  if (isSealedState(conversation)) return inVault(conversation, (it, handle) => it.vaultConversationEnablePq(handle), (out) => out);
  const it = need();
  if (!it.conversationEnablePq) throw new NoCoreError();
  return it.conversationEnablePq(conversation);
}

/** Whether a conversation's post-quantum ratchet is on. */
export async function pqOn(conversation: Uint8Array): Promise<boolean> {
  if (isSealedState(conversation)) return (await inVault(conversation, (it, handle) => it.vaultConversationPq(handle)))[0] === 1;
  const it = need();
  if (!it.conversationPq) return false;
  return (await it.conversationPq(conversation))[0] === 1;
}

/** Throws when the packet is not for this conversation, or was changed. */
export async function open(conversation: Uint8Array, packet: Uint8Array): Promise<Opened> {
  const [next, plaintext] = isSealedState(conversation)
    ? await inVault(conversation, async (it, handle) => splitParts(await it.vaultConversationOpen(handle, packet), 2), (out) => out[0])
    : splitParts(await need().conversationOpen(conversation, packet), 2);
  return { conversation: next, plaintext };
}

/** Whether this build's core reads other messengers' exports: one built before it could not. */
export function canImport(): boolean {
  return typeof core?.importChats === 'function';
}

/** Reads another messenger's export: the chats in it as UTF-8 JSON (lib/imports.ts reads it). */
export const importChats = (name: Uint8Array, data: Uint8Array) => need().importChats(name, data);

// A member's MLS state (the groups') kept sealed in the vault of its place (docs/vault.md): the
// group calls below take it and give it back sealed, as they took and gave its bytes before, and
// still do for one kept as bytes. The core opens it, makes the call and seals it again; the app
// never holds it as bytes, but to hand the groups to another device (groupOutOfVault).

/** The group calls that take the member's state first (crates/erevos-ffi/src/vault.rs group_call). */
const GROUP_STATE_CALLS: ReadonlySet<string> = new Set([
  'groupKeyPackage',
  'groupSetAbout',
  'groupCreate',
  'groupAdd',
  'groupRemove',
  'groupCommitPending',
  'groupJoin',
  'groupSeal',
  'groupLeave',
  'groupForget',
  'groupMembers',
  'groupOpen',
  'groupNewSigner',
  'groupKeyPackageAs',
  'groupCreatePublic',
  'groupRules',
  'groupCommit',
  'groupRenewal',
  'groupRenew',
  'groupSelfUpdate',
  'groupSelfUpdateAs',
  'groupRejoin',
  'groupKeyPackagePq',
  'groupKeyPackageAsPq',
  'groupCreatePublicPq',
  'groupGrow',
  'groupJoinPublicAs',
  'groupCreatePq',
  'groupPq',
  'groupMove',
  'groupJoinMoved',
  'groupJoinAs',
  'groupRenewalPq',
  'groupSettle',
  'groupIn',
]);

// What the core says of a sealed state that is another vault's (or damaged).
const NOT_THIS_VAULT = /that state is not this vault's/;
// The vault the member's state last opened in: tried first.
let groupVault: string | null = null;

/** Runs `run` on the open vault a sealed member's state is in: the one it opened in last, then the others. */
async function inGroupVault<T>(state: Uint8Array, run: (it: VaultCore, vault: Uint8Array) => Promise<T>): Promise<T> {
  const it = vaultCore();
  if (!it) throw new NoCoreError();
  return revived(async () => {
    const names = [...vaults.keys()].sort((a, b) => Number(b === groupVault) - Number(a === groupVault));
    for (const name of names) {
      try {
        const out = await run(it, vaults.get(name)!.id);
        groupVault = name;
        return out;
      } catch (error) {
        if (error instanceof Error && NOT_THIS_VAULT.test(error.message)) continue;
        throw error;
      }
    }
    throw new Error('Those groups are kept in a place that is not open.');
  });
}

/** The group calls of `it`, each passing a sealed member's state to the vault, one kept as bytes to the call itself. */
function vaulted<T extends object>(it: T): T {
  return new Proxy(it, {
    get(target, name, receiver) {
      const value: unknown = Reflect.get(target, name, receiver);
      // Any other call is the core's own, bound to it: a native module is never called on the Proxy.
      if (typeof value === 'function' && (typeof name !== 'string' || !GROUP_STATE_CALLS.has(name))) return (value as (...args: unknown[]) => unknown).bind(target);
      if (typeof name !== 'string' || typeof value !== 'function') return value;
      const call = value as (...args: Uint8Array[]) => Promise<Uint8Array>;
      return (state: Uint8Array, ...args: Uint8Array[]) =>
        isSealedState(state) ? inGroupVault(state, (core, vault) => core.vaultGroup(vault, utf8Encode(name), state, joinParts(args))) : call.call(target, state, ...args);
    },
  });
}

/**
 * The member's state kept in the vault named `vault` (openVault): sealed there when it is bytes
 * and that vault is open, as it is otherwise (sealed already, or no vault in this build).
 */
export async function groupIntoVault(vault: string, state: Uint8Array): Promise<Uint8Array> {
  const it = vaultCore();
  const open = vaults.get(vault);
  if (!it || !open || isSealedState(state)) return state;
  const sealed = await revived(() => it.vaultGroupImport(vaults.get(vault)!.id, state));
  state.fill(0);
  return sealed;
}

/** The member's state as bytes, to hand the groups to another device of the account (lib/groups.ts moveOut): as it is when kept as bytes. */
export async function groupOutOfVault(state: Uint8Array): Promise<Uint8Array> {
  return isSealedState(state) ? inGroupVault(state, (it, vault) => it.vaultGroupExport(vault, state)) : state;
}

/** Whether this build's core has group chats: one built before them has not. */
export function canGroup(): boolean {
  return typeof core?.groupOpen === 'function' && canSealOpen();
}

type GroupCalls = Required<Pick<Core, 'groupNew' | 'groupKeyPackage' | 'groupSetAbout' | 'groupCreate' | 'groupAdd' | 'groupRemove' | 'groupCommitPending' | 'groupJoin' | 'groupSeal' | 'groupLeave' | 'groupForget' | 'groupMembers' | 'groupOf' | 'groupOpen'>>;

function groups(): GroupCalls {
  const it = need();
  if (!canGroup()) throw new NoCoreError();
  return vaulted(it) as GroupCalls;
}

/** What a group message was, once opened (lib/groups.ts). */
export type GroupOpened =
  | { kind: 'message'; group: Uint8Array; sender: number; about: Uint8Array; text: Uint8Array }
  | { kind: 'changed' | 'removed' | 'later' | 'renewing'; group: Uint8Array }
  | { kind: 'leaving'; group: Uint8Array; sender: number }
  | { kind: 'nothing' };

const leafBytes = (leaf: number) => {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, leaf);
  return bytes;
};

/** A member's MLS state: its signing key, what it says about itself, and its groups. The calls
 *  that change it give it back first. */
export const group = {
  /** A new member's state, saying `about` of itself: sealed in the vault named `vault` (openVault) when it is open. */
  create: async (about: Uint8Array, vault?: string | null) => {
    const it = vaultCore();
    const open = vault ? vaults.get(vault) : undefined;
    if (it && open) return revived(() => it.vaultGroupNew(vaults.get(vault!)!.id, about));
    return groups().groupNew(about);
  },
  keyPackage: async (state: Uint8Array) => {
    const [next, keyPackage] = splitParts(await groups().groupKeyPackage(state), 2);
    return { state: next, keyPackage };
  },
  setAbout: async (state: Uint8Array, about: Uint8Array) => groups().groupSetAbout(state, about),
  newGroup: async (state: Uint8Array) => {
    const [next, id] = splitParts(await groups().groupCreate(state), 2);
    return { state: next, id };
  },
  add: async (state: Uint8Array, id: Uint8Array, keyPackage: Uint8Array) => {
    const [next, commit, welcome] = splitParts(await groups().groupAdd(state, id, keyPackage), 3);
    return { state: next, commit, welcome };
  },
  remove: async (state: Uint8Array, id: Uint8Array, leaf: number) => {
    const [next, commit] = splitParts(await groups().groupRemove(state, id, leafBytes(leaf)), 2);
    return { state: next, commit };
  },
  /** The commit is empty when there is nothing to commit. */
  commitPending: async (state: Uint8Array, id: Uint8Array) => {
    const [next, commit] = splitParts(await groups().groupCommitPending(state, id), 2);
    return { state: next, commit };
  },
  join: async (state: Uint8Array, welcome: Uint8Array) => {
    const [next, id] = splitParts(await groups().groupJoin(state, welcome), 2);
    return { state: next, id };
  },
  seal: async (state: Uint8Array, id: Uint8Array, text: Uint8Array) => {
    const [next, message] = splitParts(await groups().groupSeal(state, id, text), 2);
    return { state: next, message };
  },
  leave: async (state: Uint8Array, id: Uint8Array) => {
    const [next, message] = splitParts(await groups().groupLeave(state, id), 2);
    return { state: next, message };
  },
  forget: async (state: Uint8Array, id: Uint8Array) => groups().groupForget(state, id),
  /** UTF-8 JSON: `{own, members: [{leaf, about}]}`. */
  members: async (state: Uint8Array, id: Uint8Array) => groups().groupMembers(state, id),
  of: async (message: Uint8Array) => groups().groupOf(message),
  open: async (state: Uint8Array, message: Uint8Array): Promise<{ state: Uint8Array; opened: GroupOpened }> => {
    const [next, kind, id, sender, about, text] = splitParts(await groups().groupOpen(state, message), 6);
    const leaf = sender.length === 4 ? new DataView(sender.buffer, sender.byteOffset, 4).getUint32(0) : 0;
    const opened: GroupOpened =
      kind[0] === 1
        ? { kind: 'message', group: id, sender: leaf, about, text }
        : kind[0] === 2
          ? { kind: 'changed', group: id }
          : kind[0] === 3
            ? { kind: 'removed', group: id }
            : kind[0] === 4
              ? { kind: 'leaving', group: id, sender: leaf }
              : kind[0] === 5
                ? { kind: 'later', group: id }
                : kind[0] === 6
                  ? { kind: 'renewing', group: id }
                  : { kind: 'nothing' };
    return { state: next, opened };
  },
};

/** Whether this build's core gives group members new keys: one built before it does not. */
export function canRenewGroups(): boolean {
  return canGroup() && typeof core?.groupRenewal === 'function' && typeof core?.groupRenew === 'function' && typeof core?.groupSelfUpdate === 'function' && typeof core?.groupRejoin === 'function';
}

/** Whether this build's core lets the keeper of a group say a new `about` with its new keys (groupKeys.selfUpdate): one built before it keeps what it said. */
export function canSetGroupAbout(): boolean {
  return canRenewGroups() && typeof core?.groupSelfUpdateAs === 'function';
}

type RenewCalls = Required<Pick<Core, 'groupRenewal' | 'groupRenew' | 'groupSelfUpdate' | 'groupRejoin'>>;

function renewCalls(): RenewCalls {
  const it = need();
  if (!canRenewGroups()) throw new NoCoreError();
  return vaulted(it) as RenewCalls;
}

/** New keys in groups, on the same state as `group`'s. Those that change it give it back first. */
export const groupKeys = {
  /** A key package for the keeper to put this member in anew with, saying `about`. */
  renewal: async (state: Uint8Array, id: Uint8Array, about: Uint8Array) => {
    const [next, keyPackage] = splitParts(await renewCalls().groupRenewal(state, id, about), 2);
    return { state: next, keyPackage };
  },
  /** The keeper puts the member at `leaf` in anew with the key package it gave: the commit, then its welcome. */
  renew: async (state: Uint8Array, id: Uint8Array, leaf: number, keyPackage: Uint8Array) => {
    const [next, commit, welcome] = splitParts(await renewCalls().groupRenew(state, id, leafBytes(leaf), keyPackage), 3);
    return { state: next, commit, welcome };
  },
  /** New keys for the keeper's own leaf: the commit. With `about` (canSetGroupAbout), its leaf says that of itself from then on. */
  selfUpdate: async (state: Uint8Array, id: Uint8Array, about?: Uint8Array) => {
    const calls = renewCalls();
    const made = about && canSetGroupAbout() ? await vaulted(need()).groupSelfUpdateAs!(state, id, about) : await calls.groupSelfUpdate(state, id);
    const [next, commit] = splitParts(made, 2);
    return { state: next, commit };
  },
  /** The group taken back from the keeper's welcome after this member's renewal. */
  rejoin: async (state: Uint8Array, id: Uint8Array, welcome: Uint8Array) => renewCalls().groupRejoin(state, id, welcome),
};

/** Whether this build's core has post-quantum groups (#228): one built before them has not. */
export function canPqGroups(): boolean {
  return (
    canRenewGroups() &&
    typeof core?.groupKeyPackagePq === 'function' &&
    typeof core?.groupCreatePq === 'function' &&
    typeof core?.groupPq === 'function' &&
    typeof core?.groupMove === 'function' &&
    typeof core?.groupJoinMoved === 'function' &&
    typeof core?.groupJoinAs === 'function' &&
    typeof core?.groupRenewalPq === 'function' &&
    typeof core?.groupSettle === 'function' &&
    typeof core?.groupIn === 'function'
  );
}

/** Whether this build's core has post-quantum public groups, and groups that grow past what a post-quantum one holds. */
export function canGrowGroups(): boolean {
  return (
    canPqGroups() &&
    canPublicGroup() &&
    typeof core?.groupKeyPackageAsPq === 'function' &&
    typeof core?.groupCreatePublicPq === 'function' &&
    typeof core?.groupGrow === 'function' &&
    typeof core?.groupJoinPublicAs === 'function'
  );
}

type GrowCalls = Required<Pick<Core, 'groupKeyPackageAsPq' | 'groupCreatePublicPq' | 'groupGrow' | 'groupJoinPublicAs'>>;

function growCalls(): GrowCalls {
  const it = need();
  if (!canGrowGroups()) throw new NoCoreError();
  return vaulted(it) as GrowCalls;
}

type PqCalls = Required<Pick<Core, 'groupKeyPackagePq' | 'groupCreatePq' | 'groupPq' | 'groupMove' | 'groupJoinMoved' | 'groupJoinAs' | 'groupRenewalPq' | 'groupSettle' | 'groupIn'>>;

function pqCalls(): PqCalls {
  const it = need();
  if (!canPqGroups()) throw new NoCoreError();
  return vaulted(it) as PqCalls;
}

/**
 * Post-quantum groups (#228), on the same state as `group`'s: X-Wing (ML-KEM-768 with X25519)
 * where a classic group has X25519. Those that change the state give it back first.
 */
export const pqGroup = {
  /** A post-quantum key package, for an admin to add this member with or to move a group it is in. */
  keyPackage: async (state: Uint8Array) => {
    const [next, keyPackage] = splitParts(await pqCalls().groupKeyPackagePq(state), 2);
    return { state: next, keyPackage };
  },
  /** Makes a post-quantum group with this member as its admin. */
  newGroup: async (state: Uint8Array) => {
    const [next, id] = splitParts(await pqCalls().groupCreatePq(state), 2);
    return { state: next, id };
  },
  /** Whether the group is post-quantum now. */
  is: async (state: Uint8Array, id: Uint8Array) => (await pqCalls().groupPq(state, id))[0] === 1,
  /** The admin moves a classic group to a post-quantum one, with every member's post-quantum key package: the welcome. */
  move: async (state: Uint8Array, id: Uint8Array, keyPackages: Uint8Array[]) => {
    const [next, welcome] = splitParts(await pqCalls().groupMove(state, id, joinParts(keyPackages)), 2);
    return { state: next, welcome };
  },
  /** The admin moves a post-quantum group to a classic one, which holds more, with every member's classic key package: the welcome. */
  grow: async (state: Uint8Array, id: Uint8Array, keyPackages: Uint8Array[]) => {
    const [next, welcome] = splitParts(await growCalls().groupGrow(state, id, joinParts(keyPackages)), 2);
    return { state: next, welcome };
  },
  /** A member takes the group of the other kind its admin moved the group to, from the welcome. */
  joinMoved: async (state: Uint8Array, id: Uint8Array, welcome: Uint8Array) => pqCalls().groupJoinMoved(state, id, welcome),
  /** Joins a group from the admin's welcome, known by `id`: its own, or the first id of a group that moved to it. */
  joinAs: async (state: Uint8Array, id: Uint8Array, welcome: Uint8Array) => {
    const [next, joined] = splitParts(await pqCalls().groupJoinAs(state, id, welcome), 2);
    return { state: next, id: joined };
  },
  /** A key package of the other kind for the admin to put this member, still in the group the group moved from, in the one it moved to with. */
  renewal: async (state: Uint8Array, id: Uint8Array, about: Uint8Array) => {
    const [next, keyPackage] = splitParts(await pqCalls().groupRenewalPq(state, id, about), 2);
    return { state: next, keyPackage };
  },
  /** Forgets the group a group moved from. */
  settle: async (state: Uint8Array, id: Uint8Array) => pqCalls().groupSettle(state, id),
  /** The id the app knows the group a message is for by: the one it first had, if it moved. */
  of: async (state: Uint8Array, message: Uint8Array) => pqCalls().groupIn(state, message),
};

/** Whether this build's core has public groups (docs/public-groups.md): one built before them has not. */
export function canPublicGroup(): boolean {
  return canGroup() && typeof core?.groupCommit === 'function' && typeof core?.groupEpoch === 'function';
}

type PublicCalls = Required<Pick<Core, 'groupNewSigner' | 'groupKeyPackageAs' | 'groupCreatePublic' | 'groupRules' | 'groupCommit' | 'groupPackageAbout' | 'groupEpoch'>>;

function publicCalls(): PublicCalls {
  const it = need();
  if (!canPublicGroup()) throw new NoCoreError();
  return vaulted(it) as PublicCalls;
}

/** Values joined for a call that takes several in one: each a 4-byte big-endian length and its bytes. */
export function joinParts(items: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(items.reduce((sum, item) => sum + 4 + item.length, 0));
  const view = new DataView(out.buffer);
  let at = 0;
  for (const item of items) {
    view.setUint32(at, item.length);
    out.set(item, at + 4);
    at += 4 + item.length;
  }
  return out;
}

const bigEndian = (bytes: Uint8Array) => bytes.reduce((value, byte) => value * 256 + byte, 0);

/** A public group's rules as its group context has them now: its epoch, its keeper's leaf, then the app's rules. */
export type PublicRules = { epoch: number; keeper: number; rules: Uint8Array };

/** A public group's calls (lib/public-groups.ts), on the same state as `group`'s. Those that change it give it back first. */
export const publicGroup = {
  /** A key to sign with in one public group: its public half. */
  newSigner: async (state: Uint8Array) => {
    const [next, key] = splitParts(await publicCalls().groupNewSigner(state), 2);
    return { state: next, key };
  },
  /** With `pq` (canGrowGroups), for a post-quantum group. */
  keyPackage: async (state: Uint8Array, key: Uint8Array, about: Uint8Array, pq = false) => {
    const [next, keyPackage] = splitParts(await (pq ? growCalls().groupKeyPackageAsPq(state, key, about) : publicCalls().groupKeyPackageAs(state, key, about)), 2);
    return { state: next, keyPackage };
  },
  create: async (state: Uint8Array, key: Uint8Array, about: Uint8Array, rules: Uint8Array, pq = false) => {
    const [next, id] = splitParts(await (pq ? growCalls().groupCreatePublicPq(state, key, about, rules) : publicCalls().groupCreatePublic(state, key, about, rules)), 2);
    return { state: next, id };
  },
  /** Joins a public group from its owner's welcome, known by `id`: its own, or the first id of one that grew. */
  joinAs: async (state: Uint8Array, id: Uint8Array, welcome: Uint8Array) => {
    const [next, joined] = splitParts(await growCalls().groupJoinPublicAs(state, id, welcome), 2);
    return { state: next, id: joined };
  },
  rules: async (state: Uint8Array, id: Uint8Array): Promise<PublicRules> => {
    const [epoch, keeper, rules] = splitParts(await publicCalls().groupRules(state, id), 3);
    return { epoch: bigEndian(epoch), keeper: bigEndian(keeper), rules };
  },
  /**
   * The keeper's one commit: who comes in (key packages), who goes (leaves), and with `rules`, the
   * keeper's leaf and the rules from then on. The welcome is empty when no one comes in.
   */
  commit: async (state: Uint8Array, id: Uint8Array, add: Uint8Array[], remove: number[], rules?: { keeper: number; rules: Uint8Array }) => {
    const leaves = new Uint8Array(remove.length * 4);
    remove.forEach((leaf, i) => new DataView(leaves.buffer).setUint32(i * 4, leaf));
    const ruled = new Uint8Array(rules ? 4 + rules.rules.length : 0);
    if (rules) {
      new DataView(ruled.buffer).setUint32(0, rules.keeper);
      ruled.set(rules.rules, 4);
    }
    const [next, commit, welcome] = splitParts(await publicCalls().groupCommit(state, id, joinParts(add), leaves, ruled), 3);
    return { state: next, commit, welcome };
  },
  /** What a key package says about its member, and the key it signs with. Throws when its signatures do not hold. */
  packageAbout: async (keyPackage: Uint8Array) => {
    const [about, key] = splitParts(await publicCalls().groupPackageAbout(keyPackage), 2);
    return { about, key };
  },
  /** The epoch a group message was sent in. */
  epoch: async (message: Uint8Array) => bigEndian(await publicCalls().groupEpoch(message)),
};
