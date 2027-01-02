// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { hmac } from '@noble/hashes/hmac.js';
import { sha1 } from '@noble/hashes/legacy.js';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { fromBase64, randomBytes, toBase64, toHex, utf8Decode, utf8Encode } from './crypto';
import { t } from './i18n';
import { XmppError } from './xmpp-base';

// Signing in to an XMPP server (RFC 6120 §6): SCRAM (RFC 5802, RFC 7677), which proves the
// password without sending it and proves the server knows it too, or PLAIN only inside TLS, for
// servers with nothing better.
//
// The -PLUS kinds also tie the sign-in to the TLS connection it runs in (channel binding, RFC 5056;
// the values come from crates/erevos-tor/src/binding.rs): someone in between, even with a
// certificate the phone accepts, has another connection to each side, and the server refuses. The
// server says which values it takes (XEP-0440). So that whoever is in between cannot just leave the
// -PLUS kinds out of the list: a server that has them and is told we saw none refuses ('y', RFC
// 5802 §6), one with XEP-0474 proves the whole list, and an account that signed in so once takes
// nothing less from then on (`needed`), until the person says so on the XMPP screen. A server with
// XEP-0474 that really gave the -PLUS kinds up proves it, and is signed in to.

export type Mechanism = 'SCRAM-SHA-256' | 'SCRAM-SHA-1' | 'PLAIN';

/** What a sign-in can be tied to, the better first: the connection's own keys (RFC 9266), or the server's certificate (RFC 5929). */
export const BINDINGS = ['tls-exporter', 'tls-server-end-point'] as const;
export type BindingKind = (typeof BINDINGS)[number];
/** The values of one connection, each where there is one. */
export type Bindings = Partial<Record<BindingKind, Uint8Array>>;

/** The condition of the errors that say someone may be in between (the XMPP screen offers to sign in all the same). */
export const IN_BETWEEN = 'in-between';

export const inBetween = () =>
  new XmppError(t('Someone may be between you and the XMPP server: the sign-in could not be tied to this connection. Nothing was signed in.'), IN_BETWEEN);

export type Offer = {
  /** The kinds the server has, as it names them. */
  mechanisms: string[];
  /** What it can tie a sign-in to (XEP-0440); null when it does not say. */
  bindings: string[] | null;
};

export type Choice = {
  mechanism: Mechanism;
  /** The kind as the server names it, with -PLUS when tied. */
  name: string;
  /** What the sign-in is tied to. */
  bound?: { kind: BindingKind; value: Uint8Array };
  /** What SCRAM says of it first: tied, `y` when we could and the server does not offer it, `n` when not. */
  flag: string;
  /** Someone may have changed the list: only a server that proves it is its own (XEP-0474) is answered. */
  prove?: true;
};

/**
 * The best way both sides know, PLAIN only over TLS; null when there is none. `values`: what this
 * connection can be tied by, missing where it cannot (a WebSocket). `needed`: this account signed in
 * tied before, so where the connection can be tied, a server that does not offer it must prove that
 * the list is its own. So must one that has the -PLUS kinds in TLS 1.3 and says it takes nothing we
 * know, not even the certificate (XEP-0440 §5); in TLS 1.2 Prosody itself says only what we cannot do.
 */
export function chooseSasl(offer: Offer, secure: boolean, values?: Bindings, needed = false): Choice | null {
  const can = values ? BINDINGS.filter((kind) => values[kind]?.length) : [];
  const plus = offer.mechanisms.some((name) => name.startsWith('SCRAM-') && name.endsWith('-PLUS'));
  // A server that does not say what it takes (from before XEP-0440) is given the connection's keys.
  const kind = can.find((one) => (offer.bindings ? offer.bindings.includes(one) : one === 'tls-exporter'));
  if (kind) {
    for (const mechanism of ['SCRAM-SHA-256', 'SCRAM-SHA-1'] as const) {
      const name = `${mechanism}-PLUS`;
      if (offer.mechanisms.includes(name)) return { mechanism, name, bound: { kind, value: values![kind]! }, flag: `p=${kind}` };
    }
  }
  const prove = (needed && !!values) || (plus && !!values?.['tls-exporter'] && !!offer.bindings && !offer.bindings.includes('tls-server-end-point'));
  const flag = can.length && !plus ? 'y' : 'n';
  for (const mechanism of ['SCRAM-SHA-256', 'SCRAM-SHA-1'] as const) if (offer.mechanisms.includes(mechanism)) return { mechanism, name: mechanism, flag, ...(prove ? { prove } : {}) };
  // PLAIN gives the password itself, and proves nothing: never for an account that was tied, also
  // where this connection cannot be.
  if (prove || needed) throw inBetween();
  return secure && offer.mechanisms.includes('PLAIN') ? { mechanism: 'PLAIN', name: 'PLAIN', flag } : null;
}

