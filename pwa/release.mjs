// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Erevos web app's release key, and the signatures made with it (README.md).
//
//   node pwa/release.mjs keygen <private key file> [public key file]
//       Makes a new Ed25519 key. The private half goes to the file, encrypted with a passphrase
//       you type, readable by you only; the public half to pwa/release-key.pub, for the
//       repository (or to the file given). Shows the key's fingerprint, which the app shows too.
//   node pwa/release.mjs keygen-pq <private key file> [public key file]
//       Makes the post-quantum key (ML-DSA-65) that goes with a key made before: the private half
//       beside it, as <private key file>.pq, under the same passphrase; the public half to
//       pwa/release-key-pq.pub (or to the file given). Once the repository has it, for the release
//       key and for its spare, every signature is two, and the apps want both: one of a quantum
//       computer built later could be Ed25519's alone. Needs a Node with ML-DSA (24.8 or later).
//   node pwa/release.mjs sign <web app> <private key file> [--android <build> <sha256>] [--sums <SHA256SUMS>]
//       Signs <web app>/release.json (made by pwa/build.mjs) into release.sig, and with the
//       post-quantum key into release.pq.sig, after checking that
//       the service worker there carries this key's public half. With --android, also signs the
//       statement that names the Android app of the same release, by its build and SHA-256, into
//       <web app>/android-update.json, which the server serves beside the web app: Check for
//       updates installs an APK only when it is signed so (app/lib/update-signature.ts).
//       It signs Erevos's own channel's statement too (android-update-erevos.json), which names
//       the release; see `channel`.
//   node pwa/release.mjs channel <folder> <private key file> <channel> <name> <build> <sha256>
//       Signs the statement of an Android release of a channel (erevos, erevos-beta, erevos-plus,
//       erevos-plus-beta, lite, lite-beta; plus and plus-beta for Erevos+ 7.x and its bridge only:
//       app/lib/update-channel.ts wireOf), by its channel, name, build and SHA-256, into
//       <folder>/android-update-<channel>.json, which the server serves beside the web app
//       (deploy/web/publish-android.sh): Check for updates installs a release of that channel only
//       when it is signed so (app/lib/update-signature.ts).
//       With --sums, also signs the release's SHA256SUMS by its name into <web app>/SHA256SUMS.sig,
//       served beside it with the list itself.
//   node pwa/release.mjs sums <folder> <private key file> <release name> <SHA256SUMS> [public key file]
//       Signs a release's SHA256SUMS again, alone, after a package added later rewrote it
//       (deploy/web/publish-sums.sh).
//   node pwa/release.mjs verify-sums <SHA256SUMS> <SHA256SUMS.sig, or https://address> [public key file]
//       Checks that a SHA256SUMS is the one the release key signed, and for which release.
//   node pwa/release.mjs verify <web app folder, or https://address> [public key file]
//       Checks a release, in a folder or as a server serves it: the signature, every file's hash,
//       and that the service worker carries the key. From a server, Element Call's files
//       (/element-call/) are read from the release's second origin (`origins.call`), which must
//       give the same release.json, release.sig and service worker; one that gives no release at
//       all (not set up yet) is only warned of, as Matrix calls cannot start from it. Anyone can
//       run it.
//
// Where no public key file is given, a signature of the release key (pwa/release-key.pub) or of the
// spare (pwa/release-key-spare.pub) counts, as the apps take either, and one by the spare is said
// aloud: it signs only once the first is lost or stolen (docs/what-if.md). A file given is the only
// key that counts.
//
// A key with a post-quantum half counts only with both signatures. The one exception is the statement
// of a channel with no release since before that half (BEFORE_PQ), which `verify` takes with the first
// alone and says so: it stays on the server, and no app that wants both would install so old a release.
//
// The passphrase can also come from EREVOS_RELEASE_PASSPHRASE (for tests; on your own computer,
// typing it is better).
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(here, 'release-key.pub');
const SPARE = path.join(here, 'release-key-spare.pub');
const { verifyRelease: verifyPq } = createRequire(import.meta.url)('../desktop/ml-dsa.js');

