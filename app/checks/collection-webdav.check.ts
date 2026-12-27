// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Collection on a WebDAV server (lib/collection-webdav.ts): each place's chunks copied as they
// are to a random subfolder there, only what is missing, going on after a failure, deletions
// copied too, only those of files deleted here, nothing else there touched, not even another
// phone's chunks in the same folder; a file missing on the phone fetched back from there,
// only chunks that open with its key, with how far it is, stopped and gone on with; and a backup
// made while the copies are whole leaving the chunks out, also after Erevos starts again, until
// the catalogue names other chunks. A copy is read back as the server lists it before it counts as
// whole; the owner can check what is there, and bring back at once every file not on the phone.
// A file whole neither on the phone nor on the server is said, and the copies count as whole no
// more; a backup asks the server before it leaves the chunks out, and a move brings everything
// but what the server has whole now.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { bytesSource } from '../lib/attachments';
import { listed, setCloudHttp } from '../lib/backup-cloud';
import { bringBackAll, checkCollectionServer, checkedCollectionSkips, connectCollectionServer, copyToServer, fillItem, forgetCollectionServer, serverFolder, serverStatus, SERVER_SAMPLE, TRUSTED_MS, setServerRetry, testCollectionServer, turnCollectionServer } from '../lib/collection-webdav';
import { randomBytes } from '../lib/crypto';
import { PREFIX } from '../lock/attachment-files';
import {
  addToCollection,
  backupSkips,
  deleteItems,
  fillItemHere,
  FillStoppedError,
  forgetCollectionRuns,
  loadCollection,
  mergeCollection,
  openCollectionsLeftOut,
  openItem,
  openThumb,
  renameItem,
  setCollectionBackup,
  type CollectionPlace,
  type FillProgress,
} from '../lock/collection-data';
import { setCurrentSpace } from '../lock/keys';
import { blobs, files } from './files-memory';

const ROOT = 'https://cloud.example/dav/Erevos/';
const AUTH = `Basic ${Buffer.from('me:app-pass').toString('base64')}`;

// An in-memory WebDAV server: its files by path under ROOT, folders ending in /, and every request asked.
function davServer() {
  const there = new Map<string, Uint8Array>([['notes.txt', new Uint8Array(12)]]);
  const asked: string[] = [];
  let failPut = 0;
  let down = false;
  let putsLeft = Infinity;
  const said = (status: number, bytes: Uint8Array = new Uint8Array(0)) => ({ status, bytes });
  setCloudHttp(async (method, url, headers, body) => {
    if (down) throw new Error('no network');
    asked.push(`${method} ${url.slice(ROOT.length)}`);
    if (headers.Authorization !== AUTH) return said(401);
    if (!url.startsWith(ROOT)) return said(404);
    const path = url.slice(ROOT.length);
    const parent = path.replace(/[^/]+\/?$/, '');
    const folderThere = (folder: string) => folder === '' || there.has(folder);
    if (method === 'PROPFIND') {
      if (!folderThere(path)) return said(404);
      if (headers.Depth !== '1') return said(207);
      const entry = (href: string, size: number) =>
        `<d:response><d:href>/dav/Erevos/${href}</d:href><d:propstat><d:prop><d:getlastmodified>Thu, 01 Oct 2026 12:00:00 GMT</d:getlastmodified><d:getcontentlength>${size}</d:getcontentlength></d:prop></d:propstat></d:response>`;
      const inside = [...there].filter(([name]) => name !== path && name.startsWith(path) && !name.slice(path.length).replace(/\/$/, '').includes('/'));
      return said(207, new TextEncoder().encode(`<?xml version="1.0"?><d:multistatus xmlns:d="DAV:">${entry(path, 0)}${inside.map(([name, bytes]) => entry(name, bytes.length)).join('')}</d:multistatus>`));
    }
    if (method === 'MKCOL') {
      if (there.has(path)) return said(405);
      if (!folderThere(parent)) return said(409);
      there.set(path, new Uint8Array(0));
      return said(201);
    }
    if (method === 'PUT') {
      if (!folderThere(parent)) return said(409);
      if (failPut > 0) {
        failPut--;
        throw new Error('connection reset');
      }
      there.set(path, body!.slice());
      if (--putsLeft <= 0) down = true;
      return said(201);
    }
    if (method === 'DELETE') return said(there.delete(path) ? 204 : 404);
    if (method === 'GET') return there.has(path) ? said(200, there.get(path)) : said(404);
    return said(405);
  });
  return {
    there,
    asked,
    failPuts: (n: number) => {
      failPut = n;
    },
    setDown: (value: boolean) => {
      down = value;
      putsLeft = Infinity;
    },
    downAfterPuts: (n: number) => {
      putsLeft = n;
    },
  };
}

const t = (name: string, fn: () => Promise<void>) =>
  test(name, async () => {
    files.clear();
    blobs.clear();
    setCurrentSpace(null);
    setServerRetry([0, 0]);
    try {
      await fn();
    } finally {
      setCloudHttp(null);
    }
  });

const place = (key = randomBytes(32)): CollectionPlace => ({ holder: 'space', space: 0, key });
const photo = { name: 'IMG_2041.jpg', mime: 'image/jpeg', kind: 'photo' as const, w: 40, h: 30 };
const localChunks = () => new Map([...blobs].filter(([name]) => name.startsWith(PREFIX)));

