// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The computer app's fetching of HLS streams for the page's hls.js (desktop/stream.js): a
// playlist's links are made addresses of the shell, each by a number, and only those are fetched,
// over https only, with the User-Agent "Erevos" and the page's Range alone, and only from addresses
// of the internet, each name looked up once. The lookup and the one request to the address checked
// are played here by stand-ins: names resolve as NAMES says, and each request goes to a local server.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { createServer, request as httpRequest, type IncomingHttpHeaders, type IncomingMessage, type Server } from 'node:http';
import { createRequire } from 'node:module';
import { createServer as createTcpServer, type AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';

type StreamsType = {
  add: (url: unknown) => string | null;
  forget: (token: string) => void;
  clear: () => void;
  request: (request: Request, url: URL) => Promise<Response>;
  serve: (request: Request, rest: string) => Promise<Response>;
};
const require = createRequire(import.meta.url);
const { Streams, rewritePlaylist, isPlaylist, publicAddress, vetted, pinned, askPinned } = require('../../desktop/stream.js') as {
  Streams: new (origin: string, options?: { resolve?: (host: string) => Promise<string[]>; ask?: (options: Asked) => Promise<IncomingMessage> }) => StreamsType;
  publicAddress: (address: unknown) => boolean;
  vetted: (host: string, resolve: (host: string) => Promise<string[]>) => Promise<string[]>;
  askPinned: (options: Asked) => Promise<IncomingMessage>;
  pinned: (address: string) => (host: string, options: unknown, callback?: unknown) => void;
  rewritePlaylist: (text: string, base: string, address: (link: string) => string | null) => string;
  isPlaylist: (head: Uint8Array) => boolean;
};

type Asked = { url: string; address: string; headers: Record<string, string>; signal: AbortSignal };

const ORIGIN = 'app://erevos';
// What each name resolves to: the stream's servers are on the internet; the rest are not, or only
// in part (a name that gives one address of the internet and one of the home network).
const NAMES: Record<string, string[]> = {
  'site.example': ['93.184.215.14'],
  'cdn.example': ['2606:2800:21f:cb07:6820:80da:af6b:8b2c', '93.184.215.14'],
  'other.example': ['151.101.1.69'],
  'home.example': ['192.168.1.1'],
  'local.example': ['127.0.0.1'],
  'ula.example': ['fd12:3456:789a::1'],
  'mapped.example': ['::ffff:10.0.0.1'],
  'both.example': ['93.184.215.14', '10.0.0.7'],
};
const looked: string[] = [];
const resolve = async (host: string) => {
  looked.push(host);
  const found = NAMES[host];
  if (!found) throw new Error('ENOTFOUND');
  return found;
};
const SEGMENT = Buffer.from(Array.from({ length: 1000 }, (_, i) => i % 251));

// What the server was asked: the path and the headers.
const asked: { path: string; headers: IncomingHttpHeaders }[] = [];
let server: Server;
let port = 0;

before(async () => {
  server = createServer((req, res) => {
    asked.push({ path: req.url ?? '', headers: req.headers });
    const path = req.url ?? '';
    if (path === '/live/master.m3u8') {
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
      res.end('﻿#EXTM3U\r\n#EXT-X-STREAM-INF:BANDWIDTH=800000\r\nlow/index.m3u8\r\n#EXT-X-STREAM-INF:BANDWIDTH=2000000\r\nhttps://other.example/high.m3u8?sig=a%20b\r\n');
    } else if (path === '/live/low/index.m3u8') {
      // Moved: its links are relative to where it is now.
      res.writeHead(302, { Location: 'https://cdn.example/moved/index.m3u8' });
      res.end();
    } else if (path === '/moved/index.m3u8') {
      // A type that says nothing: the answer's start tells.
      res.setHeader('Content-Type', 'text/plain');
      res.end(
        '#EXTM3U\n#EXT-X-TARGETDURATION:6\n#EXT-X-MAP:URI="init.mp4"\n#EXT-X-KEY:METHOD=AES-128,URI="/keys/1",IV=0x00\n#EXTINF:6,\nseg1.ts\n#EXT-X-BYTERANGE:500@0\n#EXTINF:6,\nseg2.ts\n# a comment\nhttp://plain.example/seg3.ts\n',
      );
    } else if (path === '/moved/seg1.ts' || path === '/moved/seg2.ts') {
      const range = /^bytes=(\d+)-(\d+)$/.exec(String(req.headers.range ?? ''));
      if (range) {
        const [start, end] = [Number(range[1]), Number(range[2])];
        res.writeHead(206, { 'Content-Type': 'text/html', 'Content-Range': `bytes ${start}-${end}/${SEGMENT.length}`, 'Set-Cookie': 'a=b' });
        res.end(SEGMENT.subarray(start, end + 1));
      } else {
        res.writeHead(200, { 'Content-Type': 'video/mp2t', 'Set-Cookie': 'a=b' });
        res.end(SEGMENT);
      }
    } else if (path === '/down.m3u8') {
      res.writeHead(302, { Location: 'http://cdn.example/moved/index.m3u8' });
      res.end();
    } else if (path === '/to-home.m3u8') {
      res.writeHead(302, { Location: 'https://home.example/x.m3u8' });
      res.end();
    } else if (path === '/to-loopback.m3u8') {
      res.writeHead(307, { Location: 'https://[::1]/x.m3u8' });
      res.end();
    } else if (path === '/inside.m3u8') {
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
      res.end('#EXTM3U\n#EXTINF:6,\nhttps://192.168.1.1/a.ts\n#EXTINF:6,\nhttps://local.example/b.ts\n#EXTINF:6,\nhttps://both.example/c.ts\n#EXTINF:6,\nhttps://[::ffff:127.0.0.1]/d.ts\n#EXTINF:6,\nhttps://0x7f.1/e.ts\n#EXTINF:6,\nhttps://cdn.example/moved/seg1.ts\n');
    } else if (path === '/huge.m3u8') {
      res.write('#EXTM3U\n');
      const line = `#EXTINF:1,\n${'x'.repeat(1000)}.ts\n`;
      for (let i = 0; i < 5000; i += 1) res.write(line);
      res.end();
    } else {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = (server.address() as AddressInfo).port;
});

after(() => {
  server.close();
});

/** The one request to a checked address, made to the local server; what it was asked, kept. */
const requests: Asked[] = [];
const ask = (options: Asked) =>
  new Promise<IncomingMessage>((done, fail) => {
    requests.push(options);
    const host = new URL(options.url).hostname.replace(/^\[|\]$/g, '');
    // Only an address its name resolved to, or the link's own.
    assert.ok((NAMES[host] ?? [host]).includes(options.address), `${options.address} for ${host}`);
    const target = new URL(options.url);
    const req = httpRequest({ host: '127.0.0.1', port, path: target.pathname + target.search, headers: options.headers, signal: options.signal }, done);
    req.on('error', fail);
    req.end();
  });

const made = () => new Streams(ORIGIN, { resolve, ask });
const get = (streams: StreamsType, address: string, headers: Record<string, string> = {}) =>
  streams.serve(new Request(address, { headers }), address.slice(`${ORIGIN}/__stream/`.length));
const linksOf = (playlist: string) => playlist.split('\n').filter((line) => line && !line.startsWith('#'));

test('a playlist names its https links as addresses of the shell, and leaves the rest', () => {
  let n = 0;
  const seen: string[] = [];
  const address = (link: string) => {
    seen.push(link);
    return `app://erevos/__stream/t/${n++}`;
  };
  const text =
    '﻿#EXTM3U\r\n#EXT-X-SESSION-KEY:METHOD=AES-128,URI="k.bin"\r\n#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",NAME="en",URI="audio/en.m3u8"\r\n#EXT-X-CONTENT-STEERING:SERVER-URI="/steer.json"\r\n#EXT-X-STREAM-INF:BANDWIDTH=1,AUDIO="a"\r\n  v1/index.m3u8  \r\n\r\n# just words, URI="no.m3u8"\r\nhttp://plain.example/a.m3u8\r\nhttps://x.example/{$token}/b.m3u8\r\n#EXT-X-KEY:METHOD=SAMPLE-AES,URI="skd://key"\r\n';
  const out = rewritePlaylist(text, 'https://site.example/live/master.m3u8?x=1#top', address);
  assert.deepEqual(seen, ['https://site.example/live/k.bin', 'https://site.example/live/audio/en.m3u8', 'https://site.example/steer.json', 'https://site.example/live/v1/index.m3u8']);
  assert.equal(
    out,
    [
      '#EXTM3U',
      '#EXT-X-SESSION-KEY:METHOD=AES-128,URI="app://erevos/__stream/t/0"',
      '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",NAME="en",URI="app://erevos/__stream/t/1"',
      '#EXT-X-CONTENT-STEERING:SERVER-URI="app://erevos/__stream/t/2"',
      '#EXT-X-STREAM-INF:BANDWIDTH=1,AUDIO="a"',
      'app://erevos/__stream/t/3',
      '',
      '# just words, URI="no.m3u8"',
      'http://plain.example/a.m3u8',
      'https://x.example/{$token}/b.m3u8',
      '#EXT-X-KEY:METHOD=SAMPLE-AES,URI="skd://key"',
      '',
    ].join('\n'),
  );
  assert.equal(isPlaylist(new TextEncoder().encode('#EXTM3U\n#EXT')), true);
  assert.equal(isPlaylist(new Uint8Array([0xef, 0xbb, 0xbf, 0x0d, 0x0a, ...new TextEncoder().encode('#EXTM3U')])), true);
  assert.equal(isPlaylist(new Uint8Array([0x47, 0x40, 0x00, 0x10])), false);
});

test("a stream's playlists and pieces come through the shell, only by the numbers its playlists gave", async () => {
  const streams = made();
  assert.equal(streams.add('http://site.example/live/master.m3u8'), null);
  assert.equal(streams.add('https://user:pw@site.example/live/master.m3u8'), null);
  assert.equal(streams.add('not a link'), null);
  const token = streams.add('https://site.example/live/master.m3u8');
  assert.ok(token && /^[0-9a-f]{32}$/.test(token));
  asked.length = 0;

  const master = await get(streams, `${ORIGIN}/__stream/${token}/0`, { Cookie: 'c=d', 'User-Agent': 'page', Authorization: 'x' });
  assert.equal(master.status, 200);
  assert.equal(master.headers.get('content-type'), 'application/vnd.apple.mpegurl');
  assert.equal(master.headers.get('cache-control'), 'no-store');
  const variants = linksOf(await master.text());
  assert.deepEqual(variants, [`${ORIGIN}/__stream/${token}/1`, `${ORIGIN}/__stream/${token}/2`]);
  // Only the app's name, and nothing of the page's request.
  assert.equal(asked[0].path, '/live/master.m3u8');
  assert.equal(asked[0].headers['user-agent'], 'Erevos');
  assert.equal(asked[0].headers.cookie, undefined);
  assert.equal(asked[0].headers.authorization, undefined);

  // Its links are relative to where it was moved.
  const media = await get(streams, variants[0]);
  assert.equal(media.status, 200);
  const text = await media.text();
  assert.match(text, new RegExp(`#EXT-X-MAP:URI="${ORIGIN}/__stream/${token}/3"`));
  assert.match(text, new RegExp(`#EXT-X-KEY:METHOD=AES-128,URI="${ORIGIN}/__stream/${token}/4",IV=0x00`));
  assert.deepEqual(linksOf(text), [`${ORIGIN}/__stream/${token}/5`, `${ORIGIN}/__stream/${token}/6`, 'http://plain.example/seg3.ts']);
  assert.deepEqual(
    asked.slice(1).map((a) => a.path),
    ['/live/low/index.m3u8', '/moved/index.m3u8'],
  );

  // A piece comes as bytes, whatever its server calls it, without its cookie.
  const piece = await get(streams, `${ORIGIN}/__stream/${token}/5`);
  assert.equal(piece.status, 200);
  assert.equal(piece.headers.get('content-type'), 'application/octet-stream');
  assert.equal(piece.headers.get('set-cookie'), null);
  assert.deepEqual(Buffer.from(await piece.arrayBuffer()), SEGMENT);
  // By its bytes: the page's Range alone is passed on.
  const part = await get(streams, `${ORIGIN}/__stream/${token}/6`, { Range: 'bytes=0-499' });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get('content-range'), `bytes 0-499/${SEGMENT.length}`);
  assert.equal(part.headers.get('content-type'), 'application/octet-stream');
  assert.deepEqual(Buffer.from(await part.arrayBuffer()), SEGMENT.subarray(0, 500));
  assert.equal(asked.at(-1)?.headers.range, 'bytes=0-499');

  // No other address: a number not given, a number of another stream, a token not given.
  asked.length = 0;
  assert.equal((await get(streams, `${ORIGIN}/__stream/${token}/7`)).status, 404);
  assert.equal((await get(streams, `${ORIGIN}/__stream/${token}/01`)).status, 404);
  assert.equal((await get(streams, `${ORIGIN}/__stream/${token}/1/2`)).status, 404);
  assert.equal((await get(streams, `${ORIGIN}/__stream/${'0'.repeat(32)}/0`)).status, 404);
  const other = streams.add('https://site.example/down.m3u8');
  assert.ok(other);
  assert.equal((await get(streams, `${ORIGIN}/__stream/${other}/3`)).status, 404);
  assert.equal(asked.length, 0);
  assert.equal((await streams.serve(new Request(`${ORIGIN}/__stream/${token}/0`, { method: 'POST', body: 'x' }), `${token}/0`)).status, 405);

  // A redirect to plain http is not followed.
  assert.equal((await get(streams, `${ORIGIN}/__stream/${other}/0`)).status, 502);
  assert.deepEqual(
    asked.map((a) => a.path),
    ['/down.m3u8'],
  );

  // Forgotten, it answers no more.
  streams.forget(token);
  assert.equal((await get(streams, `${ORIGIN}/__stream/${token}/5`)).status, 404);
  streams.clear();
  assert.equal((await get(streams, `${ORIGIN}/__stream/${other}/0`)).status, 404);
});

test('a playlist larger than 4 MB is refused', async () => {
  const streams = made();
  const token = streams.add('https://site.example/huge.m3u8');
  assert.ok(token);
  assert.equal((await get(streams, `${ORIGIN}/__stream/${token}/0`)).status, 502);
});

test('the page holds and forgets streams by its own requests', async () => {
  const streams = made();
  const post = (body: string) => streams.request(new Request(`${ORIGIN}/__stream`, { method: 'POST', body }), new URL(`${ORIGIN}/__stream`));
  assert.equal((await post('{}')).status, 400);
  assert.equal((await post('not json')).status, 400);
  assert.equal((await post(JSON.stringify({ url: 'http://site.example/a.m3u8' }))).status, 400);
  const answer = await post(JSON.stringify({ url: 'https://site.example/live/master.m3u8' }));
  assert.equal(answer.status, 200);
  const { token } = (await answer.json()) as { token: string };
  assert.match(token, /^[0-9a-f]{32}$/);
  assert.equal((await get(streams, `${ORIGIN}/__stream/${token}/0`)).status, 200);
  const del = await streams.request(new Request(`${ORIGIN}/__stream?token=${token}`, { method: 'DELETE' }), new URL(`${ORIGIN}/__stream?token=${token}`));
  assert.equal(del.status, 204);
  assert.equal((await get(streams, `${ORIGIN}/__stream/${token}/0`)).status, 404);
  // At most four at once: the oldest goes.
  const tokens = [];
  for (let i = 0; i < 5; i += 1) tokens.push(streams.add('https://site.example/live/master.m3u8'));
  assert.equal((await get(streams, `${ORIGIN}/__stream/${tokens[0]}/0`)).status, 404);
  assert.equal((await get(streams, `${ORIGIN}/__stream/${tokens[4]}/0`)).status, 200);
});

test('only addresses of the internet are ever asked', async () => {
  for (const address of ['93.184.215.14', '8.8.8.8', '2606:4700:4700::1111', '::ffff:93.184.215.14', '::ffff:5db8:d70e']) assert.equal(publicAddress(address), true, address);
  for (const address of [
    '127.0.0.1', '127.8.9.10', '0.0.0.0', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '169.254.169.254', '100.64.0.1',
    '192.0.2.1', '198.18.0.1', '198.51.100.7', '203.0.113.9', '224.0.0.1', '239.255.255.250', '255.255.255.255', '240.0.0.1',
    '::', '::1', 'fe80::1', 'fe80::1%eth0', 'fd12:3456:789a::1', 'fc00::1', 'ff02::1', '::ffff:127.0.0.1', '::ffff:7f00:1', '::ffff:10.0.0.1',
    '::ffff:c0a8:101', '64:ff9b::7f00:1', '64:ff9b::808:808', '2001:0:4136:e378::1', '2002:7f00:1::1', '2001:db8::1', '::127.0.0.1',
    'localhost', '', null,
  ]) assert.equal(publicAddress(address), false, String(address));

  // A name: every address it gives must be the internet's, and one of them is asked.
  assert.deepEqual(await vetted('site.example', resolve), ['93.184.215.14']);
  assert.deepEqual(await vetted('cdn.example', resolve), ['2606:2800:21f:cb07:6820:80da:af6b:8b2c', '93.184.215.14']);
  assert.deepEqual(await vetted('[2606:4700:4700::1111]', resolve), ['2606:4700:4700::1111']);
  for (const host of ['home.example', 'local.example', 'ula.example', 'mapped.example', 'both.example', '127.0.0.1', '[::1]', '[::ffff:7f00:1]', 'nowhere.example']) {
    await assert.rejects(vetted(host, resolve), host);
  }
  // The request goes to the address checked, whatever a second lookup would say.
  const lookup = pinned('93.184.215.14');
  lookup('site.example', { all: true }, (error: unknown, found: unknown) => assert.deepEqual([error, found], [null, [{ address: '93.184.215.14', family: 4 }]]));
  lookup('site.example', {}, (...got: unknown[]) => assert.deepEqual(got, [null, '93.184.215.14', 4]));
  pinned('2606:4700:4700::1111')('x', (...got: unknown[]) => assert.deepEqual(got, [null, '2606:4700:4700::1111', 6]));
});

test('a stream, a redirect or a playlist link to this computer or the home network is refused, never asked', async () => {
  const streams = made();
  // Its own link: refused before anything is asked.
  for (const link of ['https://127.0.0.1/a.m3u8', 'https://[::1]/a.m3u8', 'https://192.168.1.1/a.m3u8', 'https://local.example/a.m3u8', 'https://home.example/a.m3u8', 'https://ula.example/a.m3u8', 'https://mapped.example/a.m3u8', 'https://both.example/a.m3u8', 'https://[::ffff:127.0.0.1]/a.m3u8', 'https://0x7f.1/a.m3u8']) {
    const token = streams.add(link);
    assert.ok(token, link);
    requests.length = 0;
    assert.equal((await get(streams, `${ORIGIN}/__stream/${token}/0`)).status, 502, link);
    assert.equal(requests.length, 0, link);
  }
  // A redirect to the home network, or to this computer: not followed.
  for (const path of ['/to-home.m3u8', '/to-loopback.m3u8']) {
    const token = streams.add(`https://site.example${path}`);
    requests.length = 0;
    assert.equal((await get(streams, `${ORIGIN}/__stream/${token}/0`)).status, 502, path);
    assert.deepEqual(requests.map((r) => new URL(r.url).pathname), [path]);
  }
  // A playlist's links: each checked when hls.js asks for it; only the internet's one comes.
  const token = streams.add('https://site.example/inside.m3u8');
  const links = linksOf(await (await get(streams, `${ORIGIN}/__stream/${token}/0`)).text());
  assert.equal(links.length, 6);
  requests.length = 0;
  for (const link of links.slice(0, 5)) assert.equal((await get(streams, link)).status, 502, link);
  assert.equal(requests.length, 0);
  const piece = await get(streams, links[5]);
  assert.equal(piece.status, 200);
  assert.deepEqual(Buffer.from(await piece.arrayBuffer()), SEGMENT);
  assert.deepEqual(requests.map((r) => [r.url, r.address]), [['https://cdn.example/moved/seg1.ts', '2606:2800:21f:cb07:6820:80da:af6b:8b2c']]);
  streams.clear();
});

test('a name is looked up once for each request, and asked at the address that lookup gave', async () => {
  // A name that answers the internet's address first and the home network's next (rebinding):
  // the one request goes to the first, checked, and the second lookup never comes.
  let turn = 0;
  const rebinding = async (host: string) => {
    looked.push(host);
    turn += 1;
    return turn === 1 ? ['93.184.215.14'] : ['127.0.0.1'];
  };
  const seen: Asked[] = [];
  const streams = new Streams(ORIGIN, {
    resolve: rebinding,
    ask: (options: Asked) => {
      seen.push(options);
      return ask({ ...options, url: options.url.replace('rebind.example', 'site.example'), address: '93.184.215.14' });
    },
  });
  const token = streams.add('https://rebind.example/live/master.m3u8');
  looked.length = 0;
  const master = await get(streams, `${ORIGIN}/__stream/${token}/0`);
  assert.equal(master.status, 200);
  assert.deepEqual(looked, ['rebind.example']);
  assert.deepEqual(seen.map((s) => s.address), ['93.184.215.14']);
  // Asked again later, it is looked up again, and now refused.
  requests.length = 0;
  assert.equal((await get(streams, `${ORIGIN}/__stream/${token}/0`)).status, 502);
  assert.equal(seen.length, 1);
  streams.clear();
});

test("the request goes to the address checked, with the name for the server's certificate", async () => {
  // A server that only reads the start of TLS: the name the computer gives it (SNI) is plain there.
  let hello = Buffer.alloc(0);
  const tls = createTcpServer((socket) => {
    socket.on('data', (data) => {
      hello = Buffer.concat([hello, Buffer.from(data)]);
      socket.destroy();
    });
  });
  await new Promise<void>((done) => tls.listen(0, '127.0.0.1', done));
  const tlsPort = (tls.address() as AddressInfo).port;
  // stream.example resolves nowhere here: only the address given is asked.
  try {
    await assert.rejects(askPinned({ url: `https://stream.example:${tlsPort}/live.m3u8`, address: '127.0.0.1', headers: { 'User-Agent': 'Erevos' }, signal: new AbortController().signal }));
  } finally {
    tls.close();
  }
  assert.ok(hello.length > 0);
  assert.equal(hello[0], 0x16);
  assert.ok(hello.includes(Buffer.from('stream.example')));
});

test("an address that cannot be reached is passed over for the name's next one, both checked", async () => {
  // cdn.example gives an IPv6 address first: on a computer with no working IPv6 it fails at once.
  const tried: string[] = [];
  const streams = new Streams(ORIGIN, {
    resolve,
    ask: (options: Asked) => {
      tried.push(options.address);
      if (options.address.includes(':')) return Promise.reject(Object.assign(new Error('connect ENETUNREACH'), { code: 'ENETUNREACH' }));
      return ask(options);
    },
  });
  const token = streams.add('https://cdn.example/moved/seg1.ts');
  const piece = await get(streams, `${ORIGIN}/__stream/${token}/0`);
  assert.equal(piece.status, 200);
  assert.deepEqual(Buffer.from(await piece.arrayBuffer()), SEGMENT);
  assert.deepEqual(tried, ['2606:2800:21f:cb07:6820:80da:af6b:8b2c', '93.184.215.14']);
  // None can be reached: the last one's failure, and nothing more is asked.
  tried.length = 0;
  const none = new Streams(ORIGIN, {
    resolve,
    ask: (options: Asked) => {
      tried.push(options.address);
      return Promise.reject(new Error('connect ECONNREFUSED'));
    },
  });
  const other = none.add('https://cdn.example/moved/seg1.ts');
  assert.equal((await get(none, `${ORIGIN}/__stream/${other}/0`)).status, 502);
  assert.equal(tried.length, 2);
  streams.clear();
  none.clear();
});
