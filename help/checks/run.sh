#!/bin/sh
# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

# Runs RulesCheck with a JDK alone.
set -e
cd "$(dirname "$0")/.."
OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT
javac --release 17 -d "$OUT" src/app/erevos/help/Rules.java src/app/erevos/help/Turn.java checks/RulesCheck.java
java -cp "$OUT" app.erevos.help.RulesCheck