// The chunks in the place's subfolder on the server, by name.
async function chunksThere(dav: ReturnType<typeof davServer>, p: CollectionPlace): Promise<Map<string, Uint8Array>> {
  const { folder } = (await loadCollection(p)).server!;
  return new Map([...dav.there].filter(([path]) => path.startsWith(`${folder}/`) && /^erevos-file-[0-9a-f]{32}-\d+$/.test(path.slice(folder.length + 1))).map(([path, bytes]) => [path.slice(folder.length + 1), bytes]));
}

t('off until a server is given; the server and password are checked, kept sealed in the place', async () => {
  const dav = davServer();
  const p = place();
  await addToCollection(p, bytesSource(randomBytes(1000)), photo);
  assert.equal((await copyToServer(p)).total, 0);
  assert.deepEqual(dav.asked, []);
  await assert.rejects(testCollectionServer('http://cloud.example/dav/Erevos', 'me', 'app-pass'), /https/);
  await assert.rejects(connectCollectionServer(p, ROOT, 'me', 'wrong'), /did not take/);
  await assert.rejects(connectCollectionServer(p, 'https://cloud.example/dav/Elsewhere', 'me', 'app-pass'), /not on the server/);
  const server = await connectCollectionServer(p, 'https://cloud.example/dav/Erevos', ' me ', 'app-pass');
  assert.equal(server.url, ROOT);
  assert.equal(server.user, 'me');
  assert.match(server.folder, /^[0-9a-f]{24}$/);
  assert.ok(dav.there.has(`${server.folder}/`));
  // Kept in the place's sealed catalogue only: no password nor address in what is stored.
  for (const text of files.values()) assert.ok(!text.includes('app-pass') && !text.includes('cloud.example'));
  assert.deepEqual((await loadCollection(p)).server, server);
  // Another key sees no server, and copies nothing.
  const other = place();
  assert.equal((await loadCollection(other)).server, undefined);
  const before = dav.asked.length;
  await copyToServer(other);
  assert.equal(dav.asked.length, before);
});

t('the first copy sends every chunk, the next only the new ones, and one with nothing new changes nothing', async () => {
  const dav = davServer();
  const p = place();
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  await addToCollection(p, bytesSource(randomBytes(300 * 1024)), photo, { thumb: randomBytes(2000) });
  const first = await copyToServer(p, undefined, () => 1000);
  assert.equal(first.error, '');
  assert.equal(first.done, first.total);
  assert.equal(first.last, 1000);
  assert.deepEqual(await chunksThere(dav, p), localChunks());
  assert.equal((await loadCollection(p)).server?.last, 1000);

  await addToCollection(p, bytesSource(randomBytes(5000)), { ...photo, name: 'b.jpg' });
  dav.asked.length = 0;
  await copyToServer(p);
  assert.equal(dav.asked.filter((a) => a.startsWith('PUT')).length, 1);
  assert.deepEqual(await chunksThere(dav, p), localChunks());

  dav.asked.length = 0;
  await copyToServer(p);
  assert.deepEqual(
    dav.asked.filter((a) => !a.startsWith('PROPFIND')),
    [],
  );
  // The owner's own file in the folder is never touched.
  assert.ok(dav.there.has('notes.txt'));
});

t('a copy cut short by the network goes on where it stopped; a chunk there of another size goes again', async () => {
  const dav = davServer();
  const p = place();
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  await addToCollection(p, bytesSource(randomBytes(3 * 1024 * 1024)), { ...photo, name: 'big.bin', kind: 'file' });
  const count = localChunks().size;
  assert.ok(count >= 3);
  // One chunk goes, then the network is gone for good.
  dav.downAfterPuts(1);
  const cut = await copyToServer(p);
  assert.match(cut.error, /Could not reach/);
  assert.ok(cut.done < cut.total);
  assert.equal((await chunksThere(dav, p)).size, 1);
  // Fails once, then goes: tried again within the same copy.
  dav.setDown(false);
  dav.failPuts(1);
  const resumed = await copyToServer(p);
  assert.equal(resumed.error, '');
  assert.equal(resumed.done, resumed.total);
  assert.deepEqual(await chunksThere(dav, p), localChunks());
  assert.equal(dav.asked.filter((a) => a.startsWith('PUT')).length, 1 + (count - 1) + 1);

  // A chunk cut short there, of the wrong size: sent again whole.
  const { folder } = (await loadCollection(p)).server!;
  const [name, bytes] = [...localChunks()][0];
  dav.there.set(`${folder}/${name}`, bytes.slice(0, 100));
  dav.asked.length = 0;
  await copyToServer(p);
  assert.deepEqual(
    dav.asked.filter((a) => a.startsWith('PUT')),
    [`PUT ${folder}/${name}`],
  );
  assert.deepEqual(await chunksThere(dav, p), localChunks());
});