/** Where the post-quantum half of a public key file is: release-key.pub has release-key-pq.pub. */
const pqFileOf = (file) => `${file.replace(/\.pub$/, '')}-pq.pub`;

/** The post-quantum signature of a release's list, beside release.sig. */
export const PQ_SIGNATURE = 'release.pq.sig';

function fail(text) {
  console.error(text);
  process.exit(1);
}

/** As the service worker shows it: the first 128 bits of the SHA-256 of the raw public key. */
export function fingerprint(raw) {
  return createHash('sha256').update(raw).digest('hex').slice(0, 32).match(/.{4}/g).join(' ');
}

function rawPublic(key) {
  return (key.type === 'public' ? key : createPublicKey(key)).export({ format: 'der', type: 'spki' }).subarray(-32);
}

function publicFromRaw(raw) {
  // An Ed25519 SubjectPublicKeyInfo is this 12-byte prefix and the 32-byte key.
  return createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), raw]), format: 'der', type: 'spki' });
}

/** The keys whose signature counts: the one in the file given, else the release key and its spare. */
function knownKeys(file) {
  const read = (from) => Buffer.from(fs.readFileSync(from, 'utf8').trim(), 'base64');
  const both = (from, spare) => ({ raw: read(from), pq: fs.existsSync(pqFileOf(from)) ? read(pqFileOf(from)) : null, spare });
  if (file) return [both(file, false)];
  const keys = [both(PUBLIC, false), ...(fs.existsSync(SPARE) ? [both(SPARE, true)] : [])];
  // With one key of the two alone having a post-quantum half, the other would be the way around it.
  if (keys.some(({ pq }) => pq) && !keys.every(({ pq }) => pq)) fail('Only one of the release key and its spare has a post-quantum half (pwa/release-key-pq.pub, pwa/release-key-spare-pq.pub): make the other with keygen-pq.');
  return keys;
}

/** The releases from before the keys had a post-quantum half, made for 3.0.2, 3.1.2 and 3.2.2: 7.x, and 3.x.0 and 3.x.1 with what came before each. */
const BEFORE_PQ = /^(7\.\d+|3\.[012]\.[01](?!\d))/;

/** The one of these keys that signed it, with its post-quantum half too where it has one, or undefined. */
const signerOf = (keys, body, signature, pqSignature) =>
  keys.find(({ raw, pq }) => verify(null, body, publicFromRaw(raw), signature) && (!pq || verifyPq(pq, body, Buffer.from(typeof pqSignature === 'string' ? pqSignature : '', 'base64'))));

/** The keys, as a refusal names them. */
const named = (keys) => keys.map(({ raw, spare }) => (spare ? `nor with the spare ${fingerprint(raw)}` : `with the key ${fingerprint(raw)}`)).join(', ');

/** Said once when the spare signed any of it: right after a loss, a warning at any other time. */
function tellSpare(signers) {
  const spare = signers.find((one) => one.spare);
  if (!spare) return;
  const text = `signed with the SPARE release key (${fingerprint(spare.raw)}). That is right only once the first key is lost or stolen; if it is not, someone else may hold the spare: docs/what-if.md.`;
  console.error(`WARNING: ${text}`);
  // Seen on the run's page too, where the watch runs (.github/workflows/web-watch.yml).
  if (process.env.GITHUB_ACTIONS) console.log(`::warning::${text}`);
}

async function passphrase(question) {
  if (process.env.EREVOS_RELEASE_PASSPHRASE) return process.env.EREVOS_RELEASE_PASSPHRASE;
  if (!process.stdin.isTTY) fail('Type the passphrase in a terminal, or set EREVOS_RELEASE_PASSPHRASE.');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  // Nothing typed is shown.
  rl._writeToOutput = (text) => {
    if (text.includes(question)) process.stdout.write(text);
  };
  const answer = await new Promise((resolve) => rl.question(question, resolve));
  rl.close();
  process.stdout.write('\n');
  return answer;
}

