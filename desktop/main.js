// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/**
 * Erevos on a computer (Linux, macOS and Windows): the app's web build in Electron, as LPHL FASOULI
 * does it.
 *
 * The app is served from its own origin, app://erevos, which also answers the shell paths the app
 * uses (app/lib/shell.ts), only with the token the page was given in its address (#erevos-token=…):
 *   /__secret?key=…            the keystore: small values sealed with the system's keyring (on a
 *                              Mac the Keychain, on Windows the user's own key), in secrets.json
 * Reading what is not there answers 204, no content.
 *   /__file?name=…             the app's own files, already sealed by the app, in the folder files/
 *   /__files?prefix=…          their names; with &stamps=1 each one's size and when it was last
 *                              written, as one text, by its name, for automatic backups to tell
 *                              which files are as they were (app/lib/files.ts fileStamps)
 *   /__folder                  asks for a folder for backups and remembers it (folders.json)
 *   /__backup?folder=&name=&keep=  a backup's files there, its own and its parts' (backups.js):
 *                              GET lists or reads them, PUT writes one, deleting older backups
 *                              but the newest `keep` with their parts, DELETE deletes one
 *   /__pick?most=…             asks for a file to open (a backup, a chat export) and gives its bytes;
 *                              with &pieces=1 (a file for the Collection, up to some GB) only its
 *                              name, size and an id made here, to read it by
 *   /__picked?id=&at=&length=  GET reads that many bytes of such a file from `at` (16 MB at most),
 *                              DELETE forgets it; only a file the owner picked, until the page
 *                              forgets it or the panic button
 *   /__save?name=…             asks where to save a photo or file from a chat and writes it there;
 *                              with &pieces=1 (a file of the Collection, up to some GB) only asks,
 *                              and gives an id to write it by, a piece at a time
 *   /__saving?id=&at=          PUT adds a piece (16 MB at most) at `at`, which must be where the
 *                              file has got to; POST ?done=1 puts the file in its place, under the
 *                              name chosen, and gives its path; DELETE drops it. Until done it is a
 *                              hidden .erevos-part beside that name, deleted if Erevos quits first.
 * A write that finds the disk full answers 507, which the page says as such (app/lib/shell.ts).
 *   /__lan                     Erevos on the same Wi-Fi (lan.js): PUT ?on=1 or 0 starts or stops
 *                              it, POST ?link=… sends the body on a link, GET ?after=… gives what
 *                              happened since, waiting a while for something
 *   /__chunks                  chunks of large files between the account's devices on the same
 *                              Wi-Fi (chunks.js): PUT ?on=1 or 0 gives or stops giving, answering
 *                              the port and addresses; POST ?op=allow|forget|take with JSON
 *   /__latest                  the latest release's version.json (app/lib/updates.ts), asked for
 *                              here: GitHub's downloads do not answer a page's own requests
 *   /__webdav?method=&url=     one request to the WebDAV server automatic backups go to, or are
 *                              restored from (app/lib/backup-cloud.ts), asked for here: such
 *                              servers do not answer a page's own requests (CORS); so do the
 *                              Collection's radio search and playlists, and its TV lists and logos.
 *                              Only https, only PROPFIND, PUT, GET, DELETE and MKCOL (the
 *                              Collection's folder there, app/lib/collection-webdav.ts), only the
 *                              headers Authorization, Depth and Content-Type, with the User-Agent
 *                              "Erevos", no cookies, no redirects; answers 200 with
 *                              the server's status in X-Erevos-Status and its body, 413 when that
 *                              body is larger than 100 MB (read as it comes and stopped there),
 *                              502 when it cannot be reached, 504 when it says nothing for minutes
 *                              (server-wait.js). Nothing of it is logged.
 *   /__window                  the window (app/lib/desktop.ts): GET says whether Erevos keeps
 *                              running when it is closed, PUT ?keep=1 or 0 sets it, PUT ?show=1
 *                              brings it back (a call, a tapped notice), POST gives the words of
 *                              the tray's menu in the app's language
 *   /__play                    the Collection's music and videos from their encrypted chunks
 *                              (play.js): POST holds a file and gives a token, DELETE forgets one
 *                              or all; GET /__play/<token> answers its bytes by range, without the
 *                              page's token, which a media element cannot send
 *   /__stream                  the Collection's TV channels and radio stations that come as HLS,
 *                              fetched here for the page's hls.js (stream.js): POST holds a stream
 *                              by its https link and gives a token, DELETE forgets one or all;
 *                              GET /__stream/<token>/<n> answers the stream's link or one its
 *                              playlists name, with the playlist's links made such addresses too,
 *                              without the page's token, which hls.js does not send
 *   /__vpn                     the VPN of the app (app/lib/vpn.ts): GET says whether it is on, PUT
 *                              sends everything through the person's SOCKS5 or HTTPS proxy, or
 *                              turns it off; a proxy that does not answer is never gone around
 *   /__portable                the portable app's «Update the stick» (portable-update.js): POST with
 *                              {version} checks the release key's signature of its SHA256SUMS and
 *                              downloads and unpacks it into the Erevos folder (answering why not:
 *                              'not yet', 'refused', 'none', 'not newer', 'folder', 'unreachable');
 *                              GET says how far; POST ?apply=1 puts it in place and starts Erevos
 *                              again; DELETE drops it
 *   /__wipe?backups=&folder=   the panic button (app/lib/panic.ts): POST deletes everything the
 *                              app keeps (secrets.json, files/, the page's own storage, the rest
 *                              of its data folder), with backups=1 the backups Erevos named in
 *                              `folder` too, with their parts, when it was chosen for them; then
 *                              Erevos starts again as if just installed. The Keychain or keyring
 *                              item stays: its key alone opens nothing, as what it sealed is gone.
 * The app's data is in the folder Electron gives it (~/.config/Erevos, on a Mac
 * ~/Library/Application Support/Erevos, on Windows %APPDATA%\Erevos), or, for the portable Windows
 * app, in the folder data beside Erevos.exe and Erevos.AppImage (PORTABLE). Its keystore is then sealed
 * with a passphrase (vault.js), asked first in a window of its own, on an origin of its own,
 * app://unlock (unlock.html), which serves only its page and, with its own token, /__state,
 * /__create and /__unlock: no window of the app opens before. The page is also told, in its
 * address, which package it runs from (#erevos-system=…), so Check for updates names the file to take.
 *
 * Matrix calls show Element Call (web/element-call/, made by pwa/element-call.mjs) in a frame from
 * an origin of its own, app://element-call, so it can read nothing of the app's (app/lib/
 * element-call-window.web.ts): that origin serves only Element Call's files, and app://erevos never
 * serves them. It alone gets the camera, and reaches no tracker and not the homeserver itself, as
 * on Android (app/modules/erevos-webcall).
 *
 * Closing the window leaves Erevos running, unless turned off (window.json): in the system tray, on
 * a Mac in the Dock. The page goes on at full pace there, out of sight: it waits at the relay, a call
 * rings and brings the window back, and a notice says how many messages came. The tray's menu opens
 * the window again or quits; so does starting Erevos again, where the desktop shows no tray.
 *
 * The Collection (app/lock/collection-data.ts) keeps its files as the chats' are, in files/, and
 * opens them in the page's memory only: a photo or text as it is, a video or music in an HTML
 * player and a PDF in Chromium's own PDF viewer (webPreferences.plugins), each from a blob: address
 * of bytes decrypted there, which the page lets go of when the file closes, the space locks or the
 * panic button is pressed. So the page may show a blob: address of its own in a frame (CSP frame-src
 * and object-src, will-frame-navigate), and nothing is downloaded from one (will-download): the PDF
 * viewer's own Save would write a plain copy without the app's warning.
 *
 * With --smoke the app opens, waits for its first screen, says so and quits: the check the GitHub
 * runners make of each build (.github/workflows/desktop.yml), where nobody can look.
 */
const { app, BrowserWindow, Menu, Notification, Tray, desktopCapturer, dialog, nativeImage, net, powerMonitor, protocol, safeStorage, session, shell, systemPreferences, webContents } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { backupRequest, isBackupFile } = require('./backups');
const { ChunkServer, ChunkTaker, addresses: chunkAddresses } = require('./chunks');
const { Lan } = require('./lan');
const { Plays } = require('./play');
const { AGENT, Streams } = require('./stream');
const { PortableUpdate } = require('./portable-update');
const { hasPlain, sealPlain } = require('./secrets');
const vault = require('./vault');
const { unlockWords } = require('./unlock-words');
const { permissions } = require('./permissions');
const { Screens, systemAsks } = require('./screen');
const { silence, waitFor } = require('./server-wait');

const ORIGIN = 'app://erevos';
const CALL_ORIGIN = 'app://element-call';
const WEB = path.join(__dirname, 'web');
const CALL_WEB = path.join(WEB, 'element-call');
const MAC = process.platform === 'darwin';
const WINDOWS = process.platform === 'win32';
// Started with a debugger's door open, Erevos would hand whatever asks there its pages and all
// they hold: it does not start so (12-21 AI-assisted security review). The build also turns off
// running as plain Node, NODE_OPTIONS and --inspect (package.json, electronFuses).
if (app.isPackaged && process.argv.some((arg) => /^--(remote-debugging-(port|pipe)|inspect(-brk|-port)?)(=|$)/.test(arg))) app.exit(1);
const SMOKE = process.argv.includes('--smoke');
// On a Linux system with no keyring, the secrets are kept as they are only when Erevos was started
// with this: see secretStore.
const PLAIN_SECRETS = process.argv.includes('--plain-secrets');

/** Whether `where` is a file (not a folder, nor a link). */
function isFile(where) {
  try {
    return fs.lstatSync(where).isFile();
  } catch {
    return false;
  }
}

/** Whether `where` is a folder (not a file, nor a link to one elsewhere). */
function isFolder(where) {
  try {
    return fs.lstatSync(where).isDirectory();
  } catch {
    return false;
  }
}

// Its data folder, its Keychain item ("Erevos Safe Storage") and its menu are named after it; the
// name may never change, or it would start from an empty folder.
app.setName('Erevos');
// The portable app (erevos-portable-x64.zip): one folder Erevos for a USB stick, with Erevos.exe
// for Windows and Erevos.AppImage for Linux beside one folder data, and the file PORTABLE.txt.
// Either opens the same Erevos, in data and nowhere else, so it goes from computer to computer and
// leaves nothing on any of them; its keystore is sealed with a passphrase (vault.js), not with the
// system's keyring, which opens on one computer only. On Windows it is portable while PORTABLE.txt
// or the folder data is beside Erevos.exe (a copy may drop the empty folder, never the file); on
// Linux only while PORTABLE.txt is beside the AppImage, whose own folder (Downloads) may well hold a
// folder named data of something else. Without, it is as the installed app.
const PORTABLE_HOME = WINDOWS ? path.dirname(process.execPath) : !MAC && process.env.APPIMAGE ? path.dirname(process.env.APPIMAGE) : null;
const PORTABLE_DATA = PORTABLE_HOME ? path.join(PORTABLE_HOME, 'data') : null;
const PORTABLE = !!PORTABLE_HOME && (isFile(path.join(PORTABLE_HOME, 'PORTABLE.txt')) || (WINDOWS && isFolder(PORTABLE_DATA)));
if (PORTABLE) {
  fs.mkdirSync(PORTABLE_DATA, { recursive: true });
  // Set before anything reads them: Chromium's storage and caches (sessionData), its crash reports,
  // the logs and the temporary files all go into data too.
  const temp = path.join(PORTABLE_DATA, 'temp');
  fs.mkdirSync(temp, { recursive: true });
  process.env.TEMP = temp;
  process.env.TMP = temp;
  process.env.TMPDIR = temp;
  if (!WINDOWS) {
    // What the graphics driver, the fonts and Chromium's certificate store keep on Linux (~/.cache:
    // mesa's shaders, fontconfig; ~/.local/share/pki). Chromium reads these as it starts, before this
    // file runs, so Erevos starts itself again once with them set, and waits for that start. Itself,
    // the program inside the AppImage, not the AppImage: this one keeps the AppImage mounted (or
    // unpacked, with --appimage-extract-and-run, where there is no FUSE 2) for it, and the AppImage's
    // runtime never runs twice, nor on the stick (TMPDIR is in data by now).
    const env = {
      XDG_CACHE_HOME: path.join(PORTABLE_DATA, 'cache'),
      XDG_DATA_HOME: path.join(PORTABLE_DATA, 'share'),
      MESA_SHADER_CACHE_DIR: path.join(PORTABLE_DATA, 'cache', 'mesa'),
    };
    if (process.env.EREVOS_PORTABLE_ENV !== PORTABLE_DATA) {
      const again = require('node:child_process').spawnSync(process.execPath, process.argv.slice(1), {
        env: { ...process.env, ...env, EREVOS_PORTABLE_ENV: PORTABLE_DATA },
        stdio: 'inherit',
      });
      process.exit(again.status ?? 1);
    }
    Object.assign(process.env, env);
  }
  app.setPath('appData', PORTABLE_DATA);
  app.setPath('userData', PORTABLE_DATA);
  app.setPath('sessionData', PORTABLE_DATA);
  app.setPath('temp', temp);
  app.setPath('crashDumps', path.join(PORTABLE_DATA, 'crashes'));
  app.setAppLogsPath(path.join(PORTABLE_DATA, 'logs'));
} else {
  app.setPath('userData', path.join(app.getPath('appData'), 'Erevos'));
}
// Started again by the panic button (wipe, below): what the Erevos before this one still held open
// as it deleted its folder, as Windows lets no open file go, is deleted now, before anything here
// opens a file of its own (12-21 AI-assisted security review).
const WIPED = '--erevos-wiped';
if (process.argv.includes(WIPED)) {
  const root = app.getPath('userData');
  let names = [];
  try {
    names = fs.readdirSync(root);
  } catch {
    // Gone whole: nothing is left.
  }
  for (const name of names) {
    try {
      fs.rmSync(path.join(root, name), { recursive: true, force: true });
    } catch {
      // Still held, by another program: nothing more to do from here.
    }
  }
}
// On Windows the task bar keeps the window with the installer's shortcut by this id, the build's
// appId (package.json); without it a pinned Erevos and the running one show as two.
if (WINDOWS) app.setAppUserModelId('app.erevos');
// A call rings with no click in the page first (app/modules/erevos-call/page-ring.web.ts), also
// with the window closed into the tray.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

/**
 * Which package this is, as app/lib/updates.ts packageFile names its file: the portable zip
 * (PORTABLE), the Windows installer, the Mac's, the AppImage (which says so in its environment) or
 * the Arch package.
 */
function system() {
  if (PORTABLE) return 'portable';
  if (WINDOWS) return 'windows';
  if (MAC) return 'macos';
  return process.env.APPIMAGE ? 'linux-appimage' : 'linux';
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
};

/**
 * The page loads nothing from outside its origin. It talks to the relays the owner types in, over
 * WebSocket (ws: and wss:, any host), and to the Matrix, XMPP and Nostr servers the owner adds, over
 * HTTPS and WebSocket, and to nothing else: 'wasm-unsafe-eval' starts the Erevos
 * core (WebAssembly), 'unsafe-inline' is for the styles the interface sets from script, blob: for
 * voice messages and the Collection's videos and music, which play from memory, and media-src
 * https: for the Collection's internet radio, a station's own https link. Its frames are
 * Element Call's and a PDF of the Collection, shown by Chromium's PDF viewer from a blob: address
 * the page made of bytes it decrypted (frame-src blob:). A blob: document takes this same policy,
 * and the PDF viewer is a plugin there, so object-src allows blob: too, and nothing else: only the
 * page's own script, from 'self', can make a blob: address of its origin.
 */
const CSP =
  "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: https:; font-src 'self' data:; connect-src 'self' blob: https: ws: wss:; object-src blob:; base-uri 'self'; frame-ancestors 'self'; frame-src blob: app://element-call";
/** Element Call's pages: as pwa/element-call.mjs says (CALL_CSP), shown only in the app's frame. */
const CALL_CSP =
  "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; font-src 'self' data:; connect-src 'self' blob: data: https: wss:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors app://erevos";
// As on Android: what Element Call's frame may not reach.
// Chromium's PDF viewer, an extension built into Electron, always with this id.
const PDF_VIEWER = 'mhjfbmdgcfjbbpaeojofohoefgiehjai';
const REFUSED_TO_CALL = ['posthog.com', 'sentry.io', 'google.com', 'googleapis.com', 'gstatic.com', 'recaptcha.net', 'jsdelivr.net'];

/** Only the app's own page knows this; the shell paths (/__…) are refused without it. */
const TOKEN = crypto.randomBytes(16).toString('hex');

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

let window = null;
// Set as Erevos quits (the tray's menu, a Mac's Quit, the system shutting down): the window then
// closes for good.
let quitting = false;

/** The file of `root` at `pathname`, or null. */
function fileIn(root, pathname) {
  let decoded = '/';
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    // Not a path of the build.
  }
  const target = path.normalize(path.join(root, decoded));
  return target.startsWith(root + path.sep) && fs.existsSync(target) && fs.statSync(target).isFile() ? target : null;
}

