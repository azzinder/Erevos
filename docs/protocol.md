<!--
SPDX-FileCopyrightText: 2026 azzinder
SPDX-License-Identifier: AGPL-3.0-or-later
-->

# Erevos protocol

The wire formats, key derivations and nonce handling of Erevos, as the code has them, for whoever
reviews it. **Not audited.** Where this page and the code differ, the code is right and this page
is a bug. Every section names the file it comes from.

Diagrams of the states: [state-machines.md](state-machines.md). Who learns what:
[threat-model.md](threat-model.md). Where to start a review: [security-review.md](security-review.md).

Notation: `‖` is concatenation, `be32` a 4-byte big-endian integer, `HKDF(salt, ikm, info, L)` is
HKDF-SHA256 (RFC 5869), `HMAC` is HMAC-SHA256. Sizes are in bytes.

## 1. Primitives

| Use | Primitive | Crate / library |
| --- | --- | --- |
| Key agreement | X25519 | `x25519-dalek` |
| Post-quantum KEM | ML-KEM-768 (FIPS 203) | `ml-kem` |
| Signatures | Ed25519, checked with `verify_strict`; XEdDSA for the binding below | `ed25519-dalek` |
| KDF | HKDF-SHA256 | `hkdf`, `sha2` |
| Message AEAD | ChaCha20-Poly1305 | `chacha20poly1305` |
| Sealed packets (app) | AES-256-GCM, HKDF/HMAC-SHA256 | `@noble/hashes`, platform AES |
| Groups | MLS (RFC 9420), `MLS_128_MLKEM768X25519_AES128GCM_SHA256_Ed25519` (X-Wing, post-quantum, up to 30 members) or `MLS_128_DHKEMX25519_AES128GCM_SHA256_Ed25519` | OpenMLS 0.9 |
| Password slots | PBKDF2-SHA256 200,000 rounds, then Argon2id 32 MiB, 3 passes | platform / `@noble/hashes` |

All secrets in the Rust core are zeroized on drop. The core keeps no state between calls: the app
passes each state in as bytes and stores what comes back, sealed (see §9).

## 2. Identity and prekeys

`crates/erevos-core/src/pqxdh.rs`, `bind.rs`, `conversation.rs`

An identity has two key pairs: an Ed25519 key (`verify`) that signs, and an X25519 key (`IKdh`)
used in the handshake. `bind.rs` ties them: an XEdDSA signature by the X25519 identity over the
context `"bind"` and `IKdh ‖ verify`, so a bundle cannot pair someone's X25519 identity with
another's Ed25519 key in places where the binding is checked (linked devices, multi-device
lists).

Prekeys of an account:

- `SPK`: an X25519 signed prekey, also the responder's first ratchet key.
- `PQ`: an ML-KEM-768 encapsulation key (1,184 bytes), signed with the rest.
- `OPK`: optional one-time X25519 prekeys. **The app makes none** (`Account::generate` asks for
  0), because the bundle is in a contact link that several people may use. Replays of a first
  message are refused instead by id (§4).

Bundle transcript, signed by the Ed25519 identity key:

```text
"erevos prekey bundle v1" ‖ IKdh(32) ‖ SPK(32) ‖ PQ(1184) ‖ ( 0x00 | 0x01 ‖ opk_id be32 ‖ OPK(32) )
```

Bundle on the wire (`wire.rs`):

```text
VERSION(1)=1 ‖ verify(32) ‖ IKdh(32) ‖ SPK(32) ‖ PQ(1184) ‖ ( 0x00 | 0x01 ‖ opk_id be32 ‖ OPK(32) ) ‖ sig(64)
```

The bundle signature does not prove that its maker holds `IKdh`. A bundle used to check other
statements is therefore taken only from inside a conversation with that identity, never from a
contact link alone (`verify_signed`).

Other signed statements use a prefix no bundle transcript starts with:

```text
"erevos signed v1\0" ‖ context (non-empty, no zero byte) ‖ 0x00 ‖ message
```

