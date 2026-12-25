#!/bin/bash

# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

# Signs a release APK, which Gradle signed with the release key, once more, so that Android 17 and
# later want a post-quantum signature too: APK Signature Scheme v3.2, one classical signature and
# one ML-DSA-65, both or none. Every Android before 17 goes by the release key alone, as always, and
# an APK with the pair's signature taken out is refused by an Android that knows of it.
#
# The two keys of the pair are new (scripts/make-pair-keystore.sh): Android does not let it hold a
# key that also signs alone. What ties them to every Erevos before is the release key's signature
# under each of them (the lineage), made here each time. The release key keeps the right to update
# an Erevos signed with the pair (rollback): the F-Droid APK carries its signature alone, and so
# would a release if the pair ever failed on a phone. While it has that right, whoever made the
# release key's signature could still update a phone; taking it away, once neither is needed, is
# what closes that.
#
#   scripts/apk-sign-pair.sh <APK, signed again in place>
#   scripts/apk-sign-pair.sh --check
#       Only whether the pair in the secrets opens and is the one named: before the long build.
#
# Does nothing while pwa/apk.mjs names no pair (PAIR). Once it does, an APK without the pair's
# signature, or with another pair's, is an error. Needs the release keystore's file in
# ANDROID_KEYSTORE and ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS and ANDROID_KEY_PASSWORD, the
# pair's in ANDROID_PAIR_KEYSTORE_BASE64 and ANDROID_PAIR_KEYSTORE_PASSWORD, a Java that knows
# ML-DSA (24 or later; JAVA_HOME_25_X64 on GitHub's machines) and build-tools 37 (ANDROID_HOME),
# which it fetches from Google where they are missing.

set -euo pipefail

apk=${1:?APK}
fail() { echo "::error::$*" >&2; exit 1; }

pair=$(node "$(dirname "$0")/../pwa/apk.mjs" --pair)
if [ -z "$pair" ]; then
  echo "No pair of keys for Android 17 yet (pwa/apk.mjs PAIR): the APK stays as it is."
  exit 0
fi
own=()
[ "$apk" = --check ] || own=(ANDROID_KEYSTORE ANDROID_KEYSTORE_PASSWORD ANDROID_KEY_ALIAS ANDROID_KEY_PASSWORD)
for name in "${own[@]}" ANDROID_PAIR_KEYSTORE_BASE64 ANDROID_PAIR_KEYSTORE_PASSWORD; do
  [ -n "${!name:-}" ] || fail "$name is missing. Make the pair with scripts/make-pair-keystore.sh and add the two secrets it names under Settings → Secrets and variables → Actions."
done
if [ -n "${JAVA_HOME_25_X64:-}" ]; then export JAVA_HOME=$JAVA_HOME_25_X64 PATH="$JAVA_HOME_25_X64/bin:$PATH"; fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
(umask 077 && base64 -d <<< "$ANDROID_PAIR_KEYSTORE_BASE64" > "$work/pair")
{ read -r classical; read -r pqc; } <<< "$pair"

if [ "$apk" = --check ]; then
  for wanted in "classical $classical" "pqc $pqc"; do
    is=$(keytool -list -v -keystore "$work/pair" -storepass:env ANDROID_PAIR_KEYSTORE_PASSWORD -alias "${wanted% *}" 2> /dev/null | sed -n 's/^[[:space:]]*SHA256: //p' | tr -d ':' | tr 'A-F' 'a-f') || true
    [ -n "$is" ] || fail "The pair's ${wanted% *} key could not be read: the two secrets ANDROID_PAIR_KEYSTORE_BASE64 and ANDROID_PAIR_KEYSTORE_PASSWORD, or a Java before 24."
    [ "$is" = "${wanted#* }" ] || fail "The pair in the secrets is not the one pwa/apk.mjs names (${wanted% *}: $is)."
    # And signs: a private key kept in a form this Java does not read would show only after the build.
    keytool -certreq -keystore "$work/pair" -storepass:env ANDROID_PAIR_KEYSTORE_PASSWORD -alias "${wanted% *}" > /dev/null 2>&1 || fail "The pair's ${wanted% *} key does not sign with this Java."
  done
  echo "The pair for Android 17 is there: $classical and $pqc."
  exit 0
fi

newest() { ls "$ANDROID_HOME/build-tools" | sort -V | tail -1; }
if [ "$(newest | cut -d. -f1)" -lt 37 ]; then
  yes 2>/dev/null | "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" "build-tools;37.0.0" > /dev/null || true
  [ "$(newest | cut -d. -f1)" -ge 37 ] || fail "Android's build-tools 37, which sign for Android 17, could not be fetched."
fi
apksigner="$ANDROID_HOME/build-tools/$(newest)/apksigner"

release=(--ks "$ANDROID_KEYSTORE" --ks-pass env:ANDROID_KEYSTORE_PASSWORD --key-pass env:ANDROID_KEY_PASSWORD --ks-key-alias "$ANDROID_KEY_ALIAS")
of_pair=(--ks "$work/pair" --ks-pass env:ANDROID_PAIR_KEYSTORE_PASSWORD --ks-key-alias)
for role in classical pqc; do
  "$apksigner" rotate --out "$work/$role" --old-signer "${release[@]}" --set-rollback true --new-signer "${of_pair[@]}" "$role"
done
# As Gradle signs it (v2, no v1 from Android 7 up), with the v3 that points to the pair's v3.2.
"$apksigner" sign --alignment-preserved true --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true \
  --v4-signing-enabled false --out "$work/signed.apk" \
  "${release[@]}" \
  --next-signer "${of_pair[@]}" classical --signer-lineage "$work/classical" --hybrid-signer-role classical \
  --next-signer "${of_pair[@]}" pqc --signer-lineage "$work/pqc" --hybrid-signer-role pqc \
  "$apk"

"$apksigner" verify --verbose --print-certs "$work/signed.apk" > "$work/said" || { cat "$work/said"; fail "The APK signed for Android 17 does not verify."; }
grep -q '^Verified using v3.2 scheme (APK Signature Scheme v3.2): true' "$work/said" || fail "The APK carries no v3.2 signature."
for wanted in "Classical $classical" "PQC $pqc"; do
  grep -qE "^V3\.2 Hybrid ${wanted% *} Signer: .*certificate SHA-256 digest: ${wanted#* }\$" "$work/said" \
    || { cat "$work/said"; fail "The pair in the secrets is not the one pwa/apk.mjs names (${wanted% *})."; }
done
mv "$work/signed.apk" "$apk"
echo "Signed for Android 17 too, with the pair $classical and $pqc."
