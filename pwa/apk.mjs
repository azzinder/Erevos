// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Checks an APK on the release computer, before its hash is signed (deploy/web/publish.sh and
// publish-android.sh), with Node alone: Android's own tools are not needed there.
//
//   node pwa/apk.mjs <apk> <package> <version name> <build>
//   node pwa/apk.mjs --pair
//       Writes the SHA-256 of the two certificates Android 17 wants beside it (PAIR), one a line, or
//       nothing while there are none (scripts/apk-sign-pair.sh).
//
// It must carry a signature that fits its every byte (APK Signature Scheme v2 or v3, each one that
// is there, as Android checks them), made with the certificate every Erevos release has (README.md,
// "Every Android release is signed with the same key"), and be the app, version and build it is said
// to be. Once PAIR is filled it must carry the pair's signature as well (v3.2), both halves right; that
// needs a Node with ML-DSA (24.8 or later). EREVOS_APK_CERTIFICATE names another certificate's SHA-256,
// and EREVOS_APK_PAIR another pair's ("<classical> <pqc>", or empty for none), for whoever builds
// their own.
import { constants, createHash, createPublicKey, verify, X509Certificate } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

/** The SHA-256 of the certificate every Android release is signed with, as README.md gives it. */
export const CERTIFICATE = '49f0d9be60092f02cf27c5246752550193a67b812129bf53417953b7c8798e69';

/**
 * The SHA-256 of the certificates of the pair that Android 17 and later want (APK Signature Scheme
 * v3.2): a classical key and an ML-DSA-65 one, made for this alone (scripts/make-pair-keystore.sh).
 * Every release APK carries both, from 3.0.2, 3.1.2 and 3.2.2 on, and only these (empty: no pair).
 */
export const PAIR = {
  classical: '9964db4fb801625308bcd74aa202d5fa6e95e535020135efc518ce0910ad7124',
  pqc: 'd4e700c8f5c517180b3686f52de4df7cc69ba77b12fcacb222d7a88387dfac94',
};

const SCHEMES = { 0x7109871a: 'v2', 0xf05368c0: 'v3', 0x1b93ad61: 'v3.1', 0x70e1c89f: 'v3.2' };
const MAGIC = 'APK Sig Block 42';
const CHUNK = 1 << 20;
const pss = (saltLength) => ({ padding: constants.RSA_PKCS1_PSS_PADDING, saltLength });
const ALGORITHMS = {
  0x0101: { hash: 'sha256', more: pss(32) },
  0x0102: { hash: 'sha512', more: pss(64) },
  0x0103: { hash: 'sha256', more: { padding: constants.RSA_PKCS1_PADDING } },
  0x0104: { hash: 'sha512', more: { padding: constants.RSA_PKCS1_PADDING } },
  0x0201: { hash: 'sha256', more: {} },
  0x0202: { hash: 'sha512', more: {} },
  // ML-DSA-65 signs what was signed itself, not a hash of it; the content's digest is SHA-512.
  0x0501: { hash: 'sha512', more: {}, pq: true },
};

const NO_ML_DSA = `This Node (${process.version}) has no ML-DSA, which the APK's post-quantum signature needs: use Node 24.8 or later.`;

const need = (yes, text) => {
  if (!yes) throw new Error(text);
};

/** Reads one after another: numbers, and pieces with their length before them. */
function reader(bytes) {
  let at = 0;
  const take = (n) => {
    need(n >= 0 && at + n <= bytes.length, 'The APK is cut off, or not well formed.');
    return bytes.subarray(at, (at += n));
  };
  const u32 = () => take(4).readUInt32LE(0);
  return { u32, piece: () => take(u32()), rest: () => bytes.subarray(at), more: () => at < bytes.length };
}

function pieces(bytes) {
  const from = reader(bytes);
  const all = [];
  while (from.more()) all.push(from.piece());
  return all;
}

/** Where the zip's parts are: its entries, the signing block before the central directory, and its end. */
function layout(apk) {
  // The end record is the last thing, with no comment: a release's APK has none, and one would leave
  // room for two readings of where the file ends.
  const end = apk.length - 22;
  need(end > 0 && apk.readUInt32LE(end) === 0x06054b50 && apk.readUInt16LE(end + 20) === 0, 'That is not an APK.');
  const directory = apk.readUInt32LE(end + 16);
  need(directory >= 32 && directory + apk.readUInt32LE(end + 12) === end, 'The APK is not well formed.');
  need(apk.toString('latin1', directory - 16, directory) === MAGIC, 'The APK has no v2 or v3 signature.');
  const size = Number(apk.readBigUInt64LE(directory - 24));
  const block = directory - size - 8;
  need(size >= 24 && block >= 0 && Number(apk.readBigUInt64LE(block)) === size, 'The APK is not well formed.');
  return { block, directory, end };
}

