#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.
#
# Maps cut when asked (#256): a phone names a country or a region from /maps/places.json (or a
# circle around a point), the server cuts that shape out of the world map Protomaps builds from
# OpenStreetMap (pmtiles extract, reading only the pieces it needs: the world is never kept here),
# and the phone fetches the file as it fetches any map, checked against its SHA-256. A file is
# deleted an hour after the phone says it has it, or a day after it was made, whichever is first;
# the same ask within that time gets the same file. Nothing is written of who asked, only how many
# asks an address made today, kept in memory, to stop one address taking all the cuts: 60 size
# questions and 10 cuts a day (behind Tor, an address is an exit, which many share).
#
# Listens on 127.0.0.1 only; nginx in front (/maps/cut/ -> here) adds TLS and the address
# (X-Real-IP). Python's standard library only. Settings in the environment (see erevos-maps-cut.service).
#
#   POST /plan  {"place": id} | {"around": [lat, lon, km]}      -> {"sizes": {"15": bytes, ...}, "most": bytes}
#   POST /start {"place": id} | {"around": [...]}, "maxZoom": z -> {"job": id}
#   GET  /job/<id>   -> {"state": "queued", "ahead": n} | {"state": "cutting"} | {"state": "failed"}
#                       | {"state": "ready", "vector": [map]}  (map as in /maps/index.json)
#   POST /done/<id>  -> the phone has it
#
# The lie of the land (#259): the same asks with "terrain": true (and a box, {"bounds": [w, s, e, n]},
# for a map the phone already has) cut the heights Mapterhorn gathers from open sources to zoom 12
# instead, and terrain.py makes of them a vector map of contour lines and shaded slopes. Its plan
# has one size, {"12": about}, and the map it gives has "terrain": true.

import hashlib
import hmac
import ipaddress
import json
import math
import os
import re
import secrets
import shutil
import subprocess
import sys
import threading
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DIR = os.environ.get('MAPS_DIR', '/srv/erevos-maps')
OUT = os.path.join(DIR, 'cut')
SHAPES = os.path.join(DIR, 'places', 'shapes')
PLACES = os.path.join(DIR, 'places.json')
PMTILES = os.environ.get('PMTILES', '/usr/local/bin/pmtiles')
BUILDS = os.environ.get('MAPS_BUILDS', 'https://build.protomaps.com')
HEIGHTS = os.environ.get('MAPS_HEIGHTS', 'https://download.mapterhorn.com/planet.pmtiles')
TERRAIN_PY = os.environ.get('MAPS_TERRAIN_PY', '/opt/erevos-maps/terrain.py')
# The lie of the land made from the heights is about this much of their size (measured: 0.18 on
# Olympus, a mountain; flatter land gives less).
TERRAIN_SHARE = 0.25
TERRAIN_ZOOM = 12
BOX_MOST = 15.0
# The lie of the land takes far more work than a cut: fewer a day from one address, and heights
# of at most this much (Greece is 0.72 GB).
TERRAIN_PER_DAY = int(os.environ.get('MAPS_TERRAIN_PER_DAY', '3'))
HEIGHTS_MOST = int(os.environ.get('MAPS_HEIGHTS_MOST', str(int(1.5 * 1024 ** 3))))
PORT = int(os.environ.get('MAPS_CUT_PORT', '8790'))
URL_BASE = '/maps/cut/out/'
MOST = int(os.environ.get('MAPS_CUT_MOST', str(4 * 1024 ** 3)))       # largest file cut
KEEP_FREE = int(os.environ.get('MAPS_KEEP_FREE', str(15 * 1024 ** 3)))  # disk always left free
PER_DAY = int(os.environ.get('MAPS_CUT_PER_DAY', '10'))                 # starts per address a day
PLANS_PER_DAY = int(os.environ.get('MAPS_PLAN_PER_DAY', '60'))           # sizes asked per address a day
AROUND_KM = (10, 25, 50, 100)
DRY_TIME = 120
QUEUE_MOST = 20
ZOOMS = [15, 14, 13, 12, 11, 10, 9, 8]
KEEP_MADE = 24 * 3600
KEEP_TAKEN = 3600
CUT_TIME = 3 * 3600

