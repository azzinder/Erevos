#!/bin/sh

# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

# Checks MeshtasticLink.kt and UsbMeshLink.kt on this computer, without a phone or a radio:
# compiles them with the Android classes (android-all from Maven Central), and runs MeshOps, the
# order of what goes to and from the radio by Bluetooth, and SerialFrames, its frames on a cable.
# Needs Java 17+ and Maven.
set -e
here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/src/main/kotlin" "$work/src/test/kotlin"
cp "$here/../src/main/java/expo/modules/erevosradio/MeshtasticLink.kt" "$work/src/main/kotlin/"
cp "$here/../src/main/java/expo/modules/erevosradio/UsbMeshLink.kt" "$work/src/main/kotlin/"
cp "$here/MeshOpsTest.kt" "$here/SerialFramesTest.kt" "$work/src/test/kotlin/"
cp "$here/pom.xml" "$work/"
cd "$work" && mvn -q -B test
echo "MeshtasticLink and UsbMeshLink compiled, MeshOps keeps its order, and SerialFrames reads its frames."