function sendFile(file, csp) {
  const type = TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
  const headers = { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' };
  if (type.startsWith('text/html')) headers['Content-Security-Policy'] = csp;
  return new Response(fs.readFileSync(file), { headers });
}

/** A file of the web build; any other path is a screen of the app (index.html). Never Element Call's. */
function serveFile(pathname) {
  const file = fileIn(WEB, pathname);
  if (file && file.startsWith(CALL_WEB + path.sep)) return new Response('', { status: 404 });
  return sendFile(file ?? path.join(WEB, 'index.html'), CSP);
}

/** A file of Element Call, on its own origin. */
function serveCall(pathname) {
  const file = fileIn(CALL_WEB, pathname);
  return file ? sendFile(file, CALL_CSP) : new Response('', { status: 404 });
}

const dataPath = (...parts) => path.join(app.getPath('userData'), ...parts);

/** Written whole into a new file that then takes the old one's place: a crash cannot leave it half-written. */
function writeWhole(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  // On the disk before it takes the old one's place: without this a power cut could leave the
  // name with nothing in it, on NTFS and exFAT most of all (the portable stick's).
  const fd = fs.openSync(`${file}.new`, 'w', 0o600);
  try {
    fs.writeFileSync(fd, data);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(`${file}.new`, file);
}

/** A JSON file's contents: `empty` when there is none yet, null when it is there but cannot be read. */
function readJson(file, empty) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    return e && e.code === 'ENOENT' ? empty : null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Changes to one file wait for one another, so two never write it at once. */
const queues = new Map();
function inTurn(name, run) {
  const next = (queues.get(name) ?? Promise.resolve()).then(run);
  const settled = next.catch(() => undefined);
  queues.set(name, settled);
  // Forgotten once nothing waits on it any more, so the names (each chunk's) do not pile up.
  void settled.then(() => {
    if (queues.get(name) === settled) queues.delete(name);
  });
  return next;
}

/**
 * Whether the keyring protects the secrets. A Mac always has the Keychain: when it does not give
 * the key (the owner chose Deny), nothing is read or written. A Linux system with no keyring, or
 * one Electron does not find (it then picks "basic_text", whose key is no secret), reads and
 * writes nothing either, so no password slot lies there unsealed by surprise; started with
 * --plain-secrets it keeps them as they are, readable by this user, which the app's guide says.
 */
function secretStore() {
  // The portable app never asks Windows' key of the account: it would open on this computer only.
  if (PORTABLE) return vaultKey ? 'passphrase' : 'locked';
  const linuxPlain = process.platform === 'linux' && safeStorage.getSelectedStorageBackend?.() === 'basic_text';
  if (safeStorage.isEncryptionAvailable() && !linuxPlain) return 'encrypted';
  if (MAC) return 'refused';
  return PLAIN_SECRETS ? 'plain' : 'no-keyring';
}

function secret(request, key) {
  if (!key) return new Response('no key', { status: 400 });
  const store = secretStore();
  const headers = { 'X-Erevos-Secret-Store': store };
  if (store === 'refused') return new Response('The Keychain refused. Open Erevos again and allow it.', { status: 503, headers });
  // The app says this in its own words (lib/shell.ts).
  if (store === 'no-keyring') return new Response('No keyring to seal the secrets with.', { status: 503, headers });
  // Never so in a window: the page opens only once the passphrase is given (showWindow).
  if (store === 'locked') return new Response('Erevos is locked.', { status: 503, headers });
  const file = dataPath('secrets.json');
  if (request.method === 'GET') {
    const all = readJson(file, {});
    if (!all || typeof all !== 'object') return new Response('secrets.json cannot be read', { status: 500, headers });
    const stored = all[key];
    if (!stored || typeof stored.value !== 'string') return new Response(null, { status: 204, headers });
    if (store === 'passphrase') {
      // Only what the passphrase sealed: what Windows' key sealed was sealed again as the vault opened (sealAgain).
      if (stored.sealed !== 'passphrase') return new Response('This value was sealed on another computer.', { status: 500, headers });
      return new Response(vault.open(vaultKey, `secret:${key}`, stored.value), { headers });
    }
    const bytes = Buffer.from(stored.value, 'base64');
    return new Response(stored.encrypted ? safeStorage.decryptString(bytes) : bytes.toString('utf8'), { headers });
  }
  return inTurn(file, async () => {
    const all = readJson(file, {});
    if (!all || typeof all !== 'object') return new Response('secrets.json cannot be read', { status: 500, headers });
    if (request.method === 'PUT') {
      const value = await request.text();
      if (store === 'passphrase') {
        all[key] = { sealed: 'passphrase', value: vault.seal(vaultKey, `secret:${key}`, value) };
      } else {
        const encrypted = store === 'encrypted';
        all[key] = { encrypted, value: (encrypted ? safeStorage.encryptString(value) : Buffer.from(value, 'utf8')).toString('base64') };
      }
    } else if (request.method === 'DELETE') {
      delete all[key];
    } else {
      return new Response('', { status: 405, headers });
    }
    writeWhole(file, JSON.stringify(all));
    return new Response(null, { status: 204, headers });
  });
}

/**
 * What a start with --plain-secrets kept as it is, sealed with the keyring once there is one
 * (secrets.js), before the window opens. All of it or none, in one write: when the keyring fails
 * midway the file stays as it was, still readable to Erevos, and the next start tries again.
 */
function sealKeptPlain() {
  const file = dataPath('secrets.json');
  return inTurn(file, async () => {
    try {
      const all = readJson(file, {});
      // Asked in this order: a Mac's Keychain is not bothered when there is nothing to seal.
      if (!hasPlain(all) || secretStore() !== 'encrypted') return;
      const sealed = sealPlain(all, (value) => safeStorage.encryptString(value), (bytes) => safeStorage.decryptString(bytes));
      if (sealed) writeWhole(file, JSON.stringify(sealed));
    } catch (e) {
      console.error(`Erevos: what was kept without a keyring could not be sealed with it now: ${e?.message ?? e}`);
    }
  });
}

// The portable app's lock (vault.js): the key made from the passphrase, in this process's memory
// only, once the owner has given it; until then no window of the app opens, only the lock's.
let vaultKey = null;
const vaultFile = () => dataPath('vault.json');
const UNLOCK_ORIGIN = 'app://unlock';
/** Only the lock's own page knows this; its paths (/__…) are refused without it. */
const UNLOCK_TOKEN = crypto.randomBytes(16).toString('hex');
const UNLOCK_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
// The lock's page and nothing else of this folder.
const UNLOCK_FILES = { '/': 'unlock.html', '/unlock.html': 'unlock.html', '/unlock.js': 'unlock.js', '/unlock.css': 'unlock.css', '/icon.png': 'icon.png' };
let unlockWindow = null;
// Wrong passphrases in a row, and until when the next try waits (vault.pause).
let wrongTries = 0;
let triesFrom = 0;
// A passphrase being tried or a vault being made (unlockWith).
let unlocking = false;

// The portable app's data folder goes from computer to computer, and from Windows to Linux: what
// one Erevos wrote there, its own and Chromium's, an older one may not read, or may spoil. So the
// folder keeps the version that last opened it, and an older Erevos opens nothing of it.
const versionFile = () => dataPath('erevos-version.json');
const VERSION_FORM = /^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta|rc)\.(\d+))?$/;
const STAGES = { alpha: 0, beta: 1, rc: 2 };

