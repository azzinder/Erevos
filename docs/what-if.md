# What to do if

For whoever runs Erevos's servers and makes its releases. Short on purpose: each case says what
happens, what the people using Erevos see, and what to do.

## The release key is lost

The key that signs releases (`pwa/release.mjs`, `app/lib/update-signature.ts`) is on the release
computer only. The apps know a second one too, the **spare key** (`pwa/release-key-spare.pub`,
`SPARE_KEY`): made apart, kept offline, and never used while the first is safe and at hand. A
release signed with either is taken, by apps from the release that first knew the spare on.

- **What happens.** Nothing, for those apps: sign the next release with the spare key
  (give its file where the first's goes: `deploy/web/publish.sh …`, `publish-android.sh …`,
  `publish-sums.sh …`, or `release.sh <the spare key's file> …`). Every check of a release
  (`node pwa/release.mjs verify <address>`, in those scripts and in the weekly watch) takes either
  key, and says it aloud when the spare signed. An app from before the spare takes no update: no
  installed web app, no Check for updates on Android, no portable stick.
  Nothing already installed stops working, and no data is lost.
- **Before it happens.** Keep two encrypted copies of each key in two different places, the spare
  not where the first is, and try once that a copy can be put back. Where a key has a post-quantum
  half (`<key file>.pq`, `keygen-pq`), it goes with it in every copy: one without the other signs
  nothing the apps take.
- **After.** Make a new spare at once (`node pwa/release.mjs keygen <file> pwa/release-key-spare.pub`
  after moving the old public half into `pwa/release-key.pub` and the apps' `RELEASE_KEY`; the same
  with `keygen-pq` for the post-quantum halves, where there are), and
  release it signed with the key that is left. Those on an app from before the spare are told by
  another road (the website, a message) to install anew: the web app from its address after
  clearing the site's data, Android from the releases page over the installed app (Android's own
  signing key is another one, so the data stays).

## The release key is stolen

Whoever has it can sign a release the installed apps accept, if they can also put it where the apps
look (the web server, the releases page). Take the web server and the releases page out of their
reach first. Then publish a release, signed with the spare key, whose list of keys no longer holds
the stolen one (the spare becomes the first, with a new spare beside it): an app that took it
trusts the stolen key no more. An app that has not yet taken it still does, so this narrows the
harm and does not undo it; apps from before the spare are as for a lost key.

## A release is signed with the spare, and nobody here did it

`node pwa/release.mjs verify <address>` and the weekly `web-watch` warn whenever the spare signed
something. When the first key is safe and in use, that means someone else holds the spare: treat it
as a stolen key (above), with the first key signing and a new spare in the stolen one's place.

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
