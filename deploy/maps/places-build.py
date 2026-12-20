#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.
#
# The places a phone can ask a map of (#256), made once on the server from Natural Earth (public
# domain): continents, their countries, each country's regions (admin level 1), and towns to search.
# Writes, into OUT:
#   places.json   what the phones read, through /maps/places.json: names in the app's languages and
#                 bounds, never a shape. Searching is done on the phone, in this list.
#   shapes/<id>.json  each country's and region's shape, simplified, for maps-cut.py alone: the
#                 server cuts that shape out of the world map. Not served.
# Usage: places-build.py NE_DIR OUT, where NE_DIR holds ne_10m_admin_0_countries.geojson,
# ne_10m_admin_1_states_provinces.geojson and ne_10m_populated_places.geojson.
# Python's standard library only.

import json
import math
import os
import re
import sys

LANGS = ['en', 'el', 'de', 'es', 'fr', 'it', 'pt']
CONTINENTS = {
    'Europe': {'en': 'Europe', 'el': 'Ευρώπη', 'de': 'Europa', 'es': 'Europa', 'fr': 'Europe', 'it': 'Europa', 'pt': 'Europa'},
    'Asia': {'en': 'Asia', 'el': 'Ασία', 'de': 'Asien', 'es': 'Asia', 'fr': 'Asie', 'it': 'Asia', 'pt': 'Ásia'},
    'Africa': {'en': 'Africa', 'el': 'Αφρική', 'de': 'Afrika', 'es': 'África', 'fr': 'Afrique', 'it': 'Africa', 'pt': 'África'},
    'North America': {'en': 'North America', 'el': 'Βόρεια Αμερική', 'de': 'Nordamerika', 'es': 'América del Norte', 'fr': 'Amérique du Nord', 'it': 'Nord America', 'pt': 'América do Norte'},
    'South America': {'en': 'South America', 'el': 'Νότια Αμερική', 'de': 'Südamerika', 'es': 'América del Sur', 'fr': 'Amérique du Sud', 'it': 'Sud America', 'pt': 'América do Sul'},
    'Oceania': {'en': 'Oceania', 'el': 'Ωκεανία', 'de': 'Ozeanien', 'es': 'Oceanía', 'fr': 'Océanie', 'it': 'Oceania', 'pt': 'Oceania'},
}
CONT_ID = {'Europe': 'eu', 'Asia': 'as', 'Africa': 'af', 'North America': 'na', 'South America': 'sa', 'Oceania': 'oc'}
# Shapes are simplified to about this many degrees (some 200 m): far smaller than a tile at zoom 15
# is wide inland, and the cut takes whole tiles, so the edge is never short of the region.
TOLERANCE = 0.002


def names(props, upper):
    """The place's name in each language Natural Earth has, the English one at least."""
    out = {}
    for lang in LANGS:
        value = props.get('NAME_' + lang.upper() if upper else 'name_' + lang)
        if isinstance(value, str) and value.strip():
            out[lang] = clean(value)
    if 'en' not in out:
        out['en'] = clean(props.get('NAME' if upper else 'name') or props.get('name') or '?')
    return out


def clean(name):
    return name.strip()[:80]


def rings(geometry):
    kind, coords = geometry['type'], geometry['coordinates']
    return [coords] if kind == 'Polygon' else coords if kind == 'MultiPolygon' else []


def bounds(polys):
    xs = [p[0] for poly in polys for ring in poly for p in ring]
    ys = [p[1] for poly in polys for ring in poly for p in ring]
    return [round(min(xs), 4), round(min(ys), 4), round(max(xs), 4), round(max(ys), 4)]


def simplify(points, tol):
    """Douglas-Peucker, without recursion, keeping the first and last point."""
    if len(points) < 5:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = points[a][:2]
        bx, by = points[b][:2]
        dx, dy = bx - ax, by - ay
        norm = math.hypot(dx, dy)
        far, at = 0.0, -1
        for i in range(a + 1, b):
            px, py = points[i][:2]
            d = abs(dy * px - dx * py + bx * ay - by * ax) / norm if norm else math.hypot(px - ax, py - ay)
            if d > far:
                far, at = d, i
        if far > tol and at > 0:
            keep[at] = True
            stack += [(a, at), (at, b)]
    return [[round(p[0], 4), round(p[1], 4)] for p, k in zip(points, keep) if k]


def shape(polys):
    out = []
    for poly in polys:
        outer = simplify(poly[0], TOLERANCE)
        if len(outer) >= 4:
            out.append([outer])  # holes are left out: a lake inside a region is cut with it
    return {'type': 'MultiPolygon', 'coordinates': out}


def main(ne, out):
    os.makedirs(os.path.join(out, 'shapes'), exist_ok=True)
    load = lambda name: json.load(open(os.path.join(ne, name), encoding='utf-8'))['features']
    countries, regions, towns = [], [], []
    known = {}
    for f in load('ne_10m_admin_0_countries.geojson'):
        p = f['properties']
        cont = CONT_ID.get(p.get('CONTINENT'))
        code = p.get('ADM0_A3')
        polys = rings(f['geometry']) if f.get('geometry') else []
        if not cont or not code or not polys or not re.fullmatch(r'[A-Z0-9]{3}', code):
            continue
        n = names(p, True)
        n['el'] = clean(p.get('NAME_EL') or n['en'])
        countries.append({'id': code, 'c': cont, 'n': n, 'b': bounds(polys)})
        known[code] = cont
        json.dump(shape(polys), open(os.path.join(out, 'shapes', code + '.json'), 'w'), separators=(',', ':'))
    for f in load('ne_10m_admin_1_states_provinces.geojson'):
        p = f['properties']
        code = p.get('adm0_a3')
        polys = rings(f['geometry']) if f.get('geometry') else []
        if code not in known or not polys or not isinstance(p.get('ne_id'), int):
            continue
        rid = f"{code}-{p['ne_id']}"
        regions.append({'id': rid, 'p': code, 'n': names(p, False), 'b': bounds(polys)})
        json.dump(shape(polys), open(os.path.join(out, 'shapes', rid + '.json'), 'w'), separators=(',', ':'))
    for f in load('ne_10m_populated_places.geojson'):
        p = f['properties']
        code = p.get('ADM0_A3')
        if code not in known:
            continue
        n = names(p, True)
        towns.append({'p': code, 'n': n, 'at': [round(p['LATITUDE'], 4), round(p['LONGITUDE'], 4)]})
    cont = [{'id': CONT_ID[k], 'n': v} for k, v in CONTINENTS.items()]
    countries.sort(key=lambda c: c['n']['en'])
    regions.sort(key=lambda r: (r['p'], r['n']['en']))
    json.dump({'v': 1, 'continents': cont, 'countries': countries, 'regions': regions, 'towns': towns},
              open(os.path.join(out, 'places.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(countries)} countries, {len(regions)} regions, {len(towns)} towns')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('usage: places-build.py NE_DIR OUT')
    main(sys.argv[1], sys.argv[2])
