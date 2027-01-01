#!/bin/sh
# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

# Runs each model of this folder with ProVerif (2.05) and compares what comes out with expected.txt.
# Use: docs/formal/run.sh [where proverif is]
set -eu
cd "$(dirname "$0")"
proverif="${1:-proverif}"
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT

run() { # a file, and a name for what comes out
  "$proverif" ${3:+-lib "$3"} "$1" > "$out/log" || { cat "$out/log"; exit 1; }
  echo "$2"
  # The names ProVerif gives its variables change from one version to another.
  grep '^RESULT' "$out/log" | sed -E 's/_[0-9]+//g; s/^RESULT /  /'
}

{
  for f in pq-ratchet-*.pv; do run "$f" "$f" pq-ratchet.pvl; done
  # As it was before the fix: the last but one is not true.
  sed 's/letfun old_zero = false/letfun old_zero = true/' pq-ratchet-4-later.pv > "$out/old.pv"
  run "$out/old.pv" 'pq-ratchet-4-later.pv, before the fix' pq-ratchet.pvl
  for f in pair-code*.pv server-channel*.pv; do run "$f" "$f"; done
} > "$out/results.txt"

if [ "${WRITE:-}" ]; then cp "$out/results.txt" expected.txt; fi
diff -u expected.txt "$out/results.txt" && echo "As expected: $(grep -c ' is true' expected.txt) hold."