/** Negative when version `a` comes before `b`, positive when after, 0 when the same or not comparable. */
function compareVersions(a, b) {
  const one = VERSION_FORM.exec(String(a));
  const two = VERSION_FORM.exec(String(b));
  if (!one || !two) return 0;
  for (let i = 1; i <= 3; i++) if (Number(one[i]) !== Number(two[i])) return Number(one[i]) - Number(two[i]);
  // A release comes after its own release candidates, betas and alphas.
  const stage = (m) => (m[4] ? STAGES[m[4]] : 3);
  if (stage(one) !== stage(two)) return stage(one) - stage(two);
  return Number(one[5] ?? 0) - Number(two[5] ?? 0);
}

/** The version that last opened the data folder, when it is newer than this one; else null. */
function newerData() {
  const kept = readJson(versionFile(), null);
  const version = typeof kept?.version === 'string' ? kept.version : null;
  return version && compareVersions(version, app.getVersion()) > 0 ? version : null;
}

/** This version opened the data folder (never one newer than it: newerData came first). */
function noteVersion() {
  if (newerData()) return;
  try {
    writeWhole(versionFile(), JSON.stringify({ version: app.getVersion() }));
  } catch {
    // Read only: the next start asks again.
  }
}

/** vault.json: 'new' when there is none yet, 'broken' when it cannot be read, else its head. */
function vaultHead() {
  const head = readJson(vaultFile(), 'new');
  if (head === 'new') return 'new';
  return vault.readable(head) ? head : 'broken';
}

/**
 * Only as a new vault is made: every value of the keystore sealed with the passphrase's key. What
 * was sealed otherwise is sealed again: a value kept as it is, and one sealed with Windows' key of
 * the account, as when the owner moved the installed app's folder (%APPDATA%\Erevos) into data, on
 * the computer it came from. One that Windows' key cannot open here stays as it is, and is refused
 * when asked for. What an earlier passphrase sealed goes: with its vault.json gone nothing opens it.
 * Never at a later start: whoever held the stick for a minute could put a value of their own in
 * secrets.json, as it is, and have the next start seal it as the owner's.
 */
function sealAgain(key) {
  const file = dataPath('secrets.json');
  return inTurn(file, async () => {
    const all = readJson(file, {});
    if (!all || typeof all !== 'object') return;
    let changed = false;
    for (const [name, stored] of Object.entries(all)) {
      if (!stored || typeof stored.value !== 'string') continue;
      if (stored.sealed === 'passphrase') {
        delete all[name];
        changed = true;
        continue;
      }
      let value = null;
      try {
        const bytes = Buffer.from(stored.value, 'base64');
        value = stored.encrypted ? (safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(bytes) : null) : bytes.toString('utf8');
      } catch {
        // Sealed on another computer, or by another Windows user.
      }
      if (value === null) continue;
      all[name] = { sealed: 'passphrase', value: vault.seal(key, `secret:${name}`, value) };
      changed = true;
    }
    if (changed) writeWhole(file, JSON.stringify(all));
  });
}