**Post-quantum signatures (#228, `crates/erevos-core/src/pqsign.rs`, `app/lib/e2e.ts`).** Beside
the Ed25519 key, each account (and each linked device's endpoint) has an ML-DSA-65 key (FIPS 204,
key 1,952 bytes, signature 3,309 bytes, deterministic variant, context `"erevos"`). It is not
stored: its seed is HKDF-SHA-256 of the Ed25519 secret seed with the label
`"erevos ml-dsa-65 seed v1"`, so every account has one, backups included. A quantum computer that
finds the Ed25519 scalar from the public key does not find the seed, which that scalar is a
SHA-512 of. The ML-DSA key signs the same `"erevos signed v1"` statements as Ed25519.

- **Key statement** (`qk`): `key ‖ ML-DSA(signed("pq key", key ‖ IKdh))`, 5,261 bytes, given
  once to each contact inside the conversation with them. The contact keeps the first that holds
  for the identity (`Contact.pqKey`) and never replaces it. What vouches for it is the
  conversation, which only `IKdh` could be in, today, while X25519 holds; the signature shows the
  giver holds the key's secret. Safety numbers do not change.
- **Signed starts** (`fq`): the first message of a conversation an account or an endpoint
  starts with a contact carries `ML-DSA(signed("first", to(32) ‖ from(32) ‖ fa be64))`, `fa`
  being the start time that already orders starts (§4). One who keeps the starter's key refuses
  a start without it (`reason: 'unsigned'`): PQXDH authenticates the starter with X25519 only
  (§3), which a quantum computer could act as. Someone never given the key gets an unsigned
  start, which fits nearby and over LoRa; one given it, then deleted and added again, a signed
  one (`E2EData.pqTold`, a hash of each). A refused start may still be the contact's, from a
  backup of before they gave the key: the one who refused it starts a conversation of its own
  with them then, signed, to where it writes to them, once in `RESTART_AGAIN` at most.
- **Device lists** (`dq`, `app/lib/device-list.ts` `ListPq`): with each list the account signs
  the ML-DSA key of every endpoint it names (a random one for a place no device takes) and its
  own ML-DSA signature of `body ‖ keys` under `"devices pq"`, sent in a message of its own after
  the list (both would pass the largest padding). One who keeps the account's key takes a later
  list only once its half holds, keeps the endpoints' keys (`Contact.listKeys`), and takes a
  conversation an endpoint starts only signed by that endpoint's key; a later list in such a
  start is not taken from it. A linked device gives the phone its endpoint's key statement over
  the link; the phone gives its linked devices each contact's key and their endpoints' keys with
  what it says of the contact's devices (`way`: `qk`, `lk`), which they keep and check alike.

A contact met only once a quantum computer exists is no better off than before: the first key
kept is only as good as the conversation it came in. Conversations between one's own devices
(siblings) trust the link.

**Prekey rotation (app, `app/lib/e2e.ts`).** The link's prekeys never change, since anyone with
the link starts with them. Every 30 days (`PREKEYS_EVERY`) the account makes new prekeys
(`Account::new_prekeys`) and gives the bundle to each contact inside their conversation (`ak`).
The contact then starts a new conversation with it at once, with a new ML-KEM secret
(`accept_with` on this side). Only the last 3 (`MAX_PREKEYS`) are kept. Older ones are deleted,
and with them what a stolen phone would give of the ML-KEM half of the conversations they
started.

## 3. PQXDH handshake

`crates/erevos-core/src/pqxdh.rs`. This follows Signal's PQXDH, with the differences listed at
the end of this section.

**Initiator A, with B's bundle:**

1. Verify the bundle signature (`verify_strict`). Refuse on failure.
2. Generate an ephemeral X25519 key `EK`.
3. Compute:
   - `DH1 = X25519(IK_A, SPK_B)`
   - `DH2 = X25519(EK, IK_B)`
   - `DH3 = X25519(EK, SPK_B)`
   - `DH4 = X25519(EK, OPK_B)`, only when the bundle has an `OPK`
   - `(ct, pq_ss) = ML-KEM-768.Encaps(PQ_B)`
4. Derive the shared secret:

   ```text
   SK = HKDF(salt = 0x00 × 32,
             ikm  = 0xFF × 32 ‖ DH1 ‖ DH2 ‖ DH3 [‖ DH4] ‖ pq_ss,
             info = "Erevos PQXDH v1",
             L    = 32)
   ```

   The `0xFF × 32` prefix keeps the input apart from any X25519 output, as in X3DH. The `ikm`
   buffer is zeroized after use.
5. Start the ratchet as initiator: `Session::initiator(SK, SPK_B)` (§5).

Initial message (`InitialMessage`, `wire.rs`):

```text
VERSION(1)=1 ‖ IK_A(32) ‖ EK(32) ‖ ct(1088) ‖ ( 0x00 | 0x01 ‖ opk_id be32 )
```

**Responder B:**

1. `pq_ss = ML-KEM-768.Decaps(PQ_B, ct)`. ML-KEM's implicit rejection gives a wrong secret, not
   an error, for a forged `ct`. The first message's AEAD then fails.
2. Compute `DH1..DH3` (and `DH4` if an `opk_id` is named; the one-time key is then **removed**,
   and an unknown id is refused).
3. Compute the same `SK`, and `Session::responder(SK, SPK_B)`.

**Associated data.** The conversation AD is `IK_initiator(32) ‖ IK_responder(32)` (X25519
identity keys), bound into every message tag together with the ratchet header (§5).

**First message id and replays** (`conversation.rs first_message_id`, `app/lib/e2e.ts`). The id
is `SHA-256(handshake bytes)`, the same however often the packet is resent. The app keeps the
last 1,000 ids per chat (`MAX_SEEN`) and the last 64 per contact (`MAX_SEEN_EACH`), and ignores a
first packet whose id it has seen. This replaces one-time prekeys for replay protection.

**Differences from Signal's PQXDH, for reviewers:**

- No one-time prekeys in practice, so no `DH4`. Replays are blocked by first-message id only.
- No last-resort PQ prekey distinct from a one-time PQ prekey: one signed ML-KEM key per prekey
  set.
- The KEM ciphertext and the identity keys are not in the KDF `info`. The identities are in the
  AEAD AD of every message.
- The initiator's identity is authenticated implicitly (`DH1`), and by the 60-digit safety number
  people compare: `H = SHA-512("erevos safety number v1" ‖ min(IK_A, IK_B) ‖ max(IK_A, IK_B))`.
  The first 60 bytes of `H` are cut into 12 chunks of 5 bytes, and each chunk, read as a
  big-endian number, is shown as that number mod 100,000, in 5 digits.

## 4. Conversation packets

`crates/erevos-core/src/conversation.rs`, `padding.rs`

Plaintext is padded first with ISO/IEC 7816-4 (`0x80`, then zeros) to the smallest of 256, 1,024,
4,096 or 16,384 bytes. The largest plaintext is 16,383 bytes.

```text
first:      VERSION(1)=1 ‖ 0x01 ‖ len be32 ‖ handshake(len) ‖ header(40) ‖ ciphertext
following:  VERSION(1)=1 ‖ 0x02 ‖ header(40) ‖ ciphertext
following, post-quantum: VERSION(1)=1 ‖ 0x03 ‖ header(40) ‖ spqr field(110) ‖ ciphertext
```

Once both sides' Erevos can, following packets also go through the post-quantum ratchet, which
mixes a fresh ML-KEM-768 secret into the message keys an epoch at a time: see
[spqr.md](spqr.md).

A first packet always carries a ratchet message, so the responder authenticates the handshake by
opening it. In the app the first message has no text.

**Several conversations per contact** (`app/lib/e2e.ts`). A packet does not say who sent it. A
following packet is tried in each conversation in turn, and a failed try changes nothing (§5).
Both people may start a conversation at the same time, so each contact keeps its last 3
conversations (`MAX_CONVERSATIONS`). Each side sends in the one it last received in, and opens
packets in any of them.

**Restored backups.** A conversation put back from a backup moves its sending chain on by 900 keys
(`RESTORE_SKIP`) before it seals again. Otherwise it would reuse message keys, and with them
key-and-nonce pairs, that it already used after the backup was made. 900 stays below `MAX_SKIP`,
so the other side still opens it. Its post-quantum ratchet starts over in a later generation
([spqr.md](spqr.md)). The app also starts a new conversation with each contact from their newest
prekeys (`E2E.startAnew`). When it does, each conversation put back is also held
(`Conversation::hold`): it seals nothing more in the chain put back, however many keys it moved past,
and what the user writes goes in the new conversation meanwhile (`sealFirst`). It seals again, in a
new chain of its own, once the other side's next ratchet key comes in it. Held is kept with the
conversation. With no new conversation (no prekeys of theirs, a linked device's way, a request
not yet accepted), `RESTORE_SKIP` alone stands.

**Prekeys given outside a conversation.** When a contact's sealed packet (§6) opens in none of
their conversations, the app starts a new one from the newest prekeys they gave it, at most once
an hour (`E2E.startAgainBroken`). Those prekeys may be gone on their phone: it keeps the last
three, a phone put back from a backup has none made after it, a chat that takes a conversation
keeps none of its starter's, and a chat moved into hidden chats neither gave nor took any before
3.0.0-rc.7. Then nothing either side starts opens. So the app also gives that contact its own
newest prekeys outside any conversation, as a sealed packet of its own kind (§6), at most once an
hour, and a phone given some so starts a new conversation with them at once (`E2E.takeKeys`). A
bundle's signatures are made by the signing key it carries, so by themselves they do not say
that key belongs to the identity key beside it. With the bundle therefore goes the identity
key's own word that the signing key is its own (XEdDSA, `Identity::bind` in
`crates/erevos-core/src/bind.rs`), and the bundle is taken only if its signatures hold, that word
holds, and the identity key is the contact's (`bundleBound`). One is taken only if it was said
later than the last one taken from that contact (the giver's clock), no more than 30 days ago and
no more than a day ahead. An Erevos from before ignores it.

## 5. Double ratchet

`crates/erevos-core/src/ratchet.rs`. Signal's double ratchet, **without header encryption** (see
§6 for how the header is hidden from the relay).

State: `DHs` (own ratchet key), `DHr` (theirs), `RK`, `CKs`, `CKr`, `Ns`, `Nr`, `PN`, and the
skipped message keys keyed by `(DHr, n)`.

```text
KDF_RK(rk, dh_out) = HKDF(salt = rk, ikm = dh_out, info = "erevos ratchet root v1", L = 64)
                     → (rk' = [0..32], ck = [32..64])
KDF_CK(ck)         = (ck' = HMAC(ck, 0x02), mk = HMAC(ck, 0x01))
Message key/nonce  = HKDF(salt = none, ikm = mk, info = "erevos ratchet message v1", L = 44)
                     → ChaCha20-Poly1305 key = [0..32], nonce = [32..44]
```

