// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscall

import java.math.BigInteger
import java.security.AlgorithmParameters
import java.security.GeneralSecurityException
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.PublicKey
import java.security.SecureRandom
import java.security.interfaces.ECPrivateKey
import java.security.interfaces.ECPublicKey
import java.security.spec.ECGenParameterSpec
import java.security.spec.ECParameterSpec
import java.security.spec.ECPoint
import java.security.spec.ECPrivateKeySpec
import java.security.spec.ECPublicKeySpec
import javax.crypto.Cipher
import javax.crypto.KeyAgreement
import javax.crypto.Mac
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

// Opening a push the relay encrypted for this phone (crates/erevos-relay/src/push.rs `encrypt`):
// RFC 8291, one aes128gcm record (RFC 8188), with a P-256 key and an authentication secret of the
// phone's own for each push address (PushApp). Plain Java only: it was tried outside Android on
// RFC 8291's own example (Appendix A) and on a push the relay encrypted.
object WebPushOpen {
  private const val POINT = 65
  private const val SCALAR = 32
  const val AUTH = 16

  private val curve: ECParameterSpec by lazy {
    AlgorithmParameters.getInstance("EC")
      .apply { init(ECGenParameterSpec("secp256r1")) }
      .getParameterSpec(ECParameterSpec::class.java)
  }

  /** A push address's keys: the private scalar, the public point (uncompressed) and the authentication secret. */
  class Keys(val private: ByteArray, val public: ByteArray, val auth: ByteArray)

  /** New keys for a push address. */
  fun newKeys(random: SecureRandom = SecureRandom()): Keys {
    val generator = KeyPairGenerator.getInstance("EC")
    generator.initialize(ECGenParameterSpec("secp256r1"), random)
    val pair = generator.generateKeyPair()
    val auth = ByteArray(AUTH).also { random.nextBytes(it) }
    return Keys(fixed((pair.private as ECPrivateKey).s), point((pair.public as ECPublicKey).w), auth)
  }

  private fun point(w: ECPoint): ByteArray = byteArrayOf(4) + fixed(w.affineX) + fixed(w.affineY)

  private fun fixed(n: BigInteger): ByteArray {
    val bytes = n.toByteArray()
    return when {
      bytes.size == SCALAR -> bytes
      bytes.size > SCALAR -> bytes.copyOfRange(bytes.size - SCALAR, bytes.size)
      else -> ByteArray(SCALAR - bytes.size) + bytes
    }
  }

  private fun publicKey(point: ByteArray): PublicKey? {
    if (point.size != POINT || point[0] != 4.toByte()) return null
    val w = ECPoint(BigInteger(1, point.copyOfRange(1, 33)), BigInteger(1, point.copyOfRange(33, POINT)))
    return try {
      KeyFactory.getInstance("EC").generatePublic(ECPublicKeySpec(w, curve))
    } catch (e: GeneralSecurityException) {
      null
    }
  }

  /** What `body` says, opened with `keys`, or null when it was not encrypted for them, or is not one whole record. */
  fun open(keys: Keys, body: ByteArray): ByteArray? {
    // The salt, the record size, the key id's length and the key id: the relay's key for this push.
    val head = 16 + 4 + 1
    if (body.size < head + POINT + 17 || (body[20].toInt() and 0xff) != POINT) return null
    val salt = body.copyOfRange(0, 16)
    val theirs = body.copyOfRange(head, head + POINT)
    val relay = publicKey(theirs) ?: return null
    return try {
      val own = KeyFactory.getInstance("EC").generatePrivate(ECPrivateKeySpec(BigInteger(1, keys.private), curve))
      val shared = KeyAgreement.getInstance("ECDH").run {
        init(own)
        doPhase(relay, true)
        generateSecret()
      }
      val keyed = hmac(keys.auth, shared)
      val ikm = hmac(keyed, "WebPush: info\u0000".toByteArray() + keys.public + theirs + byteArrayOf(1))
      val prk = hmac(salt, ikm)
      val cek = hmac(prk, "Content-Encoding: aes128gcm\u0000".toByteArray() + byteArrayOf(1)).copyOf(16)
      val nonce = hmac(prk, "Content-Encoding: nonce\u0000".toByteArray() + byteArrayOf(1)).copyOf(12)
      val record = Cipher.getInstance("AES/GCM/NoPadding").run {
        init(Cipher.DECRYPT_MODE, SecretKeySpec(cek, "AES"), GCMParameterSpec(128, nonce))
        doFinal(body, head + POINT, body.size - head - POINT)
      }
      // The last record's delimiter (2), then any padding (zeros).
      var end = record.size
      while (end > 0 && record[end - 1] == 0.toByte()) end--
      if (end == 0 || record[end - 1] != 2.toByte()) null else record.copyOf(end - 1)
    } catch (e: GeneralSecurityException) {
      null
    }
  }

  private fun hmac(key: ByteArray, data: ByteArray): ByteArray =
    Mac.getInstance("HmacSHA256").run {
      init(SecretKeySpec(key, "HmacSHA256"))
      doFinal(data)
    }
}
