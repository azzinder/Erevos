// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import android.app.KeyguardManager
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.util.Size
import android.view.Gravity
import android.widget.Button
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout

// Another camera app (Open Camera, the phone maker's) shows what it just took with the gallery it
// names for it: with the Collection on, Erevos can be that gallery (#230, idea only, our own code).
// Android asks it with REVIEW, or with REVIEW_SECURE while the phone is locked: then only the photo
// or video just taken shows, over the lock screen, and nothing of Erevos; nothing else of the phone
// either. Keep in Erevos cleans it (no place, no phone: CleanPhoto.kt, VideoClean.kt) and encrypts
// it as Share does (ShareActivity.kt), once the phone is unlocked,
// and Send to then offers the Collection, the original deleted from the gallery as the owner allows
// in Android's own window (app/share.tsx `review`). Off with the Collection (setReviewOn), so Erevos
// Lite, which has none, is never offered.
class ReviewActivity : ShareActivity() {
  override val takesAtOnce = false

  // Keep was tapped: from then on Back is Share's Cancel; before it, Back closes.
  private var taking = false

  @Deprecated("Deprecated in Java")
  override fun onBackPressed() {
    @Suppress("DEPRECATION")
    if (taking) super.onBackPressed() else finish()
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val asked = intent
    val secure = asked.action == REVIEW_SECURE
    val taken = takenOf(asked)
    if ((asked.action != REVIEW && !secure) || taken == null) {
      finish()
      return
    }
    if (secure && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) setShowWhenLocked(true)
    show(taken, asked.type ?: runCatching { contentResolver.getType(taken) }.getOrNull() ?: "")
  }

  private fun show(taken: Uri, mime: String) {
    val texts = getSharedPreferences(TEXTS, MODE_PRIVATE)
    val dp = resources.displayMetrics.density
    val picture = ImageView(this).apply {
      scaleType = ImageView.ScaleType.FIT_CENTER
      setBackgroundColor(Color.BLACK)
    }
    val buttons = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.END
      setPadding((16 * dp).toInt(), (8 * dp).toInt(), (16 * dp).toInt(), (24 * dp).toInt())
    }
    buttons.addView(Button(this, null, android.R.attr.borderlessButtonStyle).apply {
      text = texts.getString("reviewClose", null) ?: "Close"
      setTextColor(Color.rgb(0xb0, 0xb3, 0xbb))
      setOnClickListener { finish() }
    })
    buttons.addView(Button(this, null, android.R.attr.borderlessButtonStyle).apply {
      text = texts.getString("reviewKeep", null) ?: "Keep in Erevos, encrypted"
      setTextColor(Color.rgb(0x8a, 0xb4, 0xf8))
      setOnClickListener {
        isEnabled = false
        taking = true
        unlocked { take(Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, taken), taken) }
      }
    })
    val screen = FrameLayout(this).apply {
      setBackgroundColor(Color.BLACK)
      addView(picture, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
      addView(buttons, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM))
    }
    setContentView(screen)
    // Its picture as the gallery draws it, in memory only, read off the screen's thread.
    val side = maxOf(resources.displayMetrics.widthPixels, resources.displayMetrics.heightPixels).coerceAtMost(MOST_SIDE)
    Thread {
      val drawn = runCatching { pictureOf(taken, mime, side) }.getOrNull()
      runOnUiThread { if (!isFinishing && drawn != null) picture.setImageBitmap(drawn) }
    }.start()
  }

  // `then`, once the phone is unlocked: at once while it is, else after Android's own unlock, which
  // the owner may refuse; then nothing is taken.
  private fun unlocked(then: () -> Unit) {
    val keyguard = getSystemService(KeyguardManager::class.java)
    if (keyguard == null || !keyguard.isKeyguardLocked || Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      then()
      return
    }
    keyguard.requestDismissKeyguard(this, object : KeyguardManager.KeyguardDismissCallback() {
      override fun onDismissSucceeded() = then()
      override fun onDismissCancelled() = finish()
      override fun onDismissError() = finish()
    })
  }

  private fun pictureOf(taken: Uri, mime: String, side: Int): Bitmap? {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) return contentResolver.loadThumbnail(taken, Size(side, side), null)
    if (!mime.startsWith("image/")) return null
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    contentResolver.openInputStream(taken)?.use { BitmapFactory.decodeStream(it, null, bounds) }
    var sample = 1
    while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= side) sample *= 2
    return contentResolver.openInputStream(taken)?.use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = sample }) }
  }

  // The photo or video the camera names: another app's content only, as Share takes.
  private fun takenOf(asked: Intent): Uri? {
    val taken = asked.data ?: return null
    if (taken.scheme != "content") return null
    val authority = taken.authority ?: return null
    return if (authority == packageName || authority.startsWith("$packageName.")) null else taken
  }

  companion object {
    const val REVIEW = MediaStore.ACTION_REVIEW
    const val REVIEW_SECURE = MediaStore.ACTION_REVIEW_SECURE
    private const val MOST_SIDE = 2048
  }
}
