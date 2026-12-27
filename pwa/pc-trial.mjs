// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Makes the page of the connection trial (app/lib/pc-trial.ts, pwa/pc-trial/): one HTML file with
// everything in it, so it opens from the disk as well as from a server and loads nothing. Needs the
// core built for the web (node app/scripts/build-web-core.mjs), wasm-bindgen-cli and app/node_modules.
//
//   node pwa/pc-trial.mjs <out.html>
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = process.argv[2];
if (!out) {
  console.error('usage: node pwa/pc-trial.mjs <out.html>');
  process.exit(2);
}
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-trial-'));
try {
  // The core as a plain script: a page opened from the disk loads no modules.
  execFileSync('wasm-bindgen', ['--target', 'no-modules', '--no-typescript', '--out-dir', temp, path.join(root, 'target/wasm32-unknown-unknown/release/erevos_ffi.wasm')], { stdio: 'inherit' });
  const scripts = [fs.readFileSync(path.join(temp, 'erevos_ffi.js'), 'utf8').replace(/^let wasm_bindgen/m, 'var wasm_bindgen'), read('app/node_modules/qrcode-generator/dist/qrcode.js'), read('pwa/pc-trial/page.js')];
  for (const script of scripts) if (/<\/script/i.test(script)) throw new Error('A script here would end its own tag.');
  const style = read('pwa/pc-trial/page.css');
  const sha = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;
  const relays = ['wss://relay.damus.io', 'wss://nos.lol', 'wss://relay.primal.net'];
  const csp = `default-src 'none'; script-src ${scripts.map(sha).join(' ')} 'wasm-unsafe-eval'; style-src ${sha(style)}; connect-src ${relays.join(' ')}; base-uri 'none'; form-action 'none'`;
  const page = read('pwa/pc-trial/page.html')
    .replace('<!--head-->', () => `<meta http-equiv="Content-Security-Policy" content="${csp}" />\n    <style>${style}</style>`)
    .replace('<!--scripts-->', () => `<script type="text/plain" id="core">${fs.readFileSync(path.join(temp, 'erevos_ffi_bg.wasm')).toString('base64')}</script>\n    ${scripts.map((script) => `<script>${script}</script>`).join('\n    ')}`);
  fs.writeFileSync(out, page);
  console.log(`${out}: ${(page.length / 1e6).toFixed(1)} MB`);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
