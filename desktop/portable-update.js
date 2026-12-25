// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/**
 * «Update the stick»: the portable app (main.js PORTABLE) updates itself, both halves together, so
 * Erevos.exe and Erevos.AppImage are always one version over their one folder data.
 *
 * It trusts more than GitHub, as Android's updates do (app/lib/update-signature.ts): the release's
 * SHA256SUMS, which names erevos-portable-x64.zip's SHA-256, must be the one the release key signed
 * for that very version (SHA256SUMS.sig, served beside the web app by the release computer,
 * pwa/release.mjs); until it is, nothing is downloaded. Then the zip comes from the release on
 * GitHub, a piece at a time, into the Erevos folder itself (the stick, not the computer), and is
 * taken only if its SHA-256 is the signed one; it is unpacked beside, checked (unzip.js), and put in
 * place of the old files: everything in the folder Erevos but data, which nothing here touches.
 * Never an older version than this one, nor the same.
 *
 * Linux: the files change at once (a running AppImage can be replaced), then Erevos starts again.
 * Windows: a running Erevos.exe and its files cannot be replaced, so a small script of cmd.exe
 * waits for Erevos to quit, moves each old file aside, the new one in (and the old one back if that
 * fails), and starts the new Erevos.
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { verifyRelease } = require('./ml-dsa');
const { unzip } = require('./unzip');

/** The release key's public half, as pwa/release-key.pub and app/lib/update-signature.ts RELEASE_KEY have it. */
const RELEASE_KEY = 'pjWWvp05rToqI0/s1RBLqST1pOf8OnLzMW2m3L8NhGA=';
/** The spare release key's public half, as pwa/release-key-spare.pub and app/lib/update-signature.ts SPARE_KEY have it: kept offline, for when the first is lost or stolen. */
const SPARE_KEY = '+ljaNdXQQjtstTmRgCPTtQe8fK4S00TPL8zuxu1kKuE=';
/** The post-quantum halves of the two (pwa/release-key-pq.pub, pwa/release-key-spare-pq.pub): the list needs both signatures of the same key. */
const RELEASE_KEY_PQ = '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';
const SPARE_KEY_PQ = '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';
/** Where the release computer serves the signed list, as app/lib/servers.ts LPHL_WEB. */
const WEB = 'https://erevos-web.lphl.nekten.eu';
const FILE = 'erevos-portable-x64.zip';
const RELEASES = 'https://github.com/azzinder/erevos-releases/releases/download';
const NAME = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-(alpha|beta|rc)\.[1-9]\d*)?$/;
const SUMS_STATEMENT = /^erevos release sums v1\nname ([0-9a-z.-]{1,40})\nsha256 ([0-9a-f]{64})\n$/;
const LIST_MOST = 64 * 1024;
const ZIP_MOST = 2 * 1024 * 1024 * 1024;
// The folders the update keeps in the Erevos folder: the data, and its own while it works.
const NEW = 'update-new';
const OLD = 'update-old';
const KEPT = new Set(['data', NEW, OLD, `${NEW}.zip`, `${NEW}.zip.part`]);

const keyOf = (raw) => crypto.createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(raw, 'base64')]), format: 'der', type: 'spki' });
/** The keys a release may be signed with: either one is enough. */
const publicKey = () => [
  { key: keyOf(RELEASE_KEY), pq: RELEASE_KEY_PQ },
  { key: keyOf(SPARE_KEY), pq: SPARE_KEY_PQ },
];
/** Whether `signature`, and `pqSignature` where the key has a post-quantum half, are `data` signed with `key`, or with one of them. */
const signedWith = (key, data, signature, pqSignature) =>
  (Array.isArray(key) ? key : [key]).some((one) => {
    const { key: ed25519, pq = '' } = one instanceof crypto.KeyObject ? { key: one } : one;
    return crypto.verify(null, data, ed25519, signature) && (!pq || verifyRelease(Buffer.from(pq, 'base64'), data, pqSignature));
  });

