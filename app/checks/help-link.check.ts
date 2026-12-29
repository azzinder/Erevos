// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';

import { guideNamed } from '../lib/edition';
import { editionSource, parseGuide, parseInline } from '../lib/guide';
import { HELP_APK, HELP_MOST, HELP_PACKAGE, takeHelp, type HelpDownload } from '../lib/help-apk';
import { straightHttp } from '../lib/net-http';

// Erevos asks for Erevos Help (help/) to be installed, so its guide and Settings give it: one file for
// every edition, from Erevos's stable release, which Erevos downloads itself, with no web page.

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const APK = 'erevos-help-android.apk';

/** The links of one guide, as its reader gets them. */
function links(lang: string, edition: 'erevos' | 'lite' | 'plus') {
  const source = /String\.raw`([\s\S]*)`|`([\s\S]*)`/.exec(read(`guide/${lang}.ts`))!;
  const text = (source[1] ?? source[2]).replace(/\\`/g, '`');
  return parseGuide(guideNamed(editionSource(text, edition), edition)).flatMap((section) =>
    [...JSON.stringify(section.blocks).matchAll(/\[[^\]]*\]\(https:[^)]*\)/g)].flatMap(([one]) => parseInline(one)),
  );
}

test('the guide gives Erevos Help by one link to the file itself, in every language and edition', () => {
  for (const lang of ['en', 'el', 'de', 'es', 'fr', 'it', 'pt', 'sh']) {
    for (const edition of ['erevos', 'lite', 'plus'] as const) {
      const own = links(lang, edition).filter((one) => /Erevos Help|erevos-help/.test(`${one.text} ${one.link}`));
      assert.deepEqual(own.map((one) => one.link), [HELP_APK], `${lang} ${edition}`);
      assert.match(own[0].text, /Erevos Help$|^Erevos Help /, `${lang} ${edition}`);
    }
  }
  assert.match(read('../.github/workflows/help-apk.yml'), new RegExp(`\\b${APK.replace(/\./g, '\\.')}\\b`));
  assert.ok(HELP_APK.endsWith(`/releases/latest/download/${APK}`));
});

test('a tap on it, in the guide or in Settings, opens no browser where Erevos installs packages', () => {
  assert.match(read('components/guide.tsx'), /else if \(link === HELP_APK\) void getErevosHelp\(\);\n {2}else void Linking\.openURL/);
  const page = read('app/help.tsx');
  assert.match(page, /state === 'none' \? <Button title=\{t\('Download Erevos Help'\)\}/);
  // Under the warning, never over it.
  assert.ok(page.indexOf('stop here and hang up') < page.indexOf("t('Download Erevos Help')"));
  assert.match(read('components/help-link.ts'), /if \(!CAN_TAKE_HELP\) return void \(await Linking\.openURL\(HELP_APK\)\)/);
  assert.match(read('lib/help-install.ts'), /CAN_TAKE_HELP = canInstall && /);
  assert.match(read('lib/help-install.ts'), /flags: FLAG_GRANT_READ_URI_PERMISSION \| FLAG_ACTIVITY_NEW_TASK/);
});

const file = new Uint8Array([80, 75, 3, 4]);
function phone(change: Partial<HelpDownload> = {}) {
  const done: string[] = [];
  const on: HelpDownload = {
    hidden: async () => false,
    get: async (method, url, _headers, _body, most) => {
      done.push(`${method} ${url}`);
      assert.equal(most, HELP_MOST);
      return { status: 200, bytes: file };
    },
    keep: (bytes) => {
      done.push(`keep ${bytes.length}`);
      return '/cache/updates/erevos-help.apk';
    },
    drop: () => void done.push('drop'),
    trouble: async (path, pkg) => {
      done.push(`look ${path} ${pkg}`);
      return '';
    },
    open: async () => void done.push('open'),
    ...change,
  };
  return { on, done };
}

test('it is downloaded, looked at, and only then given to the installer', async () => {
  const { on, done } = phone();
  await takeHelp(on);
  assert.deepEqual(done, [`GET ${HELP_APK}`, 'keep 4', `look /cache/updates/erevos-help.apk ${HELP_PACKAGE}`, 'open']);
});

