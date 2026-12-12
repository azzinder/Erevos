// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/**
 * Unpacks a zip into a folder, for the portable app's own update (portable-update.js): the release's
 * erevos-portable-x64.zip, whose SHA-256 was checked against the SHA256SUMS the release key signed
 * before this reads a byte of it. Still it trusts nothing in it: only stored or deflated files and
 * folders, no zip64, no links, every name a plain path under `folder` (no "..", no drive, no
 * backslash, no absolute path), each file's size and CRC-32 as the zip says, and the executable bit
 * of a Unix file kept (the AppImage). One file at a time, as a stream: a file of hundreds of MB
 * never sits in memory.
 */
const fs = require('node:fs');
const path = require('node:path');
const { pipeline } = require('node:stream/promises');
const { Transform } = require('node:stream');
const zlib = require('node:zlib');

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;
const MOST_ENTRIES = 20_000;
const MOST_COMMENT = 0xffff;

/** The zip's entries, from its central directory. Throws when it is not a zip this takes. */
async function entriesOf(handle, size) {
  const tail = Math.min(size, 22 + MOST_COMMENT);
  const end = Buffer.alloc(tail);
  await handle.read(end, 0, tail, size - tail);
  let at = -1;
  for (let i = tail - 22; i >= 0; i--) {
    if (end.readUInt32LE(i) === EOCD) {
      at = i;
      break;
    }
  }
  if (at < 0) throw new Error('not a zip');
  const count = end.readUInt16LE(at + 10);
  const dirSize = end.readUInt32LE(at + 12);
  const dirAt = end.readUInt32LE(at + 16);
  if (count === 0xffff || dirSize === 0xffffffff || dirAt === 0xffffffff) throw new Error('zip64 is not taken');
  if (count > MOST_ENTRIES || dirAt + dirSize > size) throw new Error('not a zip this takes');
  const dir = Buffer.alloc(dirSize);
  await handle.read(dir, 0, dirSize, dirAt);
  const entries = [];
  let p = 0;
  for (let n = 0; n < count; n++) {
    if (p + 46 > dir.length || dir.readUInt32LE(p) !== CENTRAL) throw new Error('broken zip');
    const madeBy = dir.readUInt16LE(p + 4) >> 8;
    const flags = dir.readUInt16LE(p + 8);
    const method = dir.readUInt16LE(p + 10);
    const crc = dir.readUInt32LE(p + 16);
    const packed = dir.readUInt32LE(p + 20);
    const unpacked = dir.readUInt32LE(p + 24);
    const nameLength = dir.readUInt16LE(p + 28);
    const extraLength = dir.readUInt16LE(p + 30);
    const commentLength = dir.readUInt16LE(p + 32);
    const external = dir.readUInt32LE(p + 38);
    const local = dir.readUInt32LE(p + 42);
    const name = dir.subarray(p + 46, p + 46 + nameLength).toString(flags & 0x800 ? 'utf8' : 'latin1');
    if (flags & 0x1) throw new Error('an encrypted zip is not taken');
    if (packed === 0xffffffff || unpacked === 0xffffffff || local === 0xffffffff) throw new Error('zip64 is not taken');
    // Unix (3) keeps the file's type and mode in the high half: a link is refused.
    const unixMode = madeBy === 3 ? external >>> 16 : 0;
    const type = unixMode & 0o170000;
    if (type === 0o120000) throw new Error(`a link is not taken: ${name}`);
    entries.push({ name, method, crc, packed, unpacked, local, folder: name.endsWith('/'), executable: (unixMode & 0o111) !== 0 });
    p += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

/** Where `name` goes under `folder`, or null when it is not a plain path there. */
function placeOf(folder, name) {
  if (!name || name.includes('\\') || name.includes('\0') || name.startsWith('/') || /^[a-zA-Z]:/.test(name)) return null;
  const parts = name.replace(/\/$/, '').split('/');
  if (parts.some((part) => !part || part === '.' || part === '..')) return null;
  const target = path.join(folder, ...parts);
  return target.startsWith(folder + path.sep) ? target : null;
}

/** Counts and checks what passes: its size and CRC-32. */
function checker(entry) {
  let crc = 0;
  let size = 0;
  return new Transform({
    transform(chunk, _encoding, done) {
      size += chunk.length;
      if (size > entry.unpacked) return done(new Error(`${entry.name} is larger than the zip says`));
      crc = zlib.crc32(chunk, crc);
      done(null, chunk);
    },
    flush(done) {
      if (size !== entry.unpacked || crc >>> 0 !== entry.crc >>> 0) return done(new Error(`${entry.name} is not as the zip says`));
      done();
    },
  });
}

/** Unpacks the zip at `file` into `folder` (made, or emptied first). `onEntry(done, all)` says how far, in bytes unpacked. */
async function unzip(file, folder, onEntry = () => undefined) {
  folder = path.resolve(folder);
  fs.rmSync(folder, { recursive: true, force: true });
  fs.mkdirSync(folder, { recursive: true });
  const handle = await fs.promises.open(file, 'r');
  try {
    const { size } = await handle.stat();
    const entries = await entriesOf(handle, size);
    const all = entries.reduce((sum, entry) => sum + entry.unpacked, 0);
    let done = 0;
    for (const entry of entries) {
      const target = placeOf(folder, entry.name);
      if (!target) throw new Error(`not a plain path: ${entry.name}`);
      if (entry.folder) {
        fs.mkdirSync(target, { recursive: true });
      } else {
        if (entry.method !== 0 && entry.method !== 8) throw new Error(`${entry.name}: packed in a way this does not take`);
        const head = Buffer.alloc(30);
        await handle.read(head, 0, 30, entry.local);
        if (head.readUInt32LE(0) !== LOCAL) throw new Error('broken zip');
        const start = entry.local + 30 + head.readUInt16LE(26) + head.readUInt16LE(28);
        if (start + entry.packed > size) throw new Error('broken zip');
        fs.mkdirSync(path.dirname(target), { recursive: true });
        const mode = entry.executable ? 0o755 : 0o644;
        if (entry.packed === 0) {
          // Stored empty (deflate always writes at least a byte).
          if (entry.unpacked !== 0 || entry.method !== 0) throw new Error('broken zip');
          fs.writeFileSync(target, '', { flag: 'wx', mode });
        } else {
          const steps = [fs.createReadStream(file, { start, end: start + entry.packed - 1 })];
          if (entry.method === 8) steps.push(zlib.createInflateRaw());
          steps.push(checker(entry), fs.createWriteStream(target, { flags: 'wx', mode }));
          await pipeline(...steps);
        }
        if (entry.executable) fs.chmodSync(target, 0o755);
      }
      done += entry.unpacked;
      onEntry(done, all);
    }
  } finally {
    await handle.close();
  }
}

module.exports = { unzip, placeOf };
