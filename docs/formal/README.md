<!--
SPDX-FileCopyrightText: 2026 azzinder
SPDX-License-Identifier: AGPL-3.0-or-later
Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.
-->

# Models of Erevos's own protocols, checked by a program

Three parts of Erevos are its own design, or its own way of a known one: the post-quantum ratchet, the pairing by a
code of 8 digits, and the channel to a server. Here each is written down for
[ProVerif](https://bblanche.gitlabpages.inria.fr/proverif/), which looks for a way for somebody who reads, keeps, changes and
makes messages to break what it should keep, over any number of conversations.

**This is not an audit, and Erevos is not audited.** The models were written by those who write Erevos. They say that the
design, as written here, keeps what each query asks. They say nothing of the code: of a mistake in it, of what it leaks by
timing, or of whether the model and the code are the same. Where they differ the code is what runs.

To run all of it, with ProVerif 2.05: `docs/formal/run.sh`, or `docs/formal/run.sh /path/to/proverif`. It compares what comes out
with [expected.txt](expected.txt) and takes a few seconds. `is true` is a proof. `cannot be proved` or `is false` is expected only where
a query asks that the end of the protocol is never reached, or is said to fail.

## The post-quantum ratchet ([spqr.md](../spqr.md), `crates/erevos-core/src/spqr.rs`)

| File | Who attacks | What holds |
| --- | --- | --- |
| [pq-ratchet-1-whole.pv](pq-ratchet-1-whole.pv) | reads and changes all, learned nothing | each epoch's key is the same on both sides and unknown to others; what a side believes, the other sent |
| [pq-ratchet-2-recorded.pv](pq-ratchet-2-recorded.pv) | keeps all, knows every classic key from the start | each epoch's key is unknown |
| [pq-ratchet-3-copied.pv](pq-ratchet-3-copied.pv) | as 2, and has both phones' secrets of one epoch | the key of the epoch after next is unknown again, and those after it. The next one's is not |
| [pq-ratchet-4-later.pv](pq-ratchet-4-later.pv) | learns all classic keys once the first key was made, and changes what goes | as in 1, from the moment a side heard the other past epoch 0 |
| [pq-ratchet-5-healed.pv](pq-ratchet-5-healed.pv) | knows the classic keys and an epoch's key, and after one epoch made unseen changes what goes | later keys are the same and unknown; what a side believes, the other sent, but in the epoch whose key came out |

**What it found.** Until this model, a side past epoch 0 refused packets of the older kind, but not ones of the
post-quantum kind that said «epoch 0», for as long as that epoch's key was kept (8 epochs). Epoch 0 has no post-quantum key,
so whoever had learned the classic keys could still write in the other's name. That takes a copy of a phone's keys and a
computer that breaks X25519, or a place between the two right after the copy. It is closed, and `run.sh` also runs 4 as it was before, where that query
fails. A piece of a key was also taken from a message of any kept epoch, which could stop the ratchet where it stood, though never give its keys: closed too.

**Left open, as 5 says:** in an epoch whose key came out, and with the classic keys, messages can be made for as long as
that key is kept for late ones, 8 epochs at most.

**Not in it:** the double ratchet and PQXDH themselves (`classic` stands for all they give; for Signal's PQXDH see
[Bhargavan and others](https://www.usenix.org/conference/usenixsecurity24/presentation/bhargavan)), so nothing is shown here of a message
coming twice, which the double ratchet refuses; the keys in pieces; a start over after a backup; more than four
epochs, as they are written out one by one, each like the one two before it; how long a message is.

## The code of 8 digits (`crates/erevos-core/src/cpace.rs`, `app/lib/pair-code.ts`)

| File | What holds |
| --- | --- |
| [pair-code-1-links.pv](pair-code-1-links.pv) | without the code, both contact links stay between the two phones, and each takes the other's own, once, in the same run |
| [pair-code-2-guess.pv](pair-code-2-guess.pv) | nothing read, or answered by a phone, says at home which code is right: each guess needs a phone, and a phone takes three |

**Not in it:** the guesses a phone does take, 3 in 100,000 (the first 3 digits are no secret); the «wrong» word, the time a code lasts
and the Nostr wraps around it all; the group beyond `a·(b·G) = b·(a·G)`.

## The channel to a server (`crates/erevos-core/src/relay_channel.rs`)

| File | Who attacks | What holds |
| --- | --- | --- |
| [server-channel-1-key.pv](server-channel-1-key.pv) | in between, and gets the server's own key later | what went before stays unknown; the phone goes on only with the server whose key it has, and hears only it |
| [server-channel-2-recorded.pv](server-channel-2-recorded.pv) | the same, and every X25519 secret comes out later | the same, by ML-KEM alone |

**Not in it:** the older channel with no ML-KEM, and a phone and a server talked down to it by somebody in between: the phone asks for
the newer in the open, so that can be refused in its name. The app takes the older from no server that gave it the newer since
the app started; from another it does, and then the channel is as before, X25519 alone. Nor the order of the messages after the
first, which their count keeps.