**Nonce handling.** Every message key is used once, and both the AEAD key and the 96-bit nonce come
from it. So no nonce is ever reused under one key, unless a message key is used twice. The only way
that could happen is a state put back from a backup. Holding the conversations put back (§4) prevents
it where a new conversation was started; elsewhere `RESTORE_SKIP` prevents it unless more than 900
messages were sent in one sending chain between the backup and the restore.

Header (40 bytes): `DHs_pub(32) ‖ PN be32 ‖ N be32`.

AEAD associated data: `AD(64) ‖ header(40)`, where `AD` is the identity pair from §3.

- **Initiator start:** `DHs` is new, `DHr = SPK_B`, `(RK, CKs) = KDF_RK(SK, DH(DHs, SPK_B))`. It
  can send at once.
- **Responder start:** `DHs = SPK_B`, `RK = SK`, no chains. It cannot send until it has opened a
  message (`NotReady`).
- **Receive:** first try a stored skipped key for `(header.dh, header.n)`. Otherwise, if
  `header.dh ≠ DHr`, skip to `header.pn` in the old receiving chain and take a DH ratchet step
  (new `CKr`, new `DHs`, new `CKs`). Then skip to `header.n` and open.
- **Limits:** at most 1,000 keys skipped in one chain per message (`MAX_SKIP`, else
  `TooManySkipped`). At most 2,000 stored skipped keys, the oldest evicted first
  (`MAX_STORED_SKIPPED`). Counters fail with `ChainExhausted` instead of wrapping.
- **Atomic decrypt:** decrypt works on a copy of the session and keeps it only once the AEAD tag
  checked. A forged, replayed or misdirected packet leaves the session unchanged. A replay of an
  opened message fails, as its key is gone.

## 6. Sealed packets (relay-facing, app)

`app/lib/sealed-packet.ts`

The ratchet header is in the clear, and all contacts of one chat may write to the same queue. So
once two phones have spoken, each packet is sealed once more for the phone it goes to:

```text
packetKey   = HMAC(key = account secret, "erevos packet key v1 " ‖ peer identity hex)
markKey     = HKDF(salt = none, packetKey, info = "erevos packet mark", 32)
sealKey     = HKDF(salt = none, packetKey, info = "erevos packet seal", 32)
sealed      = 0x01 0x04 ‖ mark(16) ‖ nonce(12) ‖ AES-256-GCM(sealKey, nonce, packet) ‖ tag(16)
mark        = HMAC(markKey, nonce)[0..16]
```

- The nonce is 12 random bytes per packet.
- The phone gives each contact its key inside the conversation (`pk`). The key is derived, not
  random, so it survives a restored backup.
- The receiving phone finds whose packet it is with one HMAC per contact, and tries only that
  contact's conversations.
- To the relay a sealed packet is random bytes apart from its length.
- First packets (§4) are never sealed.
- One sealed packet is not a conversation's: a phone's newest prekeys, given outside any
  conversation (§4). Inside the seal: `0x00 0x01 ‖ made be64 ‖ said be64 ‖ bind (64) ‖ bundle`,
  both times in ms, `made` 0 for the contact link's own prekeys, `bind` the identity key's word
  that the bundle's signing key is its own. No conversation packet starts with `0x00`.
- A first packet a conversation still waits to hand over, and those prekeys, go on a Tor-only
  chat's own circuits, as its sealed packets do.
- Packets to a contact's linked devices use the same scheme, keyed per contact and per device
  entry (`"erevos entry key v1 "`), so one contact cannot open what another seals for that device.

## 7. Relays

### 7.1 Channel to the relay (`crates/erevos-core/src/relay_channel.rs`)

Inside every connection, whether TLS or not, the phone opens a channel to the relay's long-term
X25519 key `R`. It works like Noise NK, so the relay is pinned by its key and not by its TLS
certificate:

```text
phone → relay:  HELLO(0xEC) ‖ e_p(32)
relay → phone:  e_r(32) ‖ proof(32)

with_relay = X25519(e_p, R)          with_fresh = X25519(e_p, e_r)
PRK        = HKDF-Extract(salt = "erevos relay channel v1", with_relay ‖ with_fresh)
proof      = HKDF-Expand(PRK, e_p ‖ e_r ‖ R ‖ "proof", 32)
k_up       = HKDF-Expand(PRK, e_p ‖ e_r ‖ R ‖ "phone to relay", 32)
k_down     = HKDF-Expand(PRK, e_p ‖ e_r ‖ R ‖ "relay to phone", 32)
```

The phone stops when `proof` does not match. Each message each way is sealed with
ChaCha20-Poly1305 under that way's key. Its nonce is the count of the messages before it that way,
as a 64-bit little-endian number in the first 8 bytes and zeros after. A message out of turn
fails. Low-order keys are refused. The phone learns `R` from a contact link, an invite, the app's
built-in relay, or trust on first use.

**Post-quantum** (`PQ_PROTOCOL`): a phone whose core can offers the WebSocket subprotocol
`erevos-channel-pq` beside `erevos-channel`. The hello stays the same; a relay that knows it answers
with a fresh ML-KEM-768 key `K` (FIPS 203, 1184 bytes) after the proof, which covers it, and the
phone puts the ciphertext in front of its first message:

```text
relay → phone:  e_r(32) ‖ proof(32) ‖ K(1184)
phone → relay:  ct(1088) ‖ first message sealed as below

PRK        = HKDF-Extract(salt = "erevos relay channel pq v1", with_relay ‖ with_fresh)
proof      = HKDF-Expand(PRK, e_p ‖ e_r ‖ R ‖ SHA-256(K) ‖ "proof", 32)
chain      = HKDF-Expand(PRK, e_p ‖ e_r ‖ R ‖ SHA-256(K) ‖ "phone to relay", 32)
(ct, ss)   = ML-KEM-768.Encaps(K)
PRK2       = HKDF-Extract(salt = chain, ss)
k_up       = HKDF-Expand(PRK2, SHA-256(K) ‖ SHA-256(ct) ‖ "phone to relay", 32)
k_down     = HKDF-Expand(PRK2, SHA-256(K) ‖ SHA-256(ct) ‖ "relay to phone", 32)
```

`K` is new for each connection, so the channel keeps forward secrecy against a quantum computer
too; `R` still proves who answered. A relay from before it ignores the subprotocol and answers
64 bytes; a phone from before it does not offer it. A phone refuses a 64-byte answer from a relay
that answered post-quantum before in the same run (in memory only, so a relay taken back to an
older version is reached after the app restarts). The phone's own connections through Tor offer
it too (`crates/erevos-tor`).

**Connections kept open** (`app/lib/relay.ts`). A request used to open a connection of its own, so
each one paid for TCP, TLS, the WebSocket and the channel before it went. The app now leaves the
connection open after the reply and sends the next request that belongs with it on the same
channel, each sealed with the next nonce; the relay already answered requests one after another on
one connection, so nothing changes on it, and an app from before works as it did.

- What goes together: requests to the same relay and key with the same token on the home path, and
  the reads of one bunch of queues on `/read` (the `way` that names their Tor circuits, §7.2).
  Requests with a token never share a connection with tokenless reads, nor two bunches with each
  other, nor a space with another. A tokenless request with no bunch, and everything on `/sealed`,
  `/files` and `/join`, keeps a connection of its own.
- At most two connections are kept for each such set; a request that finds both busy opens one more
  and closes it after the reply.
- A kept connection closes when nothing went on it for three to four minutes (the relay closes it
  at five), at once when the network changes, when the way out changes (Tor, the VPN), when the
  space closes or its relay's key is forgotten, and, through Tor, eight to twelve minutes after it
  opened whatever goes on it, so that a circuit is not used longer than Tor would use it.
