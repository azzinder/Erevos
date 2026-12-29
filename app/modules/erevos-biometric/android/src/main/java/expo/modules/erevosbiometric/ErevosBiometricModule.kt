// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosbiometric

import android.app.Activity
import android.app.KeyguardManager
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricPrompt
import android.os.Build
import android.os.CancellationSignal
import android.os.Handler
import android.os.Looper
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyPermanentlyInvalidatedException
import android.security.keystore.KeyProperties
import android.security.keystore.UserNotAuthenticatedException
import android.util.Base64
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.security.GeneralSecurityException
import java.security.KeyStore
import java.util.concurrent.Executors
import javax.crypto.AEADBadTagException
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

// Unlocking with a fingerprint or face (lock/biometric.ts), on Android 11 and later. A key in the
// Android Keystore, kept in the phone's secure area (its TEE), seals what the app gives it with
// AES-GCM. Android uses the key only right after a strong fingerprint or face check made for that
// one use, and drops it for good when fingerprints or faces are added or removed. A new key is made
// each time unlocking is turned on. The sealed data stays with the app (lock/biometric.ts), and
// nothing leaves the phone.
//
// Each use of the key is started before Android's prompt shows, and the Keystore lets only a few
// be started at once. So all of it runs on a thread of its own, never on the app's, nor on the one
// the phone's modules share; and a cipher that was started and then not used (the prompt closed,
// or only whether the key still works was asked) is let go at once (letGo, release): Android ends
// what it started only when it finds the cipher gone, and until then the next use of the key
// waits, for seconds once a few are left so. A key an older Erevos made in the phone's separate
// security chip (StrongBox) still works there, slower, until unlocking is turned off and on again.
class ErevosBiometricModule : Module() {
  private val keystore = Executors.newSingleThreadExecutor { work -> Thread(work, "erevos-biometric").apply { isDaemon = true } }
  private val main = Handler(Looper.getMainLooper())

  override fun definition() = ModuleDefinition {
    Name("ErevosBiometric")

    // Whether the phone can: Android 11 or later, with a strong fingerprint or face set up.
    Function("available") { strongCheck() == BiometricManager.BIOMETRIC_SUCCESS }

    // Why it cannot, as Android answers it (#287), for the screens to say and the debug log to keep:
    // null when it can, "never" where there is nothing to do about it (an older Android, or no such
    // sensor), "unset" with no strong fingerprint or face set up, "update" when Android wants a
    // security update first, and "held-" with Android's own number for the rest: the sensor did not
    // answer, or the phone does not let apps use it.
    Function("why") {
      when (val said = strongCheck()) {
        BiometricManager.BIOMETRIC_SUCCESS -> null
        null, BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE -> "never"
        BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED -> "unset"
        BiometricManager.BIOMETRIC_ERROR_SECURITY_UPDATE_REQUIRED -> "update"
        else -> "held-$said"
      }
    }

    // "none" with no key, "invalidated" once Android has dropped it, "valid" while it works, and
    // "unknown" when that cannot be told now: while the phone itself is locked (an Erevos call
    // shows over the lock screen, and keys made before #167 work only on an unlocked phone), or when the
    // Keystore did not answer. Only "none" and "invalidated" turn unlocking off here; a key that
    // stays "unknown" because it is broken is found out when it is used (open, below).
    // Starting a cipher needs no fingerprint, and tells whether the key still works; it is let go
    // at once. Asked only where the setting shows (Lock), never by the password screen, whose
    // button needs nothing of the Keystore (lock/biometric.ts biometricOffered).
    AsyncFunction("keyState") { promise: Promise ->
      keystore.execute {
        val state = keyStateNow()
        letGo()
        promise.resolve(state)
      }
    }

    // Makes a new key in place of any before it, asks for a fingerprint or face, and seals `data`
    // (base64) with it: resolves with the IV and the sealed data, both base64.
    AsyncFunction("seal") { data: String, title: String, cancel: String, promise: Promise ->
      keystore.execute {
        val cipher = try {
          Cipher.getInstance(TRANSFORMATION).apply { init(Cipher.ENCRYPT_MODE, newKey()) }
        } catch (e: Exception) {
          promise.reject(notUsable(e), kindOf("new", e), e)
          letGo()
          return@execute
        }
        authenticate(cipher, title, cancel, promise) { done ->
          val sealed = done.doFinal(Base64.decode(data, Base64.NO_WRAP))
          mapOf("iv" to encode(done.iv), "data" to encode(sealed))
        }
      }
    }

    // Asks for a fingerprint or face and opens what `seal` gave: resolves with the data, base64.
    // Rejects with "invalidated" when the key is gone, Android dropped it, or it does not open what
    // was sealed, and "cancelled" when the prompt was closed. Otherwise with Android's own words:
    // "unusable" when the key could not be used on an unlocked phone (the Keystore did not answer,
    // or the key is broken in a way Android does not call invalidated), and "failed" for the rest
    // (the phone itself locked, the prompt saying no). "invalidated" turns unlocking off at once,
    // "unusable" only after a few in a row (lock/biometric.ts): a broken key never gets better.
    AsyncFunction("open") { iv: String, data: String, title: String, cancel: String, promise: Promise ->
      keystore.execute {
        val cipher = try {
          val key = storedKey()
          if (key == null) {
            promise.reject("invalidated", "No key", null)
            return@execute
          }
          Cipher.getInstance(TRANSFORMATION).apply {
            init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(TAG_BITS, Base64.decode(iv, Base64.NO_WRAP)))
          }
        } catch (e: KeyPermanentlyInvalidatedException) {
          promise.reject("invalidated", e.message, e)
          letGo()
          return@execute
        } catch (e: Exception) {
          // The phone is locked: keys made before #167 work only on an unlocked phone, so this says nothing of it.
          // Unlocked: the Keystore did not answer, or the key is broken.
          promise.reject(notUsable(e), kindOf("start", e), e)
          letGo()
          return@execute
        }
        authenticate(cipher, title, cancel, promise) { done -> encode(done.doFinal(Base64.decode(data, Base64.NO_WRAP))) }
      }
    }

