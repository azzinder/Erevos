# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

# What publish.sh, publish-android.sh and publish-sums.sh check of a release before they sign
# anything of it; read by them (`. release-check.sh`), not run. They set $root, $version, $base
# (where the release's files are downloaded from) and $work, which has its SHA256SUMS and
# version.json. Of the caller's names it changes $commit alone (and $source_url, $tags, $said and
# $list, which are its own).
#
# A list of hashes read from the same place as the files says nothing of the files: whoever put
# another package there changed the list too. So the release computer looks elsewhere as well:
#
# - The repository the release was built in (azzinder/Erevos, azzinder/ErevosPlus), which another
#   key than the download repository's writes to, must have the version's tag, on the commit the
#   release says, and the same SHA256SUMS and version.json. Erevos Lite's packages are only in its
#   own download repository: for them, the tag. EREVOS_SOURCE_URL names another repository
#   (https://… or file://…); with a download repository of your own (EREVOS_RELEASES_REPO or
#   EREVOS_RELEASES_URL) and no such name, this is left out, and said.
# - The files it signs for by themselves (the web app, the APK, a package added later) it downloads
#   and hashes here, and the APK must carry the signature of Erevos's own Android key and be the
#   app, version and build named (pwa/apk.mjs).

refuse() {
	echo "$1" >&2
	exit 1
}

# The SHA-256 SHA256SUMS has for a file, or nothing.
listed() {
	awk -v name="$1" '$2 == name { print $1 }' "$work/SHA256SUMS"
}

# Downloads a file of the release and checks it against SHA256SUMS.
fetch_listed() {
	case $1 in
	'' | .* | *[!A-Za-z0-9._-]*) refuse "v$version names a file that is none of a release's: $1" ;;
	esac
	[ -n "$(listed "$1")" ] || refuse "v$version has no $1 in its SHA256SUMS."
	curl -fL --progress-bar "$base/$1" -o "$work/$1"
	if [ "$(sha256sum "$work/$1" | cut -d' ' -f1)" != "$(listed "$1")" ]; then
		refuse "v$version's $1 is not the one its SHA256SUMS names. Nothing is signed."
	fi
	echo "OK: $1, as SHA256SUMS names it."
}

# Checks the release against the repository it was built in. Leaves the tag's commit in $commit,
# empty when no such repository is known.
check_source() {
	commit=
	source_url=${EREVOS_SOURCE_URL:-}
	if [ -z "$source_url" ]; then
		if [ -n "${EREVOS_RELEASES_URL:-}${EREVOS_RELEASES_REPO:-}" ]; then
			echo "NOTE: a download repository of your own, and no EREVOS_SOURCE_URL: the release is not compared with the repository it was built in." >&2
			return 0
		fi
		case $version in
		7.*) source_url=https://github.com/azzinder/Erevos ;;
		*.1.*) source_url=https://github.com/azzinder/ErevosPlus ;;
		*) source_url=https://github.com/azzinder/Erevos ;;
		esac
	fi
	# An annotated tag gives two lines, its own and the commit's (^{}), the commit's last.
	tags=$(GIT_TERMINAL_PROMPT=0 git ls-remote "$source_url" "refs/tags/v$version" "refs/tags/v$version^{}") || refuse "$source_url could not be read. Nothing is signed."
	commit=$(printf '%s\n' "$tags" | tail -n 1 | cut -f1)
	[ -n "$commit" ] || refuse "$source_url has no v$version. Nothing is signed."
	said=$(node -e "console.log(JSON.parse(require('fs').readFileSync(process.argv[1])).commit ?? '')" "$work/version.json")
	case $said in
	???????*) ;;
	*) refuse "v$version's version.json names no commit. Nothing is signed." ;;
	esac
	case $commit in
	"$said"*) ;;
	*) refuse "v$version says it was built from $said, but its tag in $source_url is $commit. Nothing is signed." ;;
	esac
	case $version in
	7.*) ;;
	*.2.*)
		echo "OK: v$version is $commit in $source_url."
		return 0
		;;
	esac
	mkdir -p "$work/source"
	for list in SHA256SUMS version.json; do
		curl -fsSL "$source_url/releases/download/v$version/$list" -o "$work/source/$list" || refuse "$source_url has no $list for v$version. Nothing is signed."
		cmp -s "$work/$list" "$work/source/$list" || refuse "v$version's $list is not the same in $base and in $source_url. Nothing is signed. If a package is being added to the release just now, wait until that is done."
	done
	echo "OK: v$version is $commit in $source_url, with the same SHA256SUMS and version.json."
}

# Downloads the release's APK and checks what it is: its file, package and build.
check_apk() {
	fetch_listed "$1"
	node "$root/pwa/apk.mjs" "$work/$1" "$2" "$version" "$3" || refuse "v$version's $1 is not the APK it should be. Nothing is signed."
}
