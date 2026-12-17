// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import android.annotation.SuppressLint
import android.content.Context
import android.util.Base64
import android.util.Size
import android.view.ViewGroup
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.CameraState
import androidx.camera.core.UseCase
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.Observer
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import java.nio.ByteBuffer
import java.nio.charset.CharacterCodingException
import java.nio.charset.CodingErrorAction
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import zxingcpp.BarcodeReader

/**
 * Erevos's own QR scanner (#233, components/qr-scan.tsx): what the back camera sees, read as it
 * comes, frame by frame, with zxing-cpp (#234), until a QR code is found. No photo is taken and
 * nothing is written anywhere, not even in the cache: each frame is read in memory and let go, and
 * the camera is no other app's.
 *
 * Each frame is read with one of two thresholds in turn (one by the light around each point, one
 * by the whole picture's), light on dark too, and smaller when it is large; a code is told once
 * (onCode), with its words, its bytes as written, and, for a code that is one of several (a paper
 * message in parts, #235), which one of how many. JavaScript decides when it has what it wants.
 *
 * The picture is drawn on a TextureView, inside the window, so a window kept out of screenshots
 * keeps it out too.
 */
@SuppressLint("ViewConstructor")
class ScanView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true

  private val main = ContextCompat.getMainExecutor(context)
  private val owner: LifecycleOwner?
    get() = appContext.currentActivity as? LifecycleOwner

  private val preview = PreviewView(context).apply {
    implementationMode = PreviewView.ImplementationMode.COMPATIBLE
    scaleType = PreviewView.ScaleType.FILL_CENTER
  }

  private val onReady by EventDispatcher()
  private val onFail by EventDispatcher()
  private val onCode by EventDispatcher()

  /** The light by the lens, for a code in the dark. */
  var torch = false
    set(value) {
      field = value
      camera?.cameraControl?.enableTorch(value)
    }

  private var provider: ProcessCameraProvider? = null
  private var camera: Camera? = null
  // Its own use cases and watcher only: Erevos's own camera, if it is open under the scanner, stays.
  private var bound: Array<UseCase> = emptyArray()
  private var watching: Observer<CameraState>? = null
  private var starting = false
  @Volatile private var gone = false
  private var told = false

  // One thread reads the frames, one at a time; a frame that comes while one is read is dropped.
  private val reading: ExecutorService = Executors.newSingleThreadExecutor()
  private val reader = BarcodeReader(
    BarcodeReader.Options().apply {
      formats = setOf(BarcodeReader.Format.QR_CODE)
      tryHarder = true
      tryRotate = true
      tryInvert = true
      tryDownscale = true
    },
  )
  @Volatile private var frames = 0L

  // The codes told already, by their bytes: each is told once while the view lasts.
  private val seen = HashSet<String>()

  init {
    addView(preview, LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    start()
  }

  private fun start() {
    if (starting || gone) return
    starting = true
    val future = ProcessCameraProvider.getInstance(context)
    future.addListener({
      val p = try {
        future.get()
      } catch (e: Throwable) {
        fail(e.message ?: "The camera could not be opened")
        return@addListener
      }
      provider = p
      try {
        bind(p)
      } catch (e: Throwable) {
        fail(e.message ?: "The camera could not be opened. Another app may be using it.")
      }
    }, main)
  }

  private fun bind(p: ProcessCameraProvider) {
    if (gone) return
    val owner = owner ?: throw IllegalStateException("No screen to show the camera on")
    val shown = Preview.Builder().build()
    shown.surfaceProvider = preview.surfaceProvider
    // About full HD: enough points for a dense code on paper, few enough to read many a second.
    val analysis = ImageAnalysis.Builder()
      .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
      .setResolutionSelector(
        ResolutionSelector.Builder()
          .setResolutionStrategy(ResolutionStrategy(Size(1920, 1080), ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER))
          .build(),
      )
      .build()
    analysis.setAnalyzer(reading) { image ->
      image.use { frame ->
        if (gone) return@use
        frames += 1
        reader.options.binarizer = if (frames % 2L == 0L) BarcodeReader.Binarizer.LOCAL_AVERAGE else BarcodeReader.Binarizer.GLOBAL_HISTOGRAM
        val found = try {
          reader.read(frame)
        } catch (_: Throwable) {
          emptyList()
        }
        for (code in found) {
          if (code.error != null) continue
          val bytes = code.bytes ?: continue
          if (bytes.isEmpty()) continue
          val key = Base64.encodeToString(bytes, Base64.NO_WRAP)
          val said = mapOf(
            "text" to wordsOf(bytes, code.text),
            "bytes" to key,
            "count" to code.sequenceSize,
            "index" to code.sequenceIndex,
            "id" to (code.sequenceId ?: ""),
          )
          main.execute {
            if (!gone && seen.add(key)) onCode(said)
          }
        }
      }
    }
    if (bound.isNotEmpty()) p.unbind(*bound)
    val cases = arrayOf<UseCase>(shown, analysis)
    val cam = p.bindToLifecycle(owner, CameraSelector.DEFAULT_BACK_CAMERA, *cases)
    bound = cases
    camera = cam
    cam.cameraControl.enableTorch(torch)
    val watch = Observer<CameraState> { state ->
      if (state.type == CameraState.Type.OPEN && !told) {
        told = true
        onReady(mapOf("torch" to cam.cameraInfo.hasFlashUnit()))
      }
      state.error?.let { error ->
        if (state.type == CameraState.Type.CLOSED || error.type == CameraState.ErrorType.CRITICAL) {
          fail("The camera stopped. Another app may be using it.")
        }
      }
    }
    watching = watch
    cam.cameraInfo.cameraState.observe(owner, watch)
  }

  private fun fail(message: String) {
    starting = false
    if (!gone) onFail(mapOf("message" to message))
  }

  /** The view goes: the camera is let go, and no frame is read any more. */
  fun release() {
    gone = true
    watching?.let { camera?.cameraInfo?.cameraState?.removeObserver(it) }
    watching = null
    camera = null
    if (bound.isNotEmpty()) runCatching { provider?.unbind(*bound) }
    bound = emptyArray()
    reading.shutdown()
  }

  companion object {
    /**
     * A code's words: its bytes as UTF-8, as Erevos writes its own (a code that says no character
     * set is read so), else the words zxing-cpp made of them by what the code says.
     */
    fun wordsOf(bytes: ByteArray, made: String?): String = try {
      Charsets.UTF_8.newDecoder()
        .onMalformedInput(CodingErrorAction.REPORT)
        .onUnmappableCharacter(CodingErrorAction.REPORT)
        .decode(ByteBuffer.wrap(bytes))
        .toString()
    } catch (_: CharacterCodingException) {
      made ?: ""
    }
  }
}