/** The digest of everything but the signing block, as Android makes it: 1 MB at a time. */
function contentDigest(apk, { block, directory, end }, hash) {
  // The end record names the central directory's place as it was before the block was put in.
  const last = Buffer.from(apk.subarray(end));
  last.writeUInt32LE(block, 16);
  const sums = [];
  for (const part of [apk.subarray(0, block), apk.subarray(directory, end), last]) {
    for (let at = 0; at < part.length; at += CHUNK) {
      const piece = part.subarray(at, at + CHUNK);
      const head = Buffer.from([0xa5, 0, 0, 0, 0]);
      head.writeUInt32LE(piece.length, 1);
      sums.push(createHash(hash).update(head).update(piece).digest());
    }
  }
  const head = Buffer.from([0x5a, 0, 0, 0, 0]);
  head.writeUInt32LE(sums.length, 1);
  return createHash(hash).update(head).update(Buffer.concat(sums)).digest();
}

/** One signer: its signatures over what it signed, the content's digests there, and its certificate's SHA-256. */
function checkSigner(bytes, scheme, digestOf) {
  const signer = reader(bytes);
  const signed = signer.piece();
  if (scheme !== 'v2') signer.u32(), signer.u32(); // From and to which Android it counts.
  const signatures = pieces(signer.piece()).map((one) => ({ id: one.readUInt32LE(0), bytes: reader(one.subarray(4)).piece() }));
  const key = signer.piece();
  const inside = reader(signed);
  const digests = pieces(inside.piece()).map((one) => ({ id: one.readUInt32LE(0), bytes: reader(one.subarray(4)).piece() }));
  const [certificate] = pieces(inside.piece());
  need(certificate, `The APK's ${scheme} signature has no certificate.`);
  const known = signatures.filter(({ id }) => ALGORITHMS[id]);
  need(known.length > 0, `The APK's ${scheme} signature is of a kind not known here.`);
  let publicKey;
  try {
    publicKey = createPublicKey({ key, format: 'der', type: 'spki' });
  } catch (e) {
    throw new Error(known.some(({ id }) => ALGORITHMS[id].pq) ? NO_ML_DSA : e.message);
  }
  for (const { id, bytes: signature } of known) {
    const { hash, more, pq = false } = ALGORITHMS[id];
    need(!pq || publicKey.asymmetricKeyType, NO_ML_DSA);
    need((publicKey.asymmetricKeyType === 'ml-dsa-65') === pq, `The APK's ${scheme} signature is of another kind than its key.`);
    need(verify(pq ? null : hash, signed, { key: publicKey, ...more }, signature), `The APK's ${scheme} signature is not right.`);
    const digest = digests.find((one) => one.id === id);
    need(digest && digest.bytes.equals(digestOf(hash)), `The APK is not as it was when it was signed (${scheme}).`);
  }
  need(new X509Certificate(certificate).publicKey.export({ format: 'der', type: 'spki' }).equals(key), `The APK's ${scheme} certificate is of another key.`);
  return { scheme, pq: publicKey.asymmetricKeyType === 'ml-dsa-65', certificate: createHash('sha256').update(certificate).digest('hex') };
}

/** Every signature of the APK checked; the scheme, kind and certificate (SHA-256) of each. */
function signatures(apk, where) {
  const made = {};
  const digestOf = (hash) => (made[hash] ??= contentDigest(apk, where, hash));
  const found = [];
  for (let at = where.block + 8; at < where.directory - 24; ) {
    const size = Number(apk.readBigUInt64LE(at));
    need(size >= 4 && at + 8 + size <= where.directory - 24, 'The APK is not well formed.');
    const scheme = SCHEMES[apk.readUInt32LE(at + 8)];
    if (scheme) {
      const signers = pieces(reader(apk.subarray(at + 12, at + 8 + size)).piece());
      need(signers.length > 0, `The APK's ${scheme} signature names no signer.`);
      for (const signer of signers) found.push(checkSigner(signer, scheme, digestOf));
    }
    at += 8 + size;
  }
  need(found.length > 0, 'The APK has no v2 or v3 signature.');
  return found;
}

/** A file of the zip by its name, which must be there once. */
function entry(apk, { directory, end }, wanted) {
  const found = [];
  for (let at = directory; at < end; ) {
    need(at + 46 <= end && apk.readUInt32LE(at) === 0x02014b50, 'The APK is not well formed.');
    const [name, extra, comment] = [28, 30, 32].map((n) => apk.readUInt16LE(at + n));
    if (apk.toString('utf8', at + 46, at + 46 + name) === wanted) found.push(at);
    at += 46 + name + extra + comment;
  }
  need(found.length === 1, `The APK has ${found.length ? 'more than one' : 'no'} ${wanted}.`);
  const method = apk.readUInt16LE(found[0] + 10);
  const size = apk.readUInt32LE(found[0] + 20);
  const local = apk.readUInt32LE(found[0] + 42);
  need(local + 30 <= directory && apk.readUInt32LE(local) === 0x04034b50, 'The APK is not well formed.');
  const from = local + 30 + apk.readUInt16LE(local + 26) + apk.readUInt16LE(local + 28);
  const bytes = apk.subarray(from, from + size);
  need(method === 0 || method === 8, 'The APK is not well formed.');
  return method === 8 ? inflateRawSync(bytes) : bytes;
}

