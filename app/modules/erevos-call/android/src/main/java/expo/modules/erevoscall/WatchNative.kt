// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscall

// The Erevos core for the watcher (WatchService), in its own process: a channel to a relay's own key
// (crates/erevos-ffi channel_crypt, relay_channel_keys, seal_public), and nothing else of it. Each
// throws IllegalArgumentException when it cannot do it, as for a relay that did not prove its key.
internal object WatchNative {
  init {
    System.loadLibrary("erevos_ffi")
  }

  /** The public key of a fresh 32-byte secret, for the hello. */
  @JvmStatic external fun sealPublic(secret: ByteArray): ByteArray

  /** Both ways' keys once `answer` proves the relay holds `relayKey`'s secret; post-quantum, the ciphertext after them. */
  @JvmStatic external fun relayChannelKeys(relayKey: ByteArray, secret: ByteArray, answer: ByteArray): ByteArray

  /** One message sealed (`seal` [1]) or opened ([0]) under a way's key, its nonce the 8-byte little-endian count. */
  @JvmStatic external fun channelCrypt(key: ByteArray, count: ByteArray, seal: ByteArray, data: ByteArray): ByteArray
}
