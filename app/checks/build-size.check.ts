// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Phone's geocoder keeps its place names only in Erevos's own languages
// (plugins/with-geocoder-languages.js): what it leaves out must never take a language Erevos speaks,
// and must take the others. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const plugin = createRequire(import.meta.url)('../plugins/with-geocoder-languages.js') as {
  KEPT: string[];
  LEFT_OUT: string[];
  GRADLE: string;
};

// The geocoder's data as the 3.43 jar holds them: one file per prefix and language, and config.
const DATA = 'com/google/i18n/phonenumbers/geocoding/data/';
const FILES = [
  'config', '1201_en', '30_el', '49_de', '34_es', '33_fr', '39_it', '55_pt', '385_hr', '86_zh', '86_zh_Hant',
  '7_ru', '381_sr', '387_bs', '7_kk', '82_ko', '81_ja', '98_fa', '90_tr', '380_uk', '972_iw', '1_en',
].map((name) => DATA + name);

/** Gradle's (Ant's) pattern: `*` is anything but `/`, `**` anything. */
function matches(pattern: string, path: string): boolean {
  const re = pattern
    .split('**')
    .map((part) => part.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*'))
    .join('.*');
  return new RegExp(`^${re}$`).test(path);
}

const patterns = [...plugin.GRADLE.matchAll(/'(com\/[^']+)'/g)].map((m) => m[1]);
const leftOut = (path: string) => patterns.some((p) => matches(p, path));

test('every language Erevos speaks stays, with English and the config', () => {
  const app = readdirSync(new URL('../i18n/', import.meta.url), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => (d.name === 'sh' ? 'hr' : d.name));
  for (const lang of ['en', ...app]) assert.ok(plugin.KEPT.includes(lang), lang);
  // NumberInfo.kt asks Serbo-Croatian as Croatian.
  assert.match(readFileSync(new URL('../modules/erevos-phone/android/src/main/java/expo/modules/erevosphone/NumberInfo.kt', import.meta.url), 'utf8'), /"hr"/);
  for (const path of FILES) {
    const lang = path.slice(DATA.length).replace(/^\d+_/, '');
    if (path.endsWith('config') || plugin.KEPT.includes(lang)) assert.ok(!leftOut(path), path);
  }
});

test('every other language is left out, each by its own name only', () => {
  assert.equal(patterns.length, plugin.LEFT_OUT.length);
  for (const lang of plugin.LEFT_OUT) assert.ok(!plugin.KEPT.includes(lang), lang);
  for (const path of FILES) {
    const lang = path.slice(DATA.length).replace(/^\d+_/, '');
    if (!path.endsWith('config') && !plugin.KEPT.includes(lang)) assert.ok(leftOut(path), path);
  }
  // zh leaves zh_Hant to its own pattern, and no pattern reaches past the data folder.
  assert.ok(!matches(`${DATA}*_zh`, `${DATA}86_zh_Hant`));
  for (const p of patterns) assert.ok(p.startsWith(DATA) && !p.includes('**'), p);
});

// The core library: size over speed for others' code, full speed for cryptography (Cargo.toml).
const cargo = readFileSync(new URL('../../Cargo.toml', import.meta.url), 'utf8');
const lock = readFileSync(new URL('../../Cargo.lock', import.meta.url), 'utf8');
const crates = new Set([...lock.matchAll(/^name = "([^"]+)"$/gm)].map((m) => m[1]));
const profiles = [...cargo.matchAll(/^\[profile\.release\.package\.("?)([^"\]]+)\1\]\nopt-level = ([^\n]+)$/gm)].map((m) => ({
  name: m[2],
  level: m[3],
}));
const CRYPTO = /aes|gcm|chacha|poly1305|polyval|ghash|sha[0-9-]|^sha|blake|keccak|shake|curve25519|ed25519|x25519|ecdsa|^p(256|384|521)$|primeorder|bigint|crypto-primes|fiat-crypto|rsa|hkdf|hmac|pbkdf|argon|ml-kem|ml-dsa|^kem$|libcrux-(?!macros|platform|secrets|traits)|hpke|^openmls$|^openmls_rust_crypto$|vodozemac|^cipher$|salsa|^md5$|subtle|tor-llcrypto|tor-hscrypto|generic-array/;