/** The app's language, as the page last gave it (window.json), else the computer's, for the lock's words. */
function unlockLang() {
  return windowChoice().lang ?? app.getLocale();
}

/** The vault is open: the lock's window goes and the app's opens. */
async function opened(key, fresh) {
  vaultKey = key;
  wrongTries = 0;
  noteVersion();
  if (fresh) await sealAgain(key);
  createWindow();
  followTray();
  const lock = unlockWindow;
  unlockWindow = null;
  lock?.destroy();
  tellLeftBehind();
}

/** An update of the stick that Windows could not put in place: its leftovers go, and Erevos says so. */
function tellLeftBehind() {
  let left = false;
  try {
    left = portableUpdateNow().leftBehind();
  } catch {
    // Tried again at the next start.
  }
  if (!left) return;
  const words = unlockWords(unlockLang());
  void dialog.showMessageBox(window, { type: 'warning', message: words.updateLeft.replace('{version}', app.getVersion()) }).catch(() => undefined);
}

async function unlockRequest(request, url) {
  if (url.pathname.startsWith('/__')) {
    if (request.headers.get('x-erevos-token') !== UNLOCK_TOKEN) return new Response('', { status: 403 });
    const head = vaultHead();
    const newer = newerData();
    if (url.pathname === '/__state' && request.method === 'GET') {
      const mode = vaultKey ? 'open' : newer ? 'newer' : typeof head === 'string' ? head : 'unlock';
      return Response.json({ mode, least: vault.PASSPHRASE_LEAST, wait: Math.max(0, triesFrom - Date.now()), folder: PORTABLE_DATA, version: newer ?? app.getVersion(), words: unlockWords(unlockLang()) });
    }
    if (request.method !== 'POST' || vaultKey) return new Response('', { status: 405 });
    if (newer) return new Response('', { status: 409 });
    // One passphrase at a time: two at once would open two windows, or make two vaults.
    if (unlocking) return new Response('', { status: 409 });
    unlocking = true;
    try {
      return await unlockWith(request, url, head);
    } finally {
      unlocking = false;
    }
  }
  const name = UNLOCK_FILES[url.pathname];
  return name ? sendFile(path.join(__dirname, name), UNLOCK_CSP) : new Response('', { status: 404 });
}

/** /__create or /__unlock, one at a time (unlockRequest). */
async function unlockWith(request, url, head) {
  let passphrase = '';
  try {
    passphrase = String((await request.json()).passphrase ?? '');
  } catch {
    return new Response('', { status: 400 });
  }
  if (url.pathname === '/__create') {
    if (head !== 'new') return new Response('', { status: 409 });
    const why = vault.refusal(passphrase);
    if (why) return Response.json({ why }, { status: 400 });
    const { head: made, key } = await vault.create(passphrase);
    writeWhole(vaultFile(), JSON.stringify(made));
    await opened(key, true);
    return new Response(null, { status: 204 });
  }
  if (url.pathname === '/__unlock') {
    if (typeof head === 'string') return new Response('', { status: 409 });
    const wait = triesFrom - Date.now();
    if (wait > 0) return Response.json({ wait }, { status: 429 });
    const key = await vault.unlock(head, passphrase);
    if (!key) {
      wrongTries += 1;
      triesFrom = Date.now() + vault.pause(wrongTries);
      return Response.json({ wait: vault.pause(wrongTries) }, { status: 403 });
    }
    await opened(key, false);
    return new Response(null, { status: 204 });
  }
  return new Response('', { status: 404 });
}