    // Removes the key: what it sealed can never be opened again.
    Function("forget") {
      try {
        KeyStore.getInstance(KEYSTORE).apply { load(null) }.deleteEntry(ALIAS)
      } catch (e: GeneralSecurityException) {
        // Nothing to remove.
      }
      null
    }
  }

  // What Android says of a strong fingerprint or face check now: null where it cannot be asked.
  private fun strongCheck(): Int? {
    val context = appContext.reactContext
    if (context == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return null
    return context.getSystemService(BiometricManager::class.java)?.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG)
  }

  // Shows Android's own fingerprint and face prompt for this one use of the cipher, and resolves
  // with what `use` makes of it once the check passes.
  private fun authenticate(cipher: Cipher, title: String, cancel: String, promise: Promise, use: (Cipher) -> Any?) {
    val activity: Activity? = appContext.currentActivity
    if (activity == null) {
      promise.reject("failed", "Erevos is not showing", null)
      release(cipher)
      return
    }
    activity.runOnUiThread {
      val executor = activity.mainExecutor
      val signal = CancellationSignal()
      var settled = false
      fun settle(body: () -> Unit) {
        if (!settled) {
          settled = true
          body()
        }
      }
      val prompt = BiometricPrompt.Builder(activity)
        .setTitle(title)
        .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
        // A face seen opens at once, without a further tap to confirm it (#220).
        .setConfirmationRequired(false)
        .setNegativeButton(cancel, executor) { _, _ ->
          settle { promise.reject("cancelled", "Cancelled", null) }
          release(cipher)
        }
        .build()
      val callback = object : BiometricPrompt.AuthenticationCallback() {
        override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
          settle {
            val done = result.cryptoObject?.cipher ?: cipher
            try {
              promise.resolve(use(done))
            } catch (e: AEADBadTagException) {
              // The data was not sealed by this key.
              promise.reject("invalidated", e.message, e)
            } catch (e: KeyPermanentlyInvalidatedException) {
              promise.reject("invalidated", e.message, e)
            } catch (e: Exception) {
              // The check passed and the key still did not do its work.
              promise.reject(notUsable(e), kindOf("use", e), e)
            }
          }
        }

        override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
          settle {
            val cancelled = errorCode == BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED ||
              errorCode == BiometricPrompt.BIOMETRIC_ERROR_CANCELED
            promise.reject(if (cancelled) "cancelled" else "failed", errString.toString(), null)
          }
          release(cipher)
        }
      }
      try {
        prompt.authenticate(BiometricPrompt.CryptoObject(cipher), signal, executor, callback)
      } catch (e: Exception) {
        settle { promise.reject("failed", e.message, e) }
        release(cipher)
      }
    }
  }

  // Whether the key is there and still works (keyState, above). The cipher it starts is its own,
  // gone when it returns, so that letGo finds it.
  private fun keyStateNow(): String {
    val locked = phoneLocked()
    return try {
      val key = storedKey()
      when {
        key == null -> "none"
        locked -> "unknown"
        else -> {
          Cipher.getInstance(TRANSFORMATION).init(Cipher.ENCRYPT_MODE, key)
          "valid"
        }
      }
    } catch (e: KeyPermanentlyInvalidatedException) {
      "invalidated"
    } catch (e: Exception) {
      // The Keystore did not answer, in whatever way: the one who asked still gets an answer.
      "unknown"
    }
  }

  // A cipher started and not used keeps what it started in the Keystore until Android finds the
  // cipher itself gone, which it looks for only now and then. Asked to look now: nothing else ends
  // it, as a cipher cannot be told to stop.
  @Suppress("DEPRECATION")
  private fun letGo() {
    runCatching {
      Runtime.getRuntime().gc()
      System.runFinalization()
    }
  }

  // A cipher whose prompt closed with nothing opened. Android's prompt keeps hold of the cipher for
  // as long as the phone's own side keeps the prompt, which can be long, so waiting for the cipher
  // to be gone is not enough. It is given another key first, one that is not in the Keystore: with
  // that it puts down what it had started there, which is then let go. A little later, so that
  // the prompt closes smoothly; the next use of the key does not wait for it.
  private fun release(cipher: Cipher) {
    main.postDelayed({
      keystore.execute {
        runCatching { cipher.init(Cipher.ENCRYPT_MODE, SecretKeySpec(ByteArray(KEY_BYTES), KeyProperties.KEY_ALGORITHM_AES)) }
        letGo()
      }
    }, LET_GO_AFTER_MS)
  }

  // Whether the phone itself is locked now: keys made before #167 work only on an unlocked phone.
  private fun phoneLocked(): Boolean =
    appContext.reactContext?.getSystemService(KeyguardManager::class.java)?.isDeviceLocked == true

  private fun storedKey(): SecretKey? {
    val store = KeyStore.getInstance(KEYSTORE).apply { load(null) }
    return store.getKey(ALIAS, null) as? SecretKey
  }

  // A 256-bit AES key that only a strong fingerprint or face check opens, for each single use, and
  // that Android drops when fingerprints or faces change. Not also «only while the phone is
  // unlocked» (#167): with that, the Keystore can count the phone locked while it shows unlocked,
  // and then refuses even a new key at once, before any prompt (GrapheneOS, build 130); the check
  // for each use already needs the finger or face, and Android's prompt does not show on a locked
  // phone. Keys made before keep that rule until unlocking is turned off and on. In the phone's secure area (TEE), not in its separate security chip (StrongBox) where
  // it has one: the chip took a moment or more to start each use, and Android's prompt waited for
  // it (#76). The fingerprint or face check that lets the key be used is made in the secure area
  // all the same, and the chip takes the secure area's word for it, so the chip kept this key no
  // safer.
  private fun newKey(): SecretKey {
    val spec = KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
      .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
      .setKeySize(256)
      .setUserAuthenticationRequired(true)
      .setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG)
      .setInvalidatedByBiometricEnrollment(true)
      .build()
    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE)
    generator.init(spec)
    return generator.generateKey()
  }

  // Why the key did not do its work. "failed" while the phone itself is locked (keys made before #167 work only
  // on an unlocked phone, so this says nothing of it). "unconfirmed" when the Keystore said it never
  // heard of a fingerprint or face check («User not authenticated», #167), straight or wrapped in
  // another error as doFinal does: the key itself is fine, so this is never counted against it and
  // another try may well work. "unusable" for the rest: the Keystore did not answer, or the key is
  // broken.
  private fun notUsable(e: Exception): String {
    if (phoneLocked()) return "failed"
    var cause: Throwable? = e
    while (cause != null) {
      if (cause is UserNotAuthenticatedException) return "unconfirmed"
      if (cause.message?.contains("not authenticated", ignoreCase = true) == true) return "unconfirmed"
      cause = cause.cause.takeIf { it !== cause }
    }
    return "unusable"
  }

  // What went wrong, for the debug log: the step ("new" key, "start" of the cipher before any prompt,
  // "use" after the check passed), then the kinds of error by name, small letters and no
  // "Exception", with the Keystore's own number where it gives one: never Android's English words,
  // which the screens replace with their own (modules/erevos-biometric/index.ts, #167). Only small
  // letters, digits and dashes, which is all the debug log keeps (lib/debug-log.ts).
  private fun kindOf(step: String, e: Exception): String {
    val kinds = generateSequence<Throwable>(e) { it.cause.takeIf { cause -> cause !== it } }.take(3).map { kind ->
      val name = kind.javaClass.simpleName.removeSuffix("Exception").lowercase().filter { it in 'a'..'z' || it in '0'..'9' }
      val code = if (Build.VERSION.SDK_INT >= 33 && kind is android.security.KeyStoreException) "${kind.numericErrorCode}" else ""
      listOf(name, code).filter { it.isNotEmpty() }.joinToString("-")
    }
    return (sequenceOf(step) + kinds).filter { it.isNotEmpty() }.joinToString("-").take(40).trimEnd('-')
  }

  private fun encode(bytes: ByteArray): String = Base64.encodeToString(bytes, Base64.NO_WRAP)

  private companion object {
    const val KEYSTORE = "AndroidKeyStore"
    const val ALIAS = "erevos.biometric"
    const val TRANSFORMATION = "AES/GCM/NoPadding"
    const val TAG_BITS = 128
    const val KEY_BYTES = 32
    const val LET_GO_AFTER_MS = 600L
  }
}