lock = threading.Lock()
wake = threading.Condition(lock)
jobs = {}        # id -> {state, ask, made, taken, size, sha256, file}
queue = []       # ids waiting
plans = {}       # key -> (when, sizes)
asks = {}        # (day, address) -> count of starts
terrain_asks = {}  # (day, address) -> count of lie-of-the-land starts
plan_asks = {}   # (day, address) -> count of sizes asked
# At most two size questions to the world map at once; others wait their turn or are told busy.
dry_slots = threading.BoundedSemaphore(2)
# Job ids come from what was asked and this, so the same ask gets the same file, and no one outside
# can tell from an id what was asked, or end another's job.
SECRET = secrets.token_bytes(32)
build = {'name': None, 'url': None, 'major': None, 'checked': 0.0}

places = json.load(open(PLACES, encoding='utf-8'))
by_id = {c['id']: c for c in places['countries']}
by_id.update({r['id']: r for r in places['regions']})


def log(*words):
    print(*words, flush=True)


# ---- the world map: the newest build Protomaps keeps (it keeps a week of them) ----

def newest_build():
    today = datetime.now(timezone.utc)
    for back in range(8):
        name = (today - timedelta(days=back)).strftime('%Y%m%d')
        url = f'{BUILDS}/{name}.pmtiles'
        try:
            with urllib.request.urlopen(urllib.request.Request(url, method='HEAD', headers={'User-Agent': 'erevos-maps-cut'}), timeout=20) as r:
                if r.status == 200:
                    return name, url
        except Exception:
            continue
    return None, None


def schema_major(url):
    """The basemap's major version, from the build's metadata: the app draws protomaps-4."""
    try:
        out = subprocess.run([PMTILES, 'show', url, '--metadata'], capture_output=True, text=True, timeout=120).stdout
        version = json.loads(out).get('version', '')
        return int(str(version).split('.')[0])
    except Exception:
        return None


def world():
    with lock:
        fresh = build['url'] and time.time() - build['checked'] < 6 * 3600
    if fresh:
        return build['url']
    name, url = newest_build()
    if name:
        major = schema_major(url)
        with lock:
            if build['name'] != name:
                log('world map', name, 'schema', major)
            build.update(name=name, url=url, major=major, checked=time.time())
    return build['url']


# ---- what is asked ----

class Refused(Exception):
    def __init__(self, code, why):
        super().__init__(why)
        self.code, self.why = code, why


def area(ask):
    """(key, bounds, shape or None, names) of an ask, checked."""
    if isinstance(ask.get('place'), str):
        pid = ask['place']
        place = by_id.get(pid)
        path = os.path.join(SHAPES, pid + '.json')
        if not place or not re.fullmatch(r'[A-Z0-9]{3}(-\d{1,12})?', pid) or not os.path.exists(path):
            raise Refused(404, 'no such place')
        return f'p:{pid}', place['b'], path, place['n']
    around = ask.get('around')
    if isinstance(around, list) and len(around) == 3 and all(isinstance(v, (int, float)) for v in around):
        # Rounded to some 5 km and to the four widths the app offers, so the same few asks come again.
        lat, lon, km = (round(float(around[0]) * 20) / 20, round(float(around[1]) * 20) / 20, int(around[2]))
        if not (-85 <= lat <= 85 and -180 <= lon <= 180 and km in AROUND_KM):
            raise Refused(400, 'bad circle')
        dlat = km / 111.0
        dlon = km / (111.0 * max(0.05, math.cos(math.radians(lat))))
        b = [round(max(-180, lon - dlon), 4), round(max(-85, lat - dlat), 4), round(min(180, lon + dlon), 4), round(min(85, lat + dlat), 4)]
        return f'a:{lat},{lon},{km}', b, None, {'en': f'{lat}, {lon}'}
    box = ask.get('bounds')
    if isinstance(box, list) and len(box) == 4 and all(isinstance(v, (int, float)) for v in box):
        # A map the phone has, by its box: rounded to some 5 km, at most 15° each way.
        w, so, e, n = (round(float(v) * 20) / 20 for v in box)
        w, e = max(-180.0, w), min(180.0, e)
        so, n = max(-85.0, so), min(85.0, n)
        if not (w < e and so < n and e - w <= BOX_MOST and n - so <= BOX_MOST):
            raise Refused(400, 'bad box')
        return f'b:{w},{so},{e},{n}', [w, so, e, n], None, {'en': f'{so}, {w}'}
    raise Refused(400, 'no place')