async function keygen(file, publicFile = PUBLIC) {
  if (!file) fail('usage: node pwa/release.mjs keygen <private key file> [public key file]');
  if (fs.existsSync(file)) fail(`${file} is already there. A new key would lock every installed web app out of updates; move the old one away first if you mean it.`);
  const first = await passphrase('Passphrase for the release key: ');
  if (first.length < 12) fail('Use a passphrase of 12 characters or more.');
  if ((await passphrase('Once more: ')) !== first) fail('The two passphrases differ.');
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  fs.writeFileSync(file, privateKey.export({ format: 'pem', type: 'pkcs8', cipher: 'aes-256-cbc', passphrase: first }), { mode: 0o600 });
  const raw = rawPublic(publicKey);
  fs.writeFileSync(publicFile, `${raw.toString('base64')}\n`);
  console.log(`Private key: ${file} (keep it, and a copy offline; without it no update can be signed)`);
  console.log(`Public key:  ${publicFile}${publicFile === PUBLIC ? ' (commit it)' : ''}`);
  console.log(`Fingerprint: ${fingerprint(raw)}`);
}

/** A post-quantum private key's public half, as the apps carry it: 1952 bytes. */
const pqPublic = (key) => createPublicKey(key).export({ format: 'der', type: 'spki' }).subarray(-1952);

const NO_ML_DSA = `This Node (${process.version}) has no ML-DSA, which the post-quantum signature needs: use Node 24.8 or later.`;

/** The post-quantum private key kept beside `file`, or null where none was made. */
function openPq(file, phrase) {
  if (!fs.existsSync(`${file}.pq`)) return null;
  let key;
  try {
    key = createPrivateKey({ key: fs.readFileSync(`${file}.pq`), passphrase: phrase });
  } catch (error) {
    fail(`${file}.pq could not be opened: ${error.message}. ${NO_ML_DSA}`);
  }
  if (key.asymmetricKeyType !== 'ml-dsa-65') fail(`${file}.pq is not an ML-DSA-65 key.`);
  return key;
}

/**
 * The private key in `file`, and its post-quantum half beside it. Refused when the repository says
 * this key has such a half and it is not there, or is another: what it signed would install nowhere.
 */
async function openKeys(file) {
  const phrase = await passphrase('Passphrase for the release key: ');
  const key = createPrivateKey({ key: fs.readFileSync(file), passphrase: phrase });
  const pq = openPq(file, phrase);
  const own = knownKeys().find(({ raw }) => raw.equals(rawPublic(key)));
  if (own?.pq && !pq) fail(`The post-quantum half of that key, ${file}.pq, is not there: the apps want both signatures.`);
  if (own?.pq && !pqPublic(pq).equals(own.pq)) fail(`${file}.pq is not the post-quantum half the apps know for that key (pwa/release-key-pq.pub, or its spare's).`);
  return { key, pq };
}

/** The post-quantum signature of `body`, in base64: of the same bytes, as the core signs a statement (crates/erevos-core/src/pqsign.rs). */
function signPq(pq, body) {
  let signature;
  try {
    signature = sign(null, Buffer.concat([Buffer.from('erevos signed v1\0release\0'), body]), { key: pq, context: Buffer.from('erevos') });
  } catch (error) {
    fail(`${error.message}. ${NO_ML_DSA}`);
  }
  // Checked as the apps will check it: a Node that passed over the context would sign for nobody.
  if (!verifyPq(pqPublic(pq), body, signature)) fail(`The post-quantum signature just made does not check. ${NO_ML_DSA}`);
  return signature.toString('base64');
}

/** A statement with its signatures, as it is served. */
function signedStatement({ key, pq }, statement) {
  const body = Buffer.from(statement);
  return `${JSON.stringify({ statement, signature: sign(null, body, key).toString('base64'), ...(pq ? { pq: signPq(pq, body) } : {}) })}\n`;
}