/**
 * The SHA-256 of the portable zip of `version`, when `sumsText` is the SHA256SUMS the release key
 * signed for that version (`sigText`, SHA256SUMS.sig) and names the zip; else why not: 'not yet'
 * (signed for another version, or not at all yet), 'refused' (a signature that does not check),
 * 'none' (the release has no portable zip).
 */
function signedHash(sumsText, sigText, version, key = publicKey()) {
  let signed;
  try {
    signed = JSON.parse(sigText);
  } catch {
    return { why: 'not yet' };
  }
  const match = SUMS_STATEMENT.exec(typeof signed?.statement === 'string' ? signed.statement : '');
  if (!match) return { why: 'not yet' };
  if (match[1] !== version) return { why: 'not yet' };
  const signature = Buffer.from(typeof signed.signature === 'string' ? signed.signature : '', 'base64');
  if (signature.length !== 64 || !signedWith(key, Buffer.from(signed.statement), signature, Buffer.from(typeof signed.pq === 'string' ? signed.pq : '', 'base64'))) return { why: 'refused' };
  if (crypto.createHash('sha256').update(sumsText).digest('hex') !== match[2]) return { why: 'refused' };
  for (const line of sumsText.split('\n')) {
    const found = /^([0-9a-f]{64}) [ *]?(\S+)$/.exec(line.trim());
    if (found && found[2] === FILE) return { sha256: found[1] };
  }
  return { why: 'none' };
}

