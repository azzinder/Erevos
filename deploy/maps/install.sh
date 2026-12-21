#!/bin/sh
# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.
#
# Installs the maps cut when asked (#256) on the Erevos server, as root, from this folder:
# the list of places (made here from Natural Earth), the service, its nginx part. Run again to
# update; it keeps the maps already there. Needs python3, nginx, and pmtiles in /usr/local/bin;
# for the lie of the land (#259) it adds numpy, Pillow and contourpy from Debian.
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
W=/srv/erevos-maps
# Natural Earth at a fixed commit, each file checked against its SHA-256.
NE=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson
command -v pmtiles >/dev/null || { echo "ΣΤΟΠ: λείπει το pmtiles"; exit 1; }
echo "== πακέτα για το ανάγλυφο"
apt-get update -q >/dev/null
DEBIAN_FRONTEND=noninteractive apt-get install -y -q python3-numpy python3-pil python3-contourpy >/dev/null
python3 -I -c 'import contourpy, numpy; from PIL import features; assert features.check("webp")' || { echo "ΣΤΟΠ: λείπουν τα πακέτα του ανάγλυφου"; exit 1; }
id erevos-maps >/dev/null 2>&1 || useradd --system --home-dir /nonexistent --shell /usr/sbin/nologin erevos-maps
mkdir -p $W/cut /opt/erevos-maps
chown erevos-maps:erevos-maps $W/cut && chmod 0755 $W $W/cut
install -m 0755 "$HERE/maps-cut.py" "$HERE/places-build.py" "$HERE/terrain.py" /opt/erevos-maps/
echo "== περιοχές από το Natural Earth"
T=$(mktemp -d)
while read -r sum f; do
  curl -fsS -o "$T/$f.geojson" "$NE/$f.geojson"
  echo "$sum  $T/$f.geojson" | sha256sum -c --quiet - || { echo "ΣΤΟΠ: το $f δεν είναι αυτό που περιμέναμε"; rm -rf "$T"; exit 1; }
done <<'SUMS'
239eec57ac17f100a11e2536cffc56752c318b50ae765b0918ff7aab4ce8f255 ne_10m_admin_0_countries
22d0e3ad85eb3e27f17cabf8ba2d50e554fbc27a87796ff891d958185da62fb5 ne_10m_admin_1_states_provinces
9b8e3de09048ef00dfc70357dbb9fa324493f214b5e0ae4daf1aa79a8d10116b ne_10m_populated_places
SUMS
rm -rf "$T/out" && python3 -I /opt/erevos-maps/places-build.py "$T" "$T/out"
rm -rf $W/places.new && mv "$T/out" $W/places.new
chmod -R a+rX $W/places.new
mv $W/places.new/places.json $W/places.json.new && mv $W/places.json.new $W/places.json
rm -rf $W/places.old; [ -d $W/places ] && mv $W/places $W/places.old; mv $W/places.new $W/places; rm -rf $W/places.old "$T"
echo "== υπηρεσία"
install -m 0644 "$HERE/erevos-maps-cut.service" /etc/systemd/system/
systemctl daemon-reload && systemctl enable erevos-maps-cut >/dev/null 2>&1 && systemctl restart erevos-maps-cut
echo "== nginx"
B=/root/erevos-before-maps-cut-$(date +%Y%m%d%H%M%S); mkdir -p $B
[ -f /etc/nginx/snippets/erevos-maps.conf ] && cp -a /etc/nginx/snippets/erevos-maps.conf $B/
grep -v '^# SPDX' "$HERE/nginx-maps.conf" > /etc/nginx/snippets/erevos-maps.conf
if nginx -t 2>$B/nginx-t.txt; then systemctl reload nginx && echo "nginx: φορτώθηκε"; else
  cat $B/nginx-t.txt
  [ -f $B/erevos-maps.conf ] && cp -a $B/erevos-maps.conf /etc/nginx/snippets/; nginx -t; echo "ΣΤΟΠ: nginx -t, γύρισε πίσω"; exit 1; fi
sleep 3; systemctl is-active erevos-maps-cut