/** The app, version and build that the manifest's first element says, from Android's binary XML. */
function manifest(xml) {
  let strings = [];
  for (let at = xml.readUInt16LE(2); at + 8 <= xml.length; ) {
    const type = xml.readUInt16LE(at);
    const head = xml.readUInt16LE(at + 2);
    const size = xml.readUInt32LE(at + 4);
    need(size >= 8 && at + size <= xml.length, "The APK's manifest is not well formed.");
    const chunk = xml.subarray(at, at + size);
    if (type === 0x0001) {
      const utf8 = (chunk.readUInt32LE(16) & 0x100) !== 0;
      const start = chunk.readUInt32LE(20);
      strings = Array.from({ length: chunk.readUInt32LE(8) }, (_, i) => {
        let from = start + chunk.readUInt32LE(head + 4 * i);
        if (!utf8) {
          const length = chunk.readUInt16LE(from);
          return chunk.toString('utf16le', from + 2, from + 2 + 2 * length);
        }
        // How many letters, then how many bytes, each in one byte or two.
        from += chunk[from] & 0x80 ? 2 : 1;
        const long = chunk[from] & 0x80;
        const length = long ? ((chunk[from] & 0x7f) << 8) | chunk[from + 1] : chunk[from];
        from += long ? 2 : 1;
        return chunk.toString('utf8', from, from + length);
      });
    } else if (type === 0x0102) {
      const body = chunk.subarray(head);
      need(strings[body.readUInt32LE(4)] === 'manifest', "The APK's manifest is not well formed.");
      const found = {};
      const [first, each, count] = [8, 10, 12].map((n) => body.readUInt16LE(n));
      for (let i = 0; i < count; i++) {
        const one = body.subarray(first + i * each);
        const name = strings[one.readUInt32LE(4)];
        const value = one.readUInt32LE(16);
        found[name] = one[15] === 0x03 ? strings[value] : value;
      }
      return { package: found.package, name: found.versionName, build: found.versionCode };
    }
    at += size;
  }
  throw new Error("The APK's manifest is not well formed.");
}

/** What an APK is, once its signatures are checked: throws when one is not right. */
export function readApk(apk) {
  const where = layout(apk);
  return { signers: signatures(apk, where), ...manifest(entry(apk, where, 'AndroidManifest.xml')) };
}

/** Whether an APK is the release it is said to be: why not, or null. */
export function wrongApk(apk, wanted, certificate = CERTIFICATE, pair = PAIR) {
  let is;
  try {
    is = readApk(apk);
  } catch (e) {
    return e instanceof RangeError ? 'The APK is cut off, or not well formed.' : e.message;
  }
  const alone = is.signers.filter(({ scheme }) => scheme !== 'v3.2');
  const other = alone.find((one) => one.certificate !== certificate);
  if (other) return `The APK is signed with another certificate (SHA-256 ${other.certificate}), not Erevos's (${certificate}).`;
  if (!alone.length) return "The APK does not carry Erevos's own signature, which every Android before 17 looks for.";
  const two = is.signers.filter(({ scheme }) => scheme === 'v3.2');
  if (pair.classical || pair.pqc) {
    if (!two.length) return 'The APK has no post-quantum signature (v3.2), which Android 17 wants from Erevos.';
    const has = (pq, wants) => two.filter((one) => one.pq === pq && one.certificate === wants).length === 1;
    if (two.length !== 2 || !has(false, pair.classical) || !has(true, pair.pqc)) return "The APK's post-quantum signature (v3.2) is not of Erevos's pair of keys.";
  } else if (two.length) return 'The APK has a post-quantum signature (v3.2), and Erevos has no keys for one yet.';
  if (is.package !== wanted.package) return `The APK is ${is.package}, not ${wanted.package}.`;
  if (is.name !== wanted.name || is.build !== wanted.build) return `The APK is ${is.name}, build ${is.build}, not ${wanted.name}, build ${wanted.build}.`;
  return null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [file, app, name, build] = process.argv.slice(2);
  const [classical = '', pqc = ''] = (process.env.EREVOS_APK_PAIR ?? `${PAIR.classical} ${PAIR.pqc}`).replaceAll(':', '').toLowerCase().trim().split(/\s+/);
  if (Boolean(classical) !== Boolean(pqc)) {
    console.error('Only one certificate of the pair is named: both or neither.');
    process.exit(2);
  }
  if (file === '--pair') {
    if (pqc) console.log(`${classical}\n${pqc}`);
    process.exit(0);
  }
  if (!file || !app || !name || !/^[1-9]\d*$/.test(build ?? '')) {
    console.error('usage: node pwa/apk.mjs <apk> <package> <version name> <build>');
    process.exit(2);
  }
  const certificate = (process.env.EREVOS_APK_CERTIFICATE || CERTIFICATE).replaceAll(':', '').toLowerCase();
  const wrong = wrongApk(fs.readFileSync(file), { package: app, name, build: Number(build) }, certificate, { classical, pqc });
  if (wrong) {
    console.error(wrong);
    process.exit(1);
  }
  console.log(`OK: ${app} ${name}, build ${build}, signed with the certificate ${certificate.slice(0, 16)}…${pqc ? ', and for Android 17 with its post-quantum pair' : ''}.`);
}