def extract_args(url, b, shape, zoom, out):
    where = [f'--region={shape}'] if shape else ['--bbox=' + ','.join(str(v) for v in b)]
    return [PMTILES, 'extract', url, out, *where, f'--maxzoom={zoom}', '--download-threads=4']


SIZE = re.compile(r'([\d.]+)\s*(B|kB|KB|MB|GB|TB|KiB|MiB|GiB|TiB)\b')
UNIT = {'B': 1, 'kB': 1e3, 'KB': 1e3, 'MB': 1e6, 'GB': 1e9, 'TB': 1e12, 'KiB': 1024, 'MiB': 1024 ** 2, 'GiB': 1024 ** 3, 'TiB': 1024 ** 4}


def dry_size(url, b, shape, zoom):
    """The bytes a cut takes, from pmtiles extract --dry-run (the transfer it reports)."""
    run = subprocess.run(extract_args(url, b, shape, zoom, '/dev/null') + ['--dry-run'], capture_output=True, text=True, timeout=DRY_TIME)
    text = run.stdout + run.stderr
    # «Extract transferred 38 MB (overfetch 0.05) for an archive size of 36 MB»
    found = re.search(r'archive size of\s+' + SIZE.pattern, text)
    if not found:
        raise RuntimeError('no size in: ' + text[-400:])
    return int(float(found.group(1)) * UNIT[found.group(2)])


def who(address):
    """An address as counted: IPv4 as it is, IPv6 by its /64, which one home or machine holds whole."""
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return address
    if ip.version == 6 and ip.ipv4_mapped:
        return str(ip.ipv4_mapped)  # an IPv4 address as a socket open to both sees it
    return str(ipaddress.ip_network(f'{ip}/64', strict=False)) if ip.version == 6 else str(ip)


def count(table, address, most):
    """One more ask from this address today, refused past `most`. Called with the lock held."""
    address = who(address)
    day = datetime.now(timezone.utc).strftime('%Y%m%d')
    for old in [k for k in table if k[0] != day]:
        del table[old]
    if table.get((day, address), 0) >= most:
        raise Refused(429, 'enough today')
    table[(day, address)] = table.get((day, address), 0) + 1


def plan(ask, address):
    key, b, shape, _ = area(ask)
    terrain = ask.get('terrain') is True
    url = HEIGHTS if terrain else world()
    if not url:
        raise Refused(503, 'no world map')
    if terrain:
        key = 't|' + key
    with lock:
        held = plans.get((key, build['name']))
        if held and time.time() - held[0] < 24 * 3600:
            return held[1]
        count(plan_asks, address, PLANS_PER_DAY)
    if not dry_slots.acquire(timeout=30):
        raise Refused(503, 'busy')
    try:
        sizes = {}
        if terrain:
            # What is fetched is the heights; what the phone gets, the lines and shade made of them.
            heights = dry_size(url, b, shape, TERRAIN_ZOOM)
            sizes[str(TERRAIN_ZOOM)] = max(1, int(heights * TERRAIN_SHARE))
            sizes['heights'] = heights
        else:
            for zoom in ZOOMS:
                size = dry_size(url, b, shape, zoom)
                sizes[str(zoom)] = size
                if size <= MOST // 4:
                    break  # less detail only makes it smaller still
    finally:
        dry_slots.release()
    with lock:
        plans[(key, build['name'])] = (time.time(), sizes)
    return sizes