async function keygenPq(file, publicFile = pqFileOf(PUBLIC)) {
  if (!file) fail('usage: node pwa/release.mjs keygen-pq <private key file> [public key file]');
  if (!fs.existsSync(file)) fail(`${file} is not there: the post-quantum key goes with a key made before (keygen).`);
  // Stopped after the private half was kept and before the public one was: that is made again from it.
  const kept = fs.existsSync(`${file}.pq`);
  if (kept && fs.existsSync(publicFile)) fail(`${file}.pq is already there. A new one would lock every installed app out of updates; move the old one away first if you mean it.`);
  const phrase = await passphrase('Passphrase for the release key: ');
  createPrivateKey({ key: fs.readFileSync(file), passphrase: phrase });
  let key = openPq(file, phrase);
  try {
    key ??= generateKeyPairSync('ml-dsa-65').privateKey;
  } catch {
    fail(NO_ML_DSA);
  }
  // Tried before anything is written, so that no public half is committed that cannot sign.
  signPq(key, Buffer.from('try'));
  const raw = pqPublic(key);
  if (!kept) fs.writeFileSync(`${file}.pq`, key.export({ format: 'pem', type: 'pkcs8', cipher: 'aes-256-cbc', passphrase: phrase }), { mode: 0o600, flag: 'wx' });
  fs.writeFileSync(publicFile, `${raw.toString('base64')}\n`);
  console.log(`Private key: ${file}.pq (same passphrase; keep it, and a copy offline, beside the other)`);
  console.log(`Public key:  ${publicFile}`);
  console.log(`Fingerprint: ${fingerprint(raw)}`);
}

/** What the release key signs for the Android app, as app/lib/update-signature.ts statementOf makes it. */
export const androidStatement = (build, sha256) => `erevos android update v1\nbuild ${build}\nsha256 ${sha256}\n`;

/** The channels an Android release is published in (app/lib/update-channel.ts). */
export const CHANNELS = ['erevos', 'erevos-beta', 'plus', 'plus-beta', 'erevos-plus', 'erevos-plus-beta', 'lite', 'lite-beta'];
const NAME = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-(alpha|beta|rc)\.[1-9]\d*)?$/;

/** What the release key signs for a channel's Android release, as app/lib/update-signature.ts channelStatementOf makes it. */
export const channelStatement = (channel, name, build, sha256) =>
  `erevos android update v2\nchannel ${channel}\nname ${name}\nbuild ${build}\nsha256 ${sha256}\n`;
const CHANNEL_STATEMENT = /^erevos android update v2\nchannel (erevos|erevos-beta|plus|plus-beta|erevos-plus|erevos-plus-beta|lite|lite-beta)\nname ([0-9a-z.-]{1,40})\nbuild [1-9]\d*\nsha256 [0-9a-f]{64}\n$/;

function channelUsage() {
  fail('usage: node pwa/release.mjs channel <folder> <private key file> <erevos|erevos-beta|plus|plus-beta|erevos-plus|erevos-plus-beta|lite|lite-beta> <name, e.g. 3.1.0> <build> <sha256, lowercase hex>');
}

function writeChannel(dir, keys, channel, name, build, sha256) {
  const statement = channelStatement(channel, name, Number(build), sha256);
  fs.writeFileSync(path.join(dir, `android-update-${channel}.json`), signedStatement(keys, statement));
  console.log(`Signed the Android release of ${channel}: ${name}, build ${build}, SHA-256 ${sha256}.`);
}

async function signChannel(dir, file, channel, name, build, sha256) {
  if (!dir || !file || !CHANNELS.includes(channel) || !NAME.test(name ?? '') || !/^[1-9]\d*$/.test(build ?? '') || !/^[0-9a-f]{64}$/.test(sha256 ?? '')) channelUsage();
  if (!fs.statSync(dir, { throwIfNoEntry: false })?.isDirectory()) fail(`${dir} is not a folder.`);
  writeChannel(dir, await openKeys(file), channel, name, build, sha256);
}

/** What the release key signs for a release's SHA256SUMS: its name and the list's own SHA-256. */
export const sumsStatement = (name, sha256) => `erevos release sums v1\nname ${name}\nsha256 ${sha256}\n`;
const SUMS_STATEMENT = /^erevos release sums v1\nname ([0-9a-z.-]{1,40})\nsha256 ([0-9a-f]{64})\n$/;

const SIGN_USAGE = 'usage: node pwa/release.mjs sign <web app> <private key file> [--android <build> <sha256, lowercase hex>] [--sums <SHA256SUMS>]';

