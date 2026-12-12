#!/bin/bash

# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

# The portable Erevos for a USB stick, erevos-portable-x64.zip: one folder Erevos with Erevos.exe and
# its files for Windows (the Windows job's part, the installer's own app unpacked), Erevos.AppImage
# for Linux, the file PORTABLE.txt and an empty folder data, which both use (desktop/main.js
# PORTABLE). Made on Linux, so the AppImage keeps its executable bit in the zip.
#
#   scripts/portable-zip.sh <part-portable-windows.zip> <erevos-linux-x86_64.AppImage> <out.zip>
#   scripts/portable-zip.sh --smoke <erevos-portable-x64.zip> [<data.zip of the Windows job's start>]
#
# With --smoke it starts the AppImage of the zip, on the data folder Erevos for Windows left (so the
# two read one folder), checks that it wrote nothing of its own outside it, and that it refuses a
# data folder a newer Erevos opened.
set -euo pipefail

if [ "${1:-}" = --smoke ]; then
  zip=$(realpath "$2")
  data=${3:+$(realpath "$3")}
  test=$(mktemp -d)
  unzip -q "$zip" -d "$test"
  rm -rf "$test/Erevos/data"
  # As a copy that dropped the empty folder data: PORTABLE.txt alone keeps it portable.
  if [ -n "$data" ]; then unzip -q "$data" -d "$test/Erevos"; fi
  # The system's own list of its fonts (~/.cache/fontconfig), which every program with a window
  # writes once on an empty home like the runner's, before Erevos's code runs: made here first, as on
  # a computer in use, so that the check below still finds anything else written outside data.
  if command -v fc-cache > /dev/null; then fc-cache > /dev/null 2>&1 || true; fi
  marker=$(mktemp)
  # No FUSE on the runner: the AppImage unpacks itself to run, and still says where it is.
  export APPIMAGE_EXTRACT_AND_RUN=1
  xvfb-run -a "$test/Erevos/Erevos.AppImage" --smoke --no-sandbox | tee "$test/smoke.log"
  grep -q "SMOKE OK core=true secrets=passphrase" "$test/smoke.log"
  test -f "$test/Erevos/data/erevos-version.json"
  new=$(find "$HOME" -newer "$marker" 2>/dev/null || true)
  if [ -n "$new" ]; then echo "Written in $HOME since it started (the runner's own files too):"; echo "$new" | head -50; fi
  if echo "$new" | grep -i -E 'erevos|electron|chromium|crashpad|pki|mesa|fontconfig'; then
    echo "::error::The portable app wrote outside its data folder"; exit 1
  fi
  echo "Its data folder:"; ls -A "$test/Erevos/data"
  # A data folder a newer Erevos opened: this one opens nothing of it.
  echo '{"version":"999.0.0"}' > "$test/Erevos/data/erevos-version.json"
  if xvfb-run -a "$test/Erevos/Erevos.AppImage" --smoke --no-sandbox > "$test/newer.log" 2>&1; then
    cat "$test/newer.log"; echo "::error::An older Erevos opened a data folder of a newer one"; exit 1
  fi
  grep -q "SMOKE FAILED: the data folder was opened by Erevos 999.0.0" "$test/newer.log"
  rm -rf "$test" "$marker"
  echo "Portable smoke OK"
  exit 0
fi

part=$(realpath "$1")
appimage=$(realpath "$2")
out=$(realpath -m "$3")
stage=$(mktemp -d)
unzip -q "$part" -d "$stage"
test -f "$stage/Erevos/Erevos.exe"
test -f "$stage/Erevos/PORTABLE.txt"
cp "$appimage" "$stage/Erevos/Erevos.AppImage"
chmod 755 "$stage/Erevos/Erevos.AppImage"
mkdir -p "$stage/Erevos/data"
rm -f "$out"
(cd "$stage" && zip -q -r -9 -X "$out" Erevos)
rm -rf "$stage"
listing=$(zipinfo "$out")
echo "$listing" | grep -E '^d.* Erevos/data/$'
echo "$listing" | grep -E '^-rwxr-xr-x.* Erevos/Erevos\.AppImage$'
echo "$listing" | grep -q ' Erevos/Erevos\.exe$'
echo "$listing" | grep -q ' Erevos/PORTABLE\.txt$'
echo "$out: $(stat -c %s "$out") bytes"