/** The lock's window: the passphrase, or a new one the first time. */
function showUnlock() {
  if (unlockWindow) {
    if (unlockWindow.isMinimized()) unlockWindow.restore();
    unlockWindow.show();
    unlockWindow.focus();
    return;
  }
  unlockWindow = new BrowserWindow({
    width: 480,
    height: 720,
    minWidth: 360,
    minHeight: 480,
    title: 'Erevos',
    autoHideMenuBar: true,
    backgroundColor: '#0D0B09',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  unlockWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  unlockWindow.webContents.on('will-navigate', (event) => event.preventDefault());
  unlockWindow.webContents.on('will-frame-navigate', (event) => {
    if (!event.isMainFrame) event.preventDefault();
  });
  unlockWindow.loadURL(`${UNLOCK_ORIGIN}/#erevos-token=${UNLOCK_TOKEN}`);
  unlockWindow.on('closed', () => {
    unlockWindow = null;
  });
}

/** The app's file names: its own, as the app makes them, never a path. */
const fileName = (name) => typeof name === 'string' && /^erevos-[a-z0-9-]+$/.test(name);

function file(request, name) {
  if (!fileName(name)) return new Response('bad name', { status: 400 });
  const target = dataPath('files', name);
  if (request.method === 'GET') {
    try {
      return new Response(fs.readFileSync(target), { headers: { 'Content-Type': 'application/octet-stream' } });
    } catch (e) {
      // "Not written yet" only when there is no such file. One that is there and cannot be read
      // now (held by an antivirus or a sync program for a moment, as on Windows; a disk's fault)
      // is said so: read as never written, the app began that part empty and its next save wrote
      // the empty one over the good file (12-21 AI-assisted security review).
      if (e && e.code === 'ENOENT') return new Response(null, { status: 204 });
      return new Response('cannot read', { status: 500 });
    }
  }
  return inTurn(target, async () => {
    if (request.method === 'PUT') writeWhole(target, Buffer.from(await request.arrayBuffer()));
    else if (request.method === 'DELETE') fs.rmSync(target, { force: true });
    else return new Response('', { status: 405 });
    return new Response(null, { status: 204 });
  });
}

function files(prefix, stamps) {
  let names = [];
  try {
    names = fs.readdirSync(dataPath('files'));
  } catch {
    // None yet.
  }
  names = names.filter((name) => fileName(name) && name.startsWith(prefix ?? ''));
  if (!stamps) return Response.json(names);
  const told = {};
  for (const name of names) {
    try {
      const stat = fs.statSync(dataPath('files', name));
      told[name] = `${stat.size}:${Math.floor(stat.mtimeMs)}`;
    } catch {
      // Gone since it was listed.
    }
  }
  return Response.json(told);
}

// The folders the owner chose for backups: the only ones the page may write in.
const foldersFile = () => dataPath('folders.json');
const chosenFolders = () => {
  const list = readJson(foldersFile(), []);
  return Array.isArray(list) ? list : [];
};

async function folder() {
  const result = await dialog.showOpenDialog(window, {
    title: 'Folder for Erevos backups',
    defaultPath: app.getPath('documents'),
    properties: ['openDirectory', 'createDirectory'],
  });
  const chosen = result.canceled ? null : result.filePaths[0];
  if (!chosen) return new Response('', { status: 404 });
  await inTurn(foldersFile(), async () => {
    const list = chosenFolders();
    if (!list.includes(chosen)) writeWhole(foldersFile(), JSON.stringify([...list, chosen]));
  });
  return Response.json({ path: chosen });
}

// A backup's files in a chosen folder, its own and its parts' (backups.js).
const backup = (request, url) => backupRequest(request, url, chosenFolders);

// Files picked to be read a piece at a time (/__picked), by the id given for each: only files the
// owner chose in the dialog, until the page forgets them. Only their paths, in memory.
const picked = new Map();
const PIECE_MOST = 16 * 1024 * 1024;

async function pick(url) {
  const most = Number(url.searchParams.get('most') ?? 0);
  const result = await dialog.showOpenDialog(window, { defaultPath: app.getPath('documents'), properties: ['openFile'] });
  const chosen = result.canceled ? null : result.filePaths[0];
  if (!chosen) return new Response('', { status: 404 });
  const size = fs.statSync(chosen).size;
  if (most > 0 && size > most) return new Response('', { status: 413 });
  if (url.searchParams.get('pieces') === '1') {
    const id = crypto.randomBytes(16).toString('hex');
    picked.set(id, chosen);
    return Response.json({ id, name: path.basename(chosen), size });
  }
  return new Response(fs.readFileSync(chosen), { headers: { 'X-Erevos-Name': encodeURIComponent(path.basename(chosen)) } });
}

/** A piece of a file picked with pieces=1, or forgetting it; see /__picked above. */
async function pickedPiece(request, url) {
  const id = url.searchParams.get('id') ?? '';
  const chosen = picked.get(id);
  if (!chosen) return new Response('', { status: 404 });
  if (request.method === 'DELETE') {
    picked.delete(id);
    return new Response(null, { status: 204 });
  }
  if (request.method !== 'GET') return new Response('', { status: 405 });
  const at = Number(url.searchParams.get('at'));
  const length = Number(url.searchParams.get('length'));
  if (!Number.isSafeInteger(at) || at < 0 || !Number.isSafeInteger(length) || length < 0 || length > PIECE_MOST) return new Response('', { status: 400 });
  const handle = await fs.promises.open(chosen, 'r');
  try {
    const piece = Buffer.alloc(length);
    const { bytesRead } = await handle.read(piece, 0, length, at);
    return new Response(piece.subarray(0, bytesRead), { headers: { 'Content-Type': 'application/octet-stream' } });
  } finally {
    await handle.close();
  }
}

async function save(request, url) {
  const name = path.basename(url.searchParams.get('name') || 'file');
  const result = await dialog.showSaveDialog(window, { defaultPath: path.join(app.getPath('downloads'), name) });
  if (result.canceled || !result.filePath) return new Response('', { status: 404 });
  if (url.searchParams.get('pieces') === '1') {
    const id = crypto.randomBytes(16).toString('hex');
    // Beside the name chosen, so it takes that name in one step at the end, on the same disk.
    const part = path.join(path.dirname(result.filePath), `.${path.basename(result.filePath)}.${id.slice(0, 8)}.erevos-part`);
    fs.writeFileSync(part, '', { flag: 'wx' });
    saving.set(id, { target: result.filePath, part, size: 0 });
    return Response.json({ id });
  }
  fs.writeFileSync(result.filePath, Buffer.from(await request.arrayBuffer()));
  return Response.json({ path: result.filePath });
}

// Files being saved a piece at a time (/__saving), by the id /__save gave: where each goes, its
// hidden part file there, and how much of it is written. Only in memory: on quit, or with the
// panic button, the unfinished parts are deleted (dropSaving).
const saving = new Map();

async function savingPiece(request, url) {
  const id = url.searchParams.get('id') ?? '';
  const entry = saving.get(id);
  if (!entry) return new Response('', { status: 404 });
  if (request.method === 'DELETE') {
    saving.delete(id);
    fs.rmSync(entry.part, { force: true });
    return new Response(null, { status: 204 });
  }
  if (request.method === 'POST' && url.searchParams.get('done') === '1') {
    saving.delete(id);
    fs.renameSync(entry.part, entry.target);
    return Response.json({ path: entry.target });
  }
  if (request.method !== 'PUT') return new Response('', { status: 405 });
  const at = Number(url.searchParams.get('at'));
  // Pieces come in order, each where the last one ended: anything else is a piece lost or sent twice.
  if (at !== entry.size) return new Response('', { status: 409 });
  const piece = Buffer.from(await request.arrayBuffer());
  if (piece.length > PIECE_MOST) return new Response('', { status: 413 });
  await fs.promises.appendFile(entry.part, piece);
  entry.size += piece.length;
  return new Response(null, { status: 204 });
}

/** Deletes the parts of files not saved to the end: Erevos quits, or the panic button. */
function dropSaving() {
  for (const entry of saving.values()) fs.rmSync(entry.part, { force: true });
  saving.clear();
}

// Erevos on the same Wi-Fi, while the page wants it: what happens waits here for the page to ask.
let lan = null;

// The chunks of large files to and from the account's devices on the same Wi-Fi (chunks.js).
let chunkServer = null;
const chunkTakers = new Map();

async function chunksRequest(request, url) {
  if (request.method === 'PUT') {
    if (url.searchParams.get('on') === '1') {
      chunkServer ??= new ChunkServer({ folder: dataPath('files') });
      const port = await chunkServer.start();
      return Response.json({ port, hosts: chunkAddresses() });
    }
    chunkServer?.stop();
    chunkServer = null;
    for (const taker of chunkTakers.values()) taker.close();
    chunkTakers.clear();
    return new Response(null, { status: 204 });
  }
  if (request.method !== 'POST') return new Response('', { status: 405 });
  let body;
  try {
    body = await request.json();
  } catch {
    return new Response('bad', { status: 400 });
  }
  const op = url.searchParams.get('op');
  if (op === 'allow' && chunkServer && Array.isArray(body.ids)) chunkServer.allow(String(body.key), body.ids.map(String));
  else if (op === 'forget') chunkServer?.forget(String(body.key));
  else if (op === 'take') {
    const { hosts, port, key, id, n, fileKey, size, kept } = body;
    if (!Array.isArray(hosts) || !Number.isInteger(port)) return new Response('bad', { status: 400 });
    const at = `${hosts.join(',')} ${port} ${key}`;
    try {
      let taker = chunkTakers.get(at);
      if (!taker) {
        taker = await ChunkTaker.open(hosts.map(String), port, String(key));
        chunkTakers.set(at, taker);
      }
      return Response.json({ kept: (await taker.take(dataPath('files'), String(id), n, String(fileKey), size, kept === undefined ? undefined : String(kept))) === 'kept' });
    } catch {
      chunkTakers.get(at)?.close();
      chunkTakers.delete(at);
      // Cut off, or not reachable: the app tries another way, or later.
      return new Response('cut off', { status: 502 });
    }
  } else return new Response('bad', { status: 400 });
  return new Response(null, { status: 204 });
}
let lanSeq = 0;
let lanEvents = [];
let lanWaiting = [];
const LAN_KEPT = 500;
const LAN_WAIT = 20_000;

function lanEvent(event) {
  lanEvents.push({ seq: ++lanSeq, ...event });
  if (lanEvents.length > LAN_KEPT) lanEvents = lanEvents.slice(-LAN_KEPT);
  const waiting = lanWaiting;
  lanWaiting = [];
  waiting.forEach((wake) => wake());
}

async function lanRequest(request, url) {
  if (request.method === 'PUT') {
    const on = url.searchParams.get('on') === '1';
    if (on && !lan) {
      lan = new Lan({
        onLink: (link) => lanEvent({ kind: 'link', link }),
        onGone: (link) => lanEvent({ kind: 'gone', link }),
        onText: (link, text) => lanEvent({ kind: 'text', link, text }),
      });
      lan.start();
    } else if (!on && lan) {
      lan.stop();
      lan = null;
      lanEvents = [];
    }
    return Response.json({ after: lanSeq, links: lan ? [...lan.links.keys()] : [] });
  }
  if (request.method === 'POST') {
    const sent = lan?.send(url.searchParams.get('link') ?? '', await request.text());
    return new Response(null, { status: sent ? 204 : 404 });
  }
  const after = Number(url.searchParams.get('after') ?? 0);
  if (!lanEvents.some((event) => event.seq > after)) {
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, LAN_WAIT);
      lanWaiting.push(() => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
  return Response.json({ events: lanEvents.filter((event) => event.seq > after) });
}

// The one address /__latest reads, the same as app/lib/updates.ts LATEST_URL, and how much of it.
const LATEST_URL = 'https://github.com/azzinder/erevos-releases/releases/latest/download/version.json';
const LATEST_MOST = 64 * 1024;

/** The latest release's version.json, only when the owner taps Check for updates; 502 when GitHub cannot be reached. */
async function latest() {
  try {
    const answer = await net.fetch(LATEST_URL, { headers: { 'Cache-Control': 'no-cache' }, cache: 'no-store' });
    const body = Buffer.from(await answer.arrayBuffer());
    if (body.length > LATEST_MOST) return new Response('', { status: 502 });
    return new Response(body, { status: answer.status, headers: { 'Content-Type': 'application/json' } });
  } catch {
    return new Response('', { status: 502 });
  }
}

// What /__webdav sends on, and how much it takes back: a backup, which the app takes from a server
// up to 100 MB, as any download (app/lib/net-http.ts HTTP_MOST).
const WEBDAV_METHODS = new Set(['PROPFIND', 'PUT', 'GET', 'DELETE', 'MKCOL']);
const WEBDAV_HEADERS = ['authorization', 'depth', 'content-type'];
const WEBDAV_MOST = 100 * 1024 * 1024;

/** The body of `answer`, `most` bytes at most, read as it comes: null as soon as it is larger
 *  (by the length it says, or by what came), and the rest is not fetched. */
async function readCapped(answer, most, stop, alive) {
  const said = Number(answer.headers.get('content-length') ?? '');
  if (Number.isFinite(said) && said > most) {
    stop();
    return null;
  }
  if (!answer.body) return Buffer.alloc(0);
  const reader = answer.body.getReader();
  const chunks = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    alive?.();
    got += value.length;
    if (got > most) {
      void reader.cancel().catch(() => undefined);
      stop();
      return null;
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks, got);
}

/** One request to a WebDAV server, for backups (app/lib/backup-cloud.ts); see /__webdav above. */
async function webdav(request, url) {
  if (request.method !== 'POST') return new Response('', { status: 405 });
  const method = url.searchParams.get('method') ?? '';
  let target;
  try {
    target = new URL(url.searchParams.get('url') ?? '');
  } catch {
    return new Response('not a web address', { status: 400 });
  }
  if (!WEBDAV_METHODS.has(method) || target.protocol !== 'https:' || target.username || target.password) {
    return new Response('not a request for a backup server', { status: 400 });
  }
  // The app's name, nothing of the computer: what the Collection's radio and TV say of it too.
  const headers = { 'User-Agent': AGENT };
  for (const name of WEBDAV_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers[name] = value;
  }
  const body = method === 'PUT' || method === 'PROPFIND' ? Buffer.from(await request.arrayBuffer()) : undefined;
  // One that says nothing for minutes is ended: the page is told, and does not wait with no end (server-wait.js).
  const stop = new AbortController();
  let silent = false;
  const wait = silence(waitFor(body?.length ?? 0), () => {
    silent = true;
    stop.abort();
  });
  try {
    const answer = await net.fetch(target.href, { method, headers, body, credentials: 'omit', redirect: 'error', cache: 'no-store', signal: stop.signal });
    wait.alive();
    const said = await readCapped(answer, WEBDAV_MOST, () => stop.abort(), wait.alive);
    if (!said) return new Response('the answer is too large', { status: 413 });
    return new Response(said, { status: 200, headers: { 'X-Erevos-Status': String(answer.status) } });
  } catch (error) {
    if (silent) return new Response('the server did not answer in time', { status: 504 });
    // Chromium's own words (net::ERR_…), which hold no password: the request's headers are not in them.
    return new Response(String(error?.message ?? error).slice(0, 200), { status: 502 });
  } finally {
    wait.done();
  }
}

// Whether Erevos keeps running with its window closed (on unless turned off), and whether it said
// so the first time it did.
const windowFile = () => dataPath('window.json');
function windowChoice() {
  const kept = readJson(windowFile(), {});
  const lang = typeof kept?.lang === 'string' && /^[a-z]{2}$/.test(kept.lang) ? kept.lang : undefined;
  return { keep: kept?.keep !== false, told: kept?.told === true, lang };
}
function saveWindowChoice(change) {
  return inTurn(windowFile(), async () => writeWhole(windowFile(), JSON.stringify({ ...windowChoice(), ...change })));
}

// The tray's words, and the notice's, in the app's language once the page gives them.
const words = {
  open: 'Open Erevos',
  quit: 'Quit Erevos',
  kept: MAC ? 'Erevos keeps running with its window closed: messages come and calls ring. Quit it from its menu.' : 'Erevos keeps running with its window closed: messages come and calls ring. Quit it from its icon in the system tray.',
};
let tray = null;

function showWindow() {
  // Before it is ready, the window it opens with is on its way.
  if (!app.isReady()) return;
  if (PORTABLE && !vaultKey) return showUnlock();
  if (!window) return createWindow();
  if (window.isMinimized()) window.restore();
  window.show();
  window.focus();
}

/** The icon in the system tray while Erevos keeps running, with its menu; none on a Mac, where the Dock has it. */
function followTray() {
  const wanted = !MAC && !SMOKE && windowChoice().keep;
  if (!wanted) {
    tray?.destroy();
    tray = null;
    return;
  }
  if (!tray) {
    tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 24, height: 24 }));
    tray.setToolTip('Erevos');
    tray.on('click', showWindow);
  }
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: words.open, click: showWindow },
      { type: 'separator' },
      { label: words.quit, click: () => app.quit() },
    ]),
  );
}

