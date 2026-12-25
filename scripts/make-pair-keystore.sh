#!/usr/bin/env bash

# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

# Makes the pair of keys that Android 17 and later want beside the release key's signature (APK
# Signature Scheme v3.2, scripts/apk-sign-pair.sh), once: a classical one (EC P-384) and a
# post-quantum one (ML-DSA-65), in one keystore. The release workflows read it from two Actions
# secrets, in each repository that builds an Android app:
#   ANDROID_PAIR_KEYSTORE_BASE64    the keystore file, base64 (this script writes it to FILE.base64)
#   ANDROID_PAIR_KEYSTORE_PASSWORD  its password
# Keep the file and its password safe, with the release keystore's, and out of the repository.
# The two fingerprints it prints are public: they go in pwa/apk.mjs (PAIR).
#
# Usage: scripts/make-pair-keystore.sh [FILE]   (default ~/.erevos/erevos-pair.keystore)
# Needs keytool from a JDK 24 or later. Run again, it only says the fingerprints of what is there.
set -euo pipefail

file=${1:-$HOME/.erevos/erevos-pair.keystore}
command -v keytool > /dev/null || { echo "keytool (part of a JDK, 24 or later) is needed" >&2; exit 1; }
# Not on a command line, which every program of the computer can read.
export PAIR_PASSWORD

if [ -e "$file" ]; then
  echo "$file exists already; its keys stay as they are."
  read -r -s -p "Its password: " PAIR_PASSWORD; echo
else
  read -r -s -p "Password for the new keystore (at least 12 characters): " PAIR_PASSWORD; echo
  read -r -s -p "Again: " again; echo
  [ "$PAIR_PASSWORD" = "$again" ] || { echo "The passwords differ" >&2; exit 1; }
  [ ${#PAIR_PASSWORD} -ge 12 ] || { echo "Too short" >&2; exit 1; }
  mkdir -p "$(dirname "$file")"
  # Whole or not at all: made under another name first.
  part="$file.part"
  rm -f "$part"
  trap 'rm -f "$part"' EXIT
  umask 077
  # A JDK 27 or later keeps an ML-DSA key as its seed, which one before it (the workflows' 25) does not read.
  make() {
    keytool -J-Djdk.mldsa.pkcs8.encoding=expandedKey -genkeypair -keystore "$part" -storetype PKCS12 -storepass:env PAIR_PASSWORD -validity 10000 -dname "CN=Erevos, O=LPHL, C=GR" "$@" 2> "$part.log" \
      || { cat "$part.log" >&2; rm -f "$part.log"; echo "The keys could not be made: ML-DSA needs a JDK 24 or later." >&2; exit 1; }
    rm -f "$part.log"
  }
  make -alias classical -keyalg EC -groupname secp384r1
  make -alias pqc -keyalg ML-DSA -groupname ML-DSA-65
  mv "$part" "$file"
fi
(umask 077 && base64 -w0 "$file" > "$file.base64")

for alias in classical pqc; do
  sha=$(keytool -list -v -keystore "$file" -storepass:env PAIR_PASSWORD -alias "$alias" 2> /dev/null | sed -n 's/^[[:space:]]*SHA256: //p' | tr -d ':' | tr 'A-F' 'a-f') || true
  [ ${#sha} = 64 ] || { echo "The $alias key could not be read: is the password right?" >&2; exit 1; }
  echo "$alias: $sha"
done
echo
echo "Keep $file. For the secrets: $file.base64, deleted after."