async function signRelease(dir, file, ...more) {
  if (!dir || !file) fail(SIGN_USAGE);
  let android = null;
  let androidArgs = null;
  let sums = null;
  for (let i = 0; i < more.length; ) {
    if (more[i] === '--android' && !android) {
      const [build, sha256] = more.slice(i + 1, i + 3);
      if (!/^[1-9]\d*$/.test(build ?? '') || !/^[0-9a-f]{64}$/.test(sha256 ?? '')) fail(SIGN_USAGE);
      android = androidStatement(Number(build), sha256);
      androidArgs = [build, sha256];
      i += 3;
    } else if (more[i] === '--sums' && !sums && more[i + 1]) {
      sums = fs.readFileSync(more[i + 1]);
      i += 2;
    } else fail(SIGN_USAGE);
  }
  const keys = await openKeys(file);
  const { key, pq } = keys;
  const raw = rawPublic(key);
  const worker = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
  if (!worker.includes(`'${raw.toString('base64')}'`)) fail('The service worker in that build carries another public key. Build it with this key (pwa/release-key.pub, or its spare beside it).');
  // A build from before the post-quantum key carries none, and is signed with both all the same.
  const wantsPq = /\bKEY_PQ = '[A-Za-z0-9+/=]{100,}'/.test(worker);
  if (wantsPq && !(pq && worker.includes(`'${pqPublic(pq).toString('base64')}'`))) fail(`The service worker in that build wants a post-quantum signature by another key than ${file}.pq.`);
  const body = fs.readFileSync(path.join(dir, 'release.json'));
  const release = JSON.parse(body);
  fs.writeFileSync(path.join(dir, 'release.sig'), `${sign(null, body, key).toString('base64')}\n`);
  if (pq) {
    const signature = `${signPq(pq, body)}\n`;
    fs.writeFileSync(path.join(dir, PQ_SIGNATURE), signature);
    // Element Call's own address serves /element-call/ and little else (deploy/web/install.sh):
    // its worker reads the signature from there.
    if (fs.statSync(path.join(dir, 'element-call'), { throwIfNoEntry: false })?.isDirectory()) fs.writeFileSync(path.join(dir, 'element-call', PQ_SIGNATURE), signature);
  }
  console.log(`Signed release ${release.version} (${Object.keys(release.files).length} files) with ${fingerprint(raw)}${pq ? ', and with its post-quantum half' : ''}.`);
  if (android) {
    fs.writeFileSync(path.join(dir, 'android-update.json'), signedStatement(keys, android));
    console.log(`Signed the Android app of the same release: ${android.trim().split('\n').slice(1).join(', ')}.`);
    // The same, as Erevos's own channel says it, with the release's name: only for Erevos's own
    // web app. Another edition's channel (erevos-plus…) is signed with `channel`, by its name, so
    // no Erevos+ release is ever said to be Erevos's (#7 of the 12-20 review).
    if (NAME.test(release.label ?? '')) {
      if ((release.app ?? 'erevos-web') === 'erevos-web') writeChannel(dir, keys, 'erevos', release.label, ...androidArgs);
      else console.log(`Not signed as Erevos's channel: this web app is ${release.app}. Sign its channel with: node pwa/release.mjs channel …`);
    }
  }
  // The release's SHA256SUMS, signed by its name, served beside the web app: whoever downloads a
  // package by hand can check that the list of hashes is the release's own (verify-sums), not
  // one put beside a changed package.
  if (sums) {
    if (!NAME.test(release.label ?? '')) fail('That build has no release name to sign SHA256SUMS by.');
    writeSums(dir, keys, release.label, sums);
  }
}

function writeSums(dir, keys, name, sums) {
  const statement = sumsStatement(name, createHash('sha256').update(sums).digest('hex'));
  fs.writeFileSync(path.join(dir, 'SHA256SUMS'), sums);
  fs.writeFileSync(path.join(dir, 'SHA256SUMS.sig'), signedStatement(keys, statement));
  console.log(`Signed the SHA256SUMS of ${name}.`);
}

/**
 * Signs a release's SHA256SUMS again, alone, into <folder>/SHA256SUMS.sig: after a package was
 * added to the release later (release-macos.yml, release-android.yml), which rewrites the list
 * (deploy/web/publish-sums.sh). The key is checked against the repository's public halves.
 */