t('deleting a file deletes its chunks there with the next copy, and its small picture, and nothing this Collection did not delete', async () => {
  const dav = davServer();
  const p = place();
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  const a = await addToCollection(p, bytesSource(randomBytes(100 * 1024)), photo, { thumb: randomBytes(500) });
  const b = await addToCollection(p, bytesSource(randomBytes(1000)), { ...photo, name: 'b.jpg' });
  await copyToServer(p);
  const { folder } = (await loadCollection(p)).server!;
  // Files of the owner's in the subfolder, one named almost as a chunk; and the chunk of a file this
  // Collection never named: another phone's, whose Collection, restored from a backup of this one,
  // copies to the same folder, with a file that only the server keeps for it.
  dav.there.set(`${folder}/holiday.jpg`, new Uint8Array(5));
  dav.there.set(`${folder}/erevos-file-xyz`, new Uint8Array(5));
  const other = `${PREFIX}${'ab'.repeat(16)}-0`;
  dav.there.set(`${folder}/${other}`, new Uint8Array(64 * 1024));
  await deleteItems(p, [a.id]);
  // Kept, sealed with the server, until a copy deletes them there.
  assert.deepEqual((await loadCollection(p)).server!.drop, [a.file.id, a.thumb!.id]);
  dav.asked.length = 0;
  await copyToServer(p);
  assert.deepEqual(dav.asked.filter((x) => x.startsWith('DELETE')).sort(), [`DELETE ${folder}/${PREFIX}${a.file.id}-0`, `DELETE ${folder}/${PREFIX}${a.thumb!.id}-0`].sort());
  const left = await chunksThere(dav, p);
  assert.deepEqual([...left.keys()].sort(), [...localChunks().keys(), other].sort());
  assert.ok([...localChunks().keys()].every((name) => name.includes(b.file.id)));
  assert.ok(dav.there.has(`${folder}/holiday.jpg`));
  assert.ok(dav.there.has(`${folder}/erevos-file-xyz`));
  assert.ok(dav.there.has('notes.txt'));
  assert.equal((await loadCollection(p)).server!.drop, undefined);
  // Hours on, copy after copy, the other phone's chunk is still there.
  dav.asked.length = 0;
  await copyToServer(p, undefined, () => Date.now() + 2 * 3600_000);
  await copyToServer(p, undefined, () => Date.now() + 30 * 3600_000);
  assert.ok(dav.there.has(`${folder}/${other}`));
  assert.ok(!dav.asked.some((x) => x.startsWith('DELETE')));
});

t('a file deleted with copying off, or while the server cannot be reached, or on a linked device, is deleted there once a copy can', async () => {
  const dav = davServer();
  const p = place();
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  const a = await addToCollection(p, bytesSource(randomBytes(1000)), photo);
  const b = await addToCollection(p, bytesSource(randomBytes(1000)), { ...photo, name: 'b.jpg' });
  await copyToServer(p);
  const { folder } = (await loadCollection(p)).server!;
  await turnCollectionServer(p, false);
  await deleteItems(p, [a.id]);
  assert.deepEqual((await loadCollection(p)).server!.drop, [a.file.id]);
  // Given again at the same address: the same folder, with what is still to be deleted there.
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  const again = (await loadCollection(p)).server!;
  assert.deepEqual([again.on, again.folder, again.drop], [true, folder, [a.file.id]]);
  dav.setDown(true);
  assert.notEqual((await copyToServer(p)).error, '');
  assert.deepEqual((await loadCollection(p)).server!.drop, [a.file.id]);
  dav.setDown(false);
  // Deleted on another of the account's devices: here, and there with the next copy.
  await mergeCollection(p, (c) => ({ next: { ...c, items: c.items.filter((i) => i.id !== b.id) }, dropped: c.items.filter((i) => i.id === b.id) }));
  assert.deepEqual((await loadCollection(p)).server!.drop, [a.file.id, b.file.id]);
  assert.equal((await copyToServer(p)).error, '');
  assert.equal((await chunksThere(dav, p)).size, 0);
  assert.equal((await loadCollection(p)).server!.drop, undefined);
  // With no server, nothing is kept to delete there.
  const c = await addToCollection(p, bytesSource(randomBytes(1000)), photo);
  await forgetCollectionServer(p);
  await deleteItems(p, [c.id]);
  assert.equal((await loadCollection(p)).server, undefined);
});

t('a file missing on the phone is fetched from the server as it opens; a changed chunk there is refused', async () => {
  const dav = davServer();
  const p = place();
  setCurrentSpace(0, p.key);
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  const bytes = randomBytes(2500 * 1024);
  const item = await addToCollection(p, bytesSource(bytes), photo, { thumb: randomBytes(700) });
  assert.ok(item.file.count >= 2);
  await copyToServer(p);
  // As on a new phone with the catalogue from a backup, without the chunks.
  blobs.clear();
  assert.deepEqual(await openItem(item), bytes);
  assert.equal((await openThumb(item))?.length, 700);

  // A chunk changed on the server, or another file's put in its place: not kept.
  const { folder } = (await loadCollection(p)).server!;
  const name = `${PREFIX}${item.file.id}-1`;
  const good = dav.there.get(`${folder}/${name}`)!;
  const tampered = good.slice();
  tampered[100] ^= 1;
  dav.there.set(`${folder}/${name}`, tampered);
  blobs.clear();
  assert.equal(await openItem(item), null);
  assert.equal(blobs.has(name), false);
  dav.there.set(`${folder}/${name}`, dav.there.get(`${folder}/${PREFIX}${item.file.id}-0`)!);
  assert.equal(await fillItem(p, item), false);
  assert.equal(blobs.has(name), false);
  dav.there.set(`${folder}/${name}`, good);
  assert.equal(await fillItem(p, item), true);
  assert.deepEqual(await openItem(item), bytes);

  // A place with another key knows no such file, nor server: nothing is fetched for it.
  blobs.clear();
  const other = place();
  assert.equal(await fillItem(other, item), false);
  setCurrentSpace(0, other.key);
  assert.equal(await openItem(item), null);
});

