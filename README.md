<!--
SPDX-FileCopyrightText: 2026 azzinder
SPDX-License-Identifier: AGPL-3.0-or-later
Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.
-->

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/erevos-lockup-dark.svg">
    <img src="brand/erevos-lockup-light.svg" alt="Erevos" width="420">
  </picture>
</p>

<h3 align="center">Your private life on your phone, encrypted, in one app.</h3>

<p align="center">
  A private digital safe and a private way to talk, in one.<br>
  Chats and calls with no phone number, no email and no account, with or without internet,<br>
  an encrypted Collection for your photos, videos, music, files and cards,<br>
  and outings with LoRa radios and offline maps. Part of Project Erevos by LPHL.
</p>

<p align="center">
  <a href="https://github.com/azzinder/erevos-releases/releases/latest"><b>Download</b></a> ·
  <a href="https://lphl.nekten.eu/erevos">Website</a> ·
  <a href="https://erevos-web.lphl.nekten.eu">Web app</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="docs/overview.md">Full overview</a>
</p>

<p align="center">
  <img src="docs/screenshots/light-and-dark.png" alt="One chat, half light and half dark" width="250"><br>
  <sub>One chat, light and dark, with an appointment both said yes to</sub>
</p>

<table align="center">
  <tr>
    <td><img src="docs/screenshots/qr.png" alt="Add by QR" width="170"></td>
    <td><img src="docs/screenshots/chat-poll.png" alt="Polls" width="170"></td>
    <td><img src="docs/screenshots/phone.png" alt="Phone" width="170"></td>
  </tr>
  <tr align="center">
    <td>Add by QR</td><td>Polls</td><td>Phone</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/contacts.png" alt="Contacts" width="170"></td>
    <td><img src="docs/screenshots/panic.png" alt="Panic button" width="170"></td>
    <td><img src="docs/screenshots/public-groups.png" alt="Public groups" width="170"></td>
  </tr>
  <tr align="center">
    <td>Contacts</td><td>Panic button</td><td>Public groups</td>
  </tr>
</table>
<p align="center"><sub>Screens of the app in English. The QR code is an example and leads to this page.</sub></p>

> [!WARNING]
> **Early work, not audited.** No one outside the project has reviewed the code or the cryptography yet. Use it,
> test it and tell us what breaks, but do not rely on it to protect anyone's safety.

## Talk. Keep. Control.

