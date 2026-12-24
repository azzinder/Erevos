// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/*
 * Checks ML-DSA-65 signatures (FIPS 204), and only that: there is no key here to keep secret, so
 * nothing needs constant time. It is for the three places that check a release's post-quantum
 * signature and have no core at hand: the web app's service worker (pwa/build.mjs puts this file
 * in it), the release tool (pwa/release.mjs) and the portable app's update (portable-update.js).
 * The apps check with the core. app/checks/release-pq.check.ts holds it beside the core's.
 *
 * The names are the standard's. Numbers modulo Q are kept from 0 to Q - 1; the product of two is
 * under 2^46, which a JavaScript number holds whole.
 */
const { verify, verifyRelease } = (() => {
  const Q = 8380417;
  const N = 256;
  const D = 13;
  const K = 6;
  const L = 5;
  const TAU = 49;
  const GAMMA1 = 1 << 19;
  const GAMMA2 = (Q - 1) / 32;
  const BETA = 196;
  const OMEGA = 55;
  const C_BYTES = 48;
  const Z_BYTES = 640;
  const T1_BYTES = 320;
  const PUBLIC_KEY = 32 + K * T1_BYTES;
  const SIGNATURE = C_BYTES + L * Z_BYTES + OMEGA + K;

  // Keccak-f[1600], each lane as two halves of 32 bits: low at 2i, high at 2i + 1.
  const ROUNDS = [];
  {
    let r = 1;
    for (let round = 0; round < 24; round++) {
      let low = 0;
      let high = 0;
      for (let j = 0; j < 7; j++) {
        if (r & 1) {
          const bit = (1 << j) - 1;
          if (bit < 32) low |= 1 << bit;
          else high |= 1 << (bit - 32);
        }
        r = r & 0x80 ? ((r << 1) ^ 0x171) & 0xff : r << 1;
      }
      ROUNDS.push(low, high);
    }
  }
  // Where each lane goes in rho and pi, and by how many bits it turns.
  const MOVES = [];
  {
    let x = 1;
    let y = 0;
    for (let t = 0; t < 24; t++) {
      const to = [y, (2 * x + 3 * y) % 5];
      MOVES.push([x + 5 * y, to[0] + 5 * to[1], (((t + 1) * (t + 2)) / 2) % 64]);
      [x, y] = to;
    }
  }

  function keccak(s) {
    const c = new Int32Array(10);
    const b = new Int32Array(50);
    for (let round = 0; round < 24; round++) {
      for (let x = 0; x < 10; x++) c[x] = s[x] ^ s[x + 10] ^ s[x + 20] ^ s[x + 30] ^ s[x + 40];
      for (let x = 0; x < 5; x++) {
        const before = 2 * ((x + 4) % 5);
        const after = 2 * ((x + 1) % 5);
        const low = c[before] ^ ((c[after] << 1) | (c[after + 1] >>> 31));
        const high = c[before + 1] ^ ((c[after + 1] << 1) | (c[after] >>> 31));
        for (let y = 0; y < 50; y += 10) {
          s[2 * x + y] ^= low;
          s[2 * x + y + 1] ^= high;
        }
      }
      b[0] = s[0];
      b[1] = s[1];
      for (const [from, to, turn] of MOVES) {
        let low = s[2 * from];
        let high = s[2 * from + 1];
        if (turn >= 32) [low, high] = [high, low];
        const n = turn % 32;
        b[2 * to] = n ? (low << n) | (high >>> (32 - n)) : low;
        b[2 * to + 1] = n ? (high << n) | (low >>> (32 - n)) : high;
      }
      for (let y = 0; y < 50; y += 10) {
        for (let x = 0; x < 10; x++) s[y + x] = b[y + x] ^ (~b[y + ((x + 2) % 10)] & b[y + ((x + 4) % 10)]);
      }
      s[0] ^= ROUNDS[2 * round];
      s[1] ^= ROUNDS[2 * round + 1];
    }
  }

  /** SHAKE of `parts`, one after the other; `rate` 168 for SHAKE128, 136 for SHAKE256. Gives a reader of its output. */
  function shake(rate, ...parts) {
    const s = new Int32Array(50);
    let at = 0;
    const put = (byte) => {
      s[at >> 2] ^= byte << (8 * (at & 3));
    };
    for (const part of parts) {
      for (let i = 0; i < part.length; i++) {
        put(part[i]);
        if (++at === rate) {
          keccak(s);
          at = 0;
        }
      }
    }
    put(0x1f);
    at = rate - 1;
    put(0x80);
    at = rate;
    const byte = () => {
      if (at === rate) {
        keccak(s);
        at = 0;
      }
      const value = (s[at >> 2] >>> (8 * (at & 3))) & 0xff;
      at++;
      return value;
    };
    return { byte, bytes: (n) => Uint8Array.from({ length: n }, byte) };
  }

  const mul = (a, b) => (a * b) % Q;

  // The powers of 1753 the number theoretic transform uses, in the order it uses them.
  const ZETAS = Array.from({ length: N }, (_, i) => {
    let power = 0;
    for (let bit = 0; bit < 8; bit++) power |= ((i >> bit) & 1) << (7 - bit);
    let out = 1;
    for (let n = 0; n < power; n++) out = mul(out, 1753);
    return out;
  });

  function ntt(w) {
    let m = 0;
    for (let len = 128; len >= 1; len >>= 1) {
      for (let start = 0; start < N; start += 2 * len) {
        const z = ZETAS[++m];
        for (let j = start; j < start + len; j++) {
          const t = mul(z, w[j + len]);
          w[j + len] = (w[j] - t + Q) % Q;
          w[j] = (w[j] + t) % Q;
        }
      }
    }
    return w;
  }

  function inverseNtt(w) {
    let m = N;
    for (let len = 1; len < N; len <<= 1) {
      for (let start = 0; start < N; start += 2 * len) {
        const z = Q - ZETAS[--m];
        for (let j = start; j < start + len; j++) {
          const t = w[j];
          w[j] = (t + w[j + len]) % Q;
          w[j + len] = mul(z, (t - w[j + len] + Q) % Q);
        }
      }
    }
    // 8347681 is 1/256 modulo Q.
    for (let j = 0; j < N; j++) w[j] = mul(w[j], 8347681);
    return w;
  }

  /** N numbers of `bits` bits each, the lowest bit first. */
  function unpack(bytes, bits) {
    const out = new Array(N);
    let kept = 0;
    let have = 0;
    let at = 0;
    for (let i = 0; i < N; i++) {
      while (have < bits) {
        kept |= bytes[at++] << have;
        have += 8;
      }
      out[i] = kept & ((1 << bits) - 1);
      kept >>>= bits;
      have -= bits;
    }
    return out;
  }

  /** One polynomial of the matrix A, made from the key's seed (RejNTTPoly). */
  function matrixAt(rho, row, column) {
    const read = shake(168, rho, [column, row]);
    const out = [];
    while (out.length < N) {
      const value = read.byte() | (read.byte() << 8) | ((read.byte() & 0x7f) << 16);
      if (value < Q) out.push(value);
    }
    return out;
  }

  /** The challenge: TAU places of 1 or -1, the rest 0. */
  function sampleInBall(seed) {
    const read = shake(136, seed);
    const signs = read.bytes(8);
    const c = new Array(N).fill(0);
    for (let i = N - TAU; i < N; i++) {
      let j;
      do j = read.byte();
      while (j > i);
      c[i] = c[j];
      const n = i + TAU - N;
      c[j] = (signs[n >> 3] >> (n & 7)) & 1 ? Q - 1 : 1;
    }
    return c;
  }

  /** The hint's places, by row, or null when they are not written the one way they may be. */
  function hintsOf(bytes) {
    const rows = [];
    let at = 0;
    for (let row = 0; row < K; row++) {
      const end = bytes[OMEGA + row];
      if (end < at || end > OMEGA) return null;
      const places = new Set();
      for (let first = at; at < end; at++) {
        if (at > first && bytes[at - 1] >= bytes[at]) return null;
        places.add(bytes[at]);
      }
      rows.push(places);
    }
    for (; at < OMEGA; at++) if (bytes[at] !== 0) return null;
    return rows;
  }

  /** The high part of `r`, moved by one where the hint says so (UseHint): 0 to 15. */
  function highOf(r, hinted) {
    let low = r % (2 * GAMMA2);
    if (low > GAMMA2) low -= 2 * GAMMA2;
    let high;
    if (r - low === Q - 1) {
      high = 0;
      low -= 1;
    } else {
      high = (r - low) / (2 * GAMMA2);
    }
    if (!hinted) return high;
    return low > 0 ? (high + 1) % 16 : (high + 15) % 16;
  }

  /** Whether `signature` is the ML-DSA-65 signature of `message` with the context `context`, all bytes, by `key`. */
  function verify(key, message, signature, context = new Uint8Array(0)) {
    if (key.length !== PUBLIC_KEY || signature.length !== SIGNATURE || context.length > 255) return false;
    const challenge = signature.subarray(0, C_BYTES);
    const hints = hintsOf(signature.subarray(C_BYTES + L * Z_BYTES));
    if (!hints) return false;
    const z = [];
    for (let i = 0; i < L; i++) {
      const start = C_BYTES + i * Z_BYTES;
      const poly = unpack(signature.subarray(start, start + Z_BYTES), 20).map((value) => GAMMA1 - value);
      if (poly.some((value) => Math.abs(value) >= GAMMA1 - BETA)) return false;
      z.push(ntt(poly.map((value) => (value + Q) % Q)));
    }
    const rho = key.subarray(0, 32);
    const tr = shake(136, key).bytes(64);
    const mu = shake(136, tr, [0, context.length], context, message).bytes(64);
    const c = ntt(sampleInBall(challenge));
    const packed = new Uint8Array((K * N) / 2);
    for (let row = 0; row < K; row++) {
      const start = 32 + row * T1_BYTES;
      const t1 = ntt(unpack(key.subarray(start, start + T1_BYTES), 10).map((value) => value * (1 << D)));
      const w = new Array(N).fill(0);
      for (let column = 0; column < L; column++) {
        const a = matrixAt(rho, row, column);
        for (let j = 0; j < N; j++) w[j] = (w[j] + mul(a[j], z[column][j])) % Q;
      }
      for (let j = 0; j < N; j++) w[j] = (w[j] - mul(c[j], t1[j]) + Q) % Q;
      inverseNtt(w);
      for (let j = 0; j < N; j++) packed[(row * N + j) >> 1] |= highOf(w[j], hints[row].has(j)) << (4 * (j & 1));
    }
    const wanted = shake(136, mu, packed).bytes(C_BYTES);
    return wanted.every((byte, i) => byte === challenge[i]);
  }

  const ascii = (text) => Uint8Array.from(text, (c) => c.charCodeAt(0));
  // As the core signs a statement (crates/erevos-core/src/pqxdh.rs signed_statement, pqsign.rs):
  // the same bytes under the same context, so the apps check a release with the core they have.
  const BEFORE = ascii('erevos signed v1\0release\0');
  const CONTEXT = ascii('erevos');

  /** Whether `signature` is a release key's (`key`) of `data`, as pwa/release.mjs makes it. */
  function verifyRelease(key, data, signature) {
    const message = new Uint8Array(BEFORE.length + data.length);
    message.set(BEFORE);
    message.set(data, BEFORE.length);
    return verify(key, message, signature, CONTEXT);
  }

  return { verify, verifyRelease };
})();

module.exports = { verify, verifyRelease };
