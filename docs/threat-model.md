# Threat model

Who Erevos tries to protect you from, and what each of them still learns. **Not audited**: this
page says what the code is meant to do, not what anyone has checked.

A *space* is what one password opens. A *second space* is what another password opens. *Hidden
chats* are the four places inside each space that open with a PIN typed into the home screen's
search.

| Who | Content | Who talks to whom | When | That you have a second space | Hidden chats |
| --- | --- | --- | --- | --- | --- |
| **Relay operator**, you and the contact on that one relay | No. It sees sizes: four message sizes, and how many file chunks of which size. It sees which packets the sending phone marked as a message someone reads and which as word between phones (that a message came or was read, new keys), so that a web app's notice can count messages; and a call that rings as a call, so it also sees when a call starts. Once both phones have had a message from each other, each packet is sealed once more for the phone it goes to, so its bytes do not tell which messages belong to one conversation; a conversation's first messages still show it. But each contact you kept writes to a queue of their own (see below), so it sees how much and when each of them writes, apart from the others, though not what they say nor, beyond the address that writes, who they are, with Tor or without. What contacts on this version write to your linked devices, and to the places that fill your list, is sealed alike, each contact with keys of its own, so a relay that works with one of your contacts opens only that contact's. | Yes. It sees the IP addresses that write into your queue and yours reading it. With its call relay, both phones' addresses in each call. | Yes: when messages come, when they are taken, when your phone waits. With **Say when I open and close Erevos** on (it is, unless turned off, with Last seen), when you open Erevos: within a minute of it, word goes to the contacts you talked with in the last 30 days, each at a random time, at most every 15 minutes; and when you close it, or its hidden chats: at once, word goes to those told while it was open. | Likely. Each space has its own queues on the relay, read from the same IP address. Not if that space uses another relay or Tor. | Likely, if they use that relay too: a place's queue is read from the same IP address while it is open, and, with "receive while closed" on, whenever its space is open, as the space's queues are. With "say when a message comes" on, its queue is watched beside queues no one writes to, and only the real ones get messages. A place linked to a device on its own has its link, the places that fill its list and its contacts' copies to the device on its relay as a space's are, read from the phone only while the place is open or receives while closed. |
| **Relay operators**, when the two sides use different relays, or you use Tor | No, as above. | Less. Your relay sees your address and which relay you send to, not the queue. The contact's relay sees the queue and your relay, not your address. Through Tor, a relay sees a Tor exit. Two operators who compare logs can match by time. | Yes, each for what passes through it. | The IP address no longer ties it, if it uses another relay or Tor. Times still may. | As for a second space. |
| **Someone in between** your phone and its relay: a network, or whoever gets a certificate for the relay's name | No. | Once the relay has proved its own key to this phone, nothing more than any network sees: that you connect, when, and how much. Before that, or for a relay of 3.3.2 or earlier, whoever shows a valid certificate for its name sees what the relay sees, the token too. | When you connect, and how much. | As the network. | As the network. |
| **Holder of your contact link** | No. | Your relay's address and key, the sender id of the queue the link names, your public keys, and your spare relay if you have one. They can write to that queue: a message from them waits as a request and gets nothing back, not even a delivery mark, until you accept it. From the first time you delete or block a contact, your contacts write to a queue of their own that the link does not name, which moves again with each deletion or block; the link's moves only with **New contact link**, or when junk fills it, and the one before keeps working 14 days, or when the relay lost it, and then the one before works no more. | Nothing until you accept, only whether your queue still takes messages. | No: it has its own keys and queues. | No: they have their own keys and queues. |
| **A contact** | What you send them. Disappearing messages and deleting on both phones rely on their Erevos; nothing stops a changed app, or a photo of the screen. | What your link holds, as above, and the queue you read on, which each of your messages says. Once you delete or block them, your queue moves and every other contact is told the new one quietly; what they send to the one before shows nothing (the first time, that one becomes the queue your contact link names; later ones are read 14 days, then deleted), and with your contact link they can ask again, as anyone can, unless blocked: then nothing of theirs adds them again until you unblock them, neither their link, which asks you first, nor their answer to an invite by SMS, nor their contact link in a group. In a group you share they can still write to you. Without a call relay, your IP address in a call; in SPEED, also while a link for «typing…» and messages is open with their phone, and as a photo or file goes straight to it. With linked devices, and on this version: the list of four keys your phone signs, with where each reads and a key to seal for each that is theirs alone, so which of them sit on your phone's relay, and in time which of them answer, so which relay each device of yours reads on, though not how many there are until each has answered; and that you linked a device once, as there is a list only then (or, on a phone a backup that held none was put back on, once a contact you accepted said they hold one, which they can say falsely). | When you got and read their messages, when Erevos is open, and when you type. When you sent each message, by your phone's clock, so a message that waited on a relay shows when it was sent. A chat set to appear offline says nothing of typing, shows it open only when you write, and holds the marks until then. With linked devices, when the list last changed, and when each device that answers takes their messages. | No, but a chat moved into another space stops saying anything of linked devices at the move, as one moved into hidden chats does (see there): a contact your chat gave its list can tell that it moved, not where. | No: of linked devices, a chat made there says and does what a chat of a space does, one that never linked a device unless its place links one on its own, and writes to their devices as one. But a chat moved into hidden chats, or out of them into your chats, stops saying anything of linked devices at the move, as one put back on an Erevos from before does, which a contact on this version sees; one your chat gave its list (there is one only once you linked a device) can tell from it that the chat went into hidden chats, unless it was put back on an Erevos from before. While their phone's queue is full, what hidden chats write reaches their devices, as from your chats, but is tried again for their phone only while hidden chats stay open: a phone that never gets what its devices have is a little more likely of hidden chats. And a contact who knows a chat was put back from a backup may tell which it is: saying falsely that they hold a list of yours from before it was put back, or up to a day after, makes either sign one, but hidden chats only while open or receiving while closed, so perhaps only days later. |
| **Someone holding your unlocked phone**, with Erevos open | Yes, for the open space. Also Android's SMS, call log and contacts, which Erevos does not seal. | Yes, for the open space. | Yes, for the open space. | Not from the app. Wrong passwords at the lock screen make the next try wait, up to an hour, on a clock that moving the date and time does not change; a restart makes it start again. A panic password, if set, wipes everything when typed there. Another space's password typed in the search of the chats opens that space; every search tries every space and every PIN, so it takes as long whatever is typed, and its wrong tries are counted as those of hidden chats' PINs (the open space's own password counts as wrong, the panic password does nothing there). In the web app with notifications while closed on in another space, a notice can come with nothing new in this one. With them on, unless turned off under **Number on the icon**, the number on its icon counts what the space open last had not read and stays when Erevos is closed: one that does not match the space you show may hint at another, as does a dot on the padlock above the chats, which shows when another space with **Dot in the other spaces** on had a message while closed. **Move to another space**, in the details of every space's chats, tries its password as the search does, in the same time, its wrong tries counted with the search's. | Not from the app. Searches are tried as PINs and wrong ones are counted apart. A "New message" notice with nothing new may hint at them, as may a call that rings with no name, or a "Reminder" notice with no reminder in your Chat with myself (a place's reminders make one only while "receive while closed" is on for it). With "receive while closed" on, what comes to a place, to its own Matrix, XMPP and Nostr accounts too, is kept on the phone while it is closed, but nothing in the app shows it without its PIN, unless its **Dot for unread messages** is on: then a dot on the magnifier of the search says, never how many nor where, that a message waits unread in some hidden chats. With its **Light on the lock screen** or **Dot on the lock screen** on, both off unless turned on, the locked screen says the same to whoever looks at it, while the space goes on behind the lock. Nor whether a place links a device: its links show only inside it, and the space's Linked devices never name one. |
| **Forensic access with root**, no password | Sealed. But a space with no password lock has its key in the keystore. With the keystore read, every password and PIN can be guessed offline, with no wait: each guess costs a PBKDF2-SHA256 of 200,000 rounds and an Argon2id of 32 MiB and 3 passes. A short PIN still falls: a 4-digit one is 10,000 guesses. | As for content. File sizes show roughly how much is kept. | As for content. | Not from what is stored: unused slots look like used ones, as does the panic password's place, set or not, and every space's sealed values are the same size, with what is larger in pages among the history's. Values an older version kept stay their size until next saved. Yes once its password is guessed, or if the lock was turned off inside the second space, which the lock settings then say unsealed. In the web app with notifications while closed, until Erevos next opens, the browser keeps a short tag of each queue that pushed, unsealed: how many there are may show more than one space, and how many contacts wrote, never who. After, it keeps the rounds it counted, up to 128, with their counts and no tag: random numbers that name no queue, though how many hints at how often messages came; when the app last took from its relay, as it said when Erevos was last open and when it last counted; and how late the last 32 pushes came. For the number on the icon it keeps such tags until a space next opens, and keeps that number unsealed, also after Erevos opens: what the space open last had not read and what came since, which may hint at another space if it does not match the one you show. Once a space is opened, a chat moved into it from another space or from hidden chats shows that it came from elsewhere, not from where: it keeps the identity key its contact knows it by, which is not that space's own. | As for a second space. PINs may be as short as 4 characters. A place with "receive while closed" on has its key kept with its space, among a random one for each other place: whoever also has the space's password, or copies the phone's memory while the space is open, opens it with no PIN, its own Matrix, XMPP and Nostr accounts with it, but cannot tell from the space which other places are set. A place's links to its own devices are sealed with its key, among values of the same size for every place of every space, written or not, in a file there whichever link. Two copies of the storage taken at different times show which values changed, and so which places were used, and which link a device. |
| **Whoever finds a backup file** | It needs the backup password (PBKDF2-SHA256, 200,000 rounds, then Argon2id, 32 MiB and 3 passes; at least 12 characters). A backup made before Argon2id has PBKDF2 only. Inside, each space is still sealed with its own password, except a space with no password lock, which the backup password alone opens. The Matrix, XMPP and Nostr accounts of each space and of its hidden chats (their sign-ins, the Nostr key, their keys and chats) are in it, sealed as the rest: with the space's key, or the hidden chats' own. Its photos, files and voice messages are in files of their own beside it, sealed as on the phone and again with a key the backup password gives, each bound to that backup and its place in it. It also holds the panic password's entry (random when none is set, so it says nothing), the settings that go with the owner, the Phone's quick replies and call rules, and how automatic backups are made, with their key and their server's address, user name and password, but not their folder. | As for content. | Its first bytes say it is an Erevos backup, the names of the files beside it say they are its, and their number and sizes show roughly how much. On a server the backup and its files have random names of one length, but every file's size is a whole multiple of one size and the backup's never is, so the server can tell them apart, count the files and see roughly how much each backup holds. | Not from the file: every slot is in it, used or not. Yes once its password is guessed. | As for a second space. A place with "receive while closed" on opens with the space's password too. A place's links are not in it, as the space's are not. |
| **Someone nearby**, on Bluetooth or the same Wi-Fi | No. Until your contact's phone is known on a link, your short messages go, sealed, to every Erevos phone linked nearby. | Which phones nearby link and exchange data. That Erevos runs (see below). A message carried for you shows only the relay it goes to. | Yes: when, and how much. | No: the links are the phone's, and nothing on them names a space. | No: hidden chats use the same links, their messages sent as the space's are, and nothing on the air names a place. A packet for a place opens only while that place is open or receives while closed; until then it is kept in memory unopened, as one for another space. Where a place heard its contacts is kept apart from the space's, in memory only while the place is open or receives, so the space never says a hidden contact is near. A contact of a place who is near learns, as any contact near does, that this phone is the one they write to. |
| **A fellow group member** | What is said in the group, which they can copy. | Every member, with its relay address and the sender id of the queue it reads its groups on: from 2.0.0 one for its private groups and another for its public ones, neither the one in its contact link nor the one its contacts write to (an Erevos before says that one); in a private group also its identity key from its chats. So these tie you across your groups of each kind, and a private group's to your chats. Who is in a group call; without a call relay, their IP addresses. | When you write in the group, and when you join a call. | No: groups belong to one space, or to one place of hidden chats. | No: a hidden place's group shows its members that place's identity key and its own queue for groups, on the place's relay, never the space's, as its chats do. |
| **Push providers** (Apple, Google, Mozilla, Microsoft), web app only, when notifications while closed are on | No: the push holds only how many messages came, whether a call rang and when it was sent, encrypted for the browser, and is always the same size. | No. They see that a browser gets pushes from your relay. | Yes: that a message came, or a call rang, and when (at most one push to a browser every 15 seconds, for all its spaces on that relay; what comes sooner waits for the end of them, and its queues then take turns, one push each, a call first: a space's own, its groups' and those of the contacts who wrote, so a run of pushes 15 seconds apart can hint how many contacts wrote at once, never who. What comes while Erevos takes its messages on the screen waits up to 15 seconds, and pushes only if Erevos did not take it). | No. | No: hidden chats never use pushes. |

Notes:

- **Nearby, Erevos shows that it runs.** Whenever a space is open on Android, in the background
  too, the Bluetooth beacon advertises a fixed service UUID (`6e8f0c1a-3b5d-4f2e-9a7c-5d1e0b2f8a41`),
  Wi-Fi Aware publishes the service `erevos`, the same Wi-Fi gets UDP broadcasts `EVL1 …` on port
  47905, and Wi-Fi Direct announces `_erevos._tcp`. The nonce in them is new at each start. A LoRa
  radio can be heard kilometres away, and its signal traced.
- **SMS when nothing else works** (Android, off unless turned on, for one contact or for all):
  a text or a delete to a contact whose phone number is linked, that the relay, Nostr, the phones
  nearby and LoRa did not take, goes as data SMS to Erevos's SMS port, the same end-to-end
  encrypted packets as through the relay (`app/lib/sms-packets.ts`). The phone company sees which
  number wrote to which, when, and how many SMS (3 for a short text, at most 10), never the words;
  from the port it can tell that both phones run Erevos. The phone that gets them keeps the pieces
  in the app's own storage, outside the space, with the sender's number, until they are put
  together and opened (two hours at most). Whoever can send data SMS to the port can fill that
  store (96 pieces at most, 32 from one number) and so drop a message still coming in pieces, or
  spoil one by a piece of their own with its id, but cannot get anything opened that the contact
  did not seal, nor one opened twice. Marks go back through the relay or Nostr only. Hidden chats
  never use it.
- **The Android app uses no push service** unless a space turns on notifications while closed, through
  a UnifiedPush app the person chose: then that app's server sees when something comes for the
  phone (a push of always the same size, encrypted for the phone, at most one every 15 seconds),
  never what or from whom. The relay pushes only to `https:` names with public addresses, so a
  push address cannot point it at a network of its own, and sends those pushes apart from the
  push services', with a short deadline, so a server that never answers delays no one else's. The
  UnifiedPush app connects outside Tor, so its server sees the phone's internet address; in
  ANONYMOUS and INVISIBLE the app says so before they are turned on. Every space slot is registered
  with the same relay key, so the app's list does not tell how many spaces use it; a space on
  another relay shows that relay's key. While a space is open, the app waits at the relay itself.
- **Tor** is on Android only, per space, off unless the person turns it on, and carries only relay and Nostr relay connections. Calls,
  through the call relay or direct, never go through Tor. Link previews are not made while Tor is
  on, and the update check refuses to run.
- **Nostr relays** (Android; through Tor when the space's Tor is on, straight otherwise) carry texts to
  contacts whose Erevos reads there, each gift-wrapped (NIP-59) by a key made for that message alone,
  for a key the contact made for that chat alone and told only in the chat. A Nostr relay sees a Tor
  exit, or with Tor off the phone's IP address, the size (padded), a time backdated by up to an hour,
  and that key, so it can tell which wraps go to the same chat, not who is in it. It sees the reading
  phone ask for its chats' keys together, from one Tor circuit (from one connection with Tor off), so
  it can tell that those chats are read by one phone. A text not said to have come in five minutes
  goes through the relay too, and hidden chats' contacts also get a bell in their relay queue, so
  the relay operator still sees that something came, as before.
- **A queue for each contact** (lib/contact-queues.ts), at a relay that reads queues on its `/read`
  path with no token: each kept contact writes to a queue of their own, said only inside the
  encrypted messages, and the contact link's queue is for first messages only. So the relay sees how
  much and when each kept contact writes, each queue apart, never what or who. The relay sees no
  token on those reads, so the token, which names the phone, does not tie the queues together;
  through Tor each group of eight is waited on and read on circuits of its own, so the relay can tell
  that up to eight queues go together, not that two groups are one phone's. Without Tor it sees them
  read from one address anyway. They are still made and deleted with the token, so a relay that logs
  that can tie them together when they are made, and the times they are read can too. Deleting or
  blocking a contact deletes their queue at once; the own queue moves only when they knew it
  (contacts from before, and those who came through the link before its first move). Hidden places
  and linked devices keep one queue for all, for now. The web app has no Tor, so the relay sees its
  contact queues waited on together from one address while it is open. With notifications while
  closed, it also gives the relay the space's push address for its own queue and all its contact
  queues, with the token, each time Erevos opens, and the relay keeps that address on each of them
  for as long as notifications stay on, so it ties them with no logs (lib/push-queues.ts). Each space
  has an address of its own, from a registration of its own of the service worker
  (lib/web-push.web.ts), so the address ties no two spaces together; the browser lists those
  registrations, so whoever can see its settings can count the spaces with notifications on. Not
  audited.
- **The relay's own key** (crates/erevos-core/src/relay_channel.rs, lib/relay.ts). A connection to a
  relay whose key the phone knows opens with a channel to that key, as Noise's NK pattern: the phone's
  fresh X25519 key, the relay's answer with a fresh key of its own and a proof that takes the relay's
  secret key, then every message each way under ChaCha20-Poly1305, the token in the first. A
  certificate for the relay's name is then not enough to read or change what goes; the relay's secret
  key alone opens nothing that went before. The key comes from a contact link, or from what the relay
  said the first time it was asked, over TLS only: whoever is in between that first time, and every
  time after, can give a key of their own (trust on first use). A relay that never proved a key, one
  older than this (3.3.2 and earlier) or one whose answer someone in between keeps from coming, is
  reached without the channel, and tried again after an hour; once a key was proven, the open space
  keeps it, and that relay is never reached without proving it again, so a new key on the relay cuts
  the phone off until it is forgotten by hand. Calls (DTLS-SRTP, end to end, and frames encrypted again with keys sealed in the chat, protocol.md §10), Nostr relays and the
  connections between relays (two-hop sends, already sealed for the far relay) have no such channel.
  The channel is post-quantum with a relay and an app that both have it (protocol.md §7.1): a fresh
  ML-KEM-768 key of the relay's for each connection, mixed with the X25519 results, so someone who
  recorded it cannot open it with a quantum computer built later; the relay's X25519 key still
  proves who answered, which only has to hold today. Someone in between who can also pass the TLS
  check can strip the offer, so the channel goes classic, once per run for each relay (the app
  refuses a classic answer from a relay that answered post-quantum earlier in the run). Two-hop
  sends are sealed post-quantum too once the far relay gave its ML-KEM key, proved with its X25519
  key, through the phone's own relay, or straight from it for a lent place; the ML-KEM key is made from randomness of its own, kept in a
  file beside the relay's key file, so finding the X25519 secret gives nothing of it. Requests
  carried by nearby phones, and what the panic password sends, are sealed so too when the phone has had
  that relay's key before. A send whose own relay did not pass the far relay's key on (it answered that
  there is none, or nothing) stays classic: the phone then seals version 1 without saying so and asks
  again later, within the hour. The own relay sees anyway which
  relay the send is for; only someone who also recorded the send and has a quantum computer later
  gains from it, and only down to what is inside, post-quantum for chats as below. TLS between relays, through Tor to a relay, to Tor's first relay, and to a VPN proxy offers
  X25519MLKEM768 first (crates/erevos-tls); the phone's own TLS (Android, browsers) offers it where
  the platform does, and the servers take it once their TLS proxy (OpenSSL 3.5 or newer) does.
  Not audited.
- **Connections to the relay that stay open** (lib/relay.ts, protocol.md §7.1). The app keeps a
  connection for a few minutes and sends its next requests on it, where each request opened one of
  its own. The relay learns nothing about which requests are one phone's that it did not see: those
  with the token already carried it, each of them, and the reads of a bunch of contacts' queues were
  already named together in one wait; requests with the token and reads without it stay on
  connections apart, as do two bunches and two spaces, so one connection never ties what the paths
  keep apart. What is new: the relay, and whoever watches the network, sees a connection end where
  it saw requests stop, so the moment the network changed, the space closed or Android ended the app
  shows to within seconds; before, the waits that follow one another while a space is open showed
  nearly the same. A connection left with nothing to send closes three to four minutes later, at a
  time drawn at random, so that its end does not say when the last message went. One channel now
  seals many requests, so its keys, held in memory while it is open, open all that went on it since
  it opened, where each request had keys of its own; they are gone when it closes. Through Tor a
  connection stays on one circuit for at most eight to twelve minutes, where each request took the
  circuit of its bunch at that moment. A phone holds one connection more than before for a few
  minutes after it sent something; a relay that takes few connections at once
  (`EREVOS_RELAY_MAX_CONNECTIONS`) fills sooner. Not audited; not tried through Tor.
- **A photo's small preview** (lock/attachment-files.ts `tb`, lib/attachments.ts). The message that
  says where a photo is carries a JPEG of it 32 pixels at its longer side, 1.2 KB at most, which the
  chat shows blurred until the photo is there. It is inside the end-to-end encrypted message, so no
  relay reads it; the relay sees that message in the third of the four sizes (4096 bytes) where it
  was in the second, as a text of a few lines is, and it already saw the photo's chunks put on its
  file store by the same phone. The receiving phone draws that JPEG as the message comes, before
  anything is tapped, with the system's own decoder, as it does a link's picture and the photos it
  takes by itself. A photo hidden till tapped, one to see once and a sticker carry none. It is kept
  on the phone only until the photo is there, or, on the sender's, until the message went. From an
  Erevos before it a photo comes without one, and an Erevos before it does not read it. Photos in
  groups do not carry one yet. Not audited.
- **Post-quantum, and a phone taken.** A chat starts with PQXDH, whose ML-KEM-768 half holds against
  a future quantum computer only while the ML-KEM secret it used stays secret. The contact link's
  is kept for as long as the account, so whoever takes the phone (or a backup) and has such a
  computer could open the conversations started with the link. Erevos makes newer prekeys every 30
  days, gives them to each contact in their chat, and the contact's Erevos starts a new conversation
  with them; secrets older than the last three are thrown away. So, against that adversary, a chat
  is open only in the conversation started with the link (until the first renewal, usually the
  first answer) and in those started with prekeys still kept, or kept in a backup made then. Contacts on an older Erevos
  never move. Between two Erevos that have it, the post-quantum ratchet (spqr.md) also mixes a
  fresh ML-KEM-768 secret into the conversation every few dozen messages, so against someone who
  only recorded it, what comes after each epoch began needs ML-KEM broken too. A private group of
  up to 30 members is post-quantum (X-Wing MLS, protocol.md §8): made so, or moved once every
  member's Erevos can. So is a public group made with this version. A bigger one, a public group made
  before, one with a member on an older Erevos, and one whose admin let it grow past 30, from then on,
  are classic, and someone who recorded them could open them with such a computer. A group's packets are
  sealed once more for each member, with X25519 alone: opened later, that shows only that they are a
  group's, not what they say. Until the classic
  group a group moved from is forgotten (14 days), a phone taken then still holds its keys.
  A call agrees its own keys (DTLS-SRTP) with X25519 alone; between two Erevos new enough its frames
  are also encrypted with keys sealed in the chat (protocol.md §10), so a recorded call holds as long
  as that chat, or that group, does. A call with an older Erevos, or from a browser that cannot, has
  DTLS-SRTP alone, and its screen says **not post-quantum**.
- **What is still classical (#228).** Against someone who records now and has a quantum computer
  later: a call with an older Erevos, or from a browser that cannot encrypt frames, has
  DTLS-SRTP alone (elliptic-curve keys) and could be opened. The connection to the server is
  post-quantum between an app and a server of this version or newer: the channel to the server's own
  key takes a fresh ML-KEM-768 key on every connection, and the second seal is X25519 with ML-KEM-768
  once the far server gave its key (protocol.md §7.1, §7.3), also from a lent place, and for requests
  nearby phones carry once that server gave its key, or took a message sealed with it, since Erevos
  started. With an older server, for other requests carried nearby, and for what the panic password
  sends when a server does not take it post-quantum or there is no room for both, the relay's TLS (unless both ends take X25519MLKEM768) and the second seal (X25519) could be opened
  down to what is inside them, which for chats and small groups is post-quantum as above, so they
  would show who wrote to which queue and when, not what. **Tor**
  (arti) builds its circuits with ntor (X25519): opened later, a circuit shows which relay a phone
  reached through it, and the relay traffic inside, end-to-end encrypted as above; the Tor Project
  works on post-quantum circuit handshakes, and Erevos takes them when arti has them. The TLS from
  the phone to the first relay of its circuits, or to a plain bridge, offers X25519MLKEM768 first, so
  with a relay that takes it someone who records the phone's own line cannot open the circuit's
  handshakes later; the relays themselves still could. A WireGuard
  VPN (crates/erevos-vpn) is classical unless its file gives a PresharedKey that was itself agreed
  post-quantum, or its provider agrees one inside the tunnel, as Mullvad does (ML-KEM-1024, `agree.rs`):
  then nothing else goes through before that, unless the server does not answer within seconds. Whoever
  can hold back the phone's packets can bring that about; the VPN's screen says which it is. What the panic
  password sends waits on the phone sealed to an X25519 key, which is kept only inside the space it was
  set in: without it such a computer has nothing to start from. **Releases** are signed with Ed25519 and with
  ML-DSA-65 beside it, both wanted from 3.0.2 on (pwa/README.md). Android itself checks an APK with a
  classical key before Android 17; from 17 on it wants a classical and an ML-DSA-65 signature
  (`scripts/apk-sign-pair.sh`), though the old key alone may still update Erevos there, so that the
  F-Droid APK installs over it: until that right is taken away, this is no stronger than the old key. Signatures matter only while they are checked: a quantum computer built later
  cannot change what was checked before, but could start a conversation as someone, since PQXDH
  authenticates with X25519, or sign a device list of its own. So each account also has an
  ML-DSA key its contacts keep from the first time it comes inside their conversation, and starts
  and device lists are signed by it too (protocol.md §2): with one kept, a quantum computer cannot
  start a conversation as that contact or one of their devices. Someone met only after such a
  computer exists is not covered, as the first key comes in a conversation X25519 vouches for.
- **Prekeys given outside a conversation.** When a contact's packets stop opening, a phone gives
  them its newest prekeys outside any conversation (protocol.md §4), so a new conversation can
  start where the prekeys each held of the other were thrown away. They are public. With them goes
  the account's identity key's own word that the key which signed them is its own, and they are
  taken only with it (XEdDSA, protocol.md §4), so whoever holds the key the two phones seal their
  packets with (either phone, open) can make a phone start a conversation only with prekeys that
  really are its contact's, never with someone else's under the contact's identity. A relay cannot read or
  make one. It can hold one back, as any packet, and hand it over later: taken once, and only
  within 30 days of being said, it then starts one more conversation, with prekeys that contact
  made, which may be older than its newest. To the relay it is a sealed packet of a bundle's
  length, quiet as a first packet is, so it can guess that a conversation started anew, as it can
  from a first packet. Not audited.
- **What came, after it is gone.** On a linked device, and from a contact whose account lists
  devices, each chat keeps for 30 days the random tag of each message that came and the day it came,
  after the message disappeared or was deleted, so a second copy of it, through the phone or from
  one of their devices, is not kept again. Whoever opens that space, or a backup made meanwhile with
  its passwords, sees that a message came that day from that contact, though not what it said; the
  tag tells which message it was only to someone who has it from elsewhere, as from the contact's
  phone.
- **Group keys taken once** read the group until that phone's keys are next made new: within a
  week (lib/groups.ts `RENEW_EVERY`) for the keeper, and for a member whose keeper's Erevos does it
  too (2.0.0 and later), as both phones are on. A member's renewal is the keeper taking its leaf
  out and putting a key package of its own in, so the keeper decides when it happens; a member
  whose keeper never does it stays as before.
- **Deleting or blocking moves your queue** (lib/queue-move.ts). The relay sees a new queue made,
  the old one read a while then deleted, and the space's contacts write to the new one: it can tie
  the two together by your IP address and the time, as it ties a phone's spaces, and, from which
  sender's messages stop coming to the new one, guess who was deleted. A contact you deleted is not
  told; one who still writes to an old queue that is no longer your link's sees it go after 14 days,
  so they can tell they were deleted, as they could from your silence. A contact who scheduled a
  message for you holds it again for your new queue and takes back the one before, at once, so the
  relay sees the two together there too, as it sees them write to both. A move in hidden chats moves
  only that place's queues, its ring queue at once, and nothing of the space or the other places:
  someone with the space's password and two copies of its storage can tell which place's entries
  changed, as when its notice or its ring is turned on or off. A place that rings also moves its
  ring queue after three rings within a day that its PIN answered and no call came to within two
  minutes, so whoever rings it for nothing can no longer; its contacts are told the new ring queue
  as of a moved queue, in a message with nothing in it. Each message says when the queue it names
  was made (`qa`, lib/moves.ts `queueAge`), so that a late copy from before a move never takes a
  contact back to the old queue: the first queue says 1, and each later one the hour put off by an
  offset the space or place drew once (up to 30 days) and by a few random hours more at each move,
  so the number tells a contact no more than the move itself does, and two of your places that move
  together hardly ever say the same. Put back from a backup, one from before 2.0.0 too (whose queue
  says 1), the queue says it was made as the backup was put back, with an offset past any it could
  have had when the backup held none, so later than any a contact holds, and every kept contact is
  told it anew: the relay sees them all told at once, as after a move. Messages
  sealed for a contact in hidden chats after a move into or out of them say the place's `qa` raised
  past the one the contact last heard, and higher with each later move there. A flood of first
  packets past the few read at a time (lib/queue-move.ts) counts as junk, unless one of those read
  was a real request: then the rest are read too. A flood of made-up ones moves the queue unopened
  and a batch of real ones all come, but a real one behind the few made-up ones read first in the
  same look is lost with the flood, as junk. A linked device keeps who is blocked, as the phone
  tells it, so someone with that device's password sees the list, as on the phone. A group admin
  says its new queue with new keys, which members take only while they say the same admin, and in a
  public group the same key, so they cannot make it someone else.
- **Links with a name** (`app/lib/e2e.ts` `addNamedLink`). Two people who hold two of them, or one and the space's own link, find no
  key, queue, name or number in common. What can still tie them: the relay's address and key, the same in every link, when few use that
  relay; how the owner writes; when the phone is online, as both can see it answer; on SPEED, or with Direct connections, its internet
  address in a call or an open chat; and the Nostr relays chosen in Settings, if they are not the usual ones. The relay makes every queue with the
  space's token, so it can tie them. Hidden places have one queue for all, so two such chats moved into the same one are told the
  same queue, and can be tied by it from then on.
- **One queue per space.** Every contact of a space writes to the same queue, so one relay sees all
  of them arrive there. The contact link names another once a contact was deleted or blocked, and
  the space's groups and public groups each read on one more, on the same relay and connection, so
  the relay can tie them together. A hidden place's groups read on one of its own beside the place's
  queue, made and read as the place's (only while it is open, or receives while closed). With linked devices, a contact on this version writes each message to the
  phone's queue and at once to a queue for each of the four places in the device list, so a relay
  that sees them can tie those queues together, and how many go together says roughly what kind of
  message it is: a delivered mark goes to one place, a text to all, and a message tried again to the
  phone's queue alone once its copies went, as they do with a try the phone's full queue refused.
  The places no device takes have queues on the phone's relay, which the phone empties every hour
  from its own connection, so that relay can tell them from the devices' and tie them to the phone.
  Each packet of the burst is marked as the one to the phone is, so which are messages someone reads
  shows on every queue alike; and a device whose web app says when a message comes gives the relay
  it reads on a push address for its queue, which a filler's never has. A change of devices shows as
  a burst of the largest packets to every contact. A place that never answers a contact, a filler or
  a device that never writes to them, gets a conversation's first packet from them again a day, two,
  four and then every eight days after the first, while they write: its relay sees those, so it
  learns over time which places never answer, as the contact does.
- **Linked devices' own keys** (docs/multi-device.md). Each linked computer makes a key of its own,
  never the account's secret, and the phone signs the list of them with the account's identity key.
  A computer takes that list only as checked against the account's bundle that came in its link,
  whose safety code was compared, and only if that bundle names the account the phone said there.
  Whoever can use the account's key, with the phone open or with its backup and password, can sign a
  list naming a key of their own. The list always has four places, those no device takes holding
  keys whose secrets are thrown away (a device of the version before, which takes nothing from
  contacts, is listed as one of those), so it does not show how many devices there are; the phone
  tells its devices which are which, and contacts are not told, though the phone's relay sees it
  (above) and a contact sees over time which answer. Contacts on this version are given the list
  too, inside their conversation with the account, take it only as the account's bundle that came
  there signed it, and then write to every key in it, each in a conversation of its own whose first
  message names the account it is for: only a linked device of that account takes it, and no
  account, so a list naming someone else's key, a device's or an account's, cannot make it read
  anything on this version, and a contact writes nothing to a key in it that is an account it knows:
  its own, another of its contacts', or the one a contact knows it by. An Erevos from before does
  not check whose a conversation is for: a list can name such an account, which then gets what the
  list's owner's contacts write to them, as a message request, its answers shown to them as the
  owner's. The owner could forward those messages anyway. A contact takes a conversation one of
  those keys starts with it only once the list names that key. So whoever can use the account's key
  and its conversations, with the phone open, or with its backup and password, can sign a list
  naming a key of their own and give it to every contact on this version, who then write to that key
  too, and the safety number does not change: under the safety number, a chat's details show when
  the list it holds last changed. A device unlinked is left out of the next list, which each contact
  is given the next time the phone reaches the relay; until then they still write to it. It goes
  even while a place of the new list has no queue yet (the relay full, or a lent place's queues for
  the day used up), and then shows the contacts who held the list before which place is no
  device's. Put back from a backup, the phone believes what a contact it accepted says of the list
  they hold, up to a day after: one who says it falsely has it sign a list of places only, that its
  contacts then write to for good, or one dated a day later, once (docs/multi-device.md, Costs). A key the
  phone names to its devices as one of theirs, in their links and with where it reads, gets from
  each of them, in a conversation of their own, what it writes to contacts and the changes it makes
  to them. Naming one so takes the account's key and the links both, which whoever holds the open
  phone already has; the account's key alone, from a backup, does not. Packets between devices, and
  on a device's link to the phone, are sealed once more for the relay after a conversation's first,
  as between contacts; the relay still sees which queues write to which, the devices' to each other
  too. Whoever has the list and knows where a device reads can fill what it keeps of first packets
  it cannot take yet (from a contact it was not told of, from a key a list it holds does not name
  yet) with ones made up: none of those pushes out one that waits, but while they are full a real
  one is left out, and is taken only when its way starts again, a day or more later. A hidden place
  links on its own (docs/multi-device.md, Hidden places): its own account signs its own list, its
  links are sealed with its key, and nothing of it goes over the space's link, so the space's
  devices, and whoever holds one, learn nothing of it. The place's own device, opened with that
  place's PIN, holds the place's chats and accounts as the space's devices hold the space's; its
  link runs only while the place is open, or receives while closed, on each side.

## The DNS road

When neither the relay nor any Nostr server was reached for a few minutes, and no VPN of the
person's own is up, Erevos may open a road through DNS (`app/lib/road-auto.ts`,
`app/lib/vpn.ts`): the app's traffic then travels inside DNS questions to one zone, answered by
Erevos's own Soar server, through the phone's name servers and public ones. What goes through it
is sealed as on any other way, and the Soar server's key is checked. It never opens in a space
where anything goes through Tor, nor with "Never without the VPN". It never opens by itself before
the person said it may: the first time it would, the home screen asks, saying what the network then
sees, and the answer is kept; a switch changes it (VPN screen). What it costs, and to whom:

- **The local network, the provider and the name server** see many unusual DNS questions to a zone
  that is Erevos's: DNS questions are not encrypted. Whoever watches the network learns that this
  phone runs Erevos, even where the person hides that. They learn nothing of what is said, nor to
  whom.
- **It can be provoked.** A network that wants to find the phones with Erevos can cut off its
  servers for a few minutes and watch which devices begin to ask for that zone. Someone for whom
  this matters answers no, or uses Tor (ANONYMOUS, INVISIBLE), where the road never opens.
- **The Soar server** sees this phone's questions arrive from name servers, not from the phone, and
  which servers the phone reaches through it (the relay, Nostr servers), as a VPN's server would;
  nothing of the sealed traffic.

## What a second space cannot hide from someone inside the phone

A second password opens another space, and hidden chats sit behind a PIN. Their messages, contacts
and files cannot be read without that password or PIN. Some things about them can still be told by
someone who holds the unlocked phone and looks closely, or who is let into one space:

- **Find leftovers** (Settings → Storage), run from any space, counts every file that the places
  typed there do not name. Files of a space or of hidden chats that were not typed are counted
  too, and can be deleted from there without their password. The screen says so before it counts
  and before it deletes; it is how the feature must work, as the phone cannot tell whose a file is
  without its key. Someone you show one space to can therefore learn that there are other files,
  and how much room they take.
- **A space that receives while another is open** keeps the addresses of its queues outside its
  password. The setting says so in plain words.
- **A pattern for hidden chats on the lock screen** opens them without the space's password, and
  only them. Its tab is on every lock screen, and a wrong one is answered alike whether any is set.
  But whoever watches it drawn, or reads the marks a finger left on the glass, can draw it, and so
  learn that there are hidden chats and read them. It has fewer forms than a good password: its
  wrong tries make the next one wait, up to an hour, and a copy of the phone's storage gives
  nothing to guess it by without the space's key. Whoever has that key, or copies the phone's
  memory while the space goes on behind the lock, can guess it offline. It is off until set from
  inside the hidden chats. One that opens the space itself, set in the lock settings with its
  password, is kept alike and has the same two risks for all of the space, though not for its
  hidden chats.
- **The camera that opens without the password** leaves what it took as files that wait, and a
  public key made from the space opened last. The setting says so.
- **The size of what the phone keeps** grows with every space together. The entries of the
  keystore are padded alike, used or not (12-21 AI-assisted security review); a few smaller ones
  (live places, outings, the dead man's switch and the like) are not yet, and are due to move into
  the padded files.

If your safety depends on no one learning that a second space exists, keep these switches off and
do not hand the unlocked phone over for long.

## Someone who helps on the phone, in a call

With Erevos Help ([help/README.md](../help/README.md)) installed and its accessibility permission given, a contact verified in
person whom the owner switched on can ask, in a call where the phone's screen is shown, to tap on it. The owner says yes in
that call, for at most 15 minutes. What it leaves open, and to whom:

- **The helper** sees all that is shown, as anyone a screen is shown to, and can open, change or delete what the owner could
  in any app that is not shut: photos, mail and other messengers among them. Erevos, installing, permissions, the lock,
  known banks and wallets, password fields and windows that refuse their picture are shut. The owner watches, and Stop, a
  touch or the lock ends or holds it.
- **A bank Erevos Help does not know**, whose windows let their picture be taken, is not shut; before Android 14, where
  that cannot be asked, no bank it does not know is. Erevos asks for banks to be
  closed before each yes.
- **Someone on the phone who talks the owner into it** needs a contact verified face to face first, which a stranger is
  not. A person the owner does know and trusts wrongly is not stopped by this.
- **The permission itself** stays given between calls. Erevos Help has no internet access and answers only an Erevos signed
  with its own key, so another app gains nothing from it; a compromised Android does not need it.
- **Whoever opens Erevos Help** on the unlocked phone sees what was opened while someone helped, and when, for 30 days. It
  has no lock, so it keeps no name of who helped: that would say who is in Erevos, or in a second space.

## A call that is recorded

Erevos records a call only after the other side's yes in that call, says so on both screens the whole time, and lets either
side end it. That holds between two that run Erevos as it is: a changed app, or another device next to the phone, records
without asking, and nothing in a call can tell. A recording is in the chat of the one who made it, encrypted as its voice
messages are, and in their backups, as those are; whoever opens that chat can play it. It goes when they delete it or when the chat's disappearing messages
are due; the other side has no message of its own there to delete on both phones.

### A plain phone call (Android)

Off until the owner turns it on. Android gives the sound of a phone call only to itself and to the phone's shell, so this asks
Shizuku, an app the owner installs and starts, to run one part of Erevos (`TapeHelper.kt`) as the shell.

- **What that part can do.** As the shell it could do much more than record. It is small, reads the call's sound, puts one
  sentence on the line, answers only Erevos's own process (by its uid), and writes no file, opens no connection and runs no command. Shizuku
  starts it when **Record** is tapped and ends it with the recording.
- **What Shizuku brings.** Shizuku keeps Android's Wireless debugging in use, a door for developers, and any other app the owner
  allows in it gets the same powers. Erevos says so where recording is turned on. Without it Erevos never asks for it.
- **The other side.** No signal of Erevos reaches a plain phone, so their yes is asked aloud by the owner, and Erevos cannot know it
  was given. A voice says on the line that the call is recorded; where the phone does not take it, the screen tells the
  owner to say it. A changed Erevos, or another device beside the phone, says nothing.
- **Kept.** The sound goes from the shell's process to Erevos through a pipe in memory, and to the phone only encrypted (AES-256-GCM,
  a key of its own for each half hour), that key sealed with X25519 and ML-KEM-768 for the public key of the space opened last. So it
  works with Erevos locked, and whoever takes the locked phone can neither hear it nor see whose call it was. Until that
  space opens, the file shows that a call was recorded, when and about how long; and to someone shown another space, that there is one more, as with the locked camera.
  In the space it is encrypted as voice messages are, and in the backups.
- **The phone company** carries a phone call and can hear it, as ever.

## A contact checked in a call

Six pictures, the same on both phones, say that nobody put keys of their own between the two accounts, except by a guess of one in 2^36 in
each check. They say nothing of who speaks: whoever imitates a known voice, live, or holds the other person's unlocked phone, passes. So Erevos says
«checked on a call» and never «in person», and a contact checked only so cannot help on the phone.

## The Agenda and calendars from elsewhere

Events, reminders and agreed appointments are encrypted in the space, beside the notes. Android is told only when to wake
Erevos, never for what. Whoever agreed an appointment has it on their phone too, and may tell anyone.

Calendars from elsewhere are only read. Android's permission to read calendars (READ_CALENDAR) is asked for once they are
turned on, and covers every calendar on the phone; Erevos asks for no permission to write in them. A calendar behind a link
is read by its server for whoever has the link: Erevos keeps it encrypted, on that device only, and asks over HTTPS, or through Tor when
the space's Tor setting says so. That server learns that someone reads the calendar, when, and from which internet address
without Tor. What is read is held in memory while the Agenda is open; of an event sent in a chat with its changes to follow, what was
last sent is kept, encrypted. A change goes by itself only in the open space's chats. Of one sent from a hidden chat, its owner is
asked as the hidden chats open, and nothing goes before they say yes: whoever can change their calendar cannot make a hidden chat send.
What was sent there, and to whom, is kept only inside the hidden chats. For a calendar behind a link, its server is asked then, as when
their Agenda opens.

A chat moved into hidden chats, or out of them, takes its appointments along: the Agenda it leaves keeps nothing of them.

An appointment of a hidden chat shown in the open Agenda tells whoever opens the space that something is on at that time. It
says “Busy”, or what its owner wrote, and nothing of hidden chats; it is off until chosen for each.

## Channels and the wall

Private channels and posts to one's own people are as a chat of two with each reader, post-quantum too: the relay sees packets
to queues, and no reader learns of another ([channels.md](channels.md)). A reader makes an identity and a queue for each
channel alone. The writer sees one with no name, unless it gives one. Whoever has the link can ask to read, and whoever reads can copy.

Public channels are **not encrypted**, and the app says so before one is made: the relay and anyone else read them. Their writer
is not named, but what they write may tell, and the relay knows by which phone's token one was made, in memory only, until it
restarts. What is signed cannot be made up or changed by the relay, which can still leave something out. It sees which
channels a connection asks for; the words looked for stay on the phone.

## An app that reads the screen

An Android app with the Accessibility permission sees what every other app shows, once decrypted. Erevos lists those that have it and says when a new one does, and can ask
Android to keep its screens from all but those that declare themselves a tool for people with a disability. An app can declare that falsely, and a phone that
someone else controls whole is out of scope below.

## Chats shown on someone else's computer for a while

**On a computer for a while** (Android, `app/lib/pc-session.ts`, `pwa/pc/`) shows a few chats in the
browser of a computer the owner does not trust with an account. What it holds to, and what it cannot:

- **The page gets no key and no account.** The phone sends it lines to draw, by names made for that
  time alone, and takes from it what to send, only for the chats picked and only while each may still
  show: one that is given a PIN, has its screenshots blocked or is deleted leaves within a second.
  Hidden chats are not among what it can be given, and nothing says that anything was left out: a chat
  the page asks for that it was not given gets the same answer whether it exists or not.
- **The computer sees what it shows.** One that is infected, or a browser with an add-on that reads
  pages, can keep every line shown and write as the owner while it is open; the phone counts what was
  sent from there, takes at most 20 messages a minute, and says at the end which chats showed.
- **The page comes from the web server**, unchecked, as `/i/` does. A server broken into could serve one
  that keeps what it is shown. It still gets only the chats picked.
- **A code sent by someone else.** Whoever sends the owner a picture of their own page's code would have
  the chats shown to them. On the same Wi-Fi the owner sees no computer change; through the server the
  phone asks for a number of two digits that only the page shows, and one wrong try ends it. Two digits
  stop a code taken by mistake, not someone who talks the owner into typing the number they say.
- **What others see.** Public Nostr servers carry one encrypted message each way, to keys made for this
  time. The call server, where the two meet through it, sees both addresses and how much passes, not
  what. The page gets the phone's name and password for that call server, good for up to 12 hours: they
  let it carry traffic through it, and open nothing else. Neither side tells the other its internet
  address; a connection that goes to one is closed. With everything through Tor it works on the same
  Wi-Fi alone.
- **The space.** It belongs to the space it began in and ends as that one closes, by the panic code too.
  It goes on behind the lock, with a notice that says chats are open on a computer, not whose.

## Out of scope

- **Process memory.** While a space is open, its key and the conversations' secrets are in the
  app's JavaScript memory between core calls. The Rust core keeps nothing between calls, and
  JavaScript cannot reliably wipe memory. Whoever can read the app's memory reads them.
- **A compromised operating system**, or an app with the rights to read the screen or other apps'
  memory.
- **A compromise of the GitHub account, for Android updates, in part.** The APK signing key is a
  GitHub Actions secret, and `version.json`, whose size and SHA-256 the app checks, is published by
  the same workflow. Check for updates also needs the release computer's signature, with the web
  app's key kept offline, of the release's build and APK SHA-256 (`app/lib/update-signature.ts`),
  so GitHub alone cannot get an APK installed that way. Whoever controls the account can still
  publish an APK that Android installs over Erevos by hand, from the releases page, and the release
  computer signs what GitHub built: it checks it is the release's, not how it was built. The web app
  is signed with the same offline key (see `pwa/README.md`). The workflows' actions are pinned to commits, so a tag
  moved by an action's own repository cannot change what runs with the signing key; they are
  updated by hand.
- **Traffic analysis by a global observer** who sees both ends. Erevos sends no cover traffic and
  adds no delays, so messages can be matched by time and size.