async function signSums(dir, file, name, sumsFile, publicFile) {
  if (!dir || !file || !NAME.test(name ?? '') || !sumsFile) fail('usage: node pwa/release.mjs sums <folder> <private key file> <release name, e.g. 3.0.0-beta.1> <SHA256SUMS> [public key file]');
  const sums = fs.readFileSync(sumsFile);
  const keys = await openKeys(file);
  const known = knownKeys(publicFile);
  const own = known.find(({ raw }) => rawPublic(keys.key).equals(raw));
  if (!own) fail(`That is not the release key (${known.map(({ raw, spare }) => `${fingerprint(raw)}${spare ? ', the spare' : ''}`).join('; ')}).`);
  tellSpare([own]);
  fs.mkdirSync(dir, { recursive: true });
  writeSums(dir, keys, name, sums);
}

/**
 * Checks a release's SHA256SUMS against its signature (SHA256SUMS.sig, from the web app's server
 * or a file): that the release key signed this very list, and for which release. Anyone can run it.
 */
async function verifySums(sumsFile, from, keyFile) {
  if (!sumsFile || !from) fail('usage: node pwa/release.mjs verify-sums <SHA256SUMS> <SHA256SUMS.sig, or the web app\'s https://address> [public key file]');
  const keys = knownKeys(keyFile);
  const sums = fs.readFileSync(sumsFile);
  const signed = /^https?:\/\//.test(from) ? await readStatement(from, 'SHA256SUMS.sig') : fs.readFileSync(from);
  if (!signed) fail('No SHA256SUMS.sig there.');
  const { statement, signature, pq } = JSON.parse(signed.toString());
  const [, name, sha256] = SUMS_STATEMENT.exec(statement ?? '') ?? [];
  if (!name) fail('SHA256SUMS.sig does not say what it should.');
  const signer = signerOf(keys, Buffer.from(statement), Buffer.from(signature ?? '', 'base64'), pq);
  if (!signer) fail(`SHA256SUMS.sig is NOT SIGNED ${named(keys)}.`);
  if (createHash('sha256').update(sums).digest('hex') !== sha256) fail(`That SHA256SUMS is NOT the one signed for ${name}.`);
  tellSpare([signer]);
  console.log(`OK: SHA256SUMS of ${name}, signed with ${fingerprint(signer.raw)}. Now check the files with it: sha256sum -c SHA256SUMS`);
}

async function read(from, name) {
  if (/^https?:\/\//.test(from)) {
    const response = await fetch(new URL(name, from.endsWith('/') ? from : `${from}/`), { cache: 'no-store' });
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  }
  return fs.readFileSync(path.join(from, name));
}

/**
 * A statement of the release (android-update*.json), or null where there is none. A server answers
 * an address it has no file for with the app's page (index.html, as install.sh's settings do), so
 * what starts as HTML, never as JSON, is no statement either.
 */
async function readStatement(from, name) {
  const bytes = await read(from, name).catch(() => null);
  return bytes && !/^\s*</.test(bytes.subarray(0, 64).toString()) ? bytes : null;
}

