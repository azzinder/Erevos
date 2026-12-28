#!/bin/sh
# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

# Builds Erevos Help with the Android SDK's own tools and a JDK: it has no libraries, so no Gradle.
#   ANDROID_HOME=…/sdk sh help/build.sh
# gives help/out/erevos-help-unsigned.apk, which must be signed with Erevos's own key: the two talk
# only when signed with the same one (Link.java). For a trial, KEYSTORE, KEYSTORE_PASSWORD and
# KEY_ALIAS sign it too, as help/out/erevos-help.apk.
set -e
cd "$(dirname "$0")"
TOOLS=$ANDROID_HOME/build-tools/${BUILD_TOOLS:-36.0.0}
JAR=$ANDROID_HOME/platforms/android-${PLATFORM:-36}/android.jar
rm -rf out
mkdir -p out/classes out/gen out/res
cp -r res/. out/res/
# Bosnian and Serbian in Latin letters read the Croatian words, as Erevos's one Serbo-Croatian.
cp -r out/res/values-hr out/res/values-bs
cp -r out/res/values-hr out/res/values-b+sr+Latn
"$TOOLS/aapt2" compile --dir out/res -o out/res.zip
"$TOOLS/aapt2" link -I "$JAR" --manifest AndroidManifest.xml --java out/gen -o out/base.apk out/res.zip
javac -Xlint:all,-deprecation,-processing,-options -Werror --release 17 -cp "$JAR" -d out/classes $(find src out/gen -name '*.java' | LC_ALL=C sort)
"$TOOLS/d8" --release --min-api 26 --lib "$JAR" --output out $(find out/classes -name '*.class' | LC_ALL=C sort)
# The same bytes from the same sources: one fixed time in the archive.
touch -d 2020-01-01T00:00:00Z out/classes.dex
(cd out && TZ=UTC zip -qjX base.apk classes.dex)
"$TOOLS/zipalign" -f 4 out/base.apk out/erevos-help-unsigned.apk
if [ -n "$KEYSTORE" ]; then
  "$TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASSWORD --ks-key-alias "$KEY_ALIAS" --out out/erevos-help.apk out/erevos-help-unsigned.apk
fi
