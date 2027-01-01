# What Erevos promises, where it is kept, and what checks it

Each line is one promise, the code that keeps it, and the check that fails if it stops being kept.
Erevos has **not been audited**: a check says that the code still does what its writers meant, not
that they thought of everything. What each promise leaves out is in the
[threat model](threat-model.md); how it works is in the [protocol](protocol.md).

This page is itself checked: `app/checks/promises.check.ts` fails when a file named here is gone, or
a check named here no longer exists, so a line cannot outlive what it points at.

To run one: `cd app && npm install`, then `node --import ./checks/register.mjs --test checks/<name>.check.ts`,
or for the core `cargo test -p erevos-core <name>`. Some checks also want the core built for Node and
the server built (`node checks/build-core.mjs`); without them they are skipped, and say so.

## Messages

| Promise | Kept in | Checked by |
| --- | --- | --- |
| Only the phone a chat was started with can open its first message | `crates/erevos-core/src/pqxdh.rs` | `crates/erevos-core/src/pqxdh.rs` “wrong_responder_cannot_decrypt” |
| A message changed on its way does not open, and does not harm the chat | `crates/erevos-core/src/ratchet.rs` | `crates/erevos-core/src/ratchet.rs` “tampering_leaves_session_usable” |
| Once both phones have post-quantum keys, nobody can put the chat back to the older kind | `crates/erevos-core/src/conversation.rs` | `crates/erevos-core/src/conversation.rs` “once_post_quantum_keys_are_made_a_classic_message_is_refused” |
| Someone in between cannot change what goes between a phone and its server, once it proved its key | `crates/erevos-core/src/relay_channel.rs` | `crates/erevos-core/src/relay_channel.rs` “a_changed_answer_or_message_is_refused” |
| A piece of a photo or file opens only with its key, in its place, unchanged | `app/lib/attachments.ts` | `app/checks/attachments.check.ts` “a chunk opens only with its key, in its place, unchanged” |
| A photo sent carries nothing of where or with what it was taken | `app/lib/attachments.ts` | `app/checks/attachments.check.ts` “a JPEG keeps its picture and its turn, and nothing else it says” |
| A photo to see once goes from the phone once it was seen | `app/lib/see-once.ts` | `app/checks/see-once.check.ts` “theirs goes from this phone once seen, and the message says it was” |

## What a server sees

| Promise | Kept in | Checked by |
| --- | --- | --- |
| Each contact writes to a queue of their own, so the server does not see them as one | `app/lib/contact-queues.ts` | `app/checks/contact-queues.check.ts` “each kept contact writes to a queue of their own, read with no token” |
| A contact deleted or blocked can no longer reach the phone | `app/lib/queue-move.ts` | `app/checks/queue-move.check.ts` “the one deleted reaches nothing” |
| Pieces of files left on a server go after their time | `crates/erevos-relay/src/files.rs` | `crates/erevos-relay/src/files.rs` “chunks_expire_after_the_ttl” |
| What a server counts for the web app's notice is messages, and never what is said of them (read, reacted to) | `app/lib/e2e.ts` | `app/checks/push-marks.check.ts` “a text and the first packet of its conversation count once” |

## Calls and addresses

| Promise | Kept in | Checked by |
| --- | --- | --- |
| Outside SPEED and Direct connections, a call never shows the other side an internet address | `app/lib/call.ts` | `app/checks/call.check.ts` “never showing an internet address” |
| A call's sound and picture are encrypted once more, and a changed frame does not open | `app/lib/call-frames.ts` | `app/checks/call-frames.check.ts` “anything changed, cut short or with another key does not open” |
| Outside SPEED no message goes straight to the other phone | `app/lib/typing-links.ts` | `app/checks/straight-messages.check.ts` “nothing goes straight out of SPEED” |
| What was set to go through Tor goes only through Tor | `app/lib/net-http.ts` | `app/checks/tor-switches.check.ts` “a switch on goes only through Tor” |
| With **Never without the VPN**, nothing goes while the VPN starts or is down | `app/lib/vpn.ts` | `app/checks/vpn.check.ts` “holds what is sent while the VPN starts or is down” |
| An Erevos call is recorded only after the other side said yes | `app/lib/call-record.ts` | `app/checks/call-record.check.ts` “nothing is taken before their yes” |
| An ordinary phone call recorded with Erevos locked is opened only by the space it was made for | `app/lock/phone-tapes.ts` | `app/checks/phone-tapes.check.ts` “comes into the space it was made for, and only there” |
| A contact is marked checked in a call only after both phones showed the same six pictures, which nobody can choose, and its owner said so | `app/lib/call-check.ts` | `app/checks/call-check.check.ts` “whoever began is held to its part” |
| Two people who came by two links with a name are given nothing that says both are one person's: no shared key, queue, name, number or group | `app/lib/e2e.ts` | `app/checks/named-links.check.ts` “nothing that says both are one person” |

## The phone in someone else's hands

| Promise | Kept in | Checked by |
| --- | --- | --- |
| Wrong passwords come to a wait, also with another right one typed in between | `app/lock/tries.ts` | `app/checks/review-1221-tries.check.ts` “guesses at one password, with the other known and typed in between, come to a wait” |
| Hidden chats close by themselves once Erevos was away for a while | `app/lib/hidden-away.ts` | `app/checks/hidden-away.check.ts` “the hidden chats close then, once” |
| A chat locked with a PIN shows nothing of its messages in the list or the search | `app/lib/chat-protect.ts` | `app/checks/chat-protect.check.ts` “shows its name with a lock, nothing of its messages, and the search finds none” |
| The panic password waits a few seconds at most for its messages, then wipes | `app/lock/panic-sends.ts` | `app/checks/panic-sends.check.ts` “the panic password sends all at once and waits a few seconds at most” |
| Screenshots set to Always keep every screen out, a call's too | `app/lib/screen-privacy.ts` | `app/checks/wire-190-192.check.ts` “every activity takes the flag as it is made and comes to the front, a call screen too” |
| A chat either tells of screenshots or blocks them, as was chosen, and says nothing when the phone cannot tell | `app/lib/shot-told.ts` | `app/checks/shots.check.ts` “told of or blocked, never both” |
| A message is read aloud only by a voice that is on the phone | `app/lib/read-aloud.ts` | `app/checks/read-aloud.check.ts` “a voice that asks a server is never used” |

## Backups, updates and what is inside

| Promise | Kept in | Checked by |
| --- | --- | --- |
| Pieces of a backup's password say nothing of it until enough are together | `app/lib/backup-pieces.ts` | `app/checks/backup-pieces.check.ts` “one share, or k - 1, says nothing of the secret” |
| Only an update signed on the release computer installs | `app/lib/update-signature.ts` | `app/checks/update-signature.check.ts` “any other, or another build, does not” |
| The web app never goes back to an older release | `pwa/sw.js` | `app/checks/web-update.check.ts` “an older release is refused even once the browser emptied the cache” |
| No library or module of the app builds in Google's services | `app/package.json` | `app/checks/no-google.check.ts` “builds in Google's services” |
| An error kept for finding faults holds no address, link, quoted words or key | `app/lib/debug-log.ts` | `app/checks/debug-log.check.ts` “an error keeps no address, link, quoted text, long number or key” |