/** The window closed while Erevos keeps running: the first time, a notice says where it went. */
function kept() {
  if (windowChoice().told) return;
  void saveWindowChoice({ told: true });
  if (Notification.isSupported()) new Notification({ title: 'Erevos', body: words.kept, silent: true }).show();
}

const WORD_MOST = 300;

async function windowRequest(request, url) {
  if (request.method === 'GET') return Response.json({ keep: windowChoice().keep });
  if (request.method === 'PUT') {
    if (url.searchParams.get('show') === '1') showWindow();
    const keep = url.searchParams.get('keep');
    if (keep === '1' || keep === '0') {
      await saveWindowChoice({ keep: keep === '1' });
      followTray();
    }
    return new Response(null, { status: 204 });
  }
  if (request.method === 'POST') {
    let given = null;
    try {
      given = JSON.parse(await request.text());
    } catch {
      // Not words.
    }
    for (const key of Object.keys(words)) {
      if (typeof given?.[key] === 'string' && given[key] && given[key].length <= WORD_MOST) words[key] = given[key];
    }
    // Kept for the portable app's lock, which shows before the page can say it.
    if (typeof given?.lang === 'string' && /^[a-z]{2}$/.test(given.lang) && given.lang !== windowChoice().lang) await saveWindowChoice({ lang: given.lang });
    followTray();
    return new Response(null, { status: 204 });
  }
  return new Response('', { status: 405 });
}

/**
 * The panic button: everything Erevos keeps on this computer goes, then it starts again as new.
 * What the app sealed goes first (secrets.json, files/), then the page's own storage, then
 * whatever else is in its data folder; a file Chromium holds open goes as Erevos quits.
 */
async function wipe(request, url) {
  if (request.method !== 'POST') return new Response('', { status: 405 });
  lan?.stop();
  lan = null;
  plays?.clear();
  streams?.clear();
  picked.clear();
  dropSaving();
  // The portable app's vault.json goes with the rest: it starts again with a new passphrase.
  vaultKey?.fill(0);
  vaultKey = null;
  const where = url.searchParams.get('folder');
  let left = 0;
  const root = app.getPath('userData');
  // The keys first, before anything that may take time (the backups' folder may be a slow disk or
  // a network one): from here nothing Erevos keeps on this computer can be read.
  try {
    fs.rmSync(path.join(root, 'secrets.json'), { force: true });
  } catch {
    // Counted with the rest, below.
  }
  if (url.searchParams.get('backups') === '1' && where && chosenFolders().includes(where)) {
    let names = [];
    try {
      names = fs.readdirSync(where);
    } catch {
      // The folder is gone, or out of reach: nothing of Erevos's to delete there.
    }
    for (const name of names) {
      if (!isBackupFile(name)) continue;
      try {
        fs.rmSync(path.join(where, name), { force: true });
      } catch {
        left += 1;
      }
    }
  }
  for (const name of ['secrets.json', 'files', 'folders.json', 'window.json']) {
    try {
      fs.rmSync(path.join(root, name), { recursive: true, force: true });
    } catch {
      left += 1;
    }
  }
  try {
    await session.defaultSession.clearStorageData();
    await session.defaultSession.clearCache();
  } catch {
    // Its folder goes below all the same.
  }
  const everything = () => {
    let names = [];
    try {
      names = fs.readdirSync(root);
    } catch {
      return;
    }
    for (const name of names) {
      try {
        fs.rmSync(path.join(root, name), { recursive: true, force: true });
      } catch {
        // Held open by Chromium on Windows: it goes once Erevos has quit (below).
      }
    }
  };
  everything();
  // Started again, and, before that, the folder emptied once more as Erevos quits.
  setTimeout(() => {
    quitting = true;
    app.once('will-quit', everything);
    // An AppImage starts again from its file: the folder it runs from goes as it quits.
    // The one started deletes once more what this one still holds open (WIPED, above).
    const args = process.argv.slice(1).filter((arg) => arg !== WIPED).concat(WIPED);
    app.relaunch(process.env.APPIMAGE ? { execPath: process.env.APPIMAGE, args: [WIPED] } : { args });
    app.quit();
  }, 300);
  return left ? new Response("Some of Erevos's files could not be deleted.", { status: 500 }) : new Response(null, { status: 204 });
}

// «Update the stick» (portable-update.js): only the portable app, only a newer version, only as the
// release key signed it.
let portableUpdate = null;
const portableUpdateNow = () =>
  (portableUpdate ??= new PortableUpdate({ home: PORTABLE_HOME, current: app.getVersion(), compare: compareVersions, fetch: (url, init) => net.fetch(url, init), windows: WINDOWS }));

async function portableRequest(request, url) {
  if (!PORTABLE) return new Response('', { status: 404 });
  const update = portableUpdateNow();
  if (request.method === 'GET') return Response.json(update.state);
  if (request.method === 'DELETE') {
    update.clean();
    update.state = { step: 'idle', received: 0, total: 0, error: '' };
    return new Response(null, { status: 204 });
  }
  if (request.method !== 'POST') return new Response('', { status: 405 });
  if (url.searchParams.get('apply') === '1') {
    let how;
    try {
      how = update.apply(process.pid);
    } catch (error) {
      return new Response(String(error?.message ?? error), { status: 409 });
    }
    setTimeout(() => {
      quitting = true;
      if (how.script) {
        // Waits for this Erevos to quit, then puts the new files in place and starts it.
        // By its bare name, from its own folder: cmd /c drops the quotes around a path such as
        // D:\erevos-portable-x64 (1)\…, and cuts it at the first space; the folder, like the
        // environment, reaches it whole.
        require('node:child_process').spawn('cmd.exe', ['/d', '/c', path.basename(how.script)], { cwd: path.dirname(how.script), detached: true, stdio: 'ignore', windowsHide: true, env: { ...process.env, ...how.env } }).unref();
      } else {
        app.relaunch({ execPath: how.start, args: [] });
      }
      app.quit();
    }, 300);
    return new Response(null, { status: 204 });
  }
  let version = '';
  try {
    version = String((await request.json()).version ?? '');
  } catch {
    return new Response('', { status: 400 });
  }
  try {
    return Response.json(await update.start(version));
  } catch (error) {
    return Response.json({ why: 'unreachable', error: String(error?.message ?? error).slice(0, 200) });
  }
}