/** Whether `home` can be put in the cmd.exe script's place for it: none of the letters cmd reads otherwise. */
const plainForCmd = (home) => !/[%^&!"<>|\r\n]/.test(home);

/**
 * The script that puts the new files in place once Erevos (`pid`) has quit, then starts it. The
 * Erevos folder comes in EREVOS_STICK, never in the script's text: cmd.exe reads a script in the
 * computer's old code page, which would spoil a name such as C:\Users\Νίκος, but an environment
 * variable reaches it whole. Erevos opens again whatever happens, the new one or the old one.
 */
function cmdScript(pid) {
  pid = Number(pid) | 0;
  return [
    '@echo off',
    'setlocal EnableExtensions DisableDelayedExpansion',
    'set "ROOT=%EREVOS_STICK%"',
    'if not defined ROOT exit /b',
    `set "NEW=%ROOT%\\${NEW}\\Erevos"`,
    `set "OLD=%ROOT%\\${OLD}"`,
    'set FAIL=',
    'set WAITED=0',
    // Erevos quits, and Chromium's helpers after it; two minutes at most (a PID can be taken again).
    ':wait',
    `tasklist /FI "PID eq ${pid}" 2>nul | find "${pid}" >nul || goto gone`,
    'set /a WAITED+=1',
    'if %WAITED% geq 120 goto gone',
    'ping -n 2 127.0.0.1 >nul',
    'goto wait',
    ':gone',
    'ping -n 3 127.0.0.1 >nul',
    'if not exist "%NEW%\\Erevos.exe" goto start',
    'rmdir /s /q "%OLD%" 2>nul',
    'mkdir "%OLD%"',
    'for /d %%D in ("%NEW%\\*") do call :swap "%%~nxD"',
    'for %%F in ("%NEW%\\*") do call :swap "%%~nxF"',
    'if not exist "%ROOT%\\Erevos.exe" set FAIL=1',
    // One file that would not move: every old one goes back, so it is never half one version.
    'if defined FAIL for /d %%D in ("%OLD%\\*") do call :undo "%%~nxD"',
    'if defined FAIL for %%F in ("%OLD%\\*") do call :undo "%%~nxF"',
    `if not defined FAIL (rmdir /s /q "%OLD%" 2>nul & rmdir /s /q "%ROOT%\\${NEW}" 2>nul)`,
    ':start',
    'start "" "%ROOT%\\Erevos.exe"',
    '(goto) 2>nul & del "%~f0"',
    'exit /b',
    ':swap',
    'set "N=%~1"',
    'if /i "%N%"=="data" exit /b',
    'if exist "%ROOT%\\%N%" move /y "%ROOT%\\%N%" "%OLD%\\%N%" >nul || (set FAIL=1& exit /b)',
    'move /y "%NEW%\\%N%" "%ROOT%\\%N%" >nul || (set FAIL=1& move /y "%OLD%\\%N%" "%ROOT%\\%N%" >nul)',
    'exit /b',
    ':undo',
    'set "N=%~1"',
    'if exist "%ROOT%\\%N%" move /y "%ROOT%\\%N%" "%NEW%\\%N%" >nul',
    'move /y "%OLD%\\%N%" "%ROOT%\\%N%" >nul',
    'exit /b',
    '',
  ].join('\r\n');
}

/** Puts the files unpacked in `home`/update-new/Erevos in place of the old ones, data aside (Linux). */
function swapNow(home) {
  const fresh = path.join(home, NEW, 'Erevos');
  const old = path.join(home, OLD);
  fs.rmSync(old, { recursive: true, force: true });
  fs.mkdirSync(old);
  try {
    for (const name of fs.readdirSync(fresh)) {
      if (KEPT.has(name)) continue;
      const here = path.join(home, name);
      if (fs.existsSync(here)) fs.renameSync(here, path.join(old, name));
      fs.renameSync(path.join(fresh, name), here);
    }
  } catch (error) {
    // One file that would not move: every old one goes back, so it is never half one version.
    for (const name of fs.readdirSync(old)) {
      const here = path.join(home, name);
      if (fs.existsSync(here)) fs.renameSync(here, path.join(fresh, name));
      fs.renameSync(path.join(old, name), here);
    }
    throw error;
  }
  fs.rmSync(old, { recursive: true, force: true });
  fs.rmSync(path.join(home, NEW), { recursive: true, force: true });
}

class PortableUpdate {
  /**
   * `home`: the Erevos folder; `current`: this version; `compare(a, b)`: as main.js compareVersions;
   * `fetch`: Electron's net.fetch; `windows`: which way the files change; `key`: the release key's
   * public half (the checks give one of their own).
   */
  constructor({ home, current, compare, fetch, windows, key = publicKey() }) {
    Object.assign(this, { home, current, compare, fetch, windows, key });
    this.state = { step: 'idle', received: 0, total: 0, error: '' };
    this.stop = null;
  }

  async readList(name) {
    const answer = await this.fetch(`${WEB}/${name}`, { cache: 'no-store', redirect: 'error' });
    if (answer.status === 404) return null;
    if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
    const body = Buffer.from(await answer.arrayBuffer());
    if (body.length > LIST_MOST) throw new Error(`${name} is too large`);
    return body.toString('utf8');
  }

  /** Downloads, checks and unpacks `version`; the state says how far, and why it stopped. */
  async start(version) {
    if (this.state.step === 'downloading' || this.state.step === 'unpacking') return { why: 'busy' };
    if (!NAME.test(String(version)) || this.compare(version, this.current) <= 0) return { why: 'not newer' };
    if (this.windows && !plainForCmd(this.home)) return { why: 'folder' };
    const [sums, sig] = await Promise.all([this.readList('SHA256SUMS'), this.readList('SHA256SUMS.sig')]);
    const signed = sums === null || sig === null ? { why: 'not yet' } : signedHash(sums, sig, version, this.key);
    if (!signed.sha256) return signed;
    this.state = { step: 'downloading', received: 0, total: 0, error: '', version };
    void this.fetchAndUnpack(version, signed.sha256).catch((error) => {
      this.state = { ...this.state, step: 'failed', error: String(error?.message ?? error).slice(0, 300) };
      this.clean();
    });
    return { started: true };
  }

  async fetchAndUnpack(version, sha256) {
    const part = path.join(this.home, `${NEW}.zip.part`);
    const zip = path.join(this.home, `${NEW}.zip`);
    const stop = new AbortController();
    this.stop = stop;
    const answer = await this.fetch(`${RELEASES}/v${version}/${FILE}`, { cache: 'no-store', signal: stop.signal });
    if (!answer.ok || !answer.body) throw new Error(`GitHub answered ${answer.status}`);
    const total = Number(answer.headers.get('content-length') ?? 0);
    if (total > ZIP_MOST) throw new Error('the zip is too large');
    this.state.total = total;
    const hash = crypto.createHash('sha256');
    const out = fs.openSync(part, 'w');
    try {
      const reader = answer.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        this.state.received += value.length;
        if (this.state.received > ZIP_MOST) throw new Error('the zip is too large');
        hash.update(value);
        fs.writeSync(out, value);
      }
    } finally {
      fs.closeSync(out);
      this.stop = null;
    }
    if (hash.digest('hex') !== sha256) throw new Error('the zip is not the one the release key signed');
    fs.renameSync(part, zip);
    this.state.step = 'unpacking';
    await unzip(zip, path.join(this.home, NEW), (done, all) => {
      this.state.received = done;
      this.state.total = all;
    });
    fs.rmSync(zip, { force: true });
    const fresh = path.join(this.home, NEW, 'Erevos');
    for (const name of ['Erevos.exe', 'Erevos.AppImage', 'PORTABLE.txt']) {
      if (!fs.statSync(path.join(fresh, name), { throwIfNoEntry: false })?.isFile()) throw new Error(`the zip has no ${name}`);
    }
    this.state.step = 'ready';
  }

  /**
   * Puts it in place: at once on Linux, by the script once Erevos has quit on Windows. Returns what
   * starts Erevos again (Linux), or the script to run detached (Windows); the caller quits.
   */
  apply(pid) {
    if (this.state.step !== 'ready') throw new Error('nothing to put in place');
    this.state.step = 'applying';
    if (this.windows) {
      const script = path.join(this.home, 'data', 'temp', 'erevos-update.cmd');
      fs.mkdirSync(path.dirname(script), { recursive: true });
      fs.writeFileSync(script, cmdScript(pid));
      return { script, env: { EREVOS_STICK: this.home } };
    }
    try {
      swapNow(this.home);
    } catch (error) {
      this.state = { ...this.state, step: 'failed', error: String(error?.message ?? error).slice(0, 300) };
      this.clean();
      throw error;
    }
    return { start: path.join(this.home, 'Erevos.AppImage') };
  }

  /**
   * At the start: what an update left on the stick goes. True when it was one Windows could not put
   * in place (its new files still waiting, the old ones moved back): then Erevos says so.
   */
  leftBehind() {
    let failed = false;
    try {
      failed = fs.readdirSync(path.join(this.home, NEW, 'Erevos')).length > 0;
    } catch {
      // Nothing waiting.
    }
    // An old file that did not go back to its place goes back now: it may be its only copy.
    let kept = [];
    try {
      kept = fs.readdirSync(path.join(this.home, OLD));
    } catch {
      // No old files aside.
    }
    for (const name of kept) {
      const here = path.join(this.home, name);
      if (KEPT.has(name) || fs.existsSync(here)) continue;
      try {
        fs.renameSync(path.join(this.home, OLD, name), here);
        failed = true;
      } catch {
        // Left in update-old, not deleted: tried again at the next start.
        this.state = { step: 'failed', received: 0, total: 0, error: 'left' };
        return true;
      }
    }
    this.clean();
    if (failed) this.state = { step: 'failed', received: 0, total: 0, error: 'left' };
    return failed;
  }

  /** Stops a download, and leaves nothing of the update behind. */
  clean() {
    this.stop?.abort();
    for (const name of [NEW, OLD, `${NEW}.zip`, `${NEW}.zip.part`]) fs.rmSync(path.join(this.home, name), { recursive: true, force: true });
  }
}

module.exports = { PortableUpdate, signedHash, cmdScript, swapNow, plainForCmd, RELEASE_KEY, SPARE_KEY, RELEASE_KEY_PQ, SPARE_KEY_PQ, FILE };