async function verifyRelease(from, keyFile) {
  if (!from) fail('usage: node pwa/release.mjs verify <web app folder, or https://address> [public key file]');
  const keys = knownKeys(keyFile);
  const body = await read(from, 'release.json');
  const signature = Buffer.from((await read(from, 'release.sig')).toString().trim(), 'base64');
  const pqSignature = keys.some(({ pq }) => pq) ? ((await read(from, PQ_SIGNATURE).catch(() => null))?.toString().trim() ?? '') : '';
  const signer = signerOf(keys, body, signature, pqSignature);
  if (!signer) fail(`NOT SIGNED ${named(keys)}.`);
  const { raw } = signer;
  // Each statement by itself: one signed before the first key was lost stays beside a release the
  // spare signed.
  const signers = [signer];
  const release = JSON.parse(body);
  const wrong = [];
  // Element Call's origin, where its frame comes from: its worker checks the same release there.
  // A server not set up for it yet gives no release there: the app is still served as signed, and
  // Element Call cannot start from an address that gives nothing, so that is told, not failed.
  let call = /^https?:\/\//.test(from) && release.origins ? release.origins.call : from;
  if (call !== from) {
    if (!(await read(call, 'release.json').catch(() => null))) {
      console.error(`WARNING: ${call} gives no release, so Matrix calls in the web app cannot start yet: serve it as deploy/web/install.sh does (pwa/README.md, Matrix calls). Element Call's files were not checked.`);
      call = null;
    } else {
      for (const name of ['release.json', 'release.sig', 'sw.js']) {
        const there = await read(call, name).catch(() => null);
        if (!there || !there.equals(await read(from, name))) wrong.push(`${call}/${name} (not the same as ${from}'s)`);
      }
      if (pqSignature && (await read(call, `element-call/${PQ_SIGNATURE}`).catch(() => null))?.toString().trim() !== pqSignature) wrong.push(`${call}/element-call/${PQ_SIGNATURE} (not the same as ${from}/${PQ_SIGNATURE})`);
    }
  }
  for (const [name, hash] of Object.entries(release.files)) {
    if (call === null && name.startsWith('/element-call/')) continue;
    const bytes = await read(name.startsWith('/element-call/') ? call : from, name.slice(1));
    if (createHash('sha256').update(bytes).digest('hex') !== hash) wrong.push(name);
    if (name === '/sw.js' && !bytes.toString().includes(`'${raw.toString('base64')}'`)) wrong.push('/sw.js (another key)');
  }
  if (wrong.length) fail(`Signed release ${release.version}, but these files differ from it:\n  ${wrong.join('\n  ')}`);
  // The Android app's statement, where there is one.
  const android = await readStatement(from, 'android-update.json');
  if (android) {
    const { statement, signature: signed, pq } = JSON.parse(android);
    if (!/^erevos android update v1\nbuild [1-9]\d*\nsha256 [0-9a-f]{64}\n$/.test(statement ?? '')) fail('android-update.json does not say what it should.');
    const by = signerOf(keys, Buffer.from(statement), Buffer.from(signed ?? '', 'base64'), pq);
    if (!by) fail(`android-update.json is NOT SIGNED ${named(keys)}.`);
    signers.push(by);
    console.log(`OK: the Android app, ${statement.trim().split('\n').slice(1).join(', ')}.`);
  }
  for (const channel of CHANNELS) {
    const text = await readStatement(from, `android-update-${channel}.json`);
    if (!text) continue;
    const { statement, signature: signed, pq } = JSON.parse(text);
    const [, of, name] = CHANNEL_STATEMENT.exec(statement ?? '') ?? [];
    if (of !== channel) fail(`android-update-${channel}.json does not say what it should.`);
    const old = pq === undefined && BEFORE_PQ.test(name) && keys.some((key) => key.pq);
    const by = signerOf(old ? keys.map((key) => ({ ...key, pq: null })) : keys, Buffer.from(statement), Buffer.from(signed ?? '', 'base64'), pq);
    if (!by) fail(`android-update-${channel}.json is NOT SIGNED ${named(keys)}.`);
    signers.push(by);
    console.log(`OK: the Android release of ${channel}, ${statement.trim().split('\n').slice(2).join(', ')}${old ? ' (from before the post-quantum key: its first signature alone)' : ''}.`);
  }
  tellSpare(signers);
  console.log(`OK: release ${release.version}${release.label ? ` (${release.label})` : ''} from ${release.created} (commit ${release.commit ?? 'unknown'}), ${Object.keys(release.files).length} files, signed with ${fingerprint(raw)}.`);
  console.log(`SHA-256 of release.json: ${createHash('sha256').update(body).digest('hex')}`);
}

// Run as a command; imported (by the checks), only what it exports.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, ...rest] = process.argv.slice(2);
  if (command === 'keygen') await keygen(...rest);
  else if (command === 'keygen-pq') await keygenPq(...rest);
  else if (command === 'sign') await signRelease(...rest);
  else if (command === 'channel') await signChannel(...rest);
  else if (command === 'verify') await verifyRelease(...rest);
  else if (command === 'verify-sums') await verifySums(...rest);
  else if (command === 'sums') await signSums(...rest);
  else fail('usage: node pwa/release.mjs keygen|keygen-pq|sign|channel|sums|verify|verify-sums …');
}
