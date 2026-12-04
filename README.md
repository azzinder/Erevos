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
  and an encrypted Collection for your photos, videos, music, files and cards. Part of Project Erevos by LPHL.
</p>

<p align="center">
  <a href="https://github.com/azzinder/erevos-releases/releases"><b>Download</b></a> ·
  <a href="https://lphl.nekten.eu/erevos">Website</a> ·
  <a href="https://erevos-web.lphl.nekten.eu">Web app</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="docs/overview.md">Full overview</a>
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
| **Talk** | Messages, voice and video calls and groups, end-to-end encrypted (PQXDH with ML-KEM-768, the double ratchet, MLS for groups), with no phone number, email or user name. You add people with a QR code, a link, a code or two phones side by side. Choose how visible you are: **SPEED**, **ANONYMOUS** (only the server sees your address) or **INVISIBLE** (everything through Tor). Through a server, through Nostr, or with no internet: Bluetooth, Wi-Fi, LoRa (by Bluetooth or a USB-C cable), encrypted SMS. Export any chat as a text file. |
| **Keep** | The Collection: photos, videos, music and files up to 4 GB, each encrypted with its own key, with players, radio and TV. Erevos's own camera puts what it takes straight into it, never into the phone's gallery. **Cards** keep loyalty cards with their barcodes, both sides of an ID card, boarding passes and tickets (.pkpass). Contacts only Erevos sees, a second password for a hidden space, a PIN for each chat, a panic button. |
| **Control** | One encrypted backup of everything, to a folder or your own server over WebDAV (Nextcloud) or SSH (SFTP), checked after each one, with a restore test. LPHL's server with nothing to type, a server of your own (the program comes with Erevos), or none at all. Your own Immich server inside the Collection, with its albums, folders and locked photos. Voice messages in words, speak to write and translation, all on the phone. |
| **Your whole phone** | On Android Erevos can be your phone, SMS and contacts app too. Plain calls and SMS are marked not encrypted. |
| **No ads, no trackers** | Free software, built on others' open-source work that is credited in the app. Nobody pays, nothing is collected. |

## Who it is for

For anyone who wants to talk with the people close to them without handing over a phone number: friends and
families, groups and communities that would rather run their own server, and people whose internet is down
or blocked and who need a way to reach each other nearby.

Only want messages and calls? That is [Erevos Lite](#three-apps-one-core). Want your Telegram, Messenger, Signal,
Session, Matrix and XMPP chats in the same app? That is [Erevos+](#three-apps-one-core).

## Get it

| Where | How |
|---|---|
| **Android** | The APK from the [releases page](https://github.com/azzinder/erevos-releases/releases). It updates itself once you allow it, and only to builds signed with the same key. |
| **iPhone and any browser** | The [web app](https://erevos-web.lphl.nekten.eu), added to the home screen. Each release is signed, and the app refuses to run anything unsigned. |
| **Linux, Windows and macOS** | The desktop app, from the releases page. |
| **Sailfish OS** | An RPM, from the releases page. |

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
| **Erevos Lite** (3.2.x) | `app.erevos.lite` | Erevos's own chats and calls only, with the fewest permissions | Android, from [erevos-lite-releases](https://github.com/azzinder/erevos-lite-releases/releases) |
| **Erevos** (3.0.x) | `app.erevos` | All of the above, plus Phone, SMS, the Collection and its camera | Android, Linux, Windows, macOS, Sailfish OS, web |
| **Erevos+** (3.1.x) | `app.erevos.plus` | All of Erevos, plus Telegram, Messenger, Signal, Session, Matrix, XMPP and Nostr | Android, Linux, Windows, web (macOS with the stable release); source at [ErevosPlus](https://github.com/azzinder/ErevosPlus) |

Moving from one to another is done in **Settings → General → Updates**, and a backup for the move takes everything along
([docs/editions.md](docs/editions.md)).

## Honest limits

- **Not audited.** The cryptography follows published designs, but no independent expert has checked the code.
  An [AI-assisted review](#ai-assisted-security-review-november-2026) is not a substitute for one.
- **Not everything has been tried on real phones.** The newest features among them; the changelog and the guide say which.
- **A server sees some things.** Not what you write, but when messages arrive and, unless the space is on INVISIBLE, the address
  your phone connects from.
- **SMS are not private.** When Erevos is your SMS app, your carrier sees SMS as with any app.

In plain words: [the servers Erevos talks to](docs/servers.md), what each sees and keeps
([Ελληνικά](docs/servers.el.md)), and [what a stolen phone or key opens](docs/stolen-key.md)
([Ελληνικά](docs/stolen-key.el.md)).

Read more: [threat model](docs/threat-model.md) (who Erevos protects you from, and what each one still learns) ·
[security review map](docs/security-review.md) · [protocol](docs/protocol.md) · [state diagrams](docs/state-machines.md) · [reporting a problem](SECURITY.md) · the guide's *Transparency* part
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