t('turned off, nothing goes; a backup made while the copies are whole leaves the chunks out', async () => {
  const dav = davServer();
  const p = place();
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  await addToCollection(p, bytesSource(randomBytes(2000)), photo);
  // Not copied yet: the backup takes them.
  assert.equal((await backupSkips([p])).size, 0);
  await copyToServer(p);
  assert.deepEqual(await backupSkips([p]), new Set(localChunks().keys()));
  // A change not yet copied: taken again.
  await addToCollection(p, bytesSource(randomBytes(2000)), { ...photo, name: 'b.jpg' });
  assert.equal((await backupSkips([p])).size, 0);
  await copyToServer(p);
  assert.equal((await backupSkips([p])).size, 2);
  await turnCollectionServer(p, false);
  assert.equal((await backupSkips([p])).size, 0);
  await addToCollection(p, bytesSource(randomBytes(2000)), { ...photo, name: 'c.jpg' });
  dav.asked.length = 0;
  const off = await copyToServer(p);
  assert.equal(off.running, false);
  assert.equal(dav.asked.length, 0);
  assert.equal(serverStatus(p)?.error, '');
  // On again, the same subfolder: only the new one goes.
  await turnCollectionServer(p, true);
  await copyToServer(p);
  assert.equal(dav.asked.filter((a) => a.startsWith('PUT')).length, 1);
  assert.deepEqual(serverFolder((await loadCollection(p)).server!).url.startsWith(ROOT), true);
});

t('a copy stopped as it runs sends no more, and says no error', async () => {
  const dav = davServer();
  const p = place();
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  await addToCollection(p, bytesSource(randomBytes(3 * 1024 * 1024)), { ...photo, name: 'big.bin', kind: 'file' });
  const stop = new AbortController();
  const push = dav.asked.push.bind(dav.asked);
  dav.asked.push = (...items: string[]) => {
    if (items.some((a) => a.startsWith('PUT'))) stop.abort();
    return push(...items);
  };
  const stopped = await copyToServer(p, stop.signal);
  assert.equal(stopped.running, false);
  assert.equal(stopped.error, '');
  assert.equal((await chunksThere(dav, p)).size, 1);
});

t('after Erevos starts again, the copies are still whole for the same chunks; any file added or deleted takes them into backups again', async () => {
  const dav = davServer();
  const p = place();
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  const a = await addToCollection(p, bytesSource(randomBytes(2000)), photo, { thumb: randomBytes(300) });
  await copyToServer(p);
  const all = new Set(localChunks().keys());
  assert.deepEqual(await backupSkips([p]), all);
  // The mark is kept sealed with the server, not in plain storage.
  assert.match((await loadCollection(p)).server?.whole ?? '', /^[0-9a-f]{64}$/);
  // As after a restart: nothing in memory, the catalogue as it was.
  forgetCollectionRuns();
  assert.deepEqual(await backupSkips([p]), all);
  // A rename names the same chunks: still whole.
  await renameItem(p, a.id, 'renamed.jpg');
  forgetCollectionRuns();
  assert.deepEqual(await backupSkips([p]), all);
  // A file added: not whole, in memory nor after a restart.
  const b = await addToCollection(p, bytesSource(randomBytes(2000)), { ...photo, name: 'b.jpg' });
  assert.equal((await backupSkips([p])).size, 0);
  forgetCollectionRuns();
  assert.equal((await backupSkips([p])).size, 0);
  await copyToServer(p);
  forgetCollectionRuns();
  assert.equal((await backupSkips([p])).size, localChunks().size);
  // A file deleted: not whole until copied again.
  await deleteItems(p, [b.id]);
  forgetCollectionRuns();
  assert.equal((await backupSkips([p])).size, 0);
  await copyToServer(p);
  forgetCollectionRuns();
  assert.equal((await backupSkips([p])).size, localChunks().size);
  // Turned off: taken again; the server given anew: not whole until copied.
  await turnCollectionServer(p, false);
  assert.equal((await backupSkips([p])).size, 0);
  await turnCollectionServer(p, true);
  forgetCollectionRuns();
  assert.equal((await backupSkips([p])).size, localChunks().size);
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  forgetCollectionRuns();
  assert.equal((await backupSkips([p])).size, 0);
  assert.ok(dav.there.size > 0);
});

t('a file fetched from the server says how far it is; stopped, it keeps what came and goes on from there', async () => {
  const dav = davServer();
  const p = place();
  setCurrentSpace(0, p.key);
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  const bytes = randomBytes(4 * 1024 * 1024 + 5000);
  const item = await addToCollection(p, bytesSource(bytes), { ...photo, name: 'film.mp4', mime: 'video/mp4', kind: 'file' });
  const count = item.file.count;
  assert.ok(count >= 5);
  await copyToServer(p);
  blobs.clear();
  assert.equal(await fillItemHere(item, {}).then(() => blobs.size > 0), true);
  blobs.clear();

  // Stopped once two chunks came.
  const stop = new AbortController();
  const heard: FillProgress[] = [];
  await assert.rejects(
    fillItemHere(item, {
      signal: stop.signal,
      progress: (progress) => {
        heard.push(progress);
        if (progress.done === 2) stop.abort();
      },
    }),
    FillStoppedError,
  );
  assert.deepEqual(
    heard.map((h) => h.done),
    [0, 1, 2],
  );
  assert.ok(heard.every((h) => h.total === count && h.size === item.file.size));
  assert.equal(heard[0].bytes, 0);
  assert.ok(heard[2].bytes > heard[1].bytes);
  const kept = [...blobs.keys()].filter((name) => name.includes(item.file.id));
  assert.equal(kept.length, 2);

  // Gone on with: only the rest is asked of the server, counted from where it stopped.
  dav.asked.length = 0;
  const again: FillProgress[] = [];
  assert.equal(await fillItemHere(item, { progress: (progress) => again.push(progress) }), true);
  assert.equal(again[0].done, 2);
  assert.equal(again[again.length - 1].done, count);
  assert.equal(again[again.length - 1].bytes, item.file.size);
  assert.equal(dav.asked.filter((a) => a.startsWith('GET')).length, count - 2);
  assert.deepEqual(await openItem(item), bytes);

  // All here: nothing is asked.
  dav.asked.length = 0;
  assert.equal(await fillItemHere(item), true);
  assert.equal(dav.asked.length, 0);

  // openItem is stopped the same way, and says so.
  blobs.clear();
  const early = new AbortController();
  early.abort();
  await assert.rejects(openItem(item, { signal: early.signal }), FillStoppedError);
});

