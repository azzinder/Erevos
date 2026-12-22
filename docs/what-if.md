# What to do if

For whoever runs Erevos's servers and makes its releases. Short on purpose: each case says what
happens, what the people using Erevos see, and what to do.

## The release key is lost

The key that signs releases (`pwa/release.mjs`, `app/lib/update-signature.ts`) is on the release
computer only.

- **What happens.** No installed web app takes another update, Check for updates on Android
  accepts none, and a portable stick does not update itself. Nothing already installed stops
  working, and no data is lost.
- **Before it happens.** Keep two encrypted copies of the key in two different places, and try
  once that a copy can be put back.
- **After.** Make a new key, publish builds signed with it, and tell people by another road (the
  website, a message) to install anew: the web app from its address after clearing the site's data,
  Android from the releases page over the installed app (Android's own signing key is another one,
  so the data stays).

## The release key is stolen

Whoever has it can sign a release the installed apps accept, if they can also put it where the apps
look (the web server, the releases page). There is no way yet to tell installed apps to stop
trusting a key. Take the web server and the releases page out of their reach first, then proceed as
for a lost key.

## The relay's disk is full

- **What happens.** The relay takes in no new message (senders' phones keep theirs and try again),
  and still hands over what it holds. `erevos-status` warns from 85%.
- **What to do.** Free room on the disk (old backups, map tiles, logs), not in
  `/var/lib/erevos-relay`. Nothing needs a restart. Messages that waited on the phones go by
  themselves.

## The LPHL sign-in provider is down

- **What happens.** The relay checks each signed-in line every hour. A line the provider says no
  to is cut; one that could not be checked for 72 hours is cut too, and its owner signs in again.
- **What to do.** Bring the provider back within three days (a certificate that ran out is the
  usual cause). Past that, people sign in again from the app; their chats and contacts are on their
  phones and are not touched.

## A phone's keys are lost after a system update

Erevos says so in place of starting as new (`app/lock/start-mark.ts`). The owner restores a backup.
Without a backup, what was on that phone cannot be opened.