// The VPN of the app (app/lib/vpn.ts, #218). The computer has no WireGuard of its own yet: what it
// can do is send everything Chromium fetches for Erevos (the page, and this process's net.fetch)
// through the person's SOCKS5 or HTTPS proxy. Chromium never goes around a proxy it was given: one
// that does not answer leaves the request failed, so here "Never without the VPN" always holds.
//
//   GET /__vpn   {on}
//   PUT /__vpn   JSON {kind: 'off'}, or {kind: 'socks5' | 'https', host, port, user, pass, home}
//
// From the moment it is turned on a small file says so (no address in it: the setting itself is in
// the keystore, which only the page reads). A start that finds the file sends everything to a door
// nobody listens at until the page has given the proxy again, so nothing goes out before it.
//
// Not through the proxy: the links to devices on the same Wi-Fi (lan.js, chunks.js), which never
// leave the home network; and the HLS streams fetched by Node (stream.js), which are refused while
// the VPN is on, so the page asks for the stream itself, through the proxy.
const VPN_ARMED = () => dataPath('vpn-armed');
const VPN_SHUT = 'http://127.0.0.1:1';
const VPN_HOME = '10.0.0.0/8;172.16.0.0/12;192.168.0.0/16;169.254.0.0/16;fc00::/7;fe80::/10';
const VPN_HOST = /^(?:[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)*|[0-9a-fA-F:]+)$/;
// How many times in a row a proxy may ask for its name and password before it is taken as a refusal.
const VPN_ASKS = 3;
// Asks further apart than this are not the same refusal.
const VPN_ASKS_WITHIN = 30_000;
let vpnOn = false;
// The proxy's place, name and password while it is on: in this process's memory only.
let vpnProxy = null;
let vpnAsked = 0;
let vpnAskedAt = 0;

const vpnIs = () => vpnOn;

/** WebRTC never sends from the computer's own address while the VPN is on (calls are off then anyway). */
function vpnWebRtc(contents) {
  try {
    contents.setWebRTCIPHandlingPolicy(vpnOn ? 'disable_non_proxied_udp' : 'default');
  } catch {
    // A window already gone.
  }
}

async function vpnApply(rules, home) {
  await session.defaultSession.setProxy(rules ? { mode: 'fixed_servers', proxyRules: rules, proxyBypassRules: home ? `<local>;${VPN_HOME}` : '<local>' } : { mode: 'system' });
  // What is open now came the other way.
  await session.defaultSession.closeAllConnections();
  for (const contents of webContents.getAllWebContents()) vpnWebRtc(contents);
}

/** As Erevos starts: a VPN that was on holds everything back until the page gives its proxy again. */
async function vpnAtStart() {
  if (!fs.existsSync(VPN_ARMED())) return;
  vpnOn = true;
  await vpnApply(VPN_SHUT, false);
}

async function vpnRequest(request) {
  if (request.method === 'GET') return Response.json({ on: vpnOn });
  if (request.method !== 'PUT') return new Response('', { status: 405 });
  let given = null;
  try {
    given = JSON.parse(await request.text());
  } catch {
    // Not a setting.
  }
  if (given?.kind === 'off') {
    vpnOn = false;
    vpnProxy = null;
    await fs.promises.rm(VPN_ARMED(), { force: true });
    await vpnApply('', false);
    return new Response(null, { status: 204 });
  }
  if (given?.kind !== 'socks5' && given?.kind !== 'https') return new Response('no-wireguard', { status: 400 });
  const host = typeof given.host === 'string' ? given.host : '';
  const port = given.port;
  if (!host || host.length > 253 || !VPN_HOST.test(host) || !Number.isInteger(port) || port < 1 || port > 65535) return new Response('bad-proxy', { status: 400 });
  const user = typeof given.user === 'string' ? given.user.slice(0, 255) : '';
  const pass = typeof given.pass === 'string' ? given.pass.slice(0, 255) : '';
  // Chromium asks no SOCKS5 proxy with a name and password.
  if (given.kind === 'socks5' && (user || pass)) return new Response('socks5-auth', { status: 400 });
  // On from here, whatever comes next: nothing may go out the direct way meanwhile.
  await fs.promises.writeFile(VPN_ARMED(), '', { mode: 0o600 });
  vpnOn = true;
  vpnProxy = { host: host.toLowerCase(), port, user, pass };
  vpnAsked = 0;
  streams?.clear();
  const place = host.includes(':') ? `[${host}]` : host;
  await vpnApply(`${given.kind}://${place}:${port}`, given.home === true);
  return new Response(null, { status: 204 });
}

/** While the VPN is on Node fetches no stream: an ask with a link is refused, and the page asks itself. */
async function vpnStreamRequest(request, url) {
  if (request.method !== 'POST') return streamsNow().request(request, url);
  let given = null;
  try {
    given = JSON.parse(await request.clone().text());
  } catch {
    // Streams says what it is.
  }
  if (typeof given?.url !== 'string') return streamsNow().request(request, url);
  return new Response('vpn', { status: 503 });
}

// The proxy asks who this is: the name and password the person gave, for that proxy alone.
app.on('login', (event, _contents, _details, authInfo, callback) => {
  if (!authInfo?.isProxy || !vpnOn || !vpnProxy || !vpnProxy.user) return;
  if (String(authInfo.host).toLowerCase() !== vpnProxy.host || authInfo.port !== vpnProxy.port) return;
  // The same answer refused again and again is a wrong password: the request fails, nothing goes around.
  // Counted within a while only: a proxy asks anew now and then for good reasons too (a new
  // connection, its own restart), and those must not add up to a refusal for good.
  const now = Date.now();
  if (now - vpnAskedAt > VPN_ASKS_WITHIN) vpnAsked = 0;
  vpnAskedAt = now;
  if (++vpnAsked > VPN_ASKS) return;
  event.preventDefault();
  callback(vpnProxy.user, vpnProxy.pass);
});
app.on('web-contents-created', (_event, contents) => {
  if (vpnOn) vpnWebRtc(contents);
});

// The Collection's files playing (play.js), with their keys: in this process's memory only.
let plays = null;
const playsNow = () => (plays ??= new Plays(dataPath('files')));
// The HLS streams playing (stream.js): in this process's memory only.
let streams = null;
const streamsNow = () => (streams ??= new Streams(ORIGIN));

// The computer's screen shown in a call (screen.js, app/lib/screen-sources.ts).
const screens = new Screens({
  capturer: desktopCapturer,
  ask: systemAsks(process.platform, process.env),
  refused: () => MAC && ['denied', 'restricted'].includes(systemPreferences.getMediaAccessStatus('screen')),
  own: () => window?.getMediaSourceId() ?? '',
});

// Why the window is kept out of screenshots now (screenRequest).
const keptOut = { sharing: false, private: false };

/** GET lists what can be shown; PUT ?pick=<id> gives it to the page's next question; ?on=1 while one is shown, ?on=0 after; ?private=1 and 0 for the setting. */
async function screenRequest(request, url) {
  if (request.method === 'GET') return Response.json(await screens.list());
  if (request.method !== 'PUT') return new Response('', { status: 405 });
  const pick = url.searchParams.get('pick');
  if (pick !== null) return new Response(null, { status: screens.choose(pick) ? 204 : 404 });
  // The window itself is kept out where the system can (Windows, a Mac before its newer capture); the
  // page covers what is in it all the same (components/call-share.tsx).
  // `private`: kept out for the person's own sake (lib/screen-privacy.ts), asked for apart, so the
  // end of a call does not show again what a setting hides.
  if (url.searchParams.has('on')) keptOut.sharing = url.searchParams.get('on') === '1';
  if (url.searchParams.has('private')) keptOut.private = url.searchParams.get('private') === '1';
  window?.setContentProtection(keptOut.sharing || keptOut.private);
  return new Response(null, { status: 204 });
}

function handle(request) {
  const url = new URL(request.url);
  if (url.host === 'element-call') return serveCall(url.pathname);
  if (url.host === 'unlock') return PORTABLE ? unlockRequest(request, url) : new Response('', { status: 404 });
  if (url.host !== 'erevos') return new Response('', { status: 404 });
  if (url.pathname.startsWith('/__')) {
    // A media element asks with no header: the random token in the address is the file's alone (play.js).
    if (url.pathname.startsWith('/__play/')) return playsNow().serve(request, url.pathname.slice('/__play/'.length));
    // hls.js asks with no header either: the random token in the address is the stream's alone (stream.js).
    if (url.pathname.startsWith('/__stream/')) return vpnIs() ? new Response('', { status: 503 }) : streamsNow().serve(request, url.pathname.slice('/__stream/'.length));
    if (request.headers.get('x-erevos-token') !== TOKEN) return new Response('', { status: 403 });
    if (url.pathname === '/__play') return playsNow().request(request, url);
    if (url.pathname === '/__stream') return vpnIs() ? vpnStreamRequest(request, url) : streamsNow().request(request, url);
    if (url.pathname === '/__secret') return secret(request, url.searchParams.get('key'));
    if (url.pathname === '/__file') return file(request, url.searchParams.get('name'));
    if (url.pathname === '/__files') return files(url.searchParams.get('prefix'), url.searchParams.get('stamps') === '1');
    if (url.pathname === '/__folder') return folder();
    if (url.pathname === '/__backup') return backup(request, url);
    if (url.pathname === '/__pick') return pick(url);
    if (url.pathname === '/__picked') return pickedPiece(request, url);
    if (url.pathname === '/__save') return save(request, url);
    if (url.pathname === '/__saving') return savingPiece(request, url);
    if (url.pathname === '/__lan') return lanRequest(request, url);
    if (url.pathname === '/__chunks') return chunksRequest(request, url);
    if (url.pathname === '/__latest') return latest();
    if (url.pathname === '/__webdav') return webdav(request, url);
    if (url.pathname === '/__screen') return screenRequest(request, url);
    if (url.pathname === '/__window') return windowRequest(request, url);
    if (url.pathname === '/__vpn') return vpnRequest(request);
    if (url.pathname === '/__wipe') return wipe(request, url);
    if (url.pathname === '/__portable') return portableRequest(request, url);
    return new Response('', { status: 404 });
  }
  return serveFile(url.pathname);
}

