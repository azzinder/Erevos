#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.
#
# The lie of the land for a map cut when asked (#259): from the heights Mapterhorn gathers from open
# sources (terrarium tiles, heights in their colours), a vector map of two layers that the phone
# draws over its map, as it draws the map itself (lib/vector-draw.ts):
#
#   contour  lines of one height (ele, metres; index 1 on every fifth, which carries its number)
#   shade    the slopes away from the light from the north-west, two bands darker, and those
#            towards it a little lighter (kind: darker | dark | light)
#
# Heights at zoom 8 to 12 make tiles of the same zoom; a phone draws a tile further in from its
# zoom-12 one. Lines every 20 m in the zoom-12 tiles, wider apart further out.
#
#   terrain.py <heights.pmtiles> <out.mbtiles>
#
# The heights file is what `pmtiles extract <Mapterhorn planet> --region=<shape> --maxzoom=12`
# gives; the result becomes a PMTiles file with `pmtiles convert`. Needs numpy, Pillow (with WebP)
# and contourpy (Debian: python3-numpy python3-pil python3-contourpy).

import gzip
import io
import json
import math
import os
import sqlite3
from multiprocessing import Pool
import sys

import contourpy
import numpy as np
from PIL import Image

EXTENT = 4096
# Height between lines, and between those that carry their number, at each zoom. The phone shows
# every 100 m of the zoom-12 lines at 12 and 13, and all of them, 20 m apart, from 14 in.
STEPS = {12: (20, 100), 11: (200, 1000), 10: (500, 1000), 9: (500, 1000), 8: (1000, 1000)}
# Light from the north-west, 45° up; slopes darker below these, lighter above the last.
AZIMUTH = math.radians(315)
ALTITUDE = math.radians(45)
BANDS = [('darker', 0.0, 0.32), ('dark', 0.32, 0.55), ('light', 0.86, 1.01)]
EARTH = 40075016.686


# --- PMTiles, read (spec version 3) -----------------------------------------------------------------

def varint(buf, pos):
    out = shift = 0
    while True:
        b = buf[pos]
        pos += 1
        out |= (b & 0x7F) << shift
        if b < 0x80:
            return out, pos
        shift += 7


def unpack(data, compression):
    if compression == 2:
        return gzip.decompress(data)
    if compression in (0, 1):
        return data
    raise ValueError('compression not known')


def directory(data):
    n, pos = varint(data, 0)
    ids, runs, lengths, offsets = [], [], [], []
    last = 0
    for _ in range(n):
        d, pos = varint(data, pos)
        last += d
        ids.append(last)
    for _ in range(n):
        v, pos = varint(data, pos)
        runs.append(v)
    for _ in range(n):
        v, pos = varint(data, pos)
        lengths.append(v)
    for i in range(n):
        v, pos = varint(data, pos)
        offsets.append(offsets[i - 1] + lengths[i - 1] if v == 0 and i > 0 else v - 1)
    return list(zip(ids, runs, lengths, offsets))