| | |
|---|---|
| **Talk** | Messages, voice and video calls and groups, end-to-end encrypted and post-quantum (PQXDH with ML-KEM-768, ML-DSA signatures, the double ratchet; calls and MLS groups of up to 30 members too), with no phone number, email or user name. You add people with a QR code, a link, a code, or by touching two phones together (NFC), and a green shield shows who you verified in person. «Typing…» in chats and groups, polls, sketches, a nudge, voice messages you can read as words, reminders from any message or calendar file, any chat exported as a text file, voice messages heard once, and messages on paper as QR codes, encrypted, carried by hand. In a call you can show your screen, and the other side can point at a spot on it with an arrow; with the separate app Erevos Help, someone you verified in person can tap for you too. Long chats open at once, and a chat says when your messages wait at the server. |
| **Choose how you are seen** | **SPEED**, where messages, typing, calls, photos and files go straight from phone to phone where they can; **ANONYMOUS**, where only your server, and its backup, see your address; or **INVISIBLE**, everything through Tor. Or a **VPN for Erevos alone**: WireGuard from your provider's .conf or QR code, or a SOCKS5, HTTPS or Shadowsocks proxy, also from a QR code, with «Never without the VPN» and a backup proxy, that agrees a post-quantum key with Mullvad by itself, leaves the phone's own VPN free and hides your address from the servers (your VPN provider still sees it); on a phone, calls and Tor go through it too. Hidden chats, a second password for a hidden space, a PIN for each chat, a pattern on the lock screen, screenshots blocked when you want, and a panic button that can delete chosen chats on the other phones too. **SOS** to the contacts you chose in one tap, with where you are, and a **person-in-danger switch** whose words go by themselves if you do not open Erevos. |
| **With or without internet** | Through a server that reads nothing, with a backup server by itself while yours is down, through Nostr, or with no internet at all: Bluetooth, Wi-Fi, other Erevos phones that carry the message, encrypted SMS, LoRa radios (Meshtastic, by Bluetooth or a USB-C cable), and a road inside DNS, through Erevos's own Soar server, that opens when nothing else gets out, once you have said it may. Notifications while Erevos is closed come through a UnifiedPush app of your choice, and on Android a small watcher says how many Erevos messages came after Android closes the app. |
| **Outdoors** | Outings: live location, a map of the members, SOS to everyone, «I'm fine» on a timer and a base phone that bridges LoRa and the internet. Offline maps with street names, paths, peaks and contour lines, cut by our server when you ask: a continent, a country, a region or around a town. They are kept encrypted on the phone, and passed from phone to phone on an outing. |
| **Keep** | The Collection: photos, videos, music and files up to 16 GB, each encrypted with its own key, with players, radio and TV, played on a TV of the same Wi-Fi with no Google. Erevos's own camera, with Night, Macro, a histogram, Ultra HDR, RAW and Pro, puts what it takes straight into it, never into the phone's gallery, and other camera apps' photos can come in too, encrypted. **Notes** in Chat with myself, as cards in colours or as a chat: lists to tick, a Trash of 30 days, a PIN of their own, earlier versions, drawings and handwriting, a year of them on one page, to and from Joplin and Markdown, or out as a web page. **Cards** keep loyalty cards with their barcodes, both sides of an ID card, boarding passes and tickets (.pkpass). Your own Immich server inside the Collection, with its albums, folders and locked photos. Contacts only Erevos sees. |
| **Control** | One encrypted backup of everything, to a folder or your own server over WebDAV (Nextcloud) or SSH (SFTP), checked after each one, with a restore test and a word when two weeks pass with none. LPHL's server with nothing to type, a server of your own (the program comes with Erevos), or none at all; the connection to LPHL's servers is post-quantum. **My devices** shows this phone and each linked device on its own card, with what goes to it. **On a computer for a while** shows a few of an Android phone's chats in the browser of a computer that is not yours, with nothing linked. Voice in words, speak to write and translation, all on the phone. |
| **Your look** | Home as a list or as a map of people, each chat in bubbles or as a thread, ready-made looks, glass with every style, the colour of your messages and of theirs, a bottom bar you shape, and **Easy-read view** with large letters and strong colours. |
| **Everywhere** | Android, iPhone and any browser (the web app, over HTTPS with a post-quantum key exchange in today's browsers), Linux, Windows, macOS and Sailfish OS, and a portable app on a USB stick for Windows and Linux together, locked with your own passphrase. |
| **Your whole phone** | On Android Erevos can be your phone, SMS and contacts app too. Plain calls and SMS are marked not encrypted. |
| **No ads, no trackers** | Free software, built on others' open-source work that is credited in the app. Nobody pays, nothing is collected. |

## Who it is for

For anyone who wants to talk with the people close to them without handing over a phone number: friends and
families, groups and communities that would rather run their own server, people whose internet is down
or blocked and who need a way to reach each other nearby, and people who go where there is no signal at all:
walkers, climbers and boats, with LoRa radios and maps that need no internet.

Only want messages and calls? That is [Erevos Lite](#three-apps-one-core). Want your Telegram, Messenger, Signal,
Session, Matrix and XMPP chats in the same app? That is [Erevos+](#three-apps-one-core).

## Get it

| Where | How |
|---|---|
| **Android** | The APK from the [newest release](https://github.com/azzinder/erevos-releases/releases/latest). It updates itself once you allow it, and only to builds signed with the same key. |
| **iPhone and any browser** | The [web app](https://erevos-web.lphl.nekten.eu), added to the home screen. Each release is signed, and the app refuses to run anything unsigned. |
| **Linux, Windows and macOS** | The desktop app, from the [newest release](https://github.com/azzinder/erevos-releases/releases/latest). |
| **On a USB stick** | `erevos-portable-x64.zip` from the releases page: unzip it onto a stick, and the same Erevos opens on Windows and on Linux, with your passphrase, and your chats and keys only on the stick, nothing of them on the computer. |
| **Sailfish OS** | An RPM, from the releases page. |
| **Erevos Help**, Android 8 or later | Only for a phone whose owner wants someone they trust to tap on it in a call: `erevos-help-android.apk`, a second, small app, from the same [newest release](https://github.com/azzinder/erevos-releases/releases/latest). Install it when nobody is on the phone with you. No bank and no service asks for it. |

Every Android release is signed with the same key. The SHA-256 of its certificate (`CN=Erevos, O=LPHL, C=GR`):

```
49:F0:D9:BE:60:09:2F:02:CF:27:C5:24:67:52:55:01:93:A6:7B:81:21:29:BF:53:41:79:53:B7:C8:79:8E:69
```

Compare it with `apksigner verify --print-certs erevos-android.apk`. Each release lists the SHA-256 of its files in
`SHA256SUMS`. The web app of a release can be rebuilt from this source and compared file by file:
[docs/reproducible-builds.md](docs/reproducible-builds.md).

### Only from these places

Get Erevos only from the [releases page](https://github.com/azzinder/erevos-releases/releases), the
[web app](https://erevos-web.lphl.nekten.eu), the [website](https://lphl.nekten.eu/erevos) or the app's own
**Updates**. A copy from anywhere else is not ours.

## Three apps, one core

One codebase gives three apps, each signed with the same key and each with its own data, so they can sit side by side.
The second number of the version says which one it is.

| App | Package | What it has | Where |
|---|---|---|---|
| **Erevos Lite** (3.2.x) | `app.erevos.lite` | Erevos's own chats and calls only, with the fewest permissions | Android, from [erevos-lite-releases](https://github.com/azzinder/erevos-lite-releases/releases/latest) |
| **Erevos** (3.0.x) | `app.erevos` | All of the above, plus Phone, SMS, the Collection and its camera | Android, Linux, Windows, macOS, Sailfish OS, web |
| **Erevos+** (3.1.x) | `app.erevos.plus` | All of Erevos, plus Telegram, Messenger, Signal, Session, Matrix, XMPP and Nostr | Android, Linux, Windows, macOS, web; source at [ErevosPlus](https://github.com/azzinder/ErevosPlus) |

Moving from one to another is done in **Settings → General → Updates**, and a backup for the move takes everything along
([docs/editions.md](docs/editions.md)).

## What each edition has

The three apps share one core. Lite has only the chats and calls; Erevos adds the Phone, SMS, the Collection and its camera; Erevos+ adds the other networks. Open a group to see it line by line.

Of 234 features: Erevos Lite 179, Erevos 217, Erevos+ 234.

<details><summary><b>Getting started and contacts</b></summary>

| Feature | Lite | Erevos | Erevos+ |
|---|:-:|:-:|:-:|
| No phone number, email or account | ✓ | ✓ | ✓ |
| A first start with Back and Next <sub>Nothing is used before the end</sub> | ✓ | ✓ | ✓ |
| LPHL's server by itself, with nothing to type <sub>Open places</sub> | ✓ | ✓ | ✓ |
| Add people with a QR code, a link or an 8-digit code <sub>Or two phones side by side</sub> | ✓ | ✓ | ✓ |
| Add a contact in one place: beside you, far away or with their code <sub>In place of New chat</sub> | ✓ | ✓ | ✓ |
| A contact's new device shows, before your next message | ✓ | ✓ | ✓ |
| Invite with one QR code or link <sub>A place on the server and a contact at once</sub> | ✓ | ✓ | ✓ |
| The first messages of an invite open with keys made for that one invite, thrown away 3 months after | ✓ | ✓ | ✓ |
| Invite someone without Erevos by SMS <sub>Lite has no SMS</sub> |  | ✓ | ✓ |
| A link for a web page that does not expire | ✓ | ✓ | ✓ |
| Requests from strangers: you see only their words | ✓ | ✓ | ✓ |
| «Careful»: a scam warning <sub>Checked on the phone only</sub> | ✓ | ✓ | ✓ |
| Safety number and «Checked in person» <sub>The in-person QR code checks the post-quantum (ML-DSA) keys too</sub> | ✓ | ✓ | ✓ |
| Introduce two contacts to each other | ✓ | ✓ | ✓ |
| The name others see, per space | ✓ | ✓ | ✓ |
| Touch two phones to add each other, verified at once (NFC) <sub>Android and Sailfish OS; a QR code on iPhone and computers</sub> | ✓ | ✓ | ✓ |
| QR codes read live by Erevos's own scanner, also from a Quick Settings tile <sub>Android: a Wi-Fi, a place or an event in a code does what it says; a code shown lights the screen up to 3 minutes</sub> | ✓ | ✓ | ✓ |
| A green shield only for contacts verified in person | ✓ | ✓ | ✓ |
| A contact card that says how you talk with them, «Message» by the safest way, each way saying how it keeps your messages |  | ✓ | ✓ |
| One chat per person: their chats on every network and SMS as one row and one view <sub>You choose the network it goes by</sub> |  |  | ✓ |

</details>

<details><summary><b>Chats</b></summary>

| Feature | Lite | Erevos | Erevos+ |
|---|:-:|:-:|:-:|
| Text, photos, videos, files and voice messages, end-to-end encrypted | ✓ | ✓ | ✓ |
| Files of up to 200 MB in chats and groups, and one cut on its way goes on from where it stopped <sub>100 MB from a free place on the server; up to 32 MB come by themselves</sub> | ✓ | ✓ | ✓ |
| Post-quantum: chats, calls and groups of up to 30 members, with ML-KEM and ML-DSA signatures <sub>Calls between apps new enough; Erevos+: its own chats, and Signal one-to-one</sub> | ✓ | ✓ | ✓ |
| Long chats open at once and scroll lightly: only what is near the screen is drawn <sub>Erevos+: the other networks too</sub> | ✓ | ✓ | ✓ |
| ✓ sent, ✓✓ arrived, ✓✓✓ read | ✓ | ✓ | ✓ |
| «Typing…», «online», and offline to whoever you choose | ✓ | ✓ | ✓ |
| Last seen <sub>Off at first</sub> | ✓ | ✓ | ✓ |
| A chat says when your messages wait at the server, and whether their phone takes them in the background | ✓ | ✓ | ✓ |
| A waiting message says when it was last tried and what stopped it <sub>It goes right after the next message to the same contact</sub> | ✓ | ✓ | ✓ |
| A delivery check code for a chat, to give to whoever runs the server when messages come late <sub>Shows how that one chat's messages wait and when the other phone last asked; never what you wrote</sub> | ✓ | ✓ | ✓ |
| Reactions, replies and threads | ✓ | ✓ | ✓ |
| Sketches and a nudge | ✓ | ✓ | ✓ |
| Folders for chats | ✓ | ✓ | ✓ |
| A strip for another chat over the one you are in | ✓ | ✓ | ✓ |
| Each chat says in one line how it is protected <sub>Erevos+: the other networks too</sub> | ✓ | ✓ | ✓ |
| Edit for up to a day, delete from both phones | ✓ | ✓ | ✓ |
| Forward, select many, star, pin | ✓ | ✓ | ✓ |
| Bold, italics, code and hidden words | ✓ | ✓ | ✓ |
| Disappearing messages | ✓ | ✓ | ✓ |
| Send later and send silently <sub>The server sends it even with the phone off</sub> | ✓ | ✓ | ✓ |
| A safety message if you do not open Erevos for a while <sub>6 hours to a week</sub> | ✓ | ✓ | ✓ |
| Polls | ✓ | ✓ | ✓ |
| 576 stickers, and your own from photos | ✓ | ✓ | ✓ |
| Hidden photo, view-once photo and camera | ✓ | ✓ | ✓ |
| Voice changer for voice messages | ✓ | ✓ | ✓ |
| Voice messages heard once <sub>Deleted from their phone as they end</sub> | ✓ | ✓ | ✓ |
| A message on paper: 1 to 4 QR codes, end-to-end encrypted, carried by hand <sub>Only their Erevos opens it; not from hidden chats</sub> | ✓ | ✓ | ✓ |
| A wall apart from the chats: the channels you follow, and posts for contacts you choose <sub>No sound unless you ask; post-quantum, to each on their own; answers go to the writer alone; gone after 1, 7 or 30 days</sub> | ✓ | ✓ | ✓ |
| Private channels, by link or QR code, up to 100 readers who do not see each other <sub>Their owner sees readers with no name</sub> | ✓ | ✓ | ✓ |
| Public channels, found in a list on the server, searched on the phone <sub>Not encrypted, and the app says so; each post signed; only where whoever runs the server turned them on</sub> | ✓ | ✓ | ✓ |
| Messages on a USB stick or memory card: all that waits for a contact in one end-to-end encrypted file, photos and files too <sub>No internet or server needed; not from hidden chats, groups or a linked device</sub> | ✓ | ✓ | ✓ |
| Voice messages in words, speak to write, translation, all on the phone <sub>No internet needed; on Android you can choose the language spoken, in each space apart</sub> | ✓ | ✓ | ✓ |
| Location once and contact card | ✓ | ✓ | ✓ |
| Payment request from Fasouli, with «Paid» <sub>In Lite it shows as words only</sub> |  | ✓ | ✓ |
| Link previews, off unless you open them | ✓ | ✓ | ✓ |
| Tracking taken out of links (utm, fbclid and the like) before they open or go <sub>On unless you turn it off; SMS and the other networks too</sub> | ✓ | ✓ | ✓ |
| Photos without place, time and phone, in three qualities | ✓ | ✓ | ✓ |
| Block screenshots per chat | ✓ | ✓ | ✓ |
| Notifications of its own for each chat <sub>Mute, and on Android a sound each for messages, voice calls and video calls; hidden chats too, after a warning</sub> | ✓ | ✓ | ✓ |
| Chat with myself: notes with folders and reminders, changed, found anywhere, kept from a share | ✓ | ✓ | ✓ |
| Notes as lists to tick and with headings, a PIN of their own, earlier versions <sub>Changed on two devices, joined line by line or compared side by side</sub> | ✓ | ✓ | ✓ |
| Drawings and handwriting as notes, with a finger or a pen | ✓ | ✓ | ✓ |
| Notes to and from Joplin and Markdown (.jex, .md, .zip) <sub>No network; what is saved out is not encrypted</sub> | ✓ | ✓ | ✓ |
| Notes as one web page (.html), to read or print on any computer <sub>It says first that the page is not encrypted</sub> | ✓ | ✓ | ✓ |
| Home as a stack of cards: what is not read, a chat, the wall, the Agenda, notes and more, each opening in its place | ✓ | ✓ | ✓ |
| Notes as cards: colours, pins, a page of its own for each, a Trash of 30 days | ✓ | ✓ | ✓ |
| Timeline: a year of notes on one page, by month and folder, up to three set apart at its top | ✓ | ✓ | ✓ |
| Reminders from outside: any message, a calendar file (.ics), words shared from another app <sub>And a reminder sent to a contact as a calendar file</sub> | ✓ | ✓ | ✓ |
| Media, links and files by month, with a calendar | ✓ | ✓ | ✓ |
| Export a chat as a text file <sub>Hidden and imported ones too</sub> | ✓ | ✓ | ✓ |
| Delete messages from the list, without opening the chat <sub>Groups too</sub> | ✓ | ✓ | ✓ |
| Which way each message went <sub>Server, Nostr, nearby, LoRa or SMS</sub> | ✓ | ✓ | ✓ |
| Share from other apps into Erevos | ✓ | ✓ | ✓ |
| Import chats from WhatsApp, Telegram, Viber | ✓ | ✓ | ✓ |
| Stuck chats start again by themselves | ✓ | ✓ | ✓ |
| Each chat its own view: bubbles or a thread, with its own colours | ✓ | ✓ | ✓ |
| The colour of your messages and of theirs: automatic or your own | ✓ | ✓ | ✓ |

</details>

<details><summary><b>Groups</b></summary>

| Feature | Lite | Erevos | Erevos+ |
|---|:-:|:-:|:-:|
| Private groups encrypted with MLS, with @mentions and a description <sub>Post-quantum up to 30 members, and it asks before a group grows past that; inside a hidden place too</sub> | ✓ | ✓ | ✓ |
| A colour for each person in a group | ✓ | ✓ | ✓ |
| Public groups up to 100 members, with admins <sub>Post-quantum up to 30; a different «face» in each public group</sub> | ✓ | ✓ | ✓ |
| One-off groups that end at a set time | ✓ | ✓ | ✓ |
| «Typing…» in groups too <sub>Not in public groups or over 30 members</sub> | ✓ | ✓ | ✓ |
| A shared map with members' places, in ordinary groups <sub>Not in public groups, never over LoRa</sub> | ✓ | ✓ | ✓ |

</details>

<details><summary><b>Calls</b></summary>

| Feature | Lite | Erevos | Erevos+ |
|---|:-:|:-:|:-:|
| Voice and video calls, encrypted <sub>Post-quantum between apps new enough</sub> | ✓ | ✓ | ✓ |
| Group calls: voice up to 8, video up to 4 | ✓ | ✓ | ✓ |
| Walkie-talkie inside the chat <sub>Bluetooth too</sub> | ✓ | ✓ | ✓ |
| Answer with voice or video, add video, speaker or Bluetooth | ✓ | ✓ | ✓ |
| Quality in a video call: automatic up to 720p, less data, or 1080p while it goes straight <sub>Erevos's own calls; can take about 2 GB an hour, and 1080p that much for each side's picture</sub> | ✓ | ✓ | ✓ |
| Your own small picture in a video call goes where you drag it <sub>Erevos+: in Telegram, Signal and Session calls too</sub> | ✓ | ✓ | ✓ |
| The other side is told when a call's screen is recorded <sub>Android 15 and later; groups too</sub> | ✓ | ✓ | ✓ |
| Show your screen in a call, and point at a spot on theirs with an arrow <sub>From Android or a computer, in Erevos's own calls between two; the arrow on an Android phone; Erevos's chats are never seen</sub> | ✓ | ✓ | ✓ |
| Record a call, once the other side says yes <sub>Erevos's own calls between two, the sound only; both screens say it the whole time, either side stops it, and it stays encrypted in the chat, and the backups, of the one who recorded</sub> | ✓ | ✓ | ✓ |
| Help from someone you trust: they also tap on the Android phone you show, for 15 minutes at most <sub>With the separate app Erevos Help; only someone you verified in person, after your yes in that call; never Erevos, installs, permissions or the lock</sub> | ✓ | ✓ | ✓ |
| Calls with no server in between <sub>Direct, signalled through Nostr</sub> | ✓ | ✓ | ✓ |
| SPEED calls through the call server | ✓ | ✓ | ✓ |
| Calls with no internet on the same Wi-Fi or hotspot | ✓ | ✓ | ✓ |
| Rings in the background, and after the phone starts <sub>Android</sub> | ✓ | ✓ | ✓ |
| Matrix (Element Call) and XMPP calls |  |  | ✓ |
| Telegram, Signal and Session calls <sub>Android only; each chat with a ringtone of its own</sub> |  |  | ✓ |

</details>

<details><summary><b>Ways: with or without internet</b></summary>

| Feature | Lite | Erevos | Erevos+ |
|---|:-:|:-:|:-:|
| Through a server that reads nothing <sub>The connection to it post-quantum: LPHL's servers already, your own once updated</sub> | ✓ | ✓ | ✓ |
| Through Nostr, as a backup way or with no server at all | ✓ | ✓ | ✓ |
| A road inside DNS, through Erevos's own Soar server, that opens when nothing else gets out, once you have said it may <sub>On a phone; asks before the first time; by itself never with Tor or «Never without the VPN»; slow, for messages</sub> | ✓ | ✓ | ✓ |
| Nearby: Bluetooth, Wi-Fi Aware, Wi-Fi Direct, same Wi-Fi <sub>Wi-Fi Direct is off until you turn it on</sub> | ✓ | ✓ | ✓ |
| Other Erevos phones carry the message, encrypted | ✓ | ✓ | ✓ |
| A nearby phone with internet fetches your messages <sub>It asks first</sub> | ✓ | ✓ | ✓ |
| Encrypted SMS when nothing else gets through |  | ✓ | ✓ |
| A Ways screen that says in a word whether messages go <sub>On home too</sub> | ✓ | ✓ | ✓ |
| Your own server, and up to three home servers | ✓ | ✓ | ✓ |
| A backup server by itself, for messages, while yours is down <sub>When your server names one, as LPHL's does; it sees your address as your server does, and in INVISIBLE goes only through Tor; never for hidden chats</sub> | ✓ | ✓ | ✓ |
| «Delete me from everywhere» | ✓ | ✓ | ✓ |
| Give Erevos to a nearby phone with no internet | ✓ | ✓ | ✓ |
| Notifications while Erevos is closed, through a UnifiedPush app <sub>Android, e.g. ntfy or NextPush, and you can change the app; off unless you turn it on</sub> | ✓ | ✓ | ✓ |
| A word of how many messages came, or that a call rings, after Android closes Erevos <sub>Android; Erevos's own messages only, never from whom; not through Tor or Erevos's VPN, nor for hidden chats</sub> | ✓ | ✓ | ✓ |

</details>

<details><summary><b>Privacy: How visible are you?</b></summary>

| Feature | Lite | Erevos | Erevos+ |
|---|:-:|:-:|:-:|
| SPEED, ANONYMOUS or INVISIBLE for each space <sub>INVISIBLE: everything through Tor, no calls</sub> | ✓ | ✓ | ✓ |
| Clear marks for who sees your address | ✓ | ✓ | ✓ |
| Tor inside the app, with bridges that test themselves <sub>Android</sub> | ✓ | ✓ | ✓ |
| «My network is watched» and «Check my connection» | ✓ | ✓ | ✓ |
| In SPEED, «typing…» goes straight from phone to phone <sub>The server never sees when you write</sub> | ✓ | ✓ | ✓ |
| In SPEED, messages, voice messages and reactions go straight from phone to phone <sub>Android, with the chat on the screen and Erevos open on both; linked devices get a copy through the server; where it cannot, all goes through the server</sub> | ✓ | ✓ | ✓ |
| In SPEED, photos and files go straight from phone to phone too <sub>Android, with Erevos open on both, and for one of under 1 MB the chat on the screen; the other phone then sees your address, as in a call; where it cannot, through the server</sub> | ✓ | ✓ | ✓ |
| One chat through Tor only | ✓ | ✓ | ✓ |
| A VPN for Erevos alone: WireGuard from your provider's .conf or QR code, or a SOCKS5, HTTPS or Shadowsocks 2022 proxy, also from a QR code, with «Never without the VPN» and a backup proxy <sub>Leaves the phone's own VPN free; calls and Tor go through it on a phone; Shadowsocks on Android; on a computer the proxy, with no calls; Erevos+: its other networks and Signal calls too; not in the web app</sub> | ✓ | ✓ | ✓ |
| A WireGuard file and a proxy stay saved side by side, and you tap the one Erevos uses <sub>On Android; the backup proxy can be Shadowsocks too, as the one of an Erevos server is</sub> | ✓ | ✓ | ✓ |
| A post-quantum key for the VPN, agreed with Mullvad's server by itself <sub>Android; with another provider when its file has a PresharedKey; home says when the VPN has none</sub> | ✓ | ✓ | ✓ |
| A warning before your address shows <sub>Erevos+: in the other networks, also who can read that chat</sub> | ✓ | ✓ | ✓ |
| Words for a server's operator to tell your phone apart, only if you type them <sub>Each space its own</sub> | ✓ | ✓ | ✓ |
| INVISIBLE for Telegram, Signal, Messenger, Session, Matrix, XMPP too |  |  | ✓ |

</details>

<details><summary><b>Lock, spaces and hidden chats</b></summary>

| Feature | Lite | Erevos | Erevos+ |
|---|:-:|:-:|:-:|
| Password, and fingerprint or face at once | ✓ | ✓ | ✓ |
| A pattern on the lock screen: one for your chats, another that opens only hidden chats <sub>8 to 16 dots, and no line shows as you draw; after Erevos starts, the password or the fingerprint first, once</sub> | ✓ | ✓ | ✓ |
| A second password that opens a second, separate space | ✓ | ✓ | ✓ |
| A guide to make the second space look used | ✓ | ✓ | ✓ |
| Hidden chats: 4 hidden places, opened with a PIN in search | ✓ | ✓ | ✓ |
| Hidden chats call and say «typing…» straight from phone to phone in SPEED | ✓ | ✓ | ✓ |
| A sign on the lock screen that a message waits in hidden chats: its light, or a dot <sub>Off unless you turn it on; never how many, nor where</sub> | ✓ | ✓ | ✓ |
| Lock a chat or group with a PIN | ✓ | ✓ | ✓ |
| Screenshots: Off, With a password lock or Always | ✓ | ✓ | ✓ |
| Locked, yet receiving | ✓ | ✓ | ✓ |
| Panic button, panic password, panic apps such as Ripple | ✓ | ✓ | ✓ |
| SOS: one tap, a count you can cancel, to up to 10 contacts, with where you are <sub>It rings as an alarm on their phone; says how many it went to, and for how many it still waits</sub> | ✓ | ✓ | ✓ |
| Person-in-danger switch: your words go by themselves if Erevos is not opened for a time you choose <sub>Held by the server; can wipe the phone too, if you choose</sub> | ✓ | ✓ | ✓ |
| Panic deletes chosen chats on their phones too, and the panic password sends your SOS first | ✓ | ✓ | ✓ |
| A calculator in place of the icon | ✓ | ✓ | ✓ |
| A wait that grows after 5 wrong passwords | ✓ | ✓ | ✓ |
| What you copy in Erevos leaves the clipboard after a minute <sub>And when the space locks</sub> | ✓ | ✓ | ✓ |
| With Erevos locked: SMS only or Contacts only |  | ✓ | ✓ |
| The camera opens before the password |  | ✓ | ✓ |
| Why Android closed Erevos <sub>Nothing leaves the phone</sub> | ✓ | ✓ | ✓ |
| A log for testing, to send to whoever looks into a fault <sub>Off unless you turn it on, kept 24 hours, no names or messages</sub> | ✓ | ✓ | ✓ |
| Leftovers and «What takes room», in words <sub>Asks first about every PIN</sub> | ✓ | ✓ | ✓ |

</details>

<details><summary><b>Collection, camera and Immich</b></summary>

| Feature | Lite | Erevos | Erevos+ |
|---|:-:|:-:|:-:|
| Photos, videos, music, documents up to 16 GB, each with its own key |  | ✓ | ✓ |
| Music player with playlists, subtitles, PDF, plays with the screen off |  | ✓ | ✓ |
| Radio and TV, through Tor too <sub>Radio Browser, iptv-org</sub> |  | ✓ | ✓ |
| On a TV of the same Wi-Fi: photos, videos, music, radio and TV, with no Google <sub>Android, DLNA; the TV gets the file decrypted; channels and stations pass through the phone, and a video the TV may not play is made into one it can</sub> |  | ✓ | ✓ |
| Cards: loyalty cards with barcodes, both sides of an ID card, boarding passes and tickets (.pkpass) |  | ✓ | ✓ |
| Erevos's own camera: Night (its own where the maker gives none), Portrait, HDR, 4K, zoom 0.5× to 5× <sub>Straight into the Collection, never the gallery</sub> |  | ✓ | ✓ |
| The photo keeps exactly what the camera showed |  | ✓ | ✓ |
| Macro, histogram, Ultra HDR, RAW (DNG) and Pro: ISO, shutter and focus by hand <sub>Where the camera allows it; the DNG passes the cache unencrypted for a moment</sub> |  | ✓ | ✓ |
| Other camera apps' photos and videos into the Collection, encrypted, the original deleted if you want <sub>Android; JPEG photos and videos, where the camera app offers it</sub> |  | ✓ | ✓ |
| Import from the gallery, delete the original, says what became of it |  | ✓ | ✓ |
| Rotate and crop a photo |  | ✓ | ✓ |
| Sync with WebDAV or Nextcloud and with linked devices |  | ✓ | ✓ |
| The camera also sends to the gallery or to Immich, if you want |  | ✓ | ✓ |
| Your Immich in the Collection: everything, albums, folders |  | ✓ | ✓ |
| Immich's locked photos: sign in once, then only the PIN <sub>Android</sub> |  | ✓ | ✓ |
| Imported photos and videos go to Immich too |  | ✓ | ✓ |

</details>

<details><summary><b>Phone, SMS and contacts</b></summary>

| Feature | Lite | Erevos | Erevos+ |
|---|:-:|:-:|:-:|
| Phone app: keypad, history, two SIMs, decline with a message <sub>Android</sub> |  | ✓ | ✓ |
| Record a phone call, encrypted, with a voice that says so on the line <sub>Android 12 and later, off until you turn it on; needs the free app Shizuku, started again after each restart of the phone</sub> |  | ✓ | ✓ |
| Speed dial, also with Erevos locked |  | ✓ | ✓ |
| Block numbers and spam calls |  | ✓ | ✓ |
| SMS app with MMS, filter, send later, one-time codes |  | ✓ | ✓ |
| Your number for your Erevos contacts, only with your yes <sub>Encrypted</sub> |  | ✓ | ✓ |
| The phone's SMS on linked devices too |  | ✓ | ✓ |
| Contacts app: .vcf, QR, merge, birthdays |  | ✓ | ✓ |
| Contacts only Erevos sees <sub>From a .vcf file</sub> | ✓ | ✓ | ✓ |

</details>

<details><summary><b>Backups and a new phone</b></summary>

| Feature | Lite | Erevos | Erevos+ |
|---|:-:|:-:|:-:|
| Encrypted backups, by hand or automatic, to a folder <sub>An older one goes only once the new one is checked whole</sub> | ✓ | ✓ | ✓ |
| To your own server over WebDAV (Nextcloud) | ✓ | ✓ | ✓ |
| To your own server over SSH (SFTP) <sub>On the phone</sub> | ✓ | ✓ | ✓ |
| Automatic to Google Drive <sub>Not in the F-Droid build</sub> | ✓ | ✓ | ✓ |
| Pieces of the password with friends (e.g. 2 of 3) | ✓ | ✓ | ✓ |
| Says what it holds, restore test, progress with the time left, in notifications too <sub>When a backup server says nothing, it says so and tries again later</sub> | ✓ | ✓ | ✓ |
| A word on the home screen after two weeks with no backup | ✓ | ✓ | ✓ |
| Move to a new phone with everything, hidden chats too | ✓ | ✓ | ✓ |
| The phone's SMS and calls in the backups |  | ✓ | ✓ |
| Signal, Session, Telegram, Messenger in the backups |  |  | ✓ |
| Move from one edition to another with all your data <sub>Settings → Updates; the other app is downloaded and checked first</sub> | ✓ | ✓ | ✓ |

</details>

<details><summary><b>LoRa, outings and maps</b></summary>

| Feature | Lite | Erevos | Erevos+ |
|---|:-:|:-:|:-:|
| LoRa radio (Meshtastic) over Bluetooth | ✓ | ✓ | ✓ |
| A radio on a USB-C cable, with its settings inside Erevos <sub>Region, hops, power, transmitting</sub> | ✓ | ✓ | ✓ |
| Region from the time zone, «Most allowed» power set right | ✓ | ✓ | ✓ |
| What became of each LoRa message, and ✓✓ over LoRa | ✓ | ✓ | ✓ |
| Replies go over LoRa too <sub>A waiting message leaves as soon as the radio is ready</sub> | ✓ | ✓ | ✓ |
| Live location: 15 minutes, 1 hour, 8 hours or until you stop it <sub>In hidden chats too, never over LoRa there</sub> | ✓ | ✓ | ✓ |
| Outings with a leader, members' map, SOS, «Call 112», «Ready?» <sub>For those without a radio too</sub> | ✓ | ✓ | ✓ |
| New outing in the home menu, pinned at the top of the chats while it lasts | ✓ | ✓ | ✓ |
| «I'm fine» on a timer: if you do not say it, the others are told, with where you are | ✓ | ✓ | ✓ |
| The route of an outing, kept encrypted on the phone or deleted at the end | ✓ | ✓ | ✓ |
| A base phone that bridges LoRa and the internet | ✓ | ✓ | ✓ |
| SOS to everyone, a mailbox at the base, «heard you X minutes ago» | ✓ | ✓ | ✓ |
| Smart location pace: when you move, and every 6 minutes when still | ✓ | ✓ | ✓ |
| Offline maps with street names, paths and peaks, from our server, through Tor too <sub>Drawn on the phone, nothing from other servers</sub> | ✓ | ✓ | ✓ |
| Maps cut when you ask: a continent, a country, a region, or 10 to 100 km around a town <sub>What you type stays on the phone; the server learns the place you pick, through Tor not your address</sub> | ✓ | ✓ | ✓ |
| Three looks for the map (usual, for walking, plain grey), contour lines and shaded slopes | ✓ | ✓ | ✓ |
| A place sent in a chat opens on Erevos's own map, filling the screen <sub>On a phone; nothing is asked of a server until you tap Find a map</sub> | ✓ | ✓ | ✓ |
| Maps encrypted on the phone | ✓ | ✓ | ✓ |
| Only an area of a map, 25 to 150 km around a place <sub>A few hundred MB instead of a whole country</sub> | ✓ | ✓ | ✓ |
| Maps from phone to phone in an outing, with no internet <sub>On the same Wi-Fi or a hotspot, end-to-end encrypted</sub> | ✓ | ✓ | ✓ |
| The radio on an outing: GPS only then, a repeater up high | ✓ | ✓ | ✓ |

</details>

<details><summary><b>Other networks</b></summary>

| Feature | Lite | Erevos | Erevos+ |
|---|:-:|:-:|:-:|
| Modules you turn on and off <sub>Lite has only one</sub> |  | ✓ | ✓ |
| Matrix: groups, encryption, calls, threads, polls <sub>In an encrypted room, what came without encryption is marked</sub> |  |  | ✓ |
| XMPP: groups, OMEMO, calls, new account |  |  | ✓ |
| Nostr: chats with other apps and the Public feed |  |  | ✓ |
| Telegram: your account, folders, calls |  |  | ✓ |
| Signal: a new account or linked to the phone's Signal, calls <sub>Messages that disappear are deleted here too</sub> |  |  | ✓ |
| Session: account with 13 words, groups, calls <sub>Messages that disappear are deleted here too</sub> |  |  | ✓ |
| Messenger |  |  | ✓ |
| Facebook inside the app <sub>Android only</sub> |  |  | ✓ |
| Export chats from the other networks too |  |  | ✓ |
| One card when a network does not connect |  |  | ✓ |
| The day above messages in Matrix, XMPP, Nostr |  |  | ✓ |
| Ticks and days in Signal, Messenger, Session |  |  | ✓ |

</details>

<details><summary><b>Platforms and look</b></summary>

| Feature | Lite | Erevos | Erevos+ |
|---|:-:|:-:|:-:|
| Android | ✓ | ✓ | ✓ |
| Linux and Windows <sub>Erevos+: no Telegram, Signal, Session calls</sub> |  | ✓ | ✓ |
| A portable app on a USB stick for Windows and Linux together <sub>Locked with your own passphrase, updates itself from the stick</sub> |  | ✓ | ✓ |
| macOS <sub>Erevos+: no Telegram, Signal, Session calls</sub> |  | ✓ | ✓ |
| Sailfish OS <sub>Erevos+: with Matrix, XMPP and Nostr; no Telegram, Signal, Messenger or Session there, and no Matrix calls</sub> |  | ✓ | ✓ |
| iPhone and any browser (web app) <sub>HTTPS with a post-quantum key exchange from LPHL's server, with today's browsers; Check notifications on an iPhone</sub> |  | ✓ | ✓ |
| Linked devices, up to 4 <sub>With a password lock, linking asks for the space's password; for Lite, the computer runs Erevos</sub> | ✓ | ✓ | ✓ |
| On a computer for a while: a few of your phone's chats in the browser of a computer that is not yours <sub>Android phone; nothing is linked, an hour at most; hidden chats and chats with a PIN never show; Erevos+: only Erevos's own chats</sub> |  | ✓ | ✓ |
| Updates inside the app, signed only <sub>Each release signed twice, once post-quantum (ML-DSA); a spare release key, kept offline, in case the first is ever lost</sub> | ✓ | ✓ | ✓ |
| 8 languages, and the guide in all of them | ✓ | ✓ | ✓ |
| Eight styles and one of your own, 12 palettes, glass with every one, Material You, a look of its own for each space <sub>Behind the glass, the style's own background or the glass's wallpaper</sub> | ✓ | ✓ | ✓ |
| Ready-made looks, narrow or round letters in three weights, a bottom bar you shape, shapes for faces | ✓ | ✓ | ✓ |
| People map and Thread: the home as a map of people, the chats as a line of time | ✓ | ✓ | ✓ |
| Easy-read view: large letters, strong colours, no motion | ✓ | ✓ | ✓ |
| Widget and unread count on the icon | ✓ | ✓ | ✓ |
| Widget for a quick note, opened after the password | ✓ | ✓ | ✓ |
| Widget with the one note you choose, its list ticked on the home screen | ✓ | ✓ | ✓ |
| Phone, SMS, Camera and Contacts icons in eleven forms and your colours <sub>Android; Lite: the Contacts icon</sub> | ✓ | ✓ | ✓ |
| Icons that take their colour from the theme, and change with it <sub>Android; Lite: the Erevos and Contacts icons</sub> | ✓ | ✓ | ✓ |
| Starts as soon as the phone does, with battery options | ✓ | ✓ | ✓ |
| My devices: this phone and each linked device on its own card, with what goes to it | ✓ | ✓ | ✓ |
| On a computer: every chat beside the list, panes as wide as you want |  | ✓ | ✓ |

</details>

## Honest limits

- **Not audited.** The cryptography follows published designs, but no independent expert has checked the code.
  An [AI-assisted review](#ai-assisted-security-review-november-2026) is not a substitute for one.
- **A server sees some things.** Not what you write, but when messages arrive and, unless the space is on INVISIBLE, the address
  your phone connects from.
- **Not everything is post-quantum.** Chats, calls between apps new enough, groups of up to 30 members (an older group
  once every member's app can) and the connection to a server as new as the app are; larger groups, public groups made before, Tor and
  WireGuard's own keys are not, but with Mullvad a post-quantum one is agreed beside them ([threat model](docs/threat-model.md)).
- **SMS are not private.** When Erevos is your SMS app, your carrier sees SMS as with any app.

In plain words: [the servers Erevos talks to](docs/servers.md), what each sees and keeps
([Ελληνικά](docs/servers.el.md)), and [what a stolen phone or key opens](docs/stolen-key.md)
([Ελληνικά](docs/stolen-key.el.md)).

Read more: [threat model](docs/threat-model.md) (who Erevos protects you from, and what each one still learns) ·
[security review map](docs/security-review.md) · [each promise, its code and its check](docs/promises.md) · [protocol](docs/protocol.md) · [state diagrams](docs/state-machines.md) · [reporting a problem](SECURITY.md) · the guide's *Transparency* part
(what the server keeps, for how long, and what has been asked of it).

## AI-assisted security review (November 2026)

In November 2026 the code was reviewed for security with the help of an AI model (ChatGPT), using
these workflows: VIDOC Security Review (code review and validation of suspected findings),
Security Advisory Scout (dependency advisories from OSV and NVD, with FIRST EPSS and CISA KEV), and
Authorized Security Review. It was a static review, with some tests run. **It is not an audit or a
certification:** no person outside the project checked the code. The workflows ran only on the
source we supplied; the VIDOC one does not connect to Vidoc's platform or scanning service.

Every finding was checked against the code before anything changed. Of the 18 that held as problems
(three more were choices made on purpose), 13 are fixed and one more is reduced, in Erevos
3.0.0-beta.2 and 3.0.0-rc.1, with tests for the code changes. The rest, and what the review did
not cover, are listed in [docs/ai-review-2026-11.md](docs/ai-review-2026-11.md).

## Build it

The Rust crates:

```
cargo test
```

The app's checks, from `app/`, with Node 22, Rust with the `wasm32-unknown-unknown` target and wasm-bindgen-cli
0.2.129:

```
npm ci
npm run typecheck
node checks/build-core.mjs
cargo build -p erevos-relay
npm run check
```

The Android app is built by `.github/workflows/android.yml` and by the release workflow (`npx expo prebuild
--platform android`, then Gradle). The desktop app and the rest: [docs/overview.md](docs/overview.md#build).

## Languages

Ελληνικά, English, Deutsch, Español, Français, Italiano, Português and Srpskohrvatski, the app and its guide alike.

## Support it

Erevos has no ads and collects nothing. If you want to help with its running costs:
[Liberapay](https://liberapay.com/Nekten/donate) or [PayPal](https://www.paypal.com/donate/?business=A9DV5LKGBGUF4&no_recurring=0&currency_code=EUR),
or **Settings → General → Support** in the app.

## Learn more

- [docs/overview.md](docs/overview.md): everything Erevos does, how it works, the platforms, how to build it and how
  releases are made.
- [docs/linked-devices.md](docs/linked-devices.md), [docs/public-groups.md](docs/public-groups.md): design notes.
- [CHANGELOG.md](CHANGELOG.md): what each release changed.
- [CREDITS.md](CREDITS.md): the open-source projects Erevos is built on, with their makers and licences.

## Licence

[AGPL-3.0-or-later](LICENSE), with additional terms under its section 7: keep "Erevos, by azzinder", mark a changed
version as changed, and give it another name. Who makes Erevos, and the terms in full: [AUTHORS.md](AUTHORS.md).
Every file says whose it is and under which licence, the [REUSE](https://reuse.software) way.