test('what is not Erevos Help signed as this Erevos is goes, and is never opened', async () => {
  for (const trouble of ['not-apk', 'other-app', 'other-signer']) {
    const { on, done } = phone({ trouble: async () => trouble });
    await assert.rejects(takeHelp(on), /Nothing was installed/);
    assert.deepEqual(done.slice(2), ['drop'], trouble);
  }
  const { on, done } = phone({ trouble: async () => Promise.reject(new Error('broke')) });
  await assert.rejects(takeHelp(on), /Nothing was installed/);
  assert.deepEqual(done.slice(2), ['drop']);
});

test('no answer, an empty one or a silent server installs nothing, and the next tap tries anew', async () => {
  for (const answer of [{ status: 404, bytes: file }, { status: 200, bytes: new Uint8Array(0) }]) {
    const { on, done } = phone({ get: async () => answer });
    await assert.rejects(takeHelp(on), /could not be downloaded/);
    assert.deepEqual(done, []);
  }
  const silent = phone({
    get: (_method, _url, _headers, _body, _most, watch) => new Promise((_resolve, reject) => watch!.signal.addEventListener('abort', () => reject(new Error('Aborted')))),
  });
  await assert.rejects(takeHelp(silent.on, 20), /could not be downloaded/);
  assert.deepEqual(silent.done, []);
  const again = phone();
  await takeHelp(again.on);
  assert.equal(again.done.at(-1), 'open');
});

/** takeHelp by the way the phone goes (straightHttp), its address led to a server here that answers with `answer`. */
async function fromServer(answer: (to: ServerResponse) => void, quiet: number) {
  const server = createServer((_request, to) => answer(to));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const here = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  const { on, done } = phone({ get: (method, _url, ...rest) => straightHttp(method, here, ...rest) });
  // A download that never ends is a failure here, not a check that hangs.
  let late: ReturnType<typeof setTimeout> | undefined;
  const tooLong = new Promise<string>((resolve) => {
    late = setTimeout(() => resolve('still waiting'), 3000);
  });
  try {
    const end = await Promise.race([takeHelp(on, quiet).then(() => 'done', (error: Error) => error.message), tooLong]);
    return { end, done };
  } finally {
    clearTimeout(late);
    server.closeAllConnections();
    server.close();
  }
}

test('a server that says nothing, or stops halfway, is left by the real request, and the next tap works', async () => {
  const nothing = await fromServer(() => undefined, 200);
  assert.match(nothing.end, /could not be downloaded/);
  const halfway = await fromServer((to) => {
    to.writeHead(200, { 'content-length': '8' });
    to.write(file);
  }, 200);
  assert.match(halfway.end, /could not be downloaded/);
  assert.deepEqual([...nothing.done, ...halfway.done], []);
  const after = await fromServer((to) => to.end(file), 200);
  assert.equal(after.end, 'done');
  assert.equal(after.done.at(-1), 'open');
});

test('a slow download that still brings something is not cut', async () => {
  const slow = await fromServer((to) => {
    to.writeHead(200, { 'content-length': '8' });
    let sent = 0;
    const each = setInterval(() => {
      to.write(new Uint8Array([sent++]));
      if (sent === 8) {
        clearInterval(each);
        to.end();
      }
    }, 150);
  }, 600);
  assert.equal(slow.end, 'done');
  assert.ok(slow.done.includes('keep 8'));
});

test('two taps download it once', async () => {
  const { on, done } = phone();
  await Promise.all([takeHelp(on), takeHelp(on)]);
  assert.equal(done.filter((one) => one === 'open').length, 1);
});

test('where the owner hides the internet address behind Tor, nothing is asked of GitHub', async () => {
  const { on, done } = phone({ hidden: async () => true });
  await assert.rejects(takeHelp(on), /without Tor/);
  assert.deepEqual(done, []);
  // And the straight way itself refuses while everything goes through Tor.
  assert.match(read('lib/help-install.ts'), /get: straightHttp,/);
});

test('the phone compares the package’s name and signature with its own', () => {
  const kotlin = read('modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/NearbyApk.kt');
  const looks = kotlin.slice(kotlin.indexOf('private fun checked('), kotlin.indexOf('private fun check('));
  assert.match(looks, /archive\.packageName != pkg\) return null to "other-app"/);
  assert.match(looks, /if \(sameKeys\(mine, theirs\)\) archive to null else null to "other-signer"/);
});