- One that carried nothing for 30 seconds is asked the time first (`TIME`, two seconds to answer):
  mobile networks drop a quiet connection without telling either end. No answer, and the request
  goes on a new connection.
- A request that fails under way on a kept connection is asked again on a new one only when asking
  twice changes nothing (`RECEIVE` with `HOLD`, `ACK`, the waits, `TIME`, the keys), or when the
  relay closed the connection for its token before doing it (WebSocket close 1008). A `SEND` that
  got no reply fails as it did on its own connection, and whoever sent it sends the same packet
  again; a packet that arrived twice is taken once (§7.2).
- A wait that the app ends (it has something to send, or Erevos came to the screen) ends at once
  on the phone; the relay's side of it ends with the connection.

### 7.2 Queues (`crates/erevos-relay/src/queue.rs`, `server.rs`)

Each queue is one-way, as in SimpleX SMP. It has a **sender id** and a separate **recipient id**
(24 bytes each), so the relay cannot link the two from requests. Requests are one opcode byte plus
fields. Replies start with a status byte.

| Request | Fields | Effect |
| --- | --- | --- |
| `CREATE` | none | New queue; replies recipient id, sender id, or `FULL` |
| `SEND` | sender id, len be32, message | Appends to the queue |
| `RECEIVE` | recipient id [, mark, `HOLD` [, last number]] | Takes the oldest. With `HOLD` it stays, numbered, until `ACK` |
| `ACK` | recipient id, number(8) | Deletes it if it is still the oldest |
| `WAIT` / `WAIT_ANY` | id(s), seconds | Long-poll, takes nothing |
| `NEWS` / `NEWS_ANY` | id(s), seconds, last heard (16) | Counts only, for closed hidden chats |
| `DELETE` | recipient id | Deletes the queue |
| `FORWARD` | relay address, sealed send | Two-hop sending (§7.3) |
| `SEALED_SEND` | sealed send | Opens it, then acts as `SEND` |
| `PQ_KEY` | asker's fresh X25519 key | Replies the relay's ML-KEM-768 key and its proof (§7.3) |
| `KEY_VIA` | relay address, asker's fresh X25519 key | Asks `PQ_KEY` of that relay, replies its reply (§7.3) |

Retention and limits (defaults):

- Messages expire after 14 days. Only the hour of arrival is noted.
- A queue whose recipient has not used it for 180 days expires. Sending does not count, so a
  sender cannot keep a queue alive. Only the day of last use is noted.
- At most 100,000 queues, 1 GiB in all, and 64 MiB per phone token.
- A write-ahead journal (`journal.rs`) keeps queues across restarts.
- With `HOLD`, only the oldest message of a queue is ever out, and it is handed over again until
  acknowledged. A message may arrive twice, and the chat takes it once.

**Queues in the app** (`app/lib/contact-queues.ts`):

- The contact link names a queue for first messages only.
- Each kept contact gets a queue of its own, given to them inside the encrypted messages (`from`).
  The relay cannot tell from where messages go that two contacts write to the same phone, and
  deleting or blocking a contact deletes only their queue.
- Queues are read on the `/read` path, which needs no token, so the token does not tie them
  together. With Tor, they are read in groups, each group over its own circuit.

A link with a name (`app/lib/e2e.ts` `addNamedLink`) has a queue of its own, read with the contacts' own, and an account of its
own (section 2), made for it. Its link says no `d`, no spare relay and nothing of Nostr. Who starts a conversation with
it is kept as known by that account's identity, and that account starts, takes, signs and renews every conversation with them. What they
are sent says their own queue, or else the link's, with a `qa` drawn for the link, and never the space's queue, its `qa`, its
spare relay, its name or number (`nm`, `pn`), its device list, a group signal or an introduction. Someone known by one of the accounts who starts a
conversation with another is refused. Deleted, its account takes only those who came by it, and goes with the last of them.

### 7.3 Two-hop sending (`crates/erevos-core/src/relay_seal.rs`)

The phone gives a request sealed for the contact's relay to its own relay (`FORWARD`). The first
relay sees the phone's address but not the queue. The second sees the queue but only the first
relay's address.

```text
e       = fresh X25519 key        shared = X25519(e, R_dest)   (sender refuses a non-contributory result)
key     = HKDF(salt = none, shared, info = "erevos relay seal v1" ‖ e_pub ‖ R_dest, 32)
sealed  = VERSION(1)=1 ‖ e_pub(32) ‖ ChaCha20-Poly1305(key, nonce = 0, AD = VERSION ‖ e_pub,
                                                      sender_id(24) ‖ message)
```

The nonce is zero because each key seals exactly one request. The overhead is 73 bytes.
Reviewers: `RelayKey::open` on the relay does not itself check `was_contributory()`. A low-order
`e_pub` gives a known shared secret, so anyone could seal to the relay, which is no more than an
ordinary `SEND` allows.

**Post-quantum (version 2).** The relay's ML-KEM-768 key `(dk, K_dest) = ML-KEM-768.KeyGen(seed)`
comes from a 64-byte `seed` of fresh randomness, made on first start and kept in `<key file>.pq`
beside the X25519 key file, never from the X25519 secret: a quantum computer that finds that
secret from `R_dest` would otherwise find the ML-KEM key too. A relay whose seed file is lost
makes a new one; a phone whose send sealed to the old key is not taken asks again and, when the key
is another, or cannot be had just now, sends once more, then as version 1. Before its first sealed send to a relay whose key it has not, a phone
asks its own relay for `KEY_VIA` to it, with a fresh X25519 key `a`; the far relay answers
`K_dest ‖ proof`, `proof = HKDF(salt = none, X25519(R_dest_secret, a_pub), info = "erevos relay
seal ml-kem key" ‖ a_pub ‖ R_dest ‖ SHA-256(K_dest), 32)`. The phone takes `K_dest` only when the
proof matches, so the relay in between cannot put a key of its own in its place. From a place lent on
another relay, which connects nowhere for it, the phone asks the far relay itself for `PQ_KEY` on its
`/sealed` path, where the message goes too. A chat that goes only through Tor asks on its own
circuits. Only a relay that answers its channel post-quantum is asked, and one not seen to this run is
asked its `KEY` first, so the first send of a run is version 2 already. A far relay that said it has
no key is not asked again for an hour, one that could not be asked for five minutes, or until a send
to it fails; meanwhile sends to it are version 1.

