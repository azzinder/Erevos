#!/bin/sh

# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

# Signs a release's SHA256SUMS again, alone, and serves it beside the web app: after a package was
# added to the release later (release-macos.yml on a stable release, release-android.yml for an
# APK that was missing), which rewrites the list, so the signature publish.sh made no longer fits
# it. Run it on the computer that holds the release key, after the last package is in:
#
#   deploy/web/publish-sums.sh 3.0.0 user@server [private key file]
#
# It works only for the release whose web app is served now (a beta, published without a web app,
# keeps no signed list). It downloads the release's SHA256SUMS from the public download repository,
# checks that it is the same in the repository the release was built in (release-check.sh) and that
# it still names every file of the list signed before, with the same hash: a file of a release never
# changes. The files added since it downloads and hashes itself. Then it signs the list by the
# release's name (pwa/release.mjs sums; it asks for the passphrase), checks the signature, and puts
# SHA256SUMS and SHA256SUMS.sig beside the web app. Nothing is built here.
set -eu

version=${1:-}
target=${2:-}
key=${3:-$HOME/.erevos/web-release.key}
usage() {
	echo "usage: deploy/web/publish-sums.sh <version, e.g. 3.0.0 or 3.0.0-beta.1> <user@server> [private key file]" >&2
	exit 2
}
case $version in
[0-9]*.[0-9]*.[0-9]*) ;;
*) usage ;;
esac
[ -n "$target" ] || usage
if [ ! -f "$key" ]; then
	echo "No release key at $key." >&2
	exit 1
fi
root=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
. "$root/deploy/web/release-check.sh"
case $version in
7.*) default_repo=azzinder/erevos-releases ;;
*.2.*) default_repo=azzinder/erevos-lite-releases ;;
*) default_repo=azzinder/erevos-releases ;;
esac
repo=${EREVOS_RELEASES_REPO:-$default_repo}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

echo "== Looking at what $target serves"
# Only beside that release's own web app: a beta's list must not take the place of the one signed
# for the web app served now.
mkdir "$work/served"
ssh "$target" "cd /var/www/erevos-web/current && { cat release.json; echo; echo =====; cat SHA256SUMS 2>/dev/null; echo =====; cat SHA256SUMS.sig 2>/dev/null; true; }" > "$work/served/all"
node -e "
const fs = require('fs');
const [release, sums = '', sig = ''] = fs.readFileSync(process.argv[1] + '/all', 'utf8').split('=====\\n');
fs.writeFileSync(process.argv[1] + '/release.json', release);
fs.writeFileSync(process.argv[1] + '/SHA256SUMS', sums);
fs.writeFileSync(process.argv[1] + '/SHA256SUMS.sig', sig);
" "$work/served"
served=$(node -e "console.log(JSON.parse(require('fs').readFileSync(process.argv[1])).label ?? '')" "$work/served/release.json")
if [ "$served" != "$version" ]; then
	refuse "The web app served on $target is ${served:-unnamed}, not $version: nothing changed."
fi

echo "== Reading the SHA256SUMS of v$version"
base=${EREVOS_RELEASES_URL:-https://github.com/$repo/releases/download}/v$version
curl -fsSL "$base/SHA256SUMS" -o "$work/SHA256SUMS"
curl -fsSL "$base/version.json" -o "$work/version.json"
cat "$work/SHA256SUMS"
check_source

if [ -s "$work/served/SHA256SUMS" ]; then
	echo "== Comparing it with the list signed before"
	before=$(node "$root/pwa/release.mjs" verify-sums "$work/served/SHA256SUMS" "$work/served/SHA256SUMS.sig") || refuse "The SHA256SUMS served on $target is not one the release key signed. Nothing is signed."
	case $before in
	"OK: SHA256SUMS of $version, "*) ;;
	*) refuse "The SHA256SUMS served on $target is signed for another release. Nothing is signed." ;;
	esac
	while read -r hash name; do
		if [ "$(listed "$name")" != "$hash" ]; then
			refuse "v$version's $name was signed before with another hash, or is gone from the list. Nothing is signed: a file of a release never changes, a changed one needs a new version."
		fi
	done < "$work/served/SHA256SUMS"
	echo "OK: every file of it is still there, unchanged."
fi

echo "== Checking the files added since"
awk '{ print $2 }' "$work/SHA256SUMS" > "$work/names"
while read -r name; do
	if [ -z "$(awk -v name="$name" '$2 == name { print $1 }' "$work/served/SHA256SUMS")" ]; then
		fetch_listed "$name"
	fi
done < "$work/names"

echo "== Signing it"
node "$root/pwa/release.mjs" sums "$work/out" "$key" "$version" "$work/SHA256SUMS"
node "$root/pwa/release.mjs" verify-sums "$work/SHA256SUMS" "$work/out/SHA256SUMS.sig"

echo "== Serving it on $target"
tar -C "$work/out" -cf - SHA256SUMS SHA256SUMS.sig | ssh "$target" "mkdir -p erevos-sums && tar -C erevos-sums -xf -"
ssh -t "$target" "set -e; run() { if [ \"\$(id -u)\" -eq 0 ]; then \"\$@\"; else sudo \"\$@\"; fi; }; run install -m 644 erevos-sums/SHA256SUMS erevos-sums/SHA256SUMS.sig /var/www/erevos-web/current/; rm -rf erevos-sums"
echo "== Done: verify-sums now fits the SHA256SUMS of v$version as it is on GitHub."