test('the core library leaves out its symbols and takes size over speed for others\' code', () => {
  assert.match(cargo, /^\[profile\.release\]\n(?:[^[]*\n)?strip = "symbols"$/m);
  const all = profiles.find((p) => p.name === '*');
  assert.equal(all?.level, '"s"');
});

test('every crate of cryptography in the core stays at full speed', () => {
  for (const p of profiles) if (p.name !== '*') assert.ok(crates.has(p.name), `${p.name} is not in Cargo.lock`);
  const full = new Set(profiles.filter((p) => p.level === '3').map((p) => p.name));
  for (const name of crates) {
    if (CRYPTO.test(name) && !/derive|macros|^opaque-debug$|cryptovec|^ssh-cipher|^crypto-common$/.test(name)) {
      assert.ok(full.has(name), `${name} is cryptography: opt-level 3 in Cargo.toml`);
    }
  }
});

test('the computer app carries Chromium\'s words only in Erevos\'s languages', () => {
  const desktop = JSON.parse(readFileSync(new URL('../../desktop/package.json', import.meta.url), 'utf8')) as {
    build: { electronLanguages?: string[] };
  };
  const langs = desktop.build.electronLanguages ?? [];
  for (const lang of ['en-US', 'el', 'de', 'es', 'fr', 'it', 'pt-BR', 'hr', 'sr']) assert.ok(langs.includes(lang), lang);
});

test('lyrebird runs inside the app; the native libraries stay compressed in the APK', () => {
  const app = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const repo = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
  assert.match(app('plugins/with-native-programs.js'), /'expo\.useLegacyPackaging': 'true'/);
  const gradle = app('modules/erevos-core/android/build.gradle');
  assert.match(gradle, /'-buildmode=c-shared'/);
  assert.match(gradle, /'\.\/inproc'/);
  const kotlin = app('modules/erevos-core/android/src/main/java/expo/modules/erevoscore/ErevosCoreModule.kt');
  assert.match(kotlin, /System\.loadLibrary\("lyrebird"\)/);
  assert.doesNotMatch(kotlin, /nativeLibraryDir|canExecute/);
  assert.match(repo('transports/inproc/jni_android.go'), /\/\/export Java_expo_modules_erevoscore_ErevosTransports_start/);
  // Tor takes them as transports already listening, never as a program it starts.
  assert.match(repo('crates/erevos-tor/src/lib.rs'), /\.proxy_addr\(\*at\)/);
  for (const workflow of ['release.yml', 'release-lite.yml', 'release-android.yml', 'test-apk.yml']) {
    const text = repo(`.github/workflows/${workflow}`);
    // Compressed, so the download stays small (the owner's choice, 2026-12-10).
    assert.doesNotMatch(text, /Stored\.\*liblyrebird/, workflow);
    assert.match(text, /Defl\.\*liblyrebird/, workflow);
  }
});

test('R8 leaves out unused code only: nothing renamed or rewritten, every module kept', () => {
  const plugin = createRequire(import.meta.url)('../plugins/with-shrunk-release.js') as { RULES: string; PROPERTIES: Record<string, string> };
  assert.equal(plugin.PROPERTIES['android.enableMinifyInReleaseBuilds'], 'true');
  assert.equal(plugin.PROPERTIES['android.enableShrinkResourcesInReleaseBuilds'], 'false');
  // More than the 2 GB of Expo's template, with which F-Droid's build of 3.0.2 ran out of memory.
  const heap = /-Xmx(\d+)m\b/.exec(plugin.PROPERTIES['org.gradle.jvmargs'] ?? '');
  assert.ok(Number(heap?.[1]) >= 4096, 'Gradle has 4 GB at least');
  for (const rule of ['-dontobfuscate', '-dontoptimize', 'native <methods>', 'com.facebook.**', 'expo.modules.**', 'app.erevos.**', 'org.webrtc.**', 'com.google.i18n.phonenumbers.**', '-dontwarn org.webrtc.Dav1dDecoder$Natives']) {
    assert.ok(plugin.RULES.includes(rule), rule);
  }
  // Every React Native library's own Java/Kotlin package is kept whole.
  const modules = new URL('../node_modules/', import.meta.url);
  const packages = new Set<string>();
  const walk = (dir: URL) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(new URL(`${entry.name}/`, dir));
      else if (/\.(java|kt)$/.test(entry.name)) {
        const name = /^package ([\w.]+)/m.exec(readFileSync(new URL(entry.name, dir), 'utf8'))?.[1];
        if (name) packages.add(name);
      }
    }
  };
  // The packages the app is built with (package-lock.json, not the ones only for development).
  const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8')) as { packages: Record<string, { dev?: boolean }> };
  for (const [key, entry] of Object.entries(lock.packages)) {
    if (!/^node_modules\/(@[^/]+\/)?[^/]+$/.test(key) || entry.dev) continue;
    try {
      walk(new URL(`${key.slice('node_modules/'.length)}/android/src/`, modules));
    } catch {
      // No Android code.
    }
  }
  const kept = [...plugin.RULES.matchAll(/^-keep class ([\w.]+)\.\*\* /gm)].map((m) => m[1]);
  const loose = [...packages].filter((name) => !kept.some((k) => name === k || name.startsWith(`${k}.`)));
  assert.deepEqual(loose, []);
});
