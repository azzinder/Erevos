// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import android.content.Context
import android.view.View
import android.view.WindowManager
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import java.util.WeakHashMap

/**
 * Put by a pass's barcode (components/collection-pass.tsx), and by every QR code Erevos shows to be
 * read (components/QrCode.tsx, #237): while it shows, the screen stays on and
 * is as bright as it goes, so a scanner at a gate or a door reads the barcode; once it is gone (the
 * pass closed, another file shown), the screen dims and goes off again as the phone sets.
 *
 * Both are kept on the window the barcode is drawn in, not on Erevos's own: the Collection's viewer
 * is a window of its own over Erevos's (React Native's Modal), and the window it covers does not
 * count. The brightness is set on the attributes that window keeps (its root view's), so the
 * viewer's own later changes to its window keep it too.
 */
class PassLight(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private var lit: View? = null

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    keepScreenOn = true
    val root = rootView
    lit = root
    val count = shown[root] ?: 0
    shown[root] = count + 1
    if (count == 0) bright(root, WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_FULL)
  }

  override fun onDetachedFromWindow() {
    lit?.let { root ->
      val count = (shown[root] ?: 1) - 1
      if (count > 0) {
        shown[root] = count
      } else {
        shown.remove(root)
        bright(root, WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE)
      }
    }
    lit = null
    keepScreenOn = false
    super.onDetachedFromWindow()
  }

  // The brightness of the window `root` is the top of: its own attributes changed, then applied.
  private fun bright(root: View, level: Float) {
    val params = root.layoutParams as? WindowManager.LayoutParams ?: return
    val windows = context.getSystemService(Context.WINDOW_SERVICE) as? WindowManager ?: return
    params.screenBrightness = level
    try {
      windows.updateViewLayout(root, params)
    } catch (_: RuntimeException) {
      // The window is already going: nothing to light or dim.
    }
  }

  companion object {
    // How many barcodes show in each window, by its root view: it dims once none is left.
    private val shown = WeakHashMap<View, Int>()
  }
}