t('a copy is read back as the server lists it before it counts as whole: a chunk the server took and did not keep goes again', async () => {
  const dav = davServer();
  const p = place();
  setCurrentSpace(0, p.key);
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  await addToCollection(p, bytesSource(randomBytes(2500 * 1024)), photo);
  // The server says it took every chunk, and keeps all but the first.
  const keep = dav.there.set.bind(dav.there);
  let dropped = '';
  dav.there.set = (path: string, bytes: Uint8Array) => {
    if (!dropped && path.includes(PREFIX)) {
      dropped = path;
      return dav.there;
    }
    return keep(path, bytes);
  };
  const short = await copyToServer(p, undefined, () => 5000);
  assert.match(short.error, /1 of its pieces is not on the server whole/);
  assert.equal(short.began, 5000);
  // Not whole: a backup made now takes its chunks, and says nothing of the server.
  assert.equal((await backupSkips([p])).size, 0);
  assert.deepEqual(await openCollectionsLeftOut(), { byChoice: false, onServer: false });
  dav.there.set = keep;
  const again = await copyToServer(p, undefined, () => 6000);
  assert.equal(again.error, '');
  assert.equal(again.began, 6000);
  assert.equal(again.last, 6000);
  assert.deepEqual(await chunksThere(dav, p), localChunks());
  // Whole now: a backup leaves them out, and the backup screen can say why.
  assert.deepEqual(await openCollectionsLeftOut(), { byChoice: false, onServer: true });
  await setCollectionBackup(p, false);
  assert.deepEqual(await openCollectionsLeftOut(), { byChoice: true, onServer: false });
  setCurrentSpace(null);
  assert.deepEqual(await openCollectionsLeftOut(), { byChoice: false, onServer: false });
});

t('a check finds every piece there, of its size, and opens a few with their key; one missing or changed there is found, and nothing is changed', async () => {
  const dav = davServer();
  const p = place();
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  const item = await addToCollection(p, bytesSource(randomBytes(2500 * 1024)), photo, { thumb: randomBytes(700) });
  await addToCollection(p, bytesSource(randomBytes(4000)), { ...photo, name: 'b.jpg' });
  await copyToServer(p);
  const pieces = localChunks().size;
  assert.ok(pieces > SERVER_SAMPLE);
  assert.deepEqual(await checkCollectionServer(p, { now: () => 7000 }), { at: 7000, files: 2, pieces, missing: 0, damaged: 0, read: SERVER_SAMPLE, error: '' });
  // Only looked at and fetched: nothing sent, nothing deleted.
  const before = dav.asked.length;
  await checkCollectionServer(p);
  assert.deepEqual(dav.asked.slice(before).filter((a) => !a.startsWith('PROPFIND') && !a.startsWith('GET')), []);
  // One gone there.
  const { folder } = (await loadCollection(p)).server!;
  const name = `${folder}/${PREFIX}${item.file.id}-1`;
  const good = dav.there.get(name)!;
  dav.there.delete(name);
  const gone = await checkCollectionServer(p);
  assert.equal(gone.missing, 1);
  assert.equal(gone.damaged, 0);
  // One changed there, of its size: found once it is among those fetched, here all of them.
  const tampered = good.slice();
  tampered[100] ^= 1;
  dav.there.set(name, tampered);
  const changed = await checkCollectionServer(p, { sample: pieces });
  assert.equal(changed.damaged, 1);
  assert.equal(changed.read, pieces - 1);
  // One of another size, without fetching it.
  dav.there.set(name, good.slice(0, 10));
  assert.equal((await checkCollectionServer(p, { sample: 0 })).damaged, 1);
  // The server out of reach: said.
  dav.setDown(true);
  assert.match((await checkCollectionServer(p)).error, /Could not reach/);
});

t('a file the server does not have whole is said at once: the fetch stops at the first chunk it lacks, and keeps what came before it', async () => {
  const dav = davServer();
  const p = place();
  setCurrentSpace(0, p.key);
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  const film = { ...photo, name: 'film.mp4', mime: 'video/mp4', kind: 'file' as const };
  const gone = await addToCollection(p, bytesSource(randomBytes(5 * 1024 * 1024 + 5000)), film);
  const cut = await addToCollection(p, bytesSource(randomBytes(5 * 1024 * 1024 + 7000)), { ...film, name: 'film 2.mp4' });
  assert.ok(gone.file.count >= 6 && cut.file.count >= 6);
  await copyToServer(p);
  const { folder } = (await loadCollection(p)).server!;
  const chunk = (item: typeof gone, n: number) => `${folder}/${PREFIX}${item.file.id}-${n}`;
  const gets = (item: typeof gone) => dav.asked.filter((a) => a.startsWith('GET') && a.includes(item.file.id)).length;
  const keptOf = (item: typeof gone) => [...blobs.keys()].filter((name) => name.includes(item.file.id)).sort();
  // As on a new phone with the catalogue from a backup, without the chunks.
  blobs.clear();
  dav.asked.length = 0;
  // None of it there: one request, not one for each of its chunks, and nothing kept.
  for (let n = 0; n < gone.file.count; n++) dav.there.delete(chunk(gone, n));
  const heard: FillProgress[] = [];
  assert.equal(await fillItemHere(gone, { progress: (progress) => heard.push(progress) }), false);
  assert.equal(gets(gone), 1);
  assert.deepEqual(heard.map((h) => h.done), [0]);
  assert.deepEqual(keptOf(gone), []);
  // Its third chunk lacking there: the two before it come, and stay.
  dav.there.delete(chunk(cut, 2));
  assert.equal(await fillItemHere(cut), false);
  assert.equal(gets(cut), 3);
  assert.deepEqual(keptOf(cut), [`${PREFIX}${cut.file.id}-0`, `${PREFIX}${cut.file.id}-1`]);
});