/** The username part of SCRAM's messages: '=' and ',' written as RFC 5802 asks. */
const saslName = (user: string) => user.replace(/=/g, '=3D').replace(/,/g, '=2C');

export type Sasl = {
  /** What goes in <auth>: base64, or '=' for empty. */
  first: string;
  /** Answers the server's challenge (base64) with the response (base64). */
  answer(challenge: string): string;
  /** Checks the server's last word (base64, from <success>); throws when it does not prove the password. */
  finish(success: string): void;
};

/** What the password came to for a server's salt, so that connecting again does not work it out anew: in memory only, as long as the account is there. */
export type Salted = Map<string, Uint8Array>;

function saltedOf(known: Salted | undefined, hash: typeof sha1 | typeof sha256, secret: string, salt: string, rounds: number): Uint8Array {
  const at = toHex(sha256(utf8Encode(JSON.stringify([hash.outputLen, rounds, salt, secret]))));
  const was = known?.get(at);
  if (was) return was;
  const made = pbkdf2(hash, utf8Encode(secret), fromBase64(salt), { c: rounds, dkLen: hash.outputLen });
  // The latest alone: a salt changes only with the password.
  known?.clear();
  known?.set(at, made);
  return made;
}

/** The server's list as XEP-0474 hashes it: its kinds sorted, then what it can tie a sign-in to, sorted. */
export function offerText(offer: Offer): string {
  const joined = (list: string[]) => [...list].sort().join('\x1e');
  return joined(offer.mechanisms) + (offer.bindings ? `\x1f${joined(offer.bindings)}` : '');
}

/** Starts a sign-in as `choice` says. `offer`: the list it was chosen from, held against the server's own word of it (XEP-0474). */
export function startSasl(choice: Choice, user: string, password: string, { nonce: givenNonce, offer, salted: known }: { nonce?: string; offer?: Offer; salted?: Salted } = {}): Sasl {
  const secret = password.normalize('NFKC');
  if (choice.mechanism === 'PLAIN') {
    return {
      first: toBase64(utf8Encode(`\0${user}\0${secret}`)),
      answer: () => {
        throw new Error('PLAIN has no challenge');
      },
      finish: () => undefined,
    };
  }
  const hash = choice.mechanism === 'SCRAM-SHA-256' ? sha256 : sha1;
  const nonce = givenNonce ?? toBase64(randomBytes(18)).replace(/[=,]/g, '');
  const firstBare = `n=${saslName(user)},r=${nonce}`;
  const opening = `${choice.flag},,`;
  const head = utf8Encode(opening);
  const tied = choice.bound ? new Uint8Array([...head, ...choice.bound.value]) : head;
  let serverSignature: Uint8Array | null = null;
  return {
    first: toBase64(utf8Encode(`${opening}${firstBare}`)),
    answer(challenge: string): string {
      const serverFirst = utf8Decode(fromBase64(challenge));
      const parts = Object.fromEntries(serverFirst.split(',').map((p) => [p[0], p.slice(2)]));
      const iterations = Number(parts.i);
      // `m` names something that must be understood (RFC 5802 §5.1), and nothing is defined yet.
      if (!parts.r?.startsWith(nonce) || parts.r.length <= nonce.length || !parts.s || !Number.isInteger(iterations) || 'm' in parts) {
        throw new Error(t('The XMPP server answered sign-in in a way it should not.'));
      }
      // Fewer rounds than RFC 5802 asks would let a server that was broken into learn the password quickly.
      if (iterations < 4096 || iterations > 1_000_000) throw new Error(t('The XMPP server asks for an unsafe sign-in.'));
      // The list it says it sent is not the one that came: someone changed it on its way.
      if (offer && parts.h !== undefined ? parts.h !== toBase64(hash(utf8Encode(offerText(offer)))) : choice.prove) throw inBetween();
      const salted = saltedOf(known, hash, secret, parts.s, iterations);
      const clientKey = hmac(hash, salted, utf8Encode('Client Key'));
      const storedKey = hash(clientKey);
      const finalBare = `c=${toBase64(tied)},r=${parts.r}`;
      const authMessage = utf8Encode(`${firstBare},${serverFirst},${finalBare}`);
      const signature = hmac(hash, storedKey, authMessage);
      const proof = clientKey.map((b, i) => b ^ signature[i]);
      serverSignature = hmac(hash, hmac(hash, salted, utf8Encode('Server Key')), authMessage);
      return toBase64(utf8Encode(`${finalBare},p=${toBase64(proof)}`));
    },
    finish(success: string): void {
      const text = utf8Decode(fromBase64(success || ''));
      const v = text.split(',').find((p) => p.startsWith('v='))?.slice(2);
      if (!serverSignature || !v || toBase64(serverSignature) !== v) {
        throw new Error(t('The XMPP server did not prove it knows the password: it may not be the real one.'));
      }
    },
  };
}
