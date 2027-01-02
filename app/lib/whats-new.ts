// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { EDITION, type Edition } from './edition';
import { CAN_DRIVE } from './google-drive-ids';
import { mark } from './i18n';
import { laterThan } from './version-name';

// What's new (Settings → General → What's new, app/whats-new.tsx): what each version changed, in
// short, newest first, by its number alone, as CHANGELOG.md tells it in full. Each version says
// first what changes for you (new things to see and use, new looks), then what changed under the
// hood (fixes, speed, battery, security inside), as the CHANGELOG's releases do. The words are
// English, shown with t(); i18n/<lang>/whats-new.ts has them in each language. **Bold** and
// [links](#guide-section) are written as in the guide. NEXT is what is on main and not out yet: it
// shows under the number of the version that runs. After a release its two lists move into a new
// entry of VERSIONS under the release's number; checks/whats-new.check.ts holds VERSIONS to the
// releases of CHANGELOG.md. A line about Google Drive shows only where Erevos can use it
// (lib/google-drive-ids.ts).

/** What changed, in its two kinds. */
export type Changes = { forYou: string[]; underTheHood: string[] };

export type WhatsNew = Changes & { version: string };

export const NEXT: Changes = {
  forYou: [
    mark("**The home screen as a stack of cards**: under Appearance, choose **Stack of cards**, then which ones: what is not read, in one card or one for each network, a chat, the Agenda, your notes, your photos, a membership card, the missed calls. A tap opens a card in its place, with a field to answer a chat there. Hold one to move it, colour it or hide its text. Hidden chats never show on it, and the list stays as it was until you choose."),
    mark("**The Agenda** in **Chat with myself**: a list by day, a week in a grid, where you drag an event to another hour or day, and a month, with the events of the day you tap under it. It holds your events, the notes with a reminder and what you agree with others: **+** → **Appointment** in a chat proposes a time, and it goes into both Agendas after their yes. Hidden chats have one of their own."),
    mark("**The Agenda does more**: an event can come again on, say, the third Monday of the month, and end when you choose, and you change or delete one day alone. Copy an event to another day, see three days at a time, and see the birthdays of your contacts. A time proposed in a chat shows faint until it is answered."),
    mark("**Your notes as cards** in **Chat with myself**: two columns, each card in a colour you pick, the pinned ones first. Tick a list right on its card, or open it on a page of its own. What you delete waits 30 days in the Trash. The button at the top brings back the old view."),
    mark("**A note on your home screen** (Android): choose one note, and tick its list there without opening Erevos. It asks you first, as whoever sees your screen reads it."),
    mark("**The Timeline** in **Chat with myself**: a year on one page, every note on the day it was written, one folder or all of them. Bars at the top show the full months: tap one to go there. Keep up to three notes of a year at its top."),
    mark("**Quick note, a widget of its own** (Android): one line on your home screen opens an empty note, after your password. It never shows your notes."),
    mark("**Your notes as a web page**: **⋯** → **Notes in and out** in **Chat with myself** saves them in one file, with their photos, to read or print on any computer. It tells you first that the file is not encrypted."),
    mark("**Your other calendars show in the Agenda**, only read: on Android those of the phone, Google's and Samsung's too, and on every device one by its share link, such as Proton's. An event of theirs can go to a chat, and its later changes with it. Erevos writes nothing in them."),
    mark("**Photos sent together show as one block**, up to 20, with words under them. Before a photo goes you can cover a face or a number, cut it or draw on it, and on Android make a video shorter or a paper into a PDF, all on the device."),
    mark("**More for calls**: on Android a headset, a watch or the car can answer, once you turn it on, a video call goes on in a small window, and you can blur what is around you. In a group call you can raise a hand."),
    mark("**See which apps read your screen** (Android), and keep Erevos from them. A chat can also say when one of you takes a screenshot of it, on Android 14 and later."),
    mark("**Small things that help**: reply from the notice for a chat you give a secret sign (Android), two taps to react, a message read aloud, voice messages that play on as you leave the chat, long messages folded, the search by your thumb, and keys on a computer."),
    mark("**A wall, and channels**: **Wall**, beside **Chats**, shows what the channels you follow write, and what your own people write for you, apart from your chats and with no sound unless you ask. Write for all your contacts, for a list or for those you pick: no one sees who else got it. Make your own channel, private with a link for up to 100 readers, or public, which anyone finds in the server's list: that one is not encrypted. All sides need this version."),
    mark("**Messages straight from phone to phone** (Android), in Erevos's own chats: with the chat on your screen, and you both on SPEED with Erevos open, what you write, voice messages, photos and reactions go straight to your contact's phone, sooner, and the server does not see them, but for copies to linked devices. Where they cannot, they go through the server by themselves. Your contact's phone then sees your internet address, even with **Say when I am writing** off: turn **Last seen** off to have no such link. Hold a message to see how it went. Your contact needs this version too."),
    mark("**Verify someone far away, in a call**: tap **Verify** in a call and six pictures show on both phones. Read them to each other: if they are the same, no one is in between, and each phone marks the other as verified on a call. Both sides need this version."),
    mark("**Links with a name**: under **My link**, make one for an advert, one for a club, and delete whichever you want on its own. Each has its own identity, so two people with two of them cannot tell you are the same person. They do not get your name or number either."),
    mark("**Record a call**: in an Erevos call between two, **Record call** asks the other side first, and only after their yes is the sound recorded. Both of you see it the whole time, and either can stop it. It stays in the chat, encrypted, and goes with it into your backups. Both sides need this version."),
    mark("**Record a phone call too** (Android 12 and later): turn it on under **Phone** → **Settings** → **Recording calls**, and the call screen has **Record**. It needs the free app Shizuku, started again each time the phone restarts. Ask the other side first; a voice also says it on the line. The recording is encrypted as it is made and is under **Recordings** in the Phone."),
    mark("**Erevos Help with one tap**: its link in the guide, and a button in Settings, download it in Erevos, with no web page. Erevos checks its signature, and Android asks to install it."),
    mark("**Fingerprint or face not there** (Android): when the phone does not offer it to apps, the lock screen and Settings say why and what to do, where the option only disappeared."),
    mark("**Photos show at once, blurred, while they come**: a very small picture of the photo travels inside the encrypted message and holds its place until the photo is there. A photo is sent and taken on the connection already open, and shows as soon as it is on the phone. Not for hidden photos or photos to see once."),
    mark("**Calls over the lock screen stay on after an update** (Android 14 and later): Android turned them off each time Erevos updated itself. Turn them on once more after this update, and later ones leave them on. Android now only asks whether to install, and a notice says when the new version is in. No notice comes with the calculator in place of Erevos, or with notifications off."),
    mark("**Send later never goes at once**: with a time being chosen, the send arrow, Enter and the microphone send at that time, a time chosen before you write is kept for what you write, and what your phone sends later shows on your computer as scheduled, not as sent."),
    mark("**A code of 8 digits for someone far away**: on a call with them, open **Add a contact** → **They are far away**, show the code and say its digits. They type them, and you are each other's contacts at once. It was only under **They are beside me**."),
    mark("**A station or channel in a chat, played with one tap**: **Send to a chat** in the Collection now sends a radio station or TV channel as a card. The other side taps it and it plays there, a station in the chat and a channel on the whole screen. Nothing plays by itself. An Erevos from before shows its name and link."),
    mark("**A colour for each person in a group**: hold a message of theirs and choose **Colour for** and their name, or tap the dot beside them in the members list. Their whole bubble takes it, so you see at once who said what. Only you see it."),
    mark("**Your name shows at the first start**: the first screen after installing asks how your contacts will see you, in a card of its own under the welcome. It was last, where a small phone hid it. It is still optional."),
    mark("**Talk in Erevos, from a number or a contact** (Android): in the Phone, in your SMS and on a contact's card, **Talk in Erevos** opens the chat of whoever has the number. If nobody in your chats has it, it writes them an invite by SMS, for you to send or not. Only your phone looks for the number."),
    mark("**Messages on a USB stick or a memory card**: where there is no internet, **+** → **On a USB stick** in a chat writes all that waits for them, photos, voice messages and files too, into one end-to-end encrypted file. Give it to them by hand: they open it under **Contacts** → **⋯** → **Open messages from a file**. Nobody else can read it, and if it is lost nothing is: the messages still wait and go by themselves later."),
    mark("**XMPP connects more safely and comes back sooner**: on Android the sign-in is tied to its own connection where the server can do it, and Erevos says so if someone may be in between. After the network drops, the chats go on where they were, and no message is lost or comes twice. In a group, Erevos says when someone takes a name another person had."),
  ],
  underTheHood: [
    mark("**Erevos answers while a file goes or comes** (Android): with each megabyte of a photo or file sent to the server, or taken from it, the whole app stood still for about a second. The encryption of the connection to the server now runs in native code, many times faster."),
    mark("**Messages go and come faster**: Erevos keeps its connection to the server open for a few minutes, where each message opened a new one. The marks that a message arrived or was read go at once, where they could take a quarter of a minute."),
    mark("**Erevos's own protocols, checked by a program**: three of them are now written down so that a program looks for ways to break them. We wrote it ourselves, so it is not an audit. It led us to a gap in the post-quantum keys that only someone with a copy of your phone's keys and a computer that does not exist yet could use, and it is closed."),
    mark("**The log for testing says how fast things go**: once a minute, how long a message, a photo and the server's answer took, never for whom."),
  ],
};

