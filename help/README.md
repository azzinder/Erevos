# Erevos Help

A small Android app beside Erevos, so that someone the owner trusts can tap on the phone whose screen is shown in a call
([docs/protocol.md](../docs/protocol.md), 10.2). It alone holds Android's accessibility permission, so Erevos never asks for
it, and a phone without Erevos Help cannot be tapped from afar at all.

It asks for no permission but that one: no internet, no contacts, no files. It keeps one list, of what was opened while
someone helped and when, for 30 days, out of every backup. It never writes down who helped: it has no lock of its own, and
a name would say who is in Erevos.

## How it fits together

- `Link.java`: the only way in, a bound service that answers `app.erevos`, `app.erevos.plus` and `app.erevos.lite`, and only
  when they are signed with the same key as itself. Erevos checks the same before it says anything to it.
- `Hand.java`: the accessibility service. Off a call it does nothing with what it hears.
- `Rules.java`: what may be pressed, of what is in front. It has nothing of Android in it, so a JDK alone checks it.
- `Places.java`: what is in front, for `Rules`: the app, the page of Android's settings by its own words in every language,
  whether a window refuses its picture, whether a field is a password's.
- `Turn.java`: the time, and the owner's touch, before which everything waits.
- `Banner.java`: the red frame and **Stop**, over everything.
- `Opened.java`, `Main.java`: the list, and the app's one screen.

## What it does not know

- A bank or a wallet it does not know by name, whose windows let their picture be taken. Erevos says to keep them closed
  before each yes.
- Before Android 14, whether a window refuses its picture: there only the names count.
- The words a phone maker gives settings of its own that Android does not have.

## Build and check

    ANDROID_HOME=…/sdk sh help/build.sh
    sh help/checks/run.sh

The first gives `help/out/erevos-help-unsigned.apk`; it must be signed with the key Erevos is signed with.
`.github/workflows/help-apk.yml` does both on GitHub and signs it so, with the pair Android 17 goes by too: one APK for
Erevos, Erevos Lite and Erevos+. Each release of Erevos carries it, `erevos-help-android.apk`, on
[its releases page](https://github.com/azzinder/erevos-releases/releases). By hand (Actions, help-apk, Run workflow) it is
kept as the run's artifact for three days, to try.
A new one goes over the one on a phone only with a higher `versionCode` in `AndroidManifest.xml`, or the same.
Android 8 (API 26) and later; a phone with Android's Advanced Protection on does not let it have its permission.