def zxy(tile_id):
    """A tile's zoom and place from its id (Hilbert order within each zoom)."""
    z = 0
    acc = 0
    while True:
        count = 1 << (2 * z)
        if tile_id < acc + count:
            break
        acc += count
        z += 1
    pos = tile_id - acc
    n = 1 << z
    x = y = 0
    s = 1
    t = pos
    while s < n:
        rx = 1 & (t // 2)
        ry = 1 & (t ^ rx)
        if ry == 0:
            if rx == 1:
                x = s - 1 - x
                y = s - 1 - y
            x, y = y, x
        x += s * rx
        y += s * ry
        t //= 4
        s *= 2
    return z, x, y


def tiles(path):
    """Every tile of a PMTiles file: (z, x, y, bytes)."""
    with open(path, 'rb') as f:
        head = f.read(127)
        if head[:7] != b'PMTiles' or head[7] != 3:
            raise ValueError('not a PMTiles file of version 3')
        n = lambda at: int.from_bytes(head[at:at + 8], 'little')
        root_at, root_len, leaf_at, data_at = n(8), n(16), n(40), n(56)
        compression = head[97]

        def walk(at, length):
            f.seek(at)
            for tid, run, size, off in directory(unpack(f.read(length), compression)):
                if run == 0:
                    yield from walk(leaf_at + off, size)
                    continue
                f.seek(data_at + off)
                data = f.read(size)
                for k in range(run):
                    yield (*zxy(tid + k), data)

        yield from walk(root_at, root_len)


# --- Heights, lines, shade ----------------------------------------------------------------------------

def heights(data):
    rgb = np.asarray(Image.open(io.BytesIO(data)).convert('RGB'), dtype=np.float32)
    h = rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768
    return np.where(h < -500, 0, h)


def smooth(a, times=1):
    for _ in range(times):
        p = np.pad(a, 1, mode='edge')
        a = (p[:-2, :-2] + p[:-2, 1:-1] + p[:-2, 2:] + p[1:-1, :-2] + p[1:-1, 1:-1] + p[1:-1, 2:] + p[2:, :-2] + p[2:, 1:-1] + p[2:, 2:]) / 9
    return a


def lat_of(z, y):
    n = math.pi - 2 * math.pi * (y + 0.5) / (1 << z)
    return math.degrees(math.atan(math.sinh(n)))


def simplify(points, tolerance):
    """Douglas-Peucker on an (n, 2) array."""
    if len(points) < 3:
        return points
    keep = np.zeros(len(points), dtype=bool)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        if b <= a + 1:
            continue
        seg = points[b] - points[a]
        norm = math.hypot(seg[0], seg[1])
        rel = points[a + 1:b] - points[a]
        dist = np.abs(seg[0] * rel[:, 1] - seg[1] * rel[:, 0]) / norm if norm > 0 else np.hypot(rel[:, 0], rel[:, 1])
        i = int(np.argmax(dist))
        if dist[i] > tolerance:
            keep[a + 1 + i] = True
            stack.append((a, a + 1 + i))
            stack.append((a + 1 + i, b))
    return points[keep]


def to_tile(points, size):
    """Pixel places to whole tile units, the repeated ones left out."""
    q = np.rint(points * (EXTENT / size)).astype(np.int64)
    if len(q) > 1:
        same = np.all(q[1:] == q[:-1], axis=1)
        q = np.concatenate([q[:1], q[1:][~same]])
    return q


def contour_lines(h, z):
    step, index = STEPS[z]
    size = h.shape[0]
    low = math.ceil(float(h.min()) / step) * step
    high = math.floor(float(h.max()) / step) * step
    if high < low or high <= 0:
        return []
    gen = contourpy.contour_generator(z=smooth(h, 1), line_type='Separate')
    out = []
    for level in range(max(low, step), high + 1, step):
        for line in gen.lines(level):
            if len(line) < 3:
                continue
            q = to_tile(simplify(line, 0.35), size)
            if len(q) >= 2:
                out.append((level, 1 if level % index == 0 else 0, q))
    return out


def shade_areas(h, z, y):
    size = h.shape[0]
    metres = EARTH * math.cos(math.radians(lat_of(z, y))) / ((1 << z) * size)
    g = smooth(h, 2)
    dy, dx = np.gradient(g, metres)
    slope = np.arctan(np.hypot(dx, dy))
    aspect = np.arctan2(-dx, dy)
    lit = np.sin(ALTITUDE) * np.cos(slope) + np.cos(ALTITUDE) * np.sin(slope) * np.cos(AZIMUTH - aspect)
    lit = smooth(np.clip(lit, 0, 1), 2)
    gen = contourpy.contour_generator(z=lit, fill_type='OuterOffset')
    out = []
    for kind, low, high in BANDS:
        outers, offsets = gen.filled(low, high)
        for points, cuts in zip(outers, offsets):
            rings = []
            for a, b in zip(cuts[:-1], cuts[1:]):
                ring = simplify(points[a:b], 0.6)
                q = to_tile(ring, size)
                if len(q) >= 4:
                    rings.append(q)
            if rings and abs(area(rings[0])) >= 64 * 64:
                out.append((kind, rings))
    return out


def area(ring):
    x, y = ring[:, 0], ring[:, 1]
    return float(np.sum(x[:-1] * y[1:] - x[1:] * y[:-1])) / 2


# --- Vector tiles, written (as lib/mvt.ts reads them) -------------------------------------------------

def put_varint(out, v):
    while v >= 0x80:
        out.append((v & 0x7F) | 0x80)
        v >>= 7
    out.append(v)


def zig(v):
    return (v << 1) ^ (v >> 63)


def field(out, number, data):
    put_varint(out, (number << 3) | 2)
    put_varint(out, len(data))
    out.extend(data)


def geometry(rings, closed):
    out = []
    cx = cy = 0
    for ring in rings:
        pts = ring[:-1] if closed and len(ring) > 1 and np.all(ring[0] == ring[-1]) else ring
        put_varint(out, (1 & 7) | (1 << 3))
        put_varint(out, zig(int(pts[0][0]) - cx))
        put_varint(out, zig(int(pts[0][1]) - cy))
        cx, cy = int(pts[0][0]), int(pts[0][1])
        put_varint(out, (2 & 7) | ((len(pts) - 1) << 3))
        for x, y in pts[1:]:
            put_varint(out, zig(int(x) - cx))
            put_varint(out, zig(int(y) - cy))
            cx, cy = int(x), int(y)
        if closed:
            put_varint(out, 7 | (1 << 3))
    return out


def layer(name, features, keys, values):
    out = []
    put_varint(out, (15 << 3) | 0)
    put_varint(out, 2)
    field(out, 1, name.encode())
    for kind, tags, geom in features:
        f = []
        tag_bytes = []
        for t in tags:
            put_varint(tag_bytes, t)
        field(f, 2, tag_bytes)
        put_varint(f, (3 << 3) | 0)
        put_varint(f, kind)
        field(f, 4, geom)
        field(out, 2, f)
    for k in keys:
        field(out, 3, k.encode())
    for v in values:
        val = []
        if isinstance(v, str):
            field(val, 1, v.encode())
        else:
            put_varint(val, (4 << 3) | 0)
            put_varint(val, v)
        field(out, 4, val)
    put_varint(out, (5 << 3) | 0)
    put_varint(out, EXTENT)
    return out


def terrain_tile(z, y, h):
    out = bytearray()
    # Shade first: drawn under the lines.
    values = ['darker', 'dark', 'light']
    shade = [(3, [0, values.index(kind)], geometry(rings, True)) for kind, rings in shade_areas(h, z, y)]
    if shade:
        out.extend(field_bytes(3, layer('shade', shade, ['kind'], values)))
    lines = contour_lines(h, z)
    if lines:
        # Values: the heights, then 0 and 1 for index, the tags made once the heights are all known.
        heights_seen = sorted({level for level, _, _ in lines})
        values_at = {level: i for i, level in enumerate(heights_seen)}
        flag = len(heights_seen)
        feats = [(2, [0, values_at[level], 1, flag + idx], geometry([q], False)) for level, idx, q in lines]
        out.extend(field_bytes(3, layer('contour', feats, ['ele', 'index'], heights_seen + [0, 1])))
    return bytes(out)


def field_bytes(number, data):
    out = []
    field(out, number, data)
    return bytes(out)


# --- MBTiles, written ---------------------------------------------------------------------------------

def made(tile):
    z, x, y, data = tile
    out = terrain_tile(z, y, heights(data))
    return (z, x, y, gzip.compress(out, 6) if out else None)


def batches(src, size=64):
    batch = []
    for z, x, y, data in tiles(src):
        if z in STEPS:
            batch.append((z, x, y, data))
            if len(batch) >= size:
                yield batch
                batch = []
    if batch:
        yield batch


def main():
    src, dst = sys.argv[1], sys.argv[2]
    db = sqlite3.connect(dst)
    db.executescript('CREATE TABLE metadata (name TEXT, value TEXT); CREATE TABLE tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB); CREATE UNIQUE INDEX t ON tiles (zoom_level, tile_column, tile_row);')
    west = south = 180.0
    east = north = -180.0
    count = 0
    # A few tiles at a time on every core but one: the heights are never all in memory.
    with Pool(max(1, (os.cpu_count() or 2) - 1)) as pool:
        for batch in batches(src):
            for z, x, y, data in pool.map(made, batch):
                if not data:
                    continue
                db.execute('INSERT OR REPLACE INTO tiles VALUES (?, ?, ?, ?)', (z, x, (1 << z) - 1 - y, data))
                count += 1
                n = 1 << z
                west = min(west, x / n * 360 - 180)
                east = max(east, (x + 1) / n * 360 - 180)
                north = max(north, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n)))))
                south = min(south, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (y + 1) / n)))))
    layers = [{'id': 'contour', 'fields': {'ele': 'Number', 'index': 'Number'}}, {'id': 'shade', 'fields': {'kind': 'String'}}]
    meta = {
        'name': 'terrain', 'format': 'pbf', 'type': 'overlay', 'minzoom': str(min(STEPS)), 'maxzoom': str(max(STEPS)),
        'bounds': f'{west:.5f},{south:.5f},{east:.5f},{north:.5f}', 'attribution': '© Mapterhorn',
        'json': json.dumps({'vector_layers': layers}),
    }
    db.executemany('INSERT INTO metadata VALUES (?, ?)', list(meta.items()))
    db.commit()
    db.close()
    print(count)


if __name__ == '__main__':
    main()