The keys of its contacts' relays are kept with each place's chats (`E2EData.relayPq`), so the first
send after a start needs no ask. Nothing kept with one place names the relays of another's contacts.
What is sealed with no relay to ask could be lost to a key kept from before a relay lost its seed, so:
a request nearby phones carry (`lib/nearby.ts`) is version 2 only when that relay gave its key, or
took a send sealed with it, since Erevos started (the phone's own relay is asked once a run), and
version 1 otherwise; what the panic password sends is sealed both ways, version 1 going only when the
relay did not take version 2. A message over 64,448 bytes is version 1 there, as a carrier or relay
from before version 2 takes no longer one.

```text
(ct, ss) = ML-KEM-768.Encaps(K_dest)
key      = HKDF(salt = none, shared ‖ ss, info = "erevos relay seal v2" ‖ e_pub ‖ R_dest ‖
                SHA-256(K_dest) ‖ SHA-256(ct), 32)
sealed   = 2 ‖ e_pub(32) ‖ ct(1088) ‖ ChaCha20-Poly1305(key, nonce = 0, AD = 2 ‖ e_pub ‖ ct,
                                                     sender_id(24) ‖ message)
```

The overhead is 1161 bytes, and `MAX_SEALED` takes a whole message so sealed. A relay opens both
versions. Version 1 stays for a relay whose ML-KEM key the phone never had, for the panic password's
sends to the contacts for whom both do not fit in their entry (`lib/panic-seal.ts`), and for the answer to an SMS
invite, sealed to a phone's key and not a relay's (`lib/sms-relay.ts`).

Group messages reuse this seal to a key each member names for itself (`about.seal`), with a
sender id of zeros, so each member's copy looks different on the relay (`app/lib/groups.ts
sealFor`).

### 7.4 Files only their sender deletes, and public channels (`crates/erevos-relay/src/files.rs`, `channels.rs`)

A chunk of a file is named on the relay by an id, and whoever has the id can take it and delete it: right for a chat of two,
wrong for many readers. `FILE_GUARD` (42), sent before a chunk is put, gives `SHA-256` of a second id drawn at random. The
chunk is then deleted only with that second id, which its sender keeps and never sends to a reader.

Public channels go on `/channels`, with no token, but for `CHANNEL_SET` and `CHANNEL_POST`, which need one:

```
43 CHANNEL_SET      keys, head, signatures            made, or what it says of itself changed; answers how many read it
44 CHANNEL_POST     id, post, signatures              a post, a change of one, or that one is gone
45 CHANNEL_END      id, end, signatures               deleted
46 CATALOGUE        version, from                     the list, a page at a time; nothing when it is still `version`
47 CHANNEL_HEAD     id                                keys, head, signatures
48 CHANNEL_POSTS    id, after, before, mark           up to 20 posts, by the order they came
49 CHANNEL_LOOK     up to 64 of (id, rev, after)      which have something new
50 CHANNEL_REPORT   id, post, why, words              counted, without who
51 CHANNEL_VIA      relay, one of the above           asked of another relay by this one
```

The signatures and what they are over are in [channels.md](channels.md). A channel the operator took off answers
`REMOVED` (9).

## 8. Groups (MLS)

`crates/erevos-group/src/lib.rs`, `app/lib/groups.ts`, `app/lib/group-signal.ts`, [public-groups.md](public-groups.md)

- **Ciphersuite** `MLS_128_MLKEM768X25519_AES128GCM_SHA256_Ed25519` (`0x004F`, X-Wing:
  ML-KEM-768 with X25519, draft-ietf-mls-pq-ciphersuites) for a private group made with up to 30
  members (`MOST_PQ_MEMBERS`) and every public group made with this version;
  `MLS_128_DHKEMX25519_AES128GCM_SHA256_Ed25519` for a bigger one, one that grew past 30 (below), and
  every public group made before. Every message, commits included, is an MLS
  `PrivateMessage`. Messages from up to 5 past epochs still open.
- **Post-quantum groups (#228).** The admin of a post-quantum group asks its contacts with
  `pq: true`, and takes only a post-quantum key package back: an older Erevos answers with a
  classic one, which is refused with a note to the admin. 30 members keeps each commit
  under the relay's 64 KiB (an X-Wing key package is about 3 KB, a commit for 30 members about 44 KB).
- **Welcomes in pieces.** A Welcome grows past one message: about 60 KB for a newcomer to a group
  of 30, 95 KB for the one that moves a classic group. One over 36,000 bytes goes to a newcomer, in
  their chat, as signals of kind `piece` (`id`, `n`, `of`, `data`, `name`); a group message over
  64 KiB less 256 bytes goes to a member as packets of 45,000 bytes at most, each a line of JSON
  (`{v:1, kind:'piece', id, n, of}`), a 0 and its bytes, sealed for the member as any. `id` is the
  first 16 bytes of the whole's SHA-256, and `of` is 8 at most: what the pieces make is taken only
  when it has that hash, then checked as if it came whole. They come in any order, or twice, and are
  kept, with who sent them, across restarts: at most 16 unfinished at a time, 4 from one contact, for 14 days. From a chat
  they are taken only from a contact given a key package for that group. A newcomer's Welcome is kept
  on the admin's phone with the commit that puts them in, until all of it left. An older Erevos takes
  no pieces: a key package says `big: true` when its phone does, and without it nobody is put in as
  the 16th member or later, nor a classic group of more than 15 moved. A member on an older Erevos,
  in before, still reads the group, its commits being whole. Its ask for new keys (`renew`), which
  says no `big: true`, is left unanswered in a post-quantum group of more than 15, as it could not
  take the Welcome: it keeps the keys and the place it has until it updates.
- **Moving a classic group.** Each `RENEW_EVERY`, the admin of a classic private group of up to 30
  members, counting the contacts asked to join and not in yet, asks the members for post-quantum key packages (group message `pq?`); each answers with
  one (`pq`), sealed for the admin alone, at most once a day; a newcomer to the group is asked as it
  joins. Once every member gave one signed with the key it signs with in the group now, and saying
  where it reads now, the admin makes a new post-quantum MLS group with the same members, in the
  same order (`move_to`; leaves left empty in the classic group close up), and gives each the
  Welcome sealed as a renewal's is (kind `moved`); each member takes it only from the keeper, with
  itself and every member signing with the same keys as before (`join_moved`). A Welcome that does
  not fit yet (a commit of the classic group still to come) is kept and tried again after each
  commit and each look; a day on it asks for new keys. A member whose Welcome never came or never
  fits is left in the classic group, and what the new group sends waits unread on its phone: its
  next ask for new keys, from the classic group, carries a post-quantum key package made for that too (`renewal_moved`), and the
  admin puts it in the new group with that (`renew`, Welcome of kind `moved`), which it takes with
  the members the group has now (`join_moved` with that key package); what was written before that
  is not its to read. Should the kept Welcome fit after it asked, it takes it, and the commit
  putting it in anew with that key package then waits for its Welcome (`Renewing`, `rejoin`), as
  a renewal's does. A contact asked to join after the move takes the post-quantum group and knows
  it by the group's first id (`join_as`). Contacts asked to join and not in yet do not hold the move, and are asked again for
  post-quantum key packages once it is done. A group that stays classic (more than 30 with those
  asked, or a public one made before) says so once, as a note in its chat, on each phone. The app keeps the group's first id; the state maps it
  to the new MLS group. The classic group is kept 14 days (`SETTLE_AFTER`, longer than a member
  waits to ask for new keys) to open what members wrote there before the move reached them
  (application messages only, said as the sender's leaf now), then forgotten (`settle`). A member
  on an older Erevos never answers, and the group stays classic.
- **Public groups, post-quantum.** A request to join carries two key packages signed with the same key
  and saying the same: `kp`, classic, and `pq`, post-quantum. The owner takes the one of the group's
  kind, `pq` only when both say one member; without it a post-quantum group answers `no`.
- **A post-quantum group that grows.** Only its admin, or a public group's owner, lets a post-quantum
  group have more than 30 members, and it is then classic (`move_to` with the classic ciphersuite), a
  public one with its rules, its keeper at leaf 0. The way is the one above, the other way round: group
  message `grow?`, taken from the keeper alone; each member's classic key package (`grow`), signed with
  the key it signs with there; once every member gave one, a Welcome of kind `grown`, or later a renewal
  whose ask carries a classic key package too (`cl`). Each phone says in the chat that the group is not
  post-quantum any more, and the group is not moved back. The admin can call it off until it moved. What
  was written before stays under the post-quantum group's keys, forgotten after 14 days (`settle`). The
  new MLS group counts its epochs anew, so a public group's phones keep each epoch with which of the two
  it is of, and an admin's step is weighed by the rules of the group it was written in.
- **A draft ciphersuite.** `0x004F` comes from an IETF draft that OpenMLS implements behind a
  feature. A later OpenMLS that changes it could leave post-quantum groups unreadable, so an
  OpenMLS update has to be tried first on groups made with the one before (state kept, messages
  open).
- **One committer.** The creator is the admin, leaf 0, and the only member whose commits count.
  Members refuse commits from anyone else, so commits never race and no server orders them. In
  public groups the committer is the *keeper* named in a `RULES` group-context extension (type
  `0xf001`: keeper leaf be32, then the app's rules), which MLS binds to each epoch.
- **Joining.** The admin asks a contact for a key package inside their 1:1 conversation. The
  contact answers with one. The admin commits the add and sends the Welcome in the same 1:1
  conversation. After that, everything goes as group messages: MLS-sealed for the group, then
  relay-sealed per member (§7.3), straight to each member's queue.
- **Leaving.** A member asks the admin, who commits the removal.
- **Early messages.** A message from an epoch later than ours is kept (`later`) and tried again
  once the commit arrives.
- **Key renewal (post-compromise security), every 7 days (`RENEW_EVERY`).** The keeper renews its
  own leaf (`self_update`). A member cannot commit, so it is re-added instead:
  1. It sends a key package signed with its existing signature key (`renewal`).
  2. The keeper commits its old leaf out and the new key package in (`renew`).
  3. The member takes the group back from the Welcome (`rejoin`).
  The others see the same member leave and return in one commit.
- **Public groups.** Each member signs with a signing key made for that group alone, so its
  groups cannot be linked by key.
- **No server state.** The member state (signature key and all groups) is serialized after each
  call (`STATE_VERSION 1`) and kept sealed by the app.

## 9. Storage, slots and hidden spaces

`app/lock/config.ts`, `slots.ts`, `hidden.ts`, `tries.ts`, `sealed-file.ts`, `backup.ts`

**Password slots.** There are always at least 4 slots (`SLOTS`) in the OS keystore entry
`erevos.lock`. Slot *i* opens space *i*. Unused slots hold random values of the same shape.

```text
K      = PBKDF2-SHA256(password, salt16, 200,000)
A      = Argon2id(SHA-256(K), hard.salt16, 32 MiB, 3 passes)
check  = SHA-256(A)
key    = Seal_A( Seal_K( hex(spaceKey) ) )
```

- **Unlock** derives `K` for every slot in parallel, then runs Argon2id for every slot one after
  another. All slots are always checked, whichever one matches, so timing does not show how many
  are used. The panic password's slot (`erevos.lock-panic`) is checked in the same pass, as one
  more slot. It is random until one is set, and random again once it is removed.
- **Hidden chats** have 4 pockets in every space (`POCKETS`). Each pocket's PIN is a slot of the
  same kind, in `erevos.hidden-lock[.p]`. They are tried from the home screen's search, which
  also tries every space's password (`searchOpens`).
- **A way in from the lock screen** (`hidden-way.ts`). Each pocket has one more slot, in
  `erevos.hidden-way[.p]`, random until set, and the space itself has one, kept as a fifth pocket
  (`erevos.hidden-way.4`). It seals the hidden chats' key, or the space's, under
  `hex(HKDF(spaceKey, "erevos hidden way v1")) + ":" + kind + ":" + text`, where `kind` is
  `pattern` (the dots drawn, of 4 by 4) or `pin` (typed with a screen reader on). So it can be
  tried, or guessed at, only with the space's key: on the lock screen that is only while the space
  goes on behind it. All 5 slots are tried each time. Half of the salt is random, the other half a
  keyed hash that tells the holder of the hidden chats' key which kind is set, and looks random to
  anyone else. Backups leave these slots out, and a restore makes them random again.
- **Wrong tries** (`tries.ts`) are counted across restarts. After 5 free tries each further one
  doubles the wait, from 30 s up to 1 hour. The wait runs on a clock the owner cannot set: uptime
  on Android, page lifetime elsewhere. The lock screen, its patterns and the search keep separate counts. The
  search forgets after 15 minutes and waits at most 5 minutes.
- **Sealed files.** Each space's data is one sealed value per slot, every value the same size.
  History is 16 KB pages mixed for all holders, behind a 64 KB page index.
- **The locked camera** (`camera-drop.ts`). With the password lock, the camera opens with Erevos
  locked and takes for the space opened last. A photo or video goes into chunks as a Collection
  file does, under a random file key. That key, with the file's name, type, size and time, is
  sealed as in 7.3 to `D_pub`, with the 24 bytes that carry the sender id there holding the mark
  `"erevos camera drop v1"` padded with zeros, in a note `erevos-drop-<16 random bytes, hex>`
  beside the chunks. A note is taken only with that mark.

```text
d      = HKDF-SHA256(ikm = spaceKey, salt = none, info = "erevos camera drop v1", 32)
seed   = HKDF-SHA256(spaceKey, none, "erevos camera drop ml-kem d", 32) ‖
         HKDF-SHA256(spaceKey, none, "erevos camera drop ml-kem z", 32)
D_pub  = X25519 public key of d ‖ ML-KEM-768 key of seed    (keystore entry erevos.camera-drop, never in a backup)
note   = { v: 1, files: [{ id, count }...], sealed: relaySeal(D_pub, mark, JSON { file, thumb, at }) }
```

  The note is sealed as version 2 of 7.3, so whoever copies the phone, `D_pub` with it, does not open
  it with a quantum computer built later: the seed is not made from `d`, which such a computer would
  find. One sealed as version 1, to the X25519 key alone, by an Erevos from before opens still.
  `d` and the seed are made again as the space opens and are kept nowhere, so the locked camera holds no key
  that opens anything, not even what it just took. A note the open space's `d` does not open stays
  for its own space. The switch `erevos.camera-open` is the phone's, the same in every space; a
  backup restored deletes the notes with their chunks, and `D_pub`.

  What waits is not hidden from whoever reads Erevos's folder. A note is a file of its own, and
  says in the clear the ids of its chunks: while one waits for a space, another space that opens
  leaves it and its chunks where they are, so someone shown that other space who also reads the
  folder can tell that there is a space they were not shown. Nothing in the app shows it; the
  search for leftovers counts every note's chunks as named, so it neither shows nor deletes them.
  The guide says so, and that the switch is the way out. When the first space removes its second
  password or turns its lock off, no other space opens any more, and the notes its `d` does not
  open are deleted with their chunks. From any other space, and when a second password is set
  again, a note that does not open may be for a space that still opens, so it stays.

The flows are drawn in [state-machines.md](state-machines.md).

## 10. Calls: frames encrypted again (`app/lib/call-frames.ts`, `crates/erevos-ffi/src/call_frames.rs`)

A call is WebRTC, DTLS-SRTP, set up with signals sealed in the chat (`app/lib/call-signal.ts`); a
group call is one such connection between each two members, its signals sealed in the group. DTLS
agrees the SRTP keys with X25519 (ECDHE) alone, so a call recorded now could be opened by a quantum
computer later. Between two Erevos that can, each frame of sound and picture is encrypted again,
before WebRTC's own encryption and packetization, with keys only the chat's encryption carried:

- **Halves.** The caller's offer carries `fk2`, 32 random bytes (hex); an answer to such an offer
  carries the answering side's own `fk2`. A side that cannot (a browser without
  `RTCRtpScriptTransform`, a 32-bit phone, a call of XMPP or Matrix, an Erevos from before) sends
  none, and the call goes with DTLS-SRTP alone, as before. The answering side answers with a half only
  when the offer's pictures are VP8 only (below). Up to 3.0.1 the field was `fk`, which is neither sent
  nor read now: with a half, an Android phone of those versions ended as the call connected (#264).
- **Keys.** `seed = offer half ‖ answer half`; `HKDF-SHA256(seed, salt "erevos call frames v1",
  info "<call id> caller" | "<call id> answering", 32)`: one key for what the caller sends, one for what
  the answering side sends. In a group call the id is `"<call id> <offerer> <answerer>"` (identities,
  hex), a key pair for each connection.
- **When.** Each side sets the keys on every sender and receiver before any frame goes: the answering
  side once the offer is set and again after its answer, before sending it; the caller once the
  answer came, before setting it. Senders and receivers added later (video added to a call) get them
  as they come. A side that cannot set them ends the call, as the other side's frames would not open.
- **Frame.** `head(n) ‖ AES-256-GCM(rest, aad = head) ‖ tag(16) ‖ nonce(12) ‖ n(1)`, the nonce
  random. `n` is 1 for sound (Opus's first byte), 10 for a VP8 key frame (bit 0 of its first byte is
  0: WebRTC reads its size from those bytes) and 3 for any other picture, never more than the frame.
  A frame that does not open is dropped, never shown or played as it came. 29 bytes more per frame.
- **Pictures as VP8.** While a call has, or may have, a frame key, the descriptions it sends list
  VP8 only for video (with rtx, red and ulpfec of what stays), as the head of other codecs is not known;
  a change of the call offering other pictures is refused.
- **Where.** Android: WebRTC's C++ `FrameEncryptorInterface` and `FrameDecryptorInterface`, made by
  the core with their table of virtual functions laid out by hand as that WebRTC reads it (64-bit ARM:
  relative, 32 bits a function; x86: a pointer each; the version is held, `RELATIVE` in
  `crates/erevos-ffi/src/call_frames.rs`), set through
  WebRTC's Java `RtpSender.setFrameEncryptor` and `RtpReceiver.setFrameDecryptor` on the connection
  react-native-webrtc made (`CallFrames.kt`). Browser and computer: `RTCRtpScriptTransform` with
  `public/call-frames-worker.js`. The same bytes everywhere (checks/call-frames.check.ts, the core's
  `known_frame`).
- **How strong.** As the chat that carried the halves: post-quantum in a chat with PQXDH and its
  ratchet, and in a post-quantum group (§8); in a classic group, or a chat with an Erevos from before,
  no more than its encryption. The call screen says **post-quantum** once the keys are set, and **not
  post-quantum** once answered without them. Not audited.

### 10.1 A screen shown in a call (`app/lib/call.ts`, `app/lib/screen-share.ts`)

A side of a one-to-one call can show its screen in place of its camera's picture. The picture goes as any other of the
call, on the same connection, its frames encrypted again as above; a voice call gets a picture for it by a change of the
call (`reoffer`). What is said about it goes in the chat's encrypted messages, as the other signals:

- **`scr`** in an offer, an answer or a `reoffer`: this side can be shown a screen. To one that did not say it, none is shown.
- **`screen`** `{ on, n, covered, arrow }`: the screen is shown, or no longer; whether Erevos is in front there now, so
  that the picture is black; whether the other side may point. `n` counts up: one that is not newer is dropped. With both
  at once, the caller's stays.
- **`point`** `{ x, y, n }`: where the other side pointed, 0 to 1 across and down the picture. It draws an arrow there for
  a moment and nothing else. It is dropped when no screen is shown, when Erevos covers it, or without Android's permission.

Nobody can ask for a screen, and no signal starts one: only its owner does, in Erevos and then in the system's own
question. On Android every window of Erevos is kept out of the picture (`FLAG_SECURE`) from before that question until
after the end, its notices say no name and no text meanwhile, and it ends as the screen goes off. On a computer the call's
screen covers all of Erevos, with no name on it.

### 10.2 Taps on the screen shown (`app/lib/call-help.ts`, `help/`)

On Android the owner of a screen that is shown can let the other side tap on it, through a second app, Erevos Help
(`app.erevos.help`), which alone holds Android's accessibility permission. It has no internet access and no way in but
Erevos: each of the two answers the other only when both are signed with the same key. The signals, in the chat's
encrypted messages:

- **`help`** in `screen`: this side can be helped by the other now: Erevos Help is here with its permission, and its owner
  switched this contact on. Only a contact verified in person can be, and nobody is by default.
- **`helpask`** `{ on, n, at }`: the helper asks, or asks no more. It is dropped when `help` was not said, 60 seconds after
  `at`, within 30 seconds of the last one, and after two answers of no in the same call.
- **`helping`** `{ on, n, left, blocked, waits, why }`: the owner's answer and then, every 5 seconds, how it stands: the
  milliseconds left, whether what is in front is only the owner's, whether the owner is touching. After 20 seconds without
  one the helper stops.
- **`act`** `{ n, at, act }`: one tap, hold, swipe, Back, Home, or text of up to 500 letters. It is dropped when nobody was
  let, when not newer than the last, 4 seconds after `at`, and at under 200 ms after the one before.

The owner says yes in Erevos, in that call, for 5, 10 or 15 minutes; no signal does it for them. Erevos Help keeps the time
itself and ends with the call, with the screen, with Erevos, and with its own Stop, which stays over everything with a red
frame. It decides on every act by what is in front (`help/src/app/erevos/help/Rules.java`): never Erevos or itself, what
installs or gives permissions, the settings of permissions, accounts and the lock, the lock screen, a password's field, an
app that is known for a bank or a wallet, or, from Android 14 on, a window that refuses its picture (`FLAG_SECURE`). A bank it does not know
and that lets its picture be taken is not recognised. While the owner touches the screen, and for a moment after, nothing
is pressed. All of it is asked again just before the finger goes down, as another window may have come up. What was opened and when is kept in Erevos Help for 30 days and nowhere else; never who helped, as
Erevos Help has no lock and the name could be of a hidden space.

### 10.3 A call that is recorded (`app/lib/call-record.ts`, `app/lib/call-tape.ts`)

Either side of a one-to-one call can record its sound, once the other side said yes on its own screen. The signals, in
the chat's encrypted messages:

- **`tap`** in an offer or an answer: this side can be asked. A call with one that did not say it is not recorded.
- **`tape`** `{ do, n }`: `ask`, it asks; `on`, it records, said again every 20 seconds, as one word may be lost; `off`,
  it asks or records no more. `n` counts up: one that is not newer is dropped.
- **`tapeok`** `{ yes, of }`: the answer to the asking with that number; nothing is recorded before a yes to the last one.
  A no while it records ends it. The screen asks for 50 seconds, takes no yes in the first one, and the one who asks waits 60, three times in a call at
  most. An `on` to which no yes was said is answered with a no.

The one who records takes the sound where the call's frames are encrypted a second time (above): each Opus packet just
before it is sealed, or once it was opened, with when it passed. So only a call whose frame keys are set can be recorded.
Nothing is decoded: both directions go into one Ogg Opus file as two mono streams (RFC 7845, mapping family 1), ours left
and theirs right, silence where nothing came. It is held in memory, kept encrypted as a voice message is, in pieces of 30
minutes at most, and is never a file that is not encrypted. An app that dies in a call loses the piece it had not kept.
No picture is recorded. The recording goes in no message, nor to one's own linked devices, but it is in the backups of
whoever recorded, encrypted, as voice messages are.

### 10.4 Six pictures to check a contact in a call (`app/lib/call-check.ts`)

Two people far apart check each other's keys by reading six pictures aloud. The signals, in the chat's encrypted messages:

- **`pic`** in an offer or an answer: this side can be checked. Without it from both, there is none.
- **`check`** `{ do, c, … }`, where `c` names the check: `ask` `{ q }`, from whoever begins, A; `share` `{ r, q }`, from the other, B;
  `open` `{ r }`, from A. Then `same` or `differ`, what each owner said, or `no`: given up, or it cannot be done there.

`r` is 32 random bytes of each side, and `q` says that the side holds both accounts' ML-DSA keys (§2). With `H(x, y, …)`
SHA-256 over each part with its length before it (4 bytes, big-endian):

    c        = H("erevos call check v1 commit", call id, r_A, q_A)
    pictures = H("erevos call check v1 pictures", call id, r_A, r_B, IK_A, IK_B, q_A ‖ q_B [, PQ_A, PQ_B])

Each side puts in the X25519 identity keys as it holds them, its own and the other's, and the ML-DSA keys when `q_A` and
`q_B` are both set. The low 6 bits of the first six bytes are the pictures, of 64. B shows them only once `r_A` and its own
word of `q_A` give `c`; A answers the first `share` alone.

Someone in between, whose keys the two phones hold for each other, runs one check with each. A is held to `r_A` before
it sees `r_B`, and B gives `r_B` before `r_A` is opened, so neither half can be chosen to fit: each check is one guess in
2^36, and a call takes five. When both begin at once, the check of whoever made the call goes on.

The yes of an owner counts once the pictures were on the screen for 3 seconds, and marks the contact on that phone alone, as
checked on a call (`verifiedBy: 'call'`). A `differ` from either side takes such a mark off. It never replaces nor removes a
mark made in person, and does not let a contact help on the phone (§10.2). What it rests on is that the two know each other's voice and hear it live.

## 11. Messages straight between two phones (`app/lib/straight-road.ts`, `app/lib/typing-links.ts`)

In SPEED, while a contact's chat shows, they show online and this phone does to them («Last seen» on), the two phones make a WebRTC connection with data channels
and nothing else. Its offer and answer go in the chat's encrypted messages (`tl`), so its own encryption (DTLS) is tied to
the contact. It carries «typing…» on channel 7. A side that takes messages over it says `m: 1` in its offer or answer; when
both did, a second channel, 9, ordered and reliable, carries the conversation's packets, the same bytes the relay would
have carried (§4 to §6): the connection's encryption is not relied on for what they say.

- **What goes:** a line of JSON, `{"i": n, "s": [length, …]}`, then the bytes of each packet in parts of 16 KB at most.
  1 MB and 65 packets at most in one; more, or anything out of order, closes the connection.
- **A photo or file of under 1 MB:** `"f": 1` in the line. The first packet is one of the conversation's and names the
  file, its key and a transfer (`df`, `b`); the rest are its chunks, encrypted and padded as for the relay (1 MB and 64 KB
  at most in all). The other phone opens each chunk before it says `y`. The message that shows it goes after, naming the
  transfer. On anything but `y` the file goes to the relay. A larger one has a connection of its own.
- **What is said back:** `{"i": n, "k": …}`: `p` as parts come and each second while they are being kept, `y` once the
  message is written in the encrypted history, `n` when it is not taken now.
- **When it goes through the relay:** on `n`, on a closed connection, after 3 seconds with no word, or 20 in all (60 for a file). The very
  same packets go then. One that had come opens nothing a second time, and one sealed anew after the app stopped has the
  same tag and shows once. A text or voice message is kept as waiting before it goes.
- **What never goes so:** a conversation's first packet, a call's signals, photos to see once, groups, a chat that goes only through
  Tor, and what a linked device sends. A phone in the background, or with «Last seen» off, says `n`.
- **What others see:** the relay sees the offer and the answer, and the copies for linked devices (docs/multi-device.md), at
  once, so with a linked device on either side it still sees when something is written. Each phone sees the other's
  internet address, and a network either is on sees that the two addresses talk, when and how much. The helper servers
  asked for an address (STUN) see that address.

## 12. Appointments (`app/lib/appointment.ts`, `app/lib/appointed.ts`, `app/lib/calendar-follow.ts`)

An appointment proposed in a chat or a group is a poll of two answers, Yes and No, in the chat's encrypted messages, with one
more field: `w` `{ i, t, at, l, a, d, p, o, f, u }`. `i` names it (12 hex digits), the same in every new time of it; `t` is its
title, `at` when it starts, `l` how many minutes, `a` and `d` that it takes a whole day and which, `p` where, `o` when it was
before. An Erevos from before reads the poll and leaves `w` out. The answers go as votes do, and either side ends it as a poll is ended.

- **What holds** is the latest of its messages that got a yes, on each phone by itself. A new time moves nothing before its
  own yes. One that was agreed and then ended by its sender takes the appointment out.
- **`f`** says that the sender's later changes follow by themselves, and **`u`** marks such a change: it counts without a new yes,
  only from whoever proposed it first, and only for one who said yes to it. The note of an agreed appointment keeps who that
  was and which message it holds by, so once the messages are gone from the chat nobody else's change counts, and what is left
  there does not take the appointment out.
- **What others see:** nothing new. It is a message as any other, of the same padded sizes.
- **Off the phone:** an agreed appointment is kept among the owner's notes, which go to their linked devices as notes do
  (docs/sync.md). Whether it shows in the open Agenda, from hidden chats, is kept inside them; the open Agenda then holds only
  “Busy” or the name written there, and the time.

## 13. Messages in a file carried by hand (`app/lib/stick.ts`, `app/lib/stick-chats.ts`)

What waits for one contact can be written to a file, to carry on a USB stick or a memory card where no server is
reached. It holds the packets a server would have carried (§4 to §6), each message sealed anew in the chat's
conversation, and for a photo or file its chunks as they are kept and as a server would store them, each encrypted with
the file's own key. That key is only inside the message that names the file. Nothing new is encrypted for the file, and
it has no key or password of its own.

```
'E' 'U' | version (1) | records
record:  kind (1) | length (4, big-endian) | bytes
  1  a packet, in the order they were sealed
  2  a chunk: transfer (8) | index (4) | the chunk as encrypted
  3  the SHA-256 of everything before this record; the last
```

- **Read whole first.** The hash is compared before any packet is opened, as opening one spends its key. Of a file cut
  short or damaged nothing is opened. The hash is for damage only: whoever changes a file can make a new one, and then
  each packet and chunk fails by itself (XChaCha20-Poly1305, §1).
- **What a finder sees.** That it is such a file, how many packets and chunks it holds and how large. Not for whom it
  is, nor any words, names or times. Its name says when it was written. Of a chat not answered yet it also holds the
  first packet, which is not encrypted itself (§3): it shows the writer's identity key, so who already has that key, a
  contact of theirs or whoever saw their code, can tell by whom it is. Once they answered, no file holds it.
- **Nothing is marked as sent.** The messages wait as before and may also go by a server. The other phone shows each
  once, by its tag. A file written back says which of theirs came by file (`got`), which ends the wait.
- **Lost files.** Each file moves the sending chain on, and the other side passes over at most 1000 messages (§5). One
  file holds at most 400 packets, and all files since word last came back at most 600.
- A file's chunks are kept only once its message opened, each opened with the key first; a file not whole is not kept.

