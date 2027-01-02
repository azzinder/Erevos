# Channels and the wall

Three ways to write for more than one person, read on one page, the **Wall**, apart from the chats.

| | Posts to one's own people | Private channel | Public channel |
| --- | --- | --- | --- |
| Who reads | contacts chosen for each post | up to 100, by a link or QR code | anyone |
| How it travels | inside each contact's conversation | a conversation with each reader | once, to the relay |
| Encrypted | end to end, as a chat | end to end, as a chat | **no**: signed only |
| What the relay knows | packets to queues | packets to queues | all of it |
| Who learns of the readers | the writer | the writer, without names unless given | no one; the writer hears roughly how many |
| Answers and reactions | to the writer alone | to the writer alone, off at first | none |

Code: `app/lib/wall.ts` (what is kept), `app/lib/people-posts.ts`, `app/lib/channels.ts`, `app/lib/public-channels.ts`,
`app/lib/space-channels.ts` (the open space's), `app/lib/wall-items.ts` (what travels), `app/components/wall.tsx`; on the
relay `crates/erevos-relay/src/channels.rs`. Checks: `people-posts`, `channels` and `public-channels` in `app/checks/`.

The wall is the open space's, on the phone that holds it: a linked device has none yet, and hidden chats have none. It is
kept encrypted in the space (`lock/wall-data.ts`), at most 2000 posts, 300 of one writer; older ones go first, those
put in **Keep it** stay. It goes in the backup.

## What travels

Items, JSON, each with `v: 1` and `t`. Every one is read back checked, as what comes from someone with a channel's link may
be anything; one this Erevos does not know is passed over.

| `t` | From → to | Says |
| --- | --- | --- |
| `join` | reader → channel | asks to read; a name if they give one, where their queue is, and a `proof` said again by who starts anew, as from a new queue |
| `hi`, `no`, `full`, `end` | channel → reader | let in (with what the channel says of itself and the queue for readers); refused; no room; deleted |
| `bye` | reader → channel | stops reading |
| `post`, `gone` | writer → reader | a post, new or `edited`, with its files as in a chat; a post deleted |
| `seen`, `got`, `react`, `say` | reader → writer | read (if the reader lets it), came, a reaction, an answer |

A post has an id drawn at random (16 bytes). Everything can be sent twice: a reader knows a post by its id and keeps it once.

## Posts to one's own people

Each goes to each contact as a message of their chat's own conversation (protocol.md §4, §5), marked as a wall item. It makes
no unread there and never shows in the chat. An Erevos from before reads nothing in it and says nothing back, and the writer
sees that it did not come there. Lists are on the writer's phone alone; nothing sent names one. No one learns who else got a
post, nor that there were others. Contacts who came by a named link and requests are never among the people.

To one this space appears offline to, a post goes as any other, being something written to them. That theirs came or was seen
is held back, as the same marks of the chat are, until they are written to, here or in the chat, or the space shows again.

A post has its time: 1, 7 or 30 days, or none. Each phone deletes it by itself when it is over, also one that was off.

## Private channels

A channel is an account of its own: an identity key, a signed prekey and a post-quantum prekey, as any Erevos user's, that
only the phone that made it has. It has two queues on the relay: the **door**, which the link names, and the **desk**, which
readers are told of once let in.

```
erevos://channel?d=<door>&relay=…&rk=…&k=…&a=1&n=<name>&b=<keys>
  d, relay, rk, k   the door: its queue, relay, the relay's key, and the key packets to it are sealed to
  a=1               its owner lets each one in
  b                 the channel's public keys
```

1. The reader makes an account and a queue for this channel alone, starts a conversation (PQXDH, §3) and sends `join` to the
   door. Two channels one person reads have nothing in common, and nothing that leads to their chats. The relay a reader's
   queue is on is the one thing both would share.
2. The owner's phone answers `hi`, at once or after **Let in**, with its last 10 posts if it may.
3. Each post goes to each reader as a packet of the two's own conversation, double ratchet with the post-quantum part as in
   a chat. So no reader learns that another exists, and one reader's stolen phone opens nothing of another's.

Every packet is sealed once more to the key of the queue it goes to, with the reader's queue inside, by which the owner finds
the conversation.

- **Cut off anywhere.** What each reader is still owed is a list kept on the owner's phone. A conversation is kept moved on
  before its packet leaves, and the list lets go of a post once the relay took it: cut off between the two, it goes again.
- **A new link** is a new door; the old one is deleted on the relay, and the readers stay.
- **A reader taken out** is sent nothing more and is not told.
- **A queue gone from the relay**, as one not read for long is. The reader makes another and starts anew from it with the proof.
  The owner's phone, which may have found the old one gone meanwhile, keeps who the last 200 such readers were, and lets them
  back in; one taken out is not among them.
- **A backup put back** holds conversations as they were, which must not seal again. They are let go of: a reader starts anew
  with the channel's keys and the proof it gave first, and a channel asks its readers to.
- **Photos** are encrypted once, with a key inside the post, and put on the relay with an id for deleting of their own
  (protocol.md §7.4), so that a reader can take one but not delete it for the others.

100 readers is what one phone sends to in reasonable time; a channel for more is a public one.

## Public channels

The app says it before one is made: **what is written there is not encrypted**. The relay keeps it as it is, reads it, and
gives it to anyone who asks.

- **A pair of keys.** Ed25519 and ML-DSA-65, made for that channel. Its id is
  `SHA-256("erevos public channel v1\0" ‖ Ed25519 key ‖ ML-DSA-65 key)`, so the link cannot be made to mean another.
- **All it says is signed with both**, over `erevos signed v1\0 ‖ context ‖ \0 ‖ body`, with the contexts
  `public channel head` and `public channel post`. The relay checks it, and each reader again. The relay can leave something
  out or be slow; it cannot write or change a word.
- **When it was signed** (`rev`, Unix milliseconds) is inside. Only a later one takes the place of an earlier, and a head or a
  post signed too long ago is not taken, so a deleted one cannot be brought back by someone who kept it.
- **The catalogue** is a list of names, descriptions, topics and languages. The whole list is fetched and searched on the
  phone, so the relay never learns the words looked for. Pictures come one by one as the whole list is scrolled; while it is
  narrowed by words or a topic none is asked for, as that would say what was found. A channel with no post is not in it.
- **Roughly how many.** A reader says with each look a number drawn at random for that channel and that day. The relay counts
  different ones in memory and tells the writer the number. It is not tied to a person or an address, and anyone can send more.
- **Reports** count why, with no name, and keep the last few words written. They go to whoever runs the relay.
- **Off at first.** Whoever runs the relay turns it on, sets its limits and can take off a channel or a post
  (deploy/relay/README.md, *Public channels*). One taken off says so to its writer and its readers, and its id is not taken again.
  A post taken off is not taken again either; phones that have it keep it.
- **That one is gone** is kept only in place of a post that is there, and is small, so it takes no room past the limits.

```
erevos://channel?p=<id>&relay=<address>&rk=<the relay's key>&n=<name>
```

A channel on another relay is read through the reader's own relay or straight from it, as the space sends to contacts there.
Opening the link, or scanning it, asks that relay for the channel and its last posts, before it is followed; the app warns first,
once, that the relay may see the phone's address.

Readers are looked for by no push: an open wall looks every 8 seconds for private channels, at other times every 45, in the
background every 5 minutes, and public ones once a minute at most, all those followed in one request.

## What this does not do

- Whoever reads can copy. A deletion reaches phones that open Erevos again, and no more than that.
- The owner of a private channel sees that *a reader* read a post, if that reader lets it. With few readers, or by who got the
  link when, they may guess who.
- The relay of a private channel is not told that it is one, but may guess: many packets of one size that leave together for
  many queues, and files only their sender may delete, look like it.
- The relay of a public channel sees which channels a connection asks for, and the address it comes from, as it happens; through
  Tor, not whose. It keeps neither.
- A public channel's readers trust its keys from the link or from the catalogue. A relay could list a channel of its own under
  another's name: what tells them apart is the link, had from the writer.
- Not audited.