t('every file not on this phone comes back from the server at once, with its small picture; one the server lacks is said, and a stop keeps what came', async () => {
  const dav = davServer();
  const p = place();
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  const a = randomBytes(2500 * 1024);
  const b = randomBytes(5000);
  const one = await addToCollection(p, bytesSource(a), photo, { thumb: randomBytes(700) });
  const two = await addToCollection(p, bytesSource(b), { ...photo, name: 'b.jpg' });
  const three = await addToCollection(p, bytesSource(randomBytes(3000)), { ...photo, name: 'c.jpg' });
  await copyToServer(p);
  // All here: nothing to bring.
  assert.deepEqual(await bringBackAll(p), { wanted: 0, came: 0, failed: 0 });
  // As on a new phone with the catalogue from a backup and none of the chunks; and one file lost on the server too.
  blobs.clear();
  for (const path of [...dav.there.keys()]) if (path.includes(three.file.id)) dav.there.delete(path);
  const told: [number, number][] = [];
  assert.deepEqual(await bringBackAll(p, { progress: (done, all) => told.push([done, all]) }), { wanted: 3, came: 2, failed: 1 });
  assert.deepEqual(told, [
    [0, 3],
    [1, 3],
    [2, 3],
    [3, 3],
  ]);
  // They open here now, the server gone.
  dav.setDown(true);
  assert.deepEqual(await openItem(one), a);
  assert.deepEqual(await openItem(two), b);
  assert.equal((await openThumb(one))?.length, 700);
  // Stopped: says so.
  dav.setDown(false);
  const stop = new AbortController();
  stop.abort();
  await assert.rejects(bringBackAll(p, { signal: stop.signal }), FillStoppedError);
  // Out of reach: said, with nothing lost of what came.
  dav.setDown(true);
  await assert.rejects(bringBackAll(p), /Could not reach/);
  assert.deepEqual(await openItem(one), a);
});