/** As handle, but a write that found the disk full (or the user's quota used up) answers 507. */
async function answer(request) {
  try {
    return await handle(request);
  } catch (error) {
    if (error && (error.code === 'ENOSPC' || error.code === 'EDQUOT')) return new Response('The disk is full.', { status: 507 });
    throw error;
  }
}

function createWindow() {
  window = new BrowserWindow({
    width: 1000,
    height: 760,
    minWidth: 360,
    minHeight: 560,
    title: 'Erevos',
    autoHideMenuBar: true,
    backgroundColor: '#0D0B09',
    // On Linux and Windows the window shows this in the task bar; a Mac takes the app's own icon.
    ...(MAC ? {} : { icon: path.join(__dirname, 'icon.png') }),
    show: !SMOKE,
    // Out of sight it goes on at full pace: it waits at the relay, and a call rings at once.
    // plugins: Chromium's own PDF viewer, for a PDF of the Collection (see the header).
    webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false, plugins: true },
  });
  // Links to other sites open in the browser.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (url !== ORIGIN && !url.startsWith(`${ORIGIN}/`)) {
      event.preventDefault();
      if (/^https?:/.test(url)) shell.openExternal(url);
    }
  });
  // A frame shows only Element Call, or a PDF of the Collection: a blob: address of the page's own,
  // and the frame Chromium's PDF viewer draws it in (its built-in extension, by its fixed id).
  window.webContents.on('will-frame-navigate', (event) => {
    if (event.isMainFrame) return;
    const allowed = event.url.startsWith(`${CALL_ORIGIN}/`) || event.url.startsWith(`blob:${ORIGIN}/`) || event.url.startsWith(`chrome-extension://${PDF_VIEWER}/`);
    if (!allowed) event.preventDefault();
  });
  window.loadURL(`${ORIGIN}/#erevos-token=${TOKEN}&erevos-system=${system()}`);
  // Closed while Erevos keeps running, it only hides.
  window.on('close', (event) => {
    if (quitting || SMOKE || !windowChoice().keep) return;
    event.preventDefault();
    window.hide();
    kept();
  });
  // Windows closes it as the system shuts down or the user signs out, with no Quit before.
  window.on('session-end', () => {
    quitting = true;
  });
  window.on('closed', () => {
    window = null;
    plays?.clear();
    streams?.clear();
  });
  if (SMOKE) smoke(window);
}

/** Says how the smoke check went and quits once it is written: on Windows a pipe is written later. */
function smokeDone(text, code) {
  process.stdout.write(`${text}\n`, () => app.exit(code));
}

/**
 * Waits for the app's first screen (the chats, the password screen, or the first start's welcome,
 * with Start from the beginning since #135, Get started before), says what it shows, and quits.
 */
function smoke(win) {
  const started = Date.now();
  const look = async () => {
    const text = await win.webContents.executeJavaScript('document.body ? document.body.innerText : ""').catch(() => '');
    const core = await win.webContents.executeJavaScript('!!globalThis.erevosCore').catch(() => false);
    if (/Erevos/.test(text) && /server|password|setting up erevos|get started|start from the beginning/i.test(text)) {
      smokeDone(`SMOKE OK core=${core} secrets=${secretStore()}\n${text.slice(0, 400)}`, core ? 0 : 2);
    } else if (Date.now() - started > 60_000) {
      smokeDone(`SMOKE FAILED: no first screen after 60 s\n${text.slice(0, 400)}`, 1);
    } else {
      setTimeout(look, 1000);
    }
  };
  win.webContents.on('console-message', (_event, _level, message) => console.log(`page: ${message}`));
  win.webContents.on('did-finish-load', () => setTimeout(look, 1000));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  // Started again, it shows the window it has, closed into the tray or not.
  app.on('second-instance', showWindow);
  // A Mac's Dock icon brings the window back.
  app.on('activate', showWindow);
  app.on('before-quit', () => {
    quitting = true;
  });
  app.on('will-quit', () => {
    dropSaving();
    // A download not put in place is not kept on the stick.
    if (portableUpdate && portableUpdate.state.step !== 'applying') portableUpdate.clean();
    vaultKey?.fill(0);
  });
  app.whenReady().then(async () => {
    // First of all: Chromium's spell checker fetches its dictionary from Google as soon as the pages'
    // session is there (Linux and Windows; macOS has its own), past what is held back below, and
    // turning the checker off does not stop it. With no language it fetches nothing.
    session.defaultSession.setSpellCheckerLanguages([]);
    // Before anything is fetched: a VPN that was on holds everything back until the page has set it again.
    await vpnAtStart();
    // What the pages may use, by where it is asked from (desktop/permissions.js); anything else is
    // refused without a prompt. Copying a contact link is allowed too.
    const fromCall = (...urls) => urls.some((url) => typeof url === 'string' && (url === CALL_ORIGIN || url.startsWith(`${CALL_ORIGIN}/`)));
    const allowed = permissions(ORIGIN, CALL_ORIGIN, () => screens.waiting);
    // A page's question for a screen gets only what was chosen in Erevos just before, and only its own
    // page; with nothing chosen it is refused, as Element Call's always is.
    session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
      const refuse = () => {
        try {
          callback({});
        } catch {
          // Electron says so to the page, and throws here too.
        }
      };
      if (request.securityOrigin !== `${ORIGIN}/` && request.securityOrigin !== ORIGIN) return refuse();
      void screens.take().then((source) => (source ? callback({ video: source }) : refuse()), refuse);
    });
    // Windows and a Mac tell of the computer being locked: a screen shown then stops (lib/screen-sources.ts).
    powerMonitor.on('lock-screen', () => void window?.webContents.executeJavaScript("window.dispatchEvent(new Event('erevos-locked'))").catch(() => undefined));
    session.defaultSession.setPermissionRequestHandler((_contents, permission, callback, details) => callback(allowed(permission, details)));
    session.defaultSession.setPermissionCheckHandler((_contents, permission, requestingOrigin, details) => allowed(permission, { ...details, requestingOrigin }));
    // As on Android: Element Call's frame reaches no tracker, and not the homeserver itself, which
    // it reaches only through Erevos (the Widget API).
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (details, callback) => {
      let refused = false;
      try {
        if (details.frame && fromCall(details.frame.origin, details.frame.url)) {
          const url = new URL(details.url);
          refused = url.pathname.startsWith('/_matrix/') || REFUSED_TO_CALL.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
        }
      } catch {
        // The frame is gone: nothing of it to refuse.
      }
      callback({ cancel: refused });
    });
    // A radio station or TV channel the page's own player asks for (media-src https:) is told only
    // the app's name, as the shell's own requests for the Collection tell (stream.js, /__webdav).
    session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ['https://*/*'] }, (details, callback) => {
      const headers = details.requestHeaders;
      if (details.resourceType === 'media') {
        for (const name of Object.keys(headers)) if (name.toLowerCase() === 'user-agent') delete headers[name];
        headers['User-Agent'] = AGENT;
      }
      callback({ requestHeaders: headers });
    });
    // Nothing is downloaded from a blob: address: the app saves through /__save, after its warning,
    // and the PDF viewer's own Save would leave a plain copy of a file of the Collection.
    session.defaultSession.on('will-download', (event, item) => {
      if (item.getURL().startsWith('blob:')) event.preventDefault();
    });
    protocol.handle('app', answer);
    // The smoke check types no passphrase: a key of its own, for this run only, where no vault is yet.
    if (PORTABLE && SMOKE) {
      const newer = newerData();
      if (newer) return smokeDone(`SMOKE FAILED: the data folder was opened by Erevos ${newer}, newer than ${app.getVersion()}`, 1);
      if (vaultHead() === 'new') {
        // What an earlier run sealed with a key of its own goes, as it would with a new passphrase.
        vaultKey = crypto.randomBytes(32);
        noteVersion();
        await sealAgain(vaultKey);
      }
    }
    if (PORTABLE && !vaultKey) {
      showUnlock();
      return;
    }
    // The portable app's are its passphrase's to seal, and only as its vault is made (sealAgain).
    if (!PORTABLE) await sealKeptPlain();
    createWindow();
    followTray();
  });
  app.on('window-all-closed', () => {
    lan?.stop();
    app.quit();
  });
}