def start(ask, address):
    sizes = plan(ask, address)
    zoom = ask.get('maxZoom')
    if ask.get('terrain') is True:
        zoom = TERRAIN_ZOOM
    if not isinstance(zoom, int) or str(zoom) not in sizes:
        raise Refused(400, 'bad zoom')
    if sizes[str(zoom)] > MOST or (ask.get('terrain') is True and sizes.get('heights', 0) > HEIGHTS_MOST):
        raise Refused(413, 'too large')
    key, b, shape, names = area(ask)
    terrain = ask.get('terrain') is True
    with lock:
        jid = hmac.new(SECRET, f'{"t|" if terrain else ""}{key}|{zoom}|{build["name"]}'.encode(), hashlib.sha256).hexdigest()[:32]
        job = jobs.get(jid)
        if job and job['state'] in ('queued', 'cutting', 'ready'):
            job['taken'] = None
            return jid
        if len(queue) >= QUEUE_MOST:
            raise Refused(503, 'busy')
        if terrain:
            count(terrain_asks, address, TERRAIN_PER_DAY)
        count(asks, address, PER_DAY)
        jobs[jid] = {'state': 'queued', 'b': b, 'shape': shape, 'names': names, 'zoom': zoom, 'url': HEIGHTS if terrain else build['url'],
                     'name': build['name'], 'need': sizes['heights'] * 2 if terrain else sizes[str(zoom)], 'made': None, 'taken': None,
                     'terrain': terrain}
        queue.append(jid)
        wake.notify()
    return jid


def job_state(jid):
    with lock:
        job = jobs.get(jid)
        if not job:
            raise Refused(404, 'no such job')
        if job['state'] == 'queued':
            return {'state': 'queued', 'ahead': queue.index(jid) if jid in queue else 0}
        if job['state'] != 'ready':
            return {'state': job['state']}
        if job.get('terrain'):
            return {'state': 'ready', 'vector': [{
                'id': 'terrain-' + jid[:12], 'names': job['names'], 'url': URL_BASE + jid + '.pmtiles', 'size': job['size'],
                'sha256': job['sha256'], 'bounds': job['b'], 'minZoom': 8, 'maxZoom': TERRAIN_ZOOM, 'format': 'mvt',
                'schema': 'erevos-terrain-1', 'terrain': True, 'built': 'mapterhorn'}]}
        return {'state': 'ready', 'vector': [{
            'id': 'cut-' + jid[:12], 'names': job['names'], 'url': URL_BASE + jid + '.pmtiles', 'size': job['size'],
            'sha256': job['sha256'], 'bounds': job['b'], 'minZoom': 0, 'maxZoom': job['zoom'], 'format': 'mvt',
            'schema': f'protomaps-{build["major"]}', 'built': job['name']}]}


def done(jid):
    with lock:
        job = jobs.get(jid)
        if not job:
            raise Refused(404, 'no such job')
        if job['state'] == 'ready':
            job['taken'] = time.time()


# ---- cutting, one at a time ----

def worker():
    while True:
        with lock:
            while not queue:
                wake.wait()
            jid = queue[0]
            job = jobs[jid]
            job['state'] = 'cutting'
        out = os.path.join(OUT, jid + '.pmtiles')
        ok = False
        try:
            if shutil.disk_usage(OUT).free < KEEP_FREE + job['need']:
                raise RuntimeError('disk')
            if job.get('terrain'):
                make_terrain(job, out + '.part')
            else:
                run = subprocess.run(['nice', *extract_args(job['url'], job['b'], job['shape'], job['zoom'], out + '.part')],
                                     capture_output=True, text=True, timeout=CUT_TIME)
                if run.returncode != 0:
                    raise RuntimeError(run.stderr[-400:])
            h = hashlib.sha256()
            with open(out + '.part', 'rb') as f:
                for piece in iter(lambda: f.read(1 << 20), b''):
                    h.update(piece)
            os.chmod(out + '.part', 0o644)
            os.replace(out + '.part', out)
            with lock:
                job.update(state='ready', size=os.path.getsize(out), sha256=h.hexdigest(), made=time.time())
            ok = True
            log('cut', jid[:8], job['zoom'], os.path.getsize(out))
        except Exception as e:  # noqa: BLE001
            log('cut failed', jid[:8], str(e)[:300])
            for left in (out + '.part', out + '.heights', out + '.mbtiles'):
                try:
                    os.remove(left)
                except OSError:
                    pass
        with lock:
            if not ok:
                job['state'] = 'failed'
                job['made'] = time.time()
            queue.pop(0)