export const VERSIONS: WhatsNew[] = [
  {
    version: '3.2.4',
    forYou: [
      mark("**Erevos Lite 3.2.4**: with what Erevos 3.0.4 brought to its chats: your screen shown live in a call, help from someone you trust who can tap on it, the language spoken chosen by you, and an **Open** in Android's installer that opens Erevos after an update."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.4',
    forYou: [
      mark("**Your phone's chats on a computer for a while** (Android): on a computer that is not yours, open a page in its browser and scan its code. The few chats you pick show there, to read or to write too, and this phone sends what you write. Nothing is linked, and Erevos leaves nothing on that computer. It closes by itself. See [Linked devices](#devices)."),
      mark("**Show your screen in a call**: in an Erevos call, **Show screen** lets the other side see live what is on your Android phone or your computer, outside Erevos too, for help with a setting for example. They only watch. Your chats are never in the picture. On an Android phone they can point with an arrow, once you allow it. Both sides need this version."),
      mark("**Help from someone you trust**: on Android, with a second small app, **Erevos Help**, someone you verified in person can also tap on the phone whose screen you show, to make the letters larger for example. You say yes in that call, for 15 minutes at most, and **Stop** shows over everything. Set it up from Settings, when nobody is on the phone with you. Erevos Help is at github.com/azzinder/erevos-releases."),
      mark("**Choose the language spoken** in **In words** and **Speak to write**: Erevos still finds it by itself, and where it takes it for another, you choose it, with no other download. What you say and what others send you each keep their own choice."),
      mark("**Open after an update** (Android 15 and later): the button in Android's installer opens Erevos, where it only closed its own window."),
    ],
    underTheHood: [],
  },
  {
    version: '3.2.3',
    forYou: [
      mark("**Erevos Lite 3.2.3**: with what Erevos 3.0.3 brought to its chats: files of up to 200 MB, straight from phone to phone where they can go, a clearer picture in video calls, sounds of its own for each chat, a faster VPN of the app, and automatic backups that do not stop without a word."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.3',
    forYou: [
      mark("**Files of up to 200 MB** in Erevos's own chats and groups, twice as large as before, and photos and files of up to 32 MB come by themselves; tap a bigger one to take it. One cut on its way goes on from where it stopped. From a free place on the server: 100 MB a file and 300 MB a day. Update Erevos on your linked devices too, and ask your contacts to: an older one shows only a line about a file over 100 MB."),
      mark("**Photos and files straight from phone to phone** (Android), in Erevos's own chats: with you both on SPEED and Erevos open, one of over 1 MB goes straight to your contact's phone, the fastest way, above all on the same Wi-Fi. Where it cannot, or is cut on its way, it goes on through the server. Your contact needs this version too."),
      mark("**A clearer picture in video calls that go straight from phone to phone** (SPEED), on Wi-Fi and on mobile data, where they can take up to about 2 GB an hour. Through a call server it stays as it was. Each of you sends the clearer picture once their own app has this version. With **Quality** in the call you choose less data, or 1080p while it goes straight."),
      mark("**Your own small picture in a video call moves**: drag it with a finger wherever you like above the buttons, and it stays there until the call ends. It was fixed in the top corner."),
      mark("**Each chat has three sounds of its own** (Android): for its messages, its voice calls and its video calls. Set them in the chat's notifications. Hidden chats can have them too, only once you accept a warning: whoever is near and hears it can tell which chat it is."),
      mark("**The app's own VPN is faster** (Android, with WireGuard): messages, photos and files wait less on the way, more so the further away the server is."),
      mark("**The proxy of an Erevos server as the backup of WireGuard** (Android, Settings, VPN of the app): the backup proxy can be a Shadowsocks server too, and **Scan a QR code** there fills it in."),
      mark("**A WireGuard file and a proxy stay saved side by side** (Android, Settings, VPN of the app): adding one deleted the other. Now you choose there which one Erevos uses, with a tap."),
      mark("**Automatic backups no longer stop without a word**: a server that takes the connection and says nothing is left after a few minutes, and the next backups and a restore no longer wait behind it. A backup made while the phone's clock was ahead no longer holds back the next ones."),
    ],
    underTheHood: [
      mark("**Element Call**, the page for Matrix calls, is in Erevos+ alone, so Erevos and Erevos Lite are smaller."),
    ],
  },
  {
    version: '3.2.2',
    forYou: [
      mark("**Erevos Lite 3.2.2**: with what Erevos 3.0.2 brought to its chats: calls that no longer close it, a pattern on the lock screen, post-quantum groups of up to 30, a post-quantum VPN with Mullvad, and why a message waits."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.2',
    forYou: [
      mark("**Calls no longer close Erevos** (Android): on nearly every phone, a call between two up-to-date Erevos ended the app as it connected. A call with someone who has not updated yet works too, end-to-end encrypted but not post-quantum."),
      mark("**Calls ring sooner**: a phone busy with its other chats, with a linked computer open or on a weak network, could ring up to two minutes late, or not at all while the computer rang. Now a call is read first, whatever else the phone is doing."),
      mark("**A backup server for everyone, by itself**: when your server is down, messages keep coming and going through a second one, if yours names one, with nothing to set up. Straight in SPEED and ANONYMOUS, so it sees your internet address as yours does; only through Tor in INVISIBLE. This version turns it on once in every space, even if you had it off. To turn it off: **Server and networks**, **Home server**. Hidden chats never take it."),
      mark("**A pattern on the lock screen**: beside the password there are now 16 dots. A pattern you set opens your chats, and another one opens only the hidden chats, with the rest still locked. No line shows as you draw. It works once Erevos was opened with the password or the fingerprint since it started."),
      mark("**A sign for hidden chats, if you want it**: the lock screen can show that a message waits there, by the light behind the logo or by a dot. Both start off."),
      mark("**Post-quantum groups of up to 30 members**: private ones once everyone in them has updated, and public ones made from now on. A group about to pass 30 asks first: stay at 30, or grow up to 100 without it."),
      mark("**A post-quantum VPN with Mullvad** (Android): Erevos agrees the extra key by itself. With any provider, home tells you when the VPN has none."),
      mark("**The QR code of an Erevos server's proxy** (Android): it fills in the fields of the VPN screen and connects. Until now it was refused, and the reason showed out of sight."),
      mark("**What waits says why**, and goes right after the next message to the same contact. A photo cut on its way can wait too, and goes by itself later."),
      mark("**Linked devices**: last seen counts what you write on them, and a computer says when a part of the history did not come."),
      mark("**Touch phones on Sailfish OS**: hold a phone with Sailfish OS and NFC to an Android one, or two with Sailfish OS 5, back to back, and each adds the other, already verified."),
      mark("**No dictionary from Google on Linux and Windows**: the spell checker is off there, so the red lines under words are gone."),
    ],
    underTheHood: [
      mark("**The keys of your spaces stay in the core** (Android): while a space is open, its key is kept and used only in Erevos's Rust core. With no password, or with a fingerprint, it still passes through the app for a moment as the space opens."),
      mark("**Post-quantum in more places**: what goes to a contact's server through another, and Tor's connection to its first relay where that relay can."),
      mark("**What the Collection's camera takes while Erevos is locked** is encrypted post-quantum on the phone too."),
      mark("**Every release is signed post-quantum too**: from now on an update is taken only with both signatures, the usual one and a post-quantum one. On Android 17, Android itself checks a post-quantum one too, and still takes the old one alone for now."),
      mark("**On Sailfish OS**, with Erevos closed, a server that says nothing is let go of and tried again, and many messages sound at most once in 10 seconds."),
    ],
  },
  {
    version: '3.2.1',
    forYou: [
      mark("**Erevos Lite 3.2.1**: with what Erevos 3.0.1 brought to its chats: told of messages after Android closes it, maps cut when asked, glass in every style, and the fixes of the security review."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.1',
    forYou: [
      mark("**Told of messages after Android closes Erevos**: a small watcher of its own asks the open space's server whether messages came and says only how many, or that a call rings. Not through Tor, nor for hidden chats."),
      mark("**Maps cut when asked**: a continent, a country, a region or around a town, cut by an up-to-date server when you ask; with street names along the streets, three looks to choose from, and contour lines with shaded slopes."),
      mark("**A place in a chat on Erevos's own map**: **Show on the map** opens it on the map kept on the phone; tapped, the map fills the screen, and two fingers bring it nearer."),
      mark("**Glass in every style**, with **Behind the glass** for what shows behind it; **Appearance** opens with the ready-made looks, and every other choice is under **Customize**."),
      mark("**On a TV**: TV channels and radio stations are passed on by the phone, and a video from the Collection that the TV could not play is first made into one it can."),
      mark("**Asked first**: the road through DNS never opens by itself before you said it may, Wi-Fi Direct starts off, and linking a device asks for the space's password where Erevos has a password lock."),
      mark("**A damaged file is said**, not read as empty, and errors are told in plain words."),
      mark("**Delivery check code** in a chat's details: when your messages come late, give it to whoever runs the server; it never shows what you wrote."),
    ],
    underTheHood: [
      mark("**Fixes from the AI-assisted security review of 12-21**, across the app, the core, the server and the computer app."),
      mark("**Safer backups**: an older backup is deleted only once the new one is checked whole where it was sent."),
      mark("**A spare release key**: a release signed with a second key, kept offline, is taken too, so a lost release key no longer ends the updates."),
      mark("**Moving to another edition** downloads and checks the other app first, and only then hands everything over."),
    ],
  },
  {
    version: '3.2.0',
    forYou: [
      mark("**Erevos Lite 3**: the first stable Erevos Lite, with what Erevos 3.0.0 brought to its chats: protection against quantum computers too, SOS and the Person-in-danger switch, a VPN for Erevos alone, QR codes and messages on paper, links without tracking, notes, and quicker chats."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0',
    forYou: [
      mark("**Protected against quantum computers too**: Erevos's chats, the connection to an up-to-date server, calls between two up-to-date Erevos and groups of up to 15 add post-quantum keys; each chat that has them says **PQ**, and checking in person checks those keys too."),
      mark("**SOS and the Person-in-danger switch**: SOS tells the contacts you chose where you are, the panic password sends it first, and if you do not open Erevos for the time you set, a safety message goes to up to 10 contacts."),
      mark("**Safer to talk**: a voice message heard only once, a notice when the other side records the screen in a call, and links cleaned of what tracks you before you open or send them."),
      mark("**A VPN for Erevos alone**: WireGuard, a proxy or Shadowsocks, also from a QR code, with calls and Tor inside it; **Never without the VPN** waits for it, and a road through DNS opens by itself when nothing else gets through."),
      mark("**Erevos's own QR scanner**: from the live camera or a Quick Settings tile, and a code that holds a Wi-Fi, a place or an event opens it in Erevos; a QR code you show shines brighter for up to 3 minutes."),
      mark("**A message on paper**: one to four QR codes that only your contact can open, read with the camera or from a photo."),
      mark("**One chat per person**: a person's Erevos and SMS chats, and those of other networks, as one row and one chat, and their card says how you talk."),
      mark("**Notes**: a PIN for a note, older versions on all your devices, two versions side by side, drawings and handwriting, and notes in and out of Joplin and Markdown."),
      mark("**The camera does more**: Macro, Pro, RAW, Ultra HDR and a Night of its own, and photos from other camera apps straight into the Collection."),
      mark("**On the TV without Google**: the Collection, the radio and the TV channels on a TV on the same Wi-Fi."),
      mark("**Launcher icons in eleven forms**, each in a colour of its own or the theme's."),
      mark("**Your colours and your devices**: your messages and the others' in colours you choose, the **+** panel in groups and colours, and **My devices** with every linked device on one page."),
    ],
    underTheHood: [
      mark("**Quicker**: chats open sooner and without a jump, long chats scroll lightly, and fingerprint or face unlock opens Erevos sooner."),
      mark("**The chats' keys in Erevos's core**: each chat's state and keys are now kept encrypted by Erevos's Rust core, on the phone, the computer and the web. An older Erevos cannot open them after this update."),
      mark("**Newer cryptography inside**: post-quantum keys from the libcrux library, the groups' OpenMLS held to one exact version, and fresh keys for each Invite."),
    ],
  },
  {
    version: '3.2.0-rc.13',
    forYou: [
      mark("**Release candidate 13**: Erevos Lite with what Erevos 3.0.0-rc.13 brought to its chats: a new home screen and a new look, People map and Thread, Easy-read view, a colour for each person in a group, folders and sketches, Add a contact in one place, and a new call screen."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0-rc.13',
    forYou: [
      mark("**A new home screen**: a large greeting with your name; Unread and the Ways as two thin strips; your favourite people as faces, with Archived, Spam and the Trash at their end; and a bottom bar you shape in Appearance."),
      mark("**A new look everywhere**: glass that blurs what is behind it, ready-made looks with narrow or round letters and three weights, a theme to choose at the first start, and shapes for the faces of people and groups."),
      mark("**People map and Thread**: the home as a map of those you spoke with lately, and the chats as a line of time, chosen in Appearance and in each chat's Appearance too."),
      mark("**Easy-read view**: large letters, strong colours and no motion, for when the screen is hard to see, on the home, in the chats, in calls and on the bar, made to fit a narrow phone."),
      mark("**Chats that say more**: a colour for each person in a group, folders for chats, sketches, a nudge, who reacted, threads and answers, voice messages locked as you speak, and a strip for another chat over this one."),
      mark("**Safer at a glance**: every chat says how it is protected, a contact's new device shows, a safety code checks a contact, and screenshots are Off, With a password lock or Always."),
      mark("**Add a contact** in place of New chat, in one place: beside you, far away or with their code. The phone and the computer are one Erevos."),
      mark("**A new call screen and a new camera**: what the camera shows is what the photo keeps; Calls and Contacts have the new look too."),
      mark("**A truly portable app for Windows and Linux**: one folder on a USB stick, locked with a passphrase of your own, which updates itself from the stick."),
      mark("**SMS chats look like the others**, and chats on other networks have real faces."),
      mark("**What's new after an update**: Erevos says once what changed."),
    ],
    underTheHood: [
      mark("**Lighter and quicker**: a smaller app that starts sooner, no stall after unlocking with a large Collection, and LoRa messages that go as soon as the radio is back."),
      mark("**Fingerprint or face unlock** no longer turns itself off by mistake."),
    ],
  },
  {
    version: '3.2.0-rc.12',
    forYou: [
      mark("**Release candidate 12**: Erevos Lite with what Erevos 3.0.0-rc.12 brought to its chats: New outing in the home menu, pinned at the top while it lasts; only an area of a map; maps from phone to phone in an outing; I'm fine on a timer; the route of an outing; a reminder to back up; and reminders from outside, from a message, a calendar file or words shared in."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0-rc.12',
    forYou: [
      mark("**Outings at hand**: **New outing** is now in the home screen's menu, beside **New group**. While an outing lasts it stays pinned at the top of your chats, with until when, or in red when an SOS is heard or yours goes; tap it to open the outing. See [Outings](#outing)."),
      mark("**Large maps keep faster**: a map fetched in one go is checked as it comes, so it is kept as soon as the last of it arrives; one fetched in parts says how far its check has come, and **Stop** stops it there too."),
      mark("**Outings without a place yet**: a phone that has not found where it is yet still says every few minutes that it is there, so the others see **heard, with no place**, not lost. The notices name members by their contact name."),
      mark("**Only an area of a map**: beside a map in **Maps without internet**, **Only an area** lets you move the map until its cross is where you go and choose 25 to 150 km around it; only that square is fetched and kept, a few hundred MB instead of a whole country. See [Maps without internet](#maps)."),
      mark("**A reminder to back up**: after 14 days with no backup, by hand or automatic, the home screen says **Make a backup** with how many days; one tap opens Backups, **Not now** says it again in three days. Not on a linked device. See [Backups](#backup)."),
      mark("**I'm fine on a timer in an outing**: choose 30 minutes, 1 hour or 2 hours and tap **I'm fine** before the time runs out; if you do not, your phone tells the others by itself, with where you are, over LoRa too. See [Outings](#outing)."),
      mark("**The route of an outing**: while it lasts, your phone keeps where it went, encrypted in the space and sent nowhere; when it ends, **Keep it** keeps the route under **Kept routes**, to see on the map, and **Delete it** deletes it. See [Outings](#outing)."),
      mark("**Maps from phone to phone in an outing**: with no internet, a member taps **Give the maps**, and the others on the same Wi-Fi or on that phone's hotspot get the maps they lack by themselves, with no server, end-to-end encrypted. See [Outings](#outing)."),
      mark("**Reminders from outside**: **Remind me** on any message of a chat; a calendar file (.ics) in a chat, or shared to Erevos from another app, gives its events to add as reminders, read on the phone only; words shared in can be a reminder too; and **+** → **Reminder** sends a contact a reminder as a calendar file, which reminds them if they add it."),
    ],
    underTheHood: [],
  },
  {
    version: '3.2.0-rc.11',
    forYou: [
      mark("**Release candidate 11**: Erevos Lite with what Erevos 3.0.0-rc.11 brought to its chats: maps without internet drawn on the phone, with roads, paths and peaks; “typing…” in groups, and straight between phones in SPEED, where hidden chats call straight too; changing the app for notifications while closed; and the log for testing."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0-rc.11',
    forYou: [
      mark("**A photo or video from a folder leaves the gallery too**: with **Delete the original from the gallery after importing** on, a photo or video you bring in from a folder of the phone's storage is now deleted from the gallery too, once you confirm in Android's window; until now Android refused and the original stayed. See [Collection](#collection)."),
      mark("**Log for testing**: **Settings** → **For testing** → **Log for testing** keeps, when you turn it on, what Erevos does and the errors it meets, for 24 hours, so you can send it with **Share** to whoever looks into a fault. It never holds what a message or a file says, nor names, numbers or addresses; it stays on this phone, encrypted in the space where you turned it on. See [The test screens](#tests)."),
      mark("**Maps with roads, paths and peaks**: the maps without internet are now drawn on the phone from OpenStreetMap's own shapes, built by Protomaps: roads, paths, rivers, places and peaks, sharp at every zoom and nearer than before, in the light and the dark look, with the names in your language where OpenStreetMap has them. Greece is the first."),
      mark("**Change the app for notifications while closed**: with two or more UnifiedPush apps on the phone, such as ntfy and NextPush, **Settings** → **Notifications** → **Notifications while closed** → **Change the app** moves them to another without removing one."),
      mark("**“Typing…” in groups, and straight between phones**: groups now show who is writing, as a contact's chat does. In SPEED it goes straight from your phone to theirs while the chat is open, so the server never sees when you write. **Say when I am writing**, under **Last seen** in a chat's details, turns it off. Hidden chats, and their groups, show it too, and in SPEED hidden chats call straight from phone to phone as the space's chats do."),
    ],
    underTheHood: [],
  },
  {
    version: '3.2.0-rc.10',
    forYou: [
      mark("**Release candidate 10**: Erevos Lite with what Erevos 3.0.0-rc.10 brought to its chats: live location in chats and groups, with Who sees where I am; outings over LoRa radios, with SOS and SOS to all; maps without internet, kept encrypted; over LoRa, what became of a message, replies over LoRa too, a text that did not come goes over LoRa too, and the radio's region from the time zone; and notifications while closed on Android, through a UnifiedPush app you choose."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0-rc.10',
    forYou: [
      mark('**What became of a message over LoRa**: hold a message that went over LoRa, and its menu says what your radio told: it waits on the radio, it was sent, another radio passed it on, no radio passed it on after three tries, or it could not be sent in time. **✓✓** now comes over LoRa too, when your message came that way. See [Over a LoRa radio](#lora).'),
      mark('**Replies over LoRa too**: what goes to a contact who wrote to you over LoRa within the last hour goes over LoRa as well as through the server, as they may have no internet. **Over LoRa too**, in a chat\'s details, does it always while your radio is linked. See [Over a LoRa radio](#lora).'),
      mark('**The radio\'s region from the time zone**: the LoRa screen offers first the region of the phone\'s time zone, and asks which country you are in when the phone\'s language settings say another. **Most allowed** shows as chosen once the radio says what its region allows, no longer as set elsewhere.'),
      mark("**Live location**: in a chat, **+** → **Location** → **Or share it live**, for a while or until you stop it: where you go is sent each minute, end-to-end encrypted, and over LoRa when there is no internet. Hidden chats share live too. **Settings** → **Privacy and security** → **Who sees where I am** has **Stop all**. See [Where you are, live](#live)."),
      mark("**Outings**: out where there is no internet, each sees where the others are, over LoRa radios and the phones nearby, encrypted end to end with the outing's own key, with SOS, short texts, **Ready?**, and a word when someone is lost or far. A phone left where there is internet, with a radio, can be the base. See [Outings](#outing)."),
      mark("**Group map**: in a group, **+** → **Location** → **Or share it live** shares where you go with every member, end-to-end encrypted with the group's key. Only those who choose to share show on the group map. See [Where you are, live](#live)."),
      mark("**SOS to all**: on an outing, while your SOS goes, it can also go, once you say so twice, to anyone with a Meshtastic radio in reach, unencrypted, without your name. The leader's phone and the base's say again the last texts and SOS to one heard again after a quiet while, and beside each member you see when they last heard you. See [Outings](#outing)."),
      mark("**Maps without internet**: maps made from OpenStreetMap, with contour lines, kept on the phone, fetched through Tor if you like, show where your contacts are with no internet at all. See [Maps without internet](#maps)."),
      mark("**Maps kept encrypted**: maps on the phone are kept encrypted with a key of their own, and the panic button deletes them. Where a contact is and you have no map, one tap offers the smallest that covers the place, with its size. An outing's maps come by themselves on Wi-Fi once you are in; on mobile data, a button with the size. See [Maps without internet](#maps)."),
      mark("**Immich's locked photos with the PIN only**: sign in to Immich once, by email and password or in the browser; the sign-in is kept for the space, encrypted, and from then on only the PIN is asked. **Sign out of Immich** ends it. See [Collection](#collection)."),
      mark("**Imported photos and videos to Immich too**: in the Collection's settings, **Photos and videos brought in go to Immich too** sends each photo and video brought in from the gallery, the phone's files or another app to your Immich server, as the camera's go. See [Collection](#collection)."),
      mark("**Files up to 16 GB in the Collection**: a video or file brought into the Collection can now be up to 16 GB, where it was 4 GB. A chat still sends 100 MB at most. Update Erevos on your linked devices too: one still on 4 GB leaves a larger file out of its Collection, without deleting it."),
      mark("**Notifications while closed on Android**: for a phone that closes Erevos in the background, or a space you leave locked, **Settings** → **Notifications** → **Notifications while closed** now works on Android too, through a UnifiedPush app you choose, such as ntfy. While no space is open, Erevos shows how many messages came, or that a call rings, never who. Off unless you turn it on, per space. See [Chat through a server](#relay)."),
      mark("**A text that did not come goes over LoRa too**: with your radio linked, a text that went through the server and got no **✓✓** within ten minutes goes over LoRa by itself, and once more at thirty minutes, to any contact; hidden chats' only while they are open. At most ten an hour. See [Over a LoRa radio](#lora)."),
      mark("**The radio on an outing**: its GPS is on only during an outing, a radio with no GPS keeps where the phone told it, so the others can ask it, and a spare radio becomes **A repeater up high**. See [Over a LoRa radio](#lora)."),
    ],
    underTheHood: [
      mark("**No message key twice after a backup is put back**: once a backup is put back, each chat encrypts nothing more in the chain it had, however many messages went since the backup, but in a new conversation started with the contact, and later in a new chain of its own."),
      mark('**A message waiting for a LoRa radio goes once it is ready**: when the radio restarts as Erevos gives it its settings, what waits goes as soon as it is linked again, with no need to restart Erevos.'),
    ],
  },
  {
    version: '3.2.0-rc.9',
    forYou: [
      mark("**Release candidate 9**: Erevos Lite with what Erevos 3.0.0-rc.9 brought to its chats: the notice that Android closed it in the background says why, Find leftovers asks first whether every PIN and password is typed, what takes room speaks in words, a chat's messages can be deleted from the list, How visible are you? shows who sees your address, backups go to your own server over SSH (SFTP) too, and a LoRa radio links on a USB-C cable, with its settings in Erevos."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0-rc.9',
    forYou: [
      mark("**Why Android closed Erevos**: when Android closes Erevos in the background, the quiet notice that says so now gives the reason Android gave in short, such as the phone being short of memory. On Android 11 and later, **Settings** → **Notifications** → **In the background** also says when it last happened and why, for a month. Nothing of it leaves the phone. See [Chat through a server](#relay)."),
      mark("**Your number for your Erevos contacts**: under **Settings** → **Phone and SMS** → **SMS** → **SMS when nothing else works**, type your number with its country code and tap **Give my number to my Erevos contacts**. With that yes of yours, Erevos gives it, encrypted, to your Erevos contacts, with whether Erevos is your SMS app. Each of them sees it in your chat and links it with one tap, so SMS when nothing else works reaches you. The SMS card of **Ways** also says whose phone does not have Erevos as its SMS app. See [SMS](#sms)."),
      mark("**Speed dial with Erevos locked comes back after a restore**: restoring a backup took away the copy of the numbers the locked Phone calls, so holding 2 to 9 there did nothing until you turned it on again. Now the space it was for writes it again when it opens, and a key with no number says where to turn it on. See [Phone](#phone)."),
      mark("**Leftovers ask first whether every PIN and password is typed**: **Find leftovers** no longer counts the photos and files of hidden chats you did not open there as leftovers: it asks first, every time, whether you typed each PIN and password, and counts nothing until you say so. See [Backups](#backup)."),
      mark("**What takes room speaks in words**: its rows no longer show file names, such as \"Other: erevos-contacts\", but what they are, such as **Contacts, chats and settings, encrypted**. See [Backups](#backup)."),
      mark("**Delete messages from the list**: hold a contact's chat or a group's down on the home screen, or in hidden chats, and tap **Delete messages**: its messages go, the contact or the group stays. A group's Details have it too. See [Getting started](#start)."),
      mark("**How visible are you? shows who sees your address**: under SPEED, ANONYMOUS and INVISIBLE, **server** and **contacts** looked the same in all three. Now an open eye marks who sees your address, and a crossed eye, with the name struck through, who does not. See [How visible are you?](#direct)."),
      mark("**Backups to your own server over SSH (SFTP)**: on the phone, where a server for backups is added, **SSH (SFTP)** beside **WebDAV (Nextcloud)** takes any server you sign in to with SSH: its address, user name and a folder, with the password or with the phone's own key. Erevos shows the fingerprint of the server's key before the first sign-in, and the backups leave the phone encrypted, as always. See [Backups](#backup)."),
      mark("**Immich's albums and folders**: the Collection's **Immich** tab now offers **Everything**, **Albums** and **Folders**: your albums on the server, those shared with you among them, or the folders its files lie in, as in Immich itself. The API key needs album.read and folder.read for it. See [Collection](#collection)."),
      mark("**Immich's locked photos**: the Collection's **Immich** tab has **Locked** too, on Android: sign in with your Immich email and password, or in your browser through Authentik or however your server signs you in, then type your Immich PIN, and the photos and videos you locked there show, each time. Leaving them signs Erevos out of Immich. See [Collection](#collection)."),
      mark("**The gallery's originals: what became of them**: with **Delete the original from the gallery after importing** on, the Collection now says each time whether the originals were deleted or why they stay, and that Google Photos may still show its backed-up copy. See [Collection](#collection)."),
      mark("**LoRa radios on a USB-C cable**: a Meshtastic radio now also links to the phone with a USB-C cable, as the Heltec T114 and RAK4631 do: nothing is paired, nothing about the link goes over the air, and the phone powers the radio. See [Over a LoRa radio](#lora)."),
      mark("**The LoRa radio's settings in Erevos**: a new radio's region is set on the LoRa screen, the one the phone's language settings point to offered first, to check, so the Meshtastic app is no longer needed for it. Its hops, its power and whether it transmits are set there too, each said in plain words. See [Over a LoRa radio](#lora)."),
    ],
    underTheHood: [],
  },
  {
    version: '3.2.0-rc.8',
    forYou: [
      mark("**Release candidate 8**: Erevos Lite with what Erevos 3.0.0-rc.8 brought to its chats: a chat whose two phones held only keys the other had thrown away heals by itself, each phone giving the other its newest keys, a chat's Details say where that stands, and Export chat works in every chat, hidden ones and what was imported too. Both phones need this version."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0-rc.8',
    forYou: [
      mark("**A chat heals by itself even where both phones' keys for a new conversation were too old**: when a message stops opening, as after a restore, each phone now also gives the other its newest keys by itself, outside the conversation, so the new encrypted conversation starts even where the keys each held of the other had long been thrown away, as in a chat moved into hidden chats months ago. Both phones need this version. While it does, the chat's **Details** say where it stands. See [Backups](#backup)."),
      mark("**Export chat for every chat, with what was imported**: **Export chat** now also writes out what was imported into a chat from Telegram, WhatsApp or Viber, an imported chat has it on its own screen, and hidden chats can be exported too, after a question that says the file shows the chat exists. See [Imported chats](#import)."),
      mark("**A hidden chat on a restored phone heals without waiting**: a chat moved into hidden chats, on a phone whose backup was put back before 3.0.0-rc.7, now starts its new encrypted conversation by itself the first time you open its hidden chats after the update, instead of waiting for a message from the other phone, and sends again its messages of the last two weeks that still have one tick (✓). See [Backups](#backup)."),
    ],
    underTheHood: [],
  },
  {
    version: '3.2.0-rc.7',
    forYou: [
      mark("**Release candidate 7**: Erevos Lite with what Erevos 3.0.0-rc.7 brought to its chats: chats moved into hidden chats that start anew by themselves, a long chat's details that open at once, Ways that say in a word whether messages go and what to do first, a line on home that says whether the phone is ready to receive with Erevos closed, a card on Backups with the last confirmed backup and a restore test, three lists before a restore that say what comes back, and a small Why? with the guide's own answer."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0-rc.7',
    forYou: [
      mark("**A small Why? where you choose**: on **Tor**, under a chat's **Safety number**, on **Backups** and on **Permissions**, **Why?** opens the guide's own answer for that part, with a button to read the rest. See [Through Tor](#tor)."),
      mark("**A restore says first what comes back**: before **Replace everything**, three short lists say what comes back, what starts or connects again, and what does not come back, for every part of Erevos and what the backup holds. See [Backups](#backup)."),
      mark("**Backups say first whether you have one, and let you test a restore**: the card at the top of **Backups** says when the last confirmed automatic backup was made and where, what it holds, and why the last one failed, if it did. **Restore test** asks for the password as a restore would and opens the newest backup from each place, changing nothing. See [Backups](#backup)."),
      mark("**Home says whether the phone is ready to receive**: on Android, a line above the chats says whether calls and messages come even with Erevos closed; when something they need is missing, it says what, and **Fix** opens **Permissions**. See [Chat through a server](#relay)."),
      mark("**Ways say in a word whether messages go, and what to do first**: on top of **Ways**, and after the **Ways** line on home, **Sending**, **Connecting…**, **Waiting** or **No connection**; when something keeps them, **What to do first** says what, with a button to where it is done. The card of the phones nearby names your contacts near now. See [How Erevos picks the path](#paths)."),
      mark("**Ways say whom SMS is ready for**: the SMS card of **Ways** names the contacts it is ready for, and those with no number linked, which it cannot reach; when SMS is turned on but Erevos is not the SMS app, **What to do first** says so. See [SMS](#sms)."),
      mark("**Chats moved into hidden chats heal themselves too**: a chat moved from the space into its hidden chats now also starts a new encrypted conversation by itself, with the space's key, after a restore or when its messages stop opening, so its safety number stays the same, and the messages already in it stay. See [Backups](#backup)."),
      mark("**A long chat's details open at once**: **Details**, and **Media, links and files** in them, no longer hold a long chat for seconds as they open and close; their count shows as soon as it is known."),
    ],
    underTheHood: [],
  },
  {
    version: '3.2.0-rc.6',
    forYou: [
      mark("**Release candidate 6**: Erevos Lite with what Erevos 3.0.0-rc.6 brought to its chats: a backup to a server that gets past a locked file, backups and restores that show how far they are, in Android's notifications too, a banner that says when only texts go, a .vcf file's contacts kept only in Erevos as the import starts, and a first start whose main button looks right."),
      mark("**And from Erevos 3.0.0-rc.6**: chats that stopped opening heal themselves, a very long word no longer closes Erevos, hidden chats say when a text went through Nostr, and a backup says what it holds before a restore. See [Backups](#backup)."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0-rc.6',
    forYou: [
      mark("**Chats that stopped opening heal themselves**: when a contact's messages no longer open on this phone, as when one of you put back an older backup, Erevos now starts a new encrypted conversation with them by itself, quietly, at most once an hour, and the messages already in the chat stay. Then both phones send again, by themselves, their own messages of the last two weeks that still have one tick (✓), each shown once. A restore does the same. See [Backups](#backup)."),
      mark("**A very long word no longer closes Erevos**: on Android, opening a chat with a message that holds a very long run of text with no space, such as a very long link, closed Erevos every time that chat opened. It now opens, and the links in it work as before."),
      mark("**Hidden chats say when a text went through Nostr**: a text of a hidden chat that the server did not take and a Nostr server did now says **Went through Nostr** in its menu, as the space's chats already did; until now it said it went through the server."),
      mark("**Cards in the Collection**: a new **Cards** tab, between **TV** and **Files**, holds the cards you make and the passes. **New card** reads a barcode from a photo or takes its number, and can keep photos of both sides, for an identity card or a driving licence. A card opens with its barcode large and the screen bright, and favourites come first. See [Collection](#collection)."),
      mark("**A backup says what it holds before a restore**: once its password opens it, and before **Replace everything**, a backup now says when it was made, how large it is and how many of the phone's SMS and calls it holds, and that what was written after that is not in it. Nothing of the spaces inside it is said. See [Backups](#backup)."),
      mark("**The web app on an iPhone keeps clear of its top edge**: added to the home screen, Erevos now starts below the status bar and the notch, as on a phone, so the buttons at the top show and can be tapped."),
      mark("**The first start's main button looks right**: on Android its colour now reaches its right end, on every step."),
      mark("**The screen stays on while a video plays**: on Android a TV channel or a video of the Collection now keeps the screen on as it plays, instead of the screen dimming and then locking. See [Collection](#collection)."),
      mark("**The gallery's original goes at once**: with **Delete the original from the gallery after importing** just turned on in **Collection settings**, the very next photo or video you bring in from the gallery is now deleted there too, once you confirm in Android's window; until now only once the Collection had been opened again. See [Collection](#collection)."),
      mark("**A backup to a server gets past a locked file**: when the server keeps a file locked (423), as Nextcloud may for up to an hour after it cut off a slow upload, that piece now goes at once under another name and the backup goes on, instead of stopping some nine minutes later. Erevos now says in plain words what 423 and 408 mean. See [Backups](#backup)."),
      mark("**Backups show how far they are in the notifications**: on Android, while a backup is being made, by hand or automatically, a quiet notice shows how far it is, with a bar, so you can follow it with Erevos in the background; it goes when the backup ends. See [Backups](#backup)."),
      mark("**A backup takes the Collection in once its copy on the server is gone**: when the Collection's folder on its WebDAV server has been deleted there, a backup now takes its files in, instead of leaving them out as if the server were only out of reach. See [Collection](#collection)."),
      mark("**What the camera took with Erevos locked shows at once**: once the password is given, the Collection now shows it as soon as it comes in, instead of only after the Collection was opened again. See [Collection](#collection)."),
      mark("**A restore shows how far it is**: while a backup is being restored, a bar shows how far it is, and on Android a quiet notice in the notifications too, as when a backup is made. See [Backups](#backup)."),
      mark("**A photo is not lost when the camera closes right after it**: **Close**, or Back, right after a photo or a video now waits until it is kept, then closes the camera; until now the photo could be lost unseen, with Erevos locked too. See [Collection](#collection)."),
      mark("**A banner says when only texts go**: when the server cannot be reached for a while, a banner on home now says that only texts go, and by which ways, as photos, files and voice messages wait for it; when it answers again, another says that everything goes again. See [How Erevos picks the path](#paths)."),
      mark("**The camera's photos and videos can go to the gallery and to Immich too**: in **Collection settings**, a copy of each can now also go to the phone's gallery, and to your own Immich server, each only if you turn it on; there the copies are not encrypted, while the Collection keeps its own encrypted. An **Immich** tab in the Collection can show what is on the server. See [Collection](#collection)."),
      mark("**A .vcf file's contacts can stay only in Erevos**: **Import from a .vcf file** now keeps them **Only in Erevos** as it starts, encrypted in this space, where no other app sees them. Until now they always went into Android's contacts, where every app allowed to read contacts sees them, as **On this phone only** and an account still do, if you choose them. See [Contacts](#contacts)."),
      mark("**Boarding passes and tickets in the Collection**: a .pkpass file, as airlines and shops send them for Apple Wallet, now opens in **Cards** as a card with its barcode, ready to be scanned. **Update the pass** asks for its newest version, such as a new gate, only through Tor; should Tor not get there, **Straight** asks without it, and says first what the issuer then sees. See [Collection](#collection)."),
    ],
    underTheHood: [
      mark("Every change in **Collection settings** now holds as soon as you are back in the Collection. Until now, until it was opened again, a station or a channel could still play straight right after **Play through Tor** was turned on, a radio or TV list be fetched straight right after **Through Tor**, the channels' logos still come after **Show channel logos** was turned off, and a photo taken out still keep where and when it was taken after **Photos leave with their place and time** was turned off."),
      mark("A backup now keeps, encrypted with the rest, when it was made, which an older Erevos does not heed."),
    ],
  },
  {
    version: '3.2.0-rc.5',
    forYou: [
      mark("**Release candidate 5**: Erevos Lite with what Erevos 3.0.0-rc.5 brought to its chats: Back and Next at the first start, whose four steps now all come before the first space opens, with nothing used until **Done** but the permissions, which Android keeps from the moment you allow them; the space then opens already as visible as you chose and locked with your password if you typed one, without asking for it again. See [Getting started](#start)."),
      mark("**And from Erevos 3.0.0-rc.5**: a photo of a chat that a backup or a move did not bring says it is not on this phone, instead of **Opening the photo…** for ever, and phones nearby link sooner over Bluetooth, also when only one of the two sees the other."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0-rc.5',
    forYou: [
      mark("**Back and Next at the first start**: all its steps now come before the first space opens, and the back arrow, or Android's back key, goes back a step with everything as you left it. Until **Done**, nothing is used but the permissions, which Android keeps from the moment you allow them; then the space opens already as visible as you chose, locked with your password if you typed one, without asking for it again. Should Erevos close in between, it starts again at the step you left. See [Getting started](#start)."),
      mark("**A photo not on this phone says so**: a photo of a chat that a backup or a move did not bring, only its place in the chat, now shows **Photo · not on this phone**, and opened says so too, instead of **Opening the photo…** for ever."),
      mark("**The Collection says at once what its server lacks**: a file not on this phone, fetched from the Collection's server as it opens, stops at the first piece the server does not have and says so, instead of staying at 0% for minutes. See [Collection](#collection)."),
      mark("**Backups ask the Collection's server first**: before a backup leaves out the Collection's files because its WebDAV server has them, Erevos now asks the server, and takes them in should it lack any. A move to another edition brings them, also when the Collection is kept out of backups, unless the server, asked right then, has them all whole. A copy to the server says how many files are whole neither on this phone nor on the server. See [Collection](#collection)."),
      mark("**Phones nearby link sooner over Bluetooth**, also when only one of the two sees the other: within a minute or two, instead of up to 12 minutes. See [Chat with a nearby phone](#nearby)."),
    ],
    underTheHood: [
      mark("Until **Done**, the first start's choices are kept only on this device and the password only in memory; the first space is made then, already as visible as chosen, so it reaches no server before, and with INVISIBLE only through Tor."),
      mark("A copy to the Collection's server now deletes there only the files deleted here, never pieces it does not know: another phone whose Collection, restored from a backup of this one, copies to the same folder could until now delete there the files only the server kept for this phone."),
      mark("Over Bluetooth, the phone with the lower random number dials: one that sees a phone that should dial it, while no phone connects for 40 seconds, now takes a new number at once instead of 9 to 12 minutes later, so that one of the two dials."),
    ],
  },
  {
    version: '3.2.0-rc.4',
    forYou: [
      mark("**Release candidate 4**: Erevos Lite with what Erevos 3.0.0-rc.4 brought to its chats: a new first start in four short steps that takes a place on LPHL's server by itself, a choice of how visible you are, with calls straight from phone to phone, the fingerprint or face at once, and backups that say why a folder did not take them."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0-rc.4',
    forYou: [
      mark("**How visible are you?** Three choices at the top of **Settings**, for who sees your phone's internet address, each space its own. **SPEED**: the servers and your contacts see it; Erevos no longer asks first, and calls with a contact go straight from phone to phone where they can, through the call server where they cannot, and work even with no server between you two. **ANONYMOUS**: only the server sees it, never your contacts; Erevos asks first, as before, and calls go through a server. **INVISIBLE**: no one sees it; everything goes through Tor, and there are no voice or video calls. A space is on SPEED until you choose another, unless Tor is on in it. See [How visible are you?](#direct)."),
      mark("**New chat says what works with no server**: messages, photos, files and voice messages, and calls too with **SPEED**."),
      mark("**Who came in with your invite**: when a contact takes the invite your phone sent them by itself, their chat says so, on this phone only, with **Take back** under that line."),
      mark("**Server, in plain words**: Erevos now says server, on every screen, in every notice and in the guide, for what keeps your messages, encrypted, until the other phone takes them. Nothing changes in how it works."),
      mark("**Fingerprint or face, at once**: Android asks for the finger or face without a moment's wait, as its key is now kept in the phone's secure area, not in its separate security chip. Where it is on already, turn it off and on once under **Settings** → **Privacy and security** → **Lock and second password**. See [Password lock](#lock)."),
      mark("**Nostr on a computer, in the web app and on Sailfish OS**: texts there now go through the public Nostr servers too when your servers do not take them, as on Android, and with no server at all. There is no Tor there, so they go straight: the Nostr servers see that device's internet address. See [Through Nostr](#nostr)."),
      mark("**Backups into a cloud app's folder**: when Android does not let a backup into a folder, Erevos now says why, in plain words, and what to do. In a cloud app's folder, such as DAVx5's, the check after a backup waits for that app to send it to its server, and **Check again** under it looks once more. See [Backups](#backup)."),
      mark("**A new first start**: five short steps, in each edition's own colours: your name if you like, what you will use, how visible you are, every permission in five groups with **Allow all**, a password with tips for a stronger one, and where automatic backups go. Then **They are beside me** or **They are far away** adds your first person. See [Getting started](#start)."),
      mark("**LPHL's server, by itself**: a new phone needs no invite and no account: at the first start Erevos takes a place for your messages on LPHL's free server by itself, with nothing to type. Such a place is for your own chats, with limits for each day. Should the server let it go, after 100 days without your phone, or 30 days when it never came back after its first day, Erevos asks for it again by itself, and your chats stay as they were. See [Chat through a server](#relay)."),
      mark("**Automatic backups only to a server**: they can now go to a WebDAV server with no folder on this device; a folder there is optional, for one more copy close at hand. See [Backups](#backup)."),
      mark("**Automatic backups to Google Drive**: on Android they can now go to your Google Drive too, encrypted, into a folder named Erevos, or only there. Erevos first says what Google then knows: your account, when a backup comes and how big it is. Sign in with Google under **Backups** or at the first start; **Restore from Google Drive** brings one back. See [Backups](#backup)."),
    ],
    underTheHood: [
      mark("A call with no server between the two phones is set up through Nostr, end-to-end encrypted like a message, and the public helper servers are asked only when LPHL's does not answer."),
    ],
  },
  {
    version: '3.2.0-rc.3',
    forYou: [
      mark("**Release candidate 3**: Erevos Lite with what Erevos 3.0.0-rc.3 brought to its chats: it starts by itself after the phone turns on, shows nothing of a space before its password, sends backups to your own server by hand too, and can begin with a server of your own."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0-rc.3',
    forYou: [
      mark("**Erevos starts by itself after the phone turns on**: where it receives in the background, it now does so unless you choose **Wait until I open it**, under **Settings** → **Notifications** → **In the background**; until now, only once you turned it on there. Before you open a space it reads no message and rings for no call: the spaces set to **Also while another space is open** say only that something came. See [Chat through a server](#relay)."),
      mark("**Nothing of a space shows before its password**: on Android, the phone covers Erevos's screens as it goes to the background, and back after the 30 seconds they show only after the password. **Lock now** covers them at once, and **Fingerprint or face** is there as soon as the password screen shows. See [Password lock](#lock)."),
      mark("**Camera before the password**: on Android, with Erevos locked, the camera's icon opens the camera at once. What it takes is encrypted as it is taken and shows only after the password, in the Collection; to have the camera wait for the password, turn off **Open the camera without the password** in the Collection's settings. See [Collection](#collection)."),
      mark("**Backups to your own server, by hand too**: **Make a backup** offers **To a server (WebDAV)** beside **Into a folder**, also with automatic backups off; once a server is set, its button sends a backup there at once. See [Backups](#backup)."),
      mark("**Clear numbers for a backup**: once one is made, Erevos says how big it is in all, with the files beside it, when it began and when it ended, and what is not in it. See [Backups](#backup)."),
      mark("**The Collection's server, checked and brought back**: in the Collection's settings, **Check** looks whether every piece of its files is on its WebDAV server, whole, and opens 4 picked at random; **Bring back the files not on this phone** fetches at once every file this phone lacks. See [Collection](#collection)."),
      mark("**New chat, as it was meant to look**: **Near me**, **Far away** and **I have their code** are three large buttons, with **My link**, **Blocked contacts** and **For advanced users** small under them; the QR code for someone beside you shows small, and large at a tap, and an invite's link shows short on the page, though what is sent is always the whole link. See [Chat through a server](#relay)."),
      mark("**SMS conversations like Erevos's own chats**: **+** opens under the field as in them, with **Send later** among the rest, and in a short conversation the field stays at the bottom. See [SMS](#sms)."),
      mark("**Nostr, Matrix and XMPP chats like Erevos's own**: **+** opens under the field as in them, with **Disappearing message** and **Send later**, and in a short chat the field stays at the bottom."),
      mark("**Your own server from the first start**: on a phone with no server yet, **I have no invite**, at the first start and on **New chat**, opens one screen that says where your messages wait and offers every way to begin: an account at a server such as LPHL, **I have a server of my own**, with its address and the code you were given, or **Start without a server**. See [Erevos on your own servers](#own-servers)."),
      mark("**Speech and translation models from a server of yours**: where Erevos asks to download them, **Download from another server…** takes a web folder of yours that holds the same files; Erevos checks every file and refuses one that was changed. See [Erevos on your own servers](#own-servers)."),
    ],
    underTheHood: [
      mark("The home screen no longer says, for a few seconds after the password on a phone with many chats, that there is no server yet: the line waits until it knows."),
      mark("On Android and in the desktop app, a backup made by hand is now read back from its folder, as the automatic ones are, and a backup sent to a server is checked there: it and every part it names are there, each of the size it was sent with."),
      mark("After each copy of the Collection to its WebDAV server, Erevos lists the folder again: a piece that is not there whole goes again with the next copy."),
      mark("On Android, the lock's 30 seconds are counted on a clock that changing the phone's date and time does not move."),
      mark("What the camera takes with Erevos locked is encrypted for the Collection of the space opened last, with a key of its own: the locked camera keeps no key that opens anything."),
      mark("A contact link made for a website is read when pasted or scanned whatever web server its page is on; until now, only from LPHL's."),
      mark("An invite by SMS is read the same way, whatever web server its page is on."),
      mark("LPHL's addresses are now in one place in the code: a community that builds Erevos for itself can name its own web server and first server for messages instead."),
    ],
  },
  {
    version: '3.2.0-rc.2',
    forYou: [
      mark("**Release candidate 2**: Erevos Lite with what Erevos 3.0.0-rc.2 brought to its chats: New chat that asks where the other person is, and the fixes with it."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0-rc.2',
    forYou: [
      mark("**New chat asks where the other person is**: **Near me** makes two phones side by side each other's contacts with nothing typed, once both show the same six pictures; **Far away** sends an invite with any app; **I have their code** takes 8 digits, a link or a QR code. See [Chat through a server](#relay)."),
      mark("**QR codes and invites with SMS invites off**: a contact QR code or an invite link you take yourself now works also with the invites by SMS turned off under **Find Erevos on a number**; until now nothing happened then."),
      mark("**Camera at a tap**: on Android, **Appearance** → **Launcher icons** → **Camera** gives the Collection's camera an icon of its own among the phone's apps, and holding Erevos's icon down offers **Camera** too. See [Collection](#collection)."),
      mark("**Speed dial with Erevos locked**: if you turn it on under **Phone** → **Settings**, holding 2 to 9 on the Phone opened without the password calls your speed dial numbers with Erevos locked too. See [Phone](#phone)."),
      mark("**Chat options in SMS conversations**: a sliders button beside where you write opens **Chat options**, one tidy list in place of the rows of buttons: notifications, the chat's look, search, media and more."),
      mark("**Chat options in Nostr, Matrix and XMPP chats**: the same sliders button beside where you write, with the contact's own options on Nostr; Nostr's **+** now holds what goes with a message."),
      mark("**The warning without Tor comes once**: that your internet address can be seen is now said once for a whole network, not in every chat; after that a quiet line above where you write says it, with **Through Tor for this chat**."),
      mark("**Start when the phone turns on**: after the phone restarts, Erevos now waits with a notice in the status bar and no longer stops without a word; a tap on the notice opens it for the password."),
      mark("**Backup progress stays in sight**: **Make a backup** shows how far it is again when you leave the screen, or Erevos, and come back, and then how it ended."),
    ],
    underTheHood: [
      mark("Unlocking with a fingerprint or face no longer turns itself off by mistake, when Erevos checked its key while the phone itself was locked or Android answered late."),
      mark("**Near me** shows six pictures made from a key the two phones agree on then: a phone in between would show each of you different ones, and each phone gives its contact link only once its owner says the pictures are the same."),
    ],
  },
  {
    version: '3.2.0-rc.1',
    forYou: [
      mark("**Release candidate**: Erevos Lite as it is meant to come out, with what Erevos 3.0.0-rc.1 brought to its chats and calls."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0-rc.1',
    forYou: [
      mark("**Search and Ways stay in sight**: on home, the search and the **Ways** line stay under the top bar while the list scrolls."),
      mark("**Calls on a locked phone**: a call that rings with the phone locked or its screen off now turns the screen on by itself. See [Phone](#phone)."),
    ],
    underTheHood: [
      mark("From a code review made with the help of AI: a restore that cannot finish leaves the phone as it was, and the server keeps its lent places, held messages and deletions right, also after a power cut."),
    ],
  },
  {
    version: '3.2.0-beta.2',
    forYou: [
      mark("**Erevos Lite**: Erevos's own chats, groups and calls, end-to-end encrypted, in an app of its own that asks for fewer permissions. It moves to Erevos or Erevos+, and they to it, under **Updates**. See [Updates](#updates)."),
    ],
    underTheHood: [],
  },
  {
    version: '3.0.0-beta.2',
    forYou: [
      mark("**Short passwords**: a new password, or PIN of hidden chats, that is short is taken only after **Use it anyway**. See [Password lock](#lock)."),
    ],
    underTheHood: [
      mark("Tries of a password or PIN count one at a time, also across a browser's tabs; a restore that cannot finish puts back what the phone had; a release's SHA256SUMS is signed."),
    ],
  },
  {
    version: '3.0.0-beta.1',
    forYou: [
      mark("**Erevos, Erevos+ or Erevos Lite**: each is now an app of its own. Choose another under **Updates**, and this Erevos hands it everything here on the phone, encrypted: open the new one within a day and it brings your chats. See [Updates](#updates)."),
      mark("**Make a backup** shows what it does and how far it is in its card, with a bar, and a notice says when the backup is done. See [Backups](#backup)."),
      mark("**MMS abroad**: while roaming, an MMS waits for a tap, **Fetch (may cost)**, unless you choose otherwise under **Settings** → **Phone and SMS** → **SMS** → **MMS**. See [SMS](#sms)."),
      mark("**Quick texts**: hold the **+** in an SMS conversation down for short words you write often, and keep your own. See [SMS](#sms)."),
      mark("**Reactions from iPhones**: a like or another reaction an iPhone or Google Messages sends by SMS, Liked “…”, shows as 👍 on your message instead of a message of its own. See [SMS](#sms)."),
      mark("**Videos by MMS**: **+** → **Record a video** in an SMS conversation records one in MMS quality with the phone's camera app, and a video that comes plays with a tap. See [SMS](#sms)."),
      mark("**Answer an SMS from its notice**: **What an SMS says, on its notice**, under the SMS settings, off at first, shows who wrote and what on the notice while the space is open, with **Reply** and **Mark as read**. Locked, it says \"New message\" again. See [SMS](#sms)."),
      mark("**What an SMS costs**: as you write a longer SMS, a line over the field says how many SMS it goes as, 70 letters each with Greek small letters, accents or an emoji, 160 without. **Without accents (cheaper)**, under the SMS settings, sends it without accents and Greek in capitals, as the old phones wrote it. See [SMS](#sms)."),
      mark("**Who an unknown number is, without asking anyone**: the call screen of a number that is none of your contacts says its country, place and whether it is a mobile, from the number alone, and warns of spam from a list you download whole under **Phone** → **Settings** → **Spam list**, or numbers you reported in **Recents**. See [Phone](#phone)."),
      mark("**Video calls through your phone company**: where your SIM and network carry them (ViLTE), a video call that comes shows **Answer with video** and **Audio only**, a call can turn video on with **Video**, and **⋯** beside a typed number offers **Video call**. See [Phone](#phone)."),
      mark("**Who is in a conference call**: once calls are merged, the call screen lists each person, with **Separate** to talk with one alone and **End** to drop one, where your phone company allows it. See [Phone](#phone)."),
      mark("**Speed dial**: hold a key from 2 to 9 on the Phone's empty keypad to call the number you put on it; an empty key offers to choose one, and **Phone** → **Settings** → **Speed dial** shows them all. Kept encrypted in the space. See [Phone](#phone)."),
      mark("**Call settings in one place**: under **Phone** → **Settings**, **Call settings** opens Android's screens for call forwarding, call waiting, showing your number and the voicemail number, for each SIM, and asks your phone company with the usual codes where a phone has no such screen. See [Phone](#phone)."),
      mark("**Voicemail at a hold**: on the Phone's keypad, hold **1** to call your voicemail. Where your phone company sends voicemails as recordings, **Voicemail** beside **Recents** lists them, to play, call back or delete. See [Phone](#phone)."),
      mark("**Emergency calls without delay**: an emergency number is called at once, never asking which SIM, and with Erevos locked, **Emergency call** on the password screen opens Android's emergency keypad. See [Phone](#phone)."),
      mark("**Gallery originals, deleted as chosen**: with **Delete the original from the gallery after importing** on, a photo picked from the phone's storage is now deleted from the gallery too, and when Android does not say which photo of the gallery it is, Erevos says so instead of keeping quiet. See [Collection](#collection)."),
      mark("**Photos and videos, as in a gallery**: in the Collection, **Camera** is Erevos's own, so no other app sees what it takes, **From the gallery** brings in many photos and videos at once, HEIC and AVIF photos show among the photos, **Edit** turns and cuts a photo into a new one, and **Information** says whether a photo or video says where it was taken. A photo that leaves Erevos goes without where and when it was taken, unless you choose otherwise. See [Collection](#collection)."),
      mark("**Night photos and HDR**: Erevos's own camera now uses the night, HDR and portrait modes of the phone's maker where the phone has them, as on a Pixel, made on the phone itself. A tap focuses there, **Darker** and **Brighter** set the light, the zoom buttons go to the wide lens, 2× and 5×, and videos can be HDR. A photo is never written anywhere, not even for a moment. See [Collection](#collection)."),
      mark("**The services stay in sight**: on home, the services button stays under the top bar while the list scrolls, so another part is a tap away; the search and **Ways** scroll with the list. **Names** shows only on the **SMS** part, where it belongs."),
      mark("**New SMS on the SMS part**: on the **SMS** part of the chat list, the button at the bottom is **New SMS** and opens only a new SMS, also with Erevos's own chats on. See [SMS](#sms)."),
    ],
    underTheHood: [],
  },
];

/**
 * The list as the version that runs (`running`) shows it: NEXT under `running`'s number when it
 * comes after the last release, else (a build of main for testing) with no number, then every
 * release.
 */
export function whatsNewFor(running: string, edition: Edition = EDITION, drive = CAN_DRIVE): (Changes & { version: string | null })[] {
  return whatsNewOf(VERSIONS, NEXT, running, edition, drive);
}

// A line about Google Drive, which shows only where Erevos can use it (`drive`).
const DRIVE_LINE = /\bGoogle Drive\b/;

/** whatsNewFor, of any list of releases and what is not out yet: for the checks. */
export function whatsNewOf(versions: WhatsNew[], next: Changes, running: string, edition: Edition, drive = CAN_DRIVE): (Changes & { version: string | null })[] {
  if (!drive) {
    const shown = (text: string) => !DRIVE_LINE.test(text);
    const without = (changes: Changes): Changes => ({ forYou: changes.forYou.filter(shown), underTheHood: changes.underTheHood.filter(shown) });
    return whatsNewOf(
      versions.map((v) => ({ ...v, ...without(v) })),
      without(next),
      running,
      edition,
      true,
    );
  }
  // A release of Erevos Lite (x.2.y) is told only in Erevos Lite: what it brought of Erevos's own is
  // told in Erevos's releases already.
  const lite = (v: { version: string | null }) => v.version !== null && LITE_RELEASE.test(v.version);
  const own = edition === 'lite' ? versions : versions.filter((v) => !lite(v));
  // The last release of this edition: Erevos Lite's own, before which what runs is its first.
  const released = (edition === 'lite' ? own.find(lite) : own[0])?.version ?? '0';
  const pending = next.forYou.length + next.underTheHood.length > 0;
  const coming = pending && !own.some((v) => v.version === running) ? [{ version: laterThan(running, released) ? running : null, ...next }] : [];
  const all = [...coming, ...own];
  if (edition === 'plus') return asPlus(all);
  const kept = edition === 'lite' ? (text: string) => inLite(text) && inErevosLite(text) : inLite;
  const shown = all.map(({ forYou, underTheHood, ...rest }) => ({ ...rest, forYou: forYou.filter(kept), underTheHood: underTheHood.filter(kept) }));
  return edition === 'lite' ? asLite(shown, running).filter((v) => v.forYou.length + v.underTheHood.length > 0) : shown;
}

// Erevos Lite tells its releases (x.2.y, their betas and rcs) as its own: what a release of another
// edition brought shows under the Lite release that came after it, or, with none yet, under the
// Lite version that runs (its first release, 3.2.0-beta.2, brings all Erevos had until then). A
// build of main for testing, with no Lite number, keeps them as they are. So each release of Erevos
// Lite has its entry in VERSIONS, as CHANGELOG.md's "## 3.2.x" (release-lite.yml checks it): what
// came before it then stays under it, not under the next one.
const LITE_RELEASE = /^(?!7\.)\d+\.2\.\d+(?:-(?:alpha|beta|rc)\.\d+)?$/;

export function asLite<T extends Changes & { version: string | null }>(list: T[], running: string): (Changes & { version: string | null })[] {
  const out: (Changes & { version: string | null })[] = [];
  let carried: T[] = [];
  const merged = (entry: Changes & { version: string | null }, from: T[]) => ({
    ...entry,
    forYou: [...entry.forYou, ...from.flatMap((x) => x.forYou)],
    underTheHood: [...entry.underTheHood, ...from.flatMap((x) => x.underTheHood)],
  });
  // Oldest first, so what another edition's release brought goes up to the next Lite one.
  for (const entry of [...list].reverse()) {
    if (entry.version !== null && !LITE_RELEASE.test(entry.version)) {
      carried = [entry, ...carried];
      continue;
    }
    out.unshift(merged(entry, carried));
    carried = [];
  }
  if (carried.length === 0) return out;
  if (LITE_RELEASE.test(running) && !list.some((v) => v.version === running)) return [merged({ version: running, forYou: [], underTheHood: [] }, carried), ...out];
  return [...carried, ...out];
}

// Erevos+ tells its releases as its own: a release of the plain Erevos alone (7.0.y after 7.0.0,
// docs/editions.md; since then x.0.y, and Erevos⁻'s x.2.y, their betas and rcs too) is not listed in it, and what it brought
// shows under the Erevos+ release that came after it, but what only the plain Erevos is about
// (ONLY_LITE). With no Erevos+ release after it yet, it stays as it is.
const PLAIN_RELEASE = /^(?:7\.0\.[1-9]\d*|(?!7\.)\d+\.[02]\.\d+)(?:-(?:alpha|beta|rc)\.\d+)?$/;
const ONLY_LITE = /only (?:of )?what Erevos has\b/;
// The last release before there were two editions: older ones are the history of both.
const FIRST_TWO = '7.0.0';

export function asPlus<T extends Changes & { version: string | null }>(list: T[]): T[] {
  const out: T[] = [];
  let carried: Changes = { forYou: [], underTheHood: [] };
  // Oldest first, so what a plain release brought goes up to the next Erevos+ one.
  const plain = (version: string) => PLAIN_RELEASE.test(version) && laterThan(version, FIRST_TWO);
  const ownAt = (entry: T) => entry.version !== null && !plain(entry.version);
  for (const entry of [...list].reverse()) {
    if (!ownAt(entry) && entry.version !== null && list.slice(0, list.indexOf(entry)).some(ownAt)) {
      carried = { forYou: [...entry.forYou.filter((x) => !ONLY_LITE.test(x)), ...carried.forYou], underTheHood: [...entry.underTheHood.filter((x) => !ONLY_LITE.test(x)), ...carried.underTheHood] };
      continue;
    }
    out.unshift(carried.forYou.length + carried.underTheHood.length ? { ...entry, forYou: [...entry.forYou, ...carried.forYou], underTheHood: [...entry.underTheHood, ...carried.underTheHood] } : entry);
    carried = { forYou: [], underTheHood: [] };
  }
  return out;
}

// What the plain Erevos (lib/edition.ts) shows: not what is of networks only Erevos+ has, but the
// word that they are there.
const PLUS_ONLY = /\bMatrix\b|\bXMPP\b|other Nostr apps|Nostr chats|Nostr accounts?\b|\bElement Call\b|\bPublic\b/;
const IN_PLUS = '**Matrix, XMPP and Nostr chats are in Erevos+**';
export const inLite = (text: string): boolean => text.startsWith(IN_PLUS) || !PLUS_ONLY.test(text);

// What Erevos Lite shows besides: not what is of the Phone, the SMS, the Collection or its camera,
// which it has not, or of Sailfish OS alone, where it is not made,
// or of the phone's chats on a computer, which need an edition with a web app.
// Case counts: the Phone and the Collection are written with a capital, the phone you hold is not.
const EREVOS_ONLY = /\(#(?:phone|sms|collection|modules)\)|\bSMS\b|\bMMS\b|\bPhone\b|\bCollection\b|\b[Vv]oicemails?\b|\b[Ss]peed dial\b|\*\*(?:Touch phones on|On) Sailfish OS\*\*|\*\*Your phone's chats on a computer for a while\*\*/;
export const inErevosLite = (text: string): boolean => !EREVOS_ONLY.test(text);