t('the Collection’s server card says it holds only this Collection’s files and when the last copy began and ended, and offers a check and bringing them all back', async () => {
  const screen = readFileSync(join(import.meta.dirname, '..', 'app', 'collection-settings.tsx'), 'utf8');
  assert.match(screen, /t\('Only this Collection’s files, encrypted: \{done\} of \{total\} are on the server\.'/);
  assert.match(screen, /t\('The last copy began \{start\} and ended \{end\}\.'/);
  assert.doesNotMatch(screen, /Uploaded \{done\} of \{total\}/);
  assert.match(screen, /onPress=\{\(\) => void check\(\)\}/);
  assert.match(screen, /onPress=\{\(\) => void bringBack\(\)\}/);
  assert.match(screen, /setChecked\(await checkCollectionServer\(place\)\)/);
  assert.match(screen, /await bringBackAll\(place, \{ signal: stop\.signal, progress: \(done, all\) => setBringing\(\{ done, all \}\) \}\)/);
});

const film = { ...photo, name: 'film.mp4', mime: 'video/mp4', kind: 'file' as const };

t('a file whole neither here nor on the server: the copy says so, and counts as whole no more, so backups take the Collection again', async () => {
  const dav = davServer();
  const p = place();
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  const lost = await addToCollection(p, bytesSource(randomBytes(2500 * 1024)), film, { thumb: randomBytes(700) });
  const kept = await addToCollection(p, bytesSource(randomBytes(4000)), { ...photo, name: 'b.jpg' });
  await copyToServer(p, undefined, () => 1000);
  assert.match((await loadCollection(p)).server?.whole ?? '', /^[0-9a-f]{64}$/);
  assert.equal((await backupSkips([p])).size, localChunks().size);
  // As after a move that brought the catalogue without the film, and its chunks gone from the
  // server too, as another phone with the same Collection, on an earlier version, deleted there
  // what it did not have.
  const named = new Set(localChunks().keys());
  const filmThere = [...dav.there].filter(([path]) => path.includes(lost.file.id));
  assert.ok(filmThere.length >= 2);
  for (const name of [...blobs.keys()]) if (name.includes(lost.file.id) || name.includes(lost.thumb!.id)) blobs.delete(name);
  for (const [path] of filmThere) dav.there.delete(path);
  dav.asked.length = 0;
  const copied = await copyToServer(p, undefined, () => 2000);
  assert.equal(copied.error, '1 file of this Collection (film.mp4) is not whole here or on the server. A phone that still has it can send it there again; if none has it, delete it from the Collection.');
  assert.ok(copied.done < copied.total);
  assert.equal(copied.last, 1000);
  // Nothing to send of it, and nothing of the rest deleted there.
  assert.deepEqual(dav.asked.filter((a) => !a.startsWith('PROPFIND')), []);
  assert.ok([...(await chunksThere(dav, p)).keys()].some((name) => name.includes(kept.file.id)));
  // When it was last whole stays; that it is goes, in memory and kept with the server: backups take the chunks.
  assert.equal((await loadCollection(p)).server?.last, 1000);
  assert.equal((await loadCollection(p)).server?.whole, undefined);
  assert.equal((await backupSkips([p])).size, 0);
  forgetCollectionRuns();
  assert.equal((await backupSkips([p])).size, 0);
  // A phone that still has it sends it there again: the next copy is whole.
  for (const [path, bytes] of filmThere) dav.there.set(path, bytes);
  const again = await copyToServer(p, undefined, () => 3000);
  assert.equal(again.error, '');
  assert.equal(again.last, 3000);
  assert.match((await loadCollection(p)).server?.whole ?? '', /^[0-9a-f]{64}$/);
  assert.deepEqual(await backupSkips([p]), named);
});

t('the files whole nowhere are named, the first three, so the owner can find them; deleted from the Collection, the copies are whole again', async () => {
  const dav = davServer();
  const p = place();
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  const added = [];
  for (const name of ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg']) added.push(await addToCollection(p, bytesSource(randomBytes(1000)), { ...photo, name }));
  await copyToServer(p);
  const { folder } = (await loadCollection(p)).server!;
  for (const item of added) {
    assert.ok(blobs.delete(`${PREFIX}${item.file.id}-0`));
    assert.ok(dav.there.delete(`${folder}/${PREFIX}${item.file.id}-0`));
  }
  const copied = await copyToServer(p);
  assert.equal(copied.error, '4 files of this Collection (a.jpg, b.jpg, c.jpg, …) are not whole here or on the server. A phone that still has them can send them there again; if none has them, delete them from the Collection.');
  await deleteItems(p, added.map((item) => item.id));
  const again = await copyToServer(p);
  assert.equal(again.error, '');
  assert.match((await loadCollection(p)).server?.whole ?? '', /^[0-9a-f]{64}$/);
  assert.equal((await loadCollection(p)).server?.drop, undefined);
});

t('a backup asks the server before it leaves the chunks out; a move brings everything but what the server has whole now, a Collection kept out of backups too', async () => {
  const dav = davServer();
  const p = place();
  setCurrentSpace(0, p.key);
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  const one = await addToCollection(p, bytesSource(randomBytes(2500 * 1024)), film);
  await addToCollection(p, bytesSource(randomBytes(4000)), { ...photo, name: 'b.jpg' });
  // Not copied yet: nothing left out, and the server not asked.
  dav.asked.length = 0;
  assert.equal((await checkedCollectionSkips()).size, 0);
  assert.equal((await checkedCollectionSkips({ move: true })).size, 0);
  assert.equal(dav.asked.length, 0);
  await copyToServer(p);
  const all = new Set(localChunks().keys());
  // Whole there: left out of a backup and of a move, once the folder is listed.
  dav.asked.length = 0;
  assert.deepEqual(await checkedCollectionSkips(), all);
  assert.deepEqual(await checkedCollectionSkips({ move: true }), all);
  assert.equal(dav.asked.filter((a) => a.startsWith('PROPFIND')).length, 2);
  // Out of reach: a backup leaves them out as before, a move brings them.
  dav.setDown(true);
  assert.deepEqual(await checkedCollectionSkips(), all);
  assert.equal((await checkedCollectionSkips({ move: true })).size, 0);
  dav.setDown(false);
  // A chunk gone there behind this phone's back: the backup takes them all, and the copies count as whole no more.
  const { folder } = (await loadCollection(p)).server!;
  const gone = `${folder}/${PREFIX}${one.file.id}-1`;
  const bytes = dav.there.get(gone)!;
  dav.there.delete(gone);
  assert.equal((await checkedCollectionSkips()).size, 0);
  assert.equal((await loadCollection(p)).server?.whole, undefined);
  assert.equal((await backupSkips([p])).size, 0);
  assert.deepEqual(await openCollectionsLeftOut(), { byChoice: false, onServer: false });
  // One of another size there: the same.
  await copyToServer(p);
  assert.deepEqual(await checkedCollectionSkips(), all);
  dav.there.set(gone, bytes.slice(0, 10));
  assert.equal((await checkedCollectionSkips({ move: true })).size, 0);
  assert.equal((await backupSkips([p])).size, 0);
  // The next copy sends it again whole.
  await copyToServer(p);
  assert.deepEqual(dav.there.get(gone), bytes);
  assert.deepEqual(await checkedCollectionSkips(), all);
  // Kept out of backups by its owner: left out of a backup, whatever the server; a move leaves
  // out only what the server has whole, and with the server off brings it all.
  await setCollectionBackup(p, false);
  dav.setDown(true);
  assert.deepEqual(await checkedCollectionSkips(), all);
  assert.equal((await checkedCollectionSkips({ move: true })).size, 0);
  dav.setDown(false);
  assert.deepEqual(await checkedCollectionSkips({ move: true }), all);
  await turnCollectionServer(p, false);
  assert.deepEqual(await checkedCollectionSkips(), all);
  assert.equal((await checkedCollectionSkips({ move: true })).size, 0);
  // No place open: nothing.
  setCurrentSpace(null);
  assert.equal((await checkedCollectionSkips()).size, 0);
});

// A folder the server says is not there is no server out of reach (lib/collection-webdav.ts
// listedWhole): as after its owner deleted it there, or the folder above it, the backup is then the
// only copy of the files, so it takes them all. Until now it left them out still, trusting copies
// that were gone, and a phone restored from it had them nowhere.
t('a backup takes the Collection in once its folder on the server is gone, as after its owner deleted it there', async () => {
  const dav = davServer();
  const p = place();
  setCurrentSpace(0, p.key);
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  await addToCollection(p, bytesSource(randomBytes(2500 * 1024)), film);
  await addToCollection(p, bytesSource(randomBytes(4000)), { ...photo, name: 'b.jpg' });
  await copyToServer(p);
  const all = new Set(localChunks().keys());
  assert.deepEqual(await checkedCollectionSkips(), all);
  // Its folder deleted there, with all it held: nothing is left out, and its copies count as whole no more.
  const { folder } = (await loadCollection(p)).server!;
  for (const name of [...dav.there.keys()]) if (name.startsWith(`${folder}/`)) dav.there.delete(name);
  dav.asked.length = 0;
  assert.equal((await checkedCollectionSkips()).size, 0);
  assert.deepEqual(dav.asked, [`PROPFIND ${folder}/`]);
  assert.equal((await loadCollection(p)).server?.whole, undefined);
  assert.equal((await backupSkips([p])).size, 0);
  assert.deepEqual(await openCollectionsLeftOut(), { byChoice: false, onServer: false });
  // The next copy makes the folder again and sends it all there: then it is left out again.
  assert.equal((await copyToServer(p)).error, '');
  assert.deepEqual(await checkedCollectionSkips(), all);
  // A server out of reach still leaves them out, as before.
  dav.setDown(true);
  assert.deepEqual(await checkedCollectionSkips(), all);
  dav.setDown(false);
  setCurrentSpace(null);
});

t('backups by hand and automatic ones ask the server first, and a move to another edition brings everything but what the server has whole now', async () => {
  const read = (file: string) => readFileSync(join(import.meta.dirname, '..', file), 'utf8');
  assert.match(read('lib/edition-move.ts'), /const skip = await checkedCollectionSkips\(\{ move: true \}\);/);
  assert.match(read('lib/backup-folder.ts'), /const skip = await checkedCollectionSkips\(\{ stop: stop\.signal \}\);/);
  assert.equal((read('app/backup.tsx').match(/const skip = await checkedCollectionSkips\(\);\n\s*const out = await openCollectionsLeftOut\(\);/g) ?? []).length, 2);
  for (const file of ['lib/edition-move.ts', 'lib/backup-folder.ts', 'app/backup.tsx']) assert.doesNotMatch(read(file), /openCollectionSkips/);
});

const readSource = (file: string) => readFileSync(join(import.meta.dirname, '..', file), 'utf8');

t('a copy of its own, whole within a day, lists nothing; one asked for, or a day later, lists the folder (#146)', async () => {
  const dav = davServer();
  const p = place();
  await connectCollectionServer(p, ROOT, 'me', 'app-pass');
  await addToCollection(p, bytesSource(randomBytes(1000)), photo);
  assert.equal((await copyToServer(p)).error, '');
  dav.asked.length = 0;
  const trusted = await copyToServer(p, undefined, Date.now, { trust: true });
  assert.equal(trusted.error, '');
  assert.equal(trusted.done, trusted.total);
  assert.deepEqual(dav.asked, []);
  await copyToServer(p);
  assert.ok((dav.asked as string[]).some((a: string) => a.startsWith('PROPFIND')));
  dav.asked.length = 0;
  await copyToServer(p, undefined, () => Date.now() + TRUSTED_MS + 1, { trust: true });
  assert.ok((dav.asked as string[]).some((a: string) => a.startsWith('PROPFIND')));
  assert.ok(readSource('app/collection-settings.tsx').includes('scheduleServerCopy(place, 0, true)'));
});

test('a listing is read tag by tag: any prefix, empty and commented fields, the first of each', () => {
  const xml =
    '<?xml version="1.0"?><D:multistatus xmlns:D="DAV:">' +
    '<D:response><D:href>/f/a%20b</D:href><D:propstat><D:prop><D:getcontentlength> 12 </D:getcontentlength><D:getlastmodified>Wed, 09 Dec 2026 10:00:00 GMT</D:getlastmodified></D:prop></D:propstat></D:response>' +
    '<lp1:response><lp1:href>/f/c</lp1:href><!-- <lp1:href>/f/no</lp1:href> --><lp1:getcontentlength/></lp1:response>' +
    '<response><propstat/></response>' +
    '<d:Response><d:href>/f/dir/</d:href><d:href>/f/second</d:href></d:Response></D:multistatus>';
  assert.deepEqual(listed(xml, () => true), [
    { name: 'a b', size: 12, when: Date.parse('Wed, 09 Dec 2026 10:00:00 GMT') },
    // No length said: size not known (12-21 review), never taken as empty.
    { name: 'c', size: 0, when: 0, unsized: true },
    { name: 'dir', size: 0, when: 0, unsized: true },
  ]);
  const lib = readSource('lib/backup-cloud.ts');
  assert.doesNotMatch(lib, /new RegExp\(`<\(\?:\[\\\\w\.-\]\+:\)\?\$\{name\}/);
  assert.match(lib, /if \(!isSftp\(server\.url\)\) return listedInTurns\(await listing\(server\), kind\);/);
  assert.match(lib, /return decodedInTurns\(answer\.bytes\);/);
});