def make_terrain(job, part):
    """The heights cut, the lines and shade made of them (terrain.py), into one PMTiles file."""
    heights = part.replace('.part', '.heights')
    mbtiles = part.replace('.part', '.mbtiles')
    try:
        steps = [
            ['nice', *extract_args(job['url'], job['b'], job['shape'], TERRAIN_ZOOM, heights)],
            ['nice', sys.executable, '-I', TERRAIN_PY, heights, mbtiles],
            ['nice', PMTILES, 'convert', mbtiles, part],
        ]
        for step in steps:
            run = subprocess.run(step, capture_output=True, text=True, timeout=CUT_TIME)
            if run.returncode != 0:
                raise RuntimeError(run.stderr[-400:])
    finally:
        for left in (heights, mbtiles):
            try:
                os.remove(left)
            except OSError:
                pass


def sweeper():
    while True:
        time.sleep(300)
        now = time.time()
        with lock:
            for jid, job in list(jobs.items()):
                gone = job['made'] and (now - job['made'] > KEEP_MADE or (job['taken'] and now - job['taken'] > KEEP_TAKEN))
                if gone and job['state'] in ('ready', 'failed'):
                    try:
                        os.remove(os.path.join(OUT, jid + '.pmtiles'))
                    except OSError:
                        pass
                    del jobs[jid]
            for key in [k for k, v in plans.items() if now - v[0] > 24 * 3600]:
                del plans[key]
        # A file no job knows of (after a restart) is left at most a day.
        for name in os.listdir(OUT):
            path = os.path.join(OUT, name)
            if now - os.path.getmtime(path) > KEEP_MADE:
                try:
                    os.remove(path)
                except OSError:
                    pass


# ---- HTTP ----

class Handler(BaseHTTPRequestHandler):
    server_version = 'erevos-maps-cut'
    sys_version = ''

    def log_message(self, *args):
        pass  # no addresses in the log

    def answer(self, code, body):
        data = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def body(self):
        length = int(self.headers.get('Content-Length') or 0)
        if length <= 0 or length > 4096:
            raise Refused(400, 'bad body')
        try:
            ask = json.loads(self.rfile.read(length))
        except ValueError:
            raise Refused(400, 'bad body')
        if not isinstance(ask, dict):
            raise Refused(400, 'bad body')
        return ask

    def handle_any(self, fn):
        try:
            self.answer(200, fn())
        except Refused as r:
            self.answer(r.code, {'error': r.why})
        except Exception as e:  # noqa: BLE001
            log('error', str(e)[:300])
            self.answer(500, {'error': 'failed'})

    def do_POST(self):
        address = self.headers.get('X-Real-IP') or self.client_address[0]
        if self.path == '/plan':
            self.handle_any(lambda: {'sizes': plan(self.body(), address), 'most': MOST})
        elif self.path == '/start':
            self.handle_any(lambda: {'job': start(self.body(), address)})
        elif re.fullmatch(r'/done/[0-9a-f]{32}', self.path):
            self.handle_any(lambda: done(self.path[6:]) or {})
        else:
            self.answer(404, {'error': 'not found'})

    def do_GET(self):
        if re.fullmatch(r'/job/[0-9a-f]{32}', self.path):
            self.handle_any(lambda: job_state(self.path[5:]))
        else:
            self.answer(404, {'error': 'not found'})


def main():
    os.makedirs(OUT, exist_ok=True)
    for name in os.listdir(OUT):
        if name.endswith('.part'):
            os.remove(os.path.join(OUT, name))
    threading.Thread(target=worker, daemon=True).start()
    threading.Thread(target=sweeper, daemon=True).start()
    threading.Thread(target=world, daemon=True).start()
    log('maps-cut on 127.0.0.1:%d, %d places' % (PORT, len(by_id)))
    ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()


if __name__ == '__main__':
    sys.exit(main())
