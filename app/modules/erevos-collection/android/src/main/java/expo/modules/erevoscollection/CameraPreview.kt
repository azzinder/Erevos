// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.media.MediaActionSound
import android.graphics.Bitmap
import android.graphics.Rect
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CaptureRequest
import android.view.TextureView
import android.view.View
import android.net.Uri
import android.util.Range
import android.util.Rational
import android.view.OrientationEventListener
import android.view.Surface
import android.view.ViewGroup
import androidx.annotation.OptIn
import androidx.camera.camera2.interop.Camera2CameraControl
import androidx.camera.camera2.interop.Camera2CameraInfo
import androidx.camera.camera2.interop.CaptureRequestOptions
import androidx.camera.camera2.interop.ExperimentalCamera2Interop
import androidx.camera.core.Camera
import androidx.camera.core.CameraInfo
import androidx.camera.core.CameraSelector
import androidx.camera.core.CameraState
import androidx.camera.core.DynamicRange
import androidx.camera.core.FocusMeteringAction
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.core.UseCaseGroup
import androidx.camera.core.ViewPort
import androidx.camera.core.resolutionselector.AspectRatioStrategy
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.extensions.ExtensionMode
import androidx.camera.extensions.ExtensionsManager
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.video.FallbackStrategy
import androidx.camera.video.FileOutputOptions
import androidx.camera.video.Quality
import androidx.camera.video.QualitySelector
import androidx.camera.video.Recorder
import androidx.camera.video.Recording
import androidx.camera.video.VideoCapture
import androidx.camera.video.VideoRecordEvent
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleOwner
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.Promise
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import java.io.File
import java.util.UUID
import java.util.concurrent.TimeUnit

/**
 * Erevos's own camera (components/erevos-camera.tsx), with Android's CameraX: what the lens sees,
 * a photo taken into memory, a video recorded, and what the phone's maker offers through CameraX
 * Extensions where this phone has them: night, HDR, portrait (bokeh) and auto. The Extensions are
 * the phone's own: they run on the phone, from its system, and nothing of them is in Erevos.
 *
 * A photo never touches the storage: it comes as JPEG bytes into memory, is drawn anew with
 * nothing but its picture (CleanPhoto.kt), and those bytes go to JavaScript, which encrypts them
 * into the Collection. A video is recorded into the app's cache, in its folder "Camera" (an MP4
 * needs a file to be written), which JavaScript encrypts and deletes at once; a video that fails is deleted here.
 *
 * The picture is drawn on a TextureView, inside the window, so the Collection's FLAG_SECURE keeps
 * it out of screenshots too.
 */
@SuppressLint("ViewConstructor")
class CameraPreview(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true

  private val main = ContextCompat.getMainExecutor(context)
  private val owner: LifecycleOwner?
    get() = appContext.currentActivity as? LifecycleOwner

  // The picture fills the whole screen, with no black bands, and a photo or a video keeps exactly
  // what it shows (his card 12-12): the use cases are bound with the screen's ViewPort (bind), so
  // nothing is taken that was not seen. The sensor's 4:3 (16:9 for videos) is cut to the screen's
  // shape: on a 20:9 phone a photo keeps 60% of the sensor's width, a video 80%. The preview's own
  // metering points follow the fill, so a tap still focuses where it lands.
  private val preview = PreviewView(context).apply {
    implementationMode = PreviewView.ImplementationMode.COMPATIBLE
    scaleType = PreviewView.ScaleType.FILL_CENTER
  }

  private val onReady by EventDispatcher()
  private val onFail by EventDispatcher()
  private val onProcessing by EventDispatcher()
  private val onHistogram by EventDispatcher()

  /** "back" or "front". */
  var facing = "back"
    set(value) {
      if (field != value) dirty = true
      field = value
    }

  /** "photo" or "video". */
  var mode = "photo"
    set(value) {
      if (field != value) dirty = true
      field = value
    }

  /** A photo's Extension: "none", "night", "hdr", "bokeh" or "auto"; "none" where the phone has not that one. */
  var effect = "none"
    set(value) {
      if (field != value) dirty = true
      field = value
    }

  /** A video's quality: "720p", "1080p" or "2160p", or the nearest the phone has. */
  var quality = "1080p"
    set(value) {
      if (field != value) dirty = true
      field = value
    }

  /** A video in HDR (HLG, 10-bit), where the phone records it. */
  var hdrVideo = false
    set(value) {
      if (field != value) dirty = true
      field = value
    }

  /** A photo's flash: "off", "on" or "auto". */
  var flash = "off"
    set(value) {
      field = value
      imageCapture?.flashMode = flashMode()
    }

  /** The light, while a video is filmed. */
  var torch = false
    set(value) {
      field = value
      applyTorch()
    }

  /**
   * Macro (#230): where the phone shows a back camera of its own that focuses nearer than the main
   * one, that camera, with its own continuous focus. Where the nearest is the main camera itself
   * (or its wide lens, zoom below 1), there is no Macro: it focuses near by itself. Never with an
   * Extension.
   */
  var macro = false
    set(value) {
      if (field != value) dirty = true
      field = value
    }

  /**
   * Ultra HDR (#230): a photo whose JPEG carries, beside its usual picture, how much brighter each
   * part of it really was (a gain map), for screens that show HDR; every other screen and app shows
   * the usual picture. Where the camera makes them; never with RAW.
   */
  var ultraHdr = true
    set(value) {
      if (field != value) dirty = true
      field = value
    }

  /**
   * RAW (#230): each photo also as the sensor saw it (a DNG), beside its JPEG, where the camera
   * gives both at once. Never with an Extension.
   */
  var raw = false
    set(value) {
      if (field != value) dirty = true
      field = value
    }

  /**
   * Night of Erevos's own (#230), for a camera without the maker's Night: each photo is
   * STACK_PHOTOS taken one after another and merged into one (NightMerge.kt). Never with an
   * Extension, RAW or Ultra HDR.
   */
  var stack = false
    set(value) {
      if (field != value) dirty = true
      field = value
    }

  /** Pro (#230) is open: the camera without an Extension, so that what is set by hand below holds. */
  var pro = false
    set(value) {
      if (field != value) dirty = true
      field = value
    }

  /**
   * Pro (#230), each by hand or 0 (or below 0 for the focus) for the camera's own: the sensor's
   * sensitivity (ISO), how long each picture is exposed (in nanoseconds), and the focus (in
   * diopters: 0 is far away, larger is nearer). Where the camera lets them be set; never with an
   * Extension.
   */
  var proIso = 0
    set(value) {
      field = value
      applyOptions()
    }
  var proShutter = 0.0
    set(value) {
      field = value
      applyOptions()
    }
  var proFocus = -1.0
    set(value) {
      field = value
      applyOptions()
    }

  /** How bright the picture is, as a histogram (onHistogram), a few times a second while on. */
  var histogram = false
    set(value) {
      field = value
      if (value) startHistogram() else stopHistogram()
    }

  /** The zoom, as a ratio: 1 as the main lens sees, below 1 the wide lens where there is one. */
  var zoom = 1f
    set(value) {
      field = value
      applyZoom()
    }

  private var dirty = true
  // What the camera was bound with: an Extension, Pro's ranges (null: no Pro), RAW, Ultra HDR.
  private var extended = false
  private var proBound: ProRanges? = null
  private var rawBound = false
  private var stackBound = false
  private var ultraHdrHere = false
  private var starting = false
  private var gone = false
  private var told = false

  private var provider: ProcessCameraProvider? = null
  private var extensions: ExtensionsManager? = null
  private var camera: Camera? = null
  private var imageCapture: ImageCapture? = null
  private var videoCapture: VideoCapture<Recorder>? = null
  private var recording: Recording? = null
  private val sound by lazy { MediaActionSound() }

  // The phone turned: a photo and a video come out as it is held.
  private val turned = object : OrientationEventListener(context) {
    override fun onOrientationChanged(orientation: Int) {
      if (orientation == ORIENTATION_UNKNOWN) return
      val rotation = when (orientation) {
        in 45 until 135 -> Surface.ROTATION_270
        in 135 until 225 -> Surface.ROTATION_180
        in 225 until 315 -> Surface.ROTATION_90
        else -> Surface.ROTATION_0
      }
      imageCapture?.targetRotation = rotation
      videoCapture?.targetRotation = rotation
    }
  }

  init {
    addView(preview, LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    if (turned.canDetectOrientation()) turned.enable()
  }

  override fun onDetachedFromWindow() {
    turned.disable()
    super.onDetachedFromWindow()
  }

  /** The props changed: the camera is bound again if what it is bound with changed, never while it records. */
  fun update() {
    if (gone || !dirty || recording != null) return
    val p = provider
    if (p == null) {
      start()
      return
    }
    dirty = false
    try {
      bind(p)
    } catch (e: Throwable) {
      dirty = true
      fail("open", e.message ?: "The camera could not be opened. Another app may be using it.")
    }
  }

  // CameraX, and the Extensions of this phone (none, if it has none or they fail).
  private fun start() {
    if (starting) return
    starting = true
    val future = ProcessCameraProvider.getInstance(context)
    future.addListener({
      val p = try {
        future.get()
      } catch (e: Throwable) {
        starting = false
        fail("open", e.message ?: "The camera could not be opened")
        return@addListener
      }
      val asked = ExtensionsManager.getInstanceAsync(context, p)
      asked.addListener({
        extensions = runCatching { asked.get() }.getOrNull()
        provider = p
        update()
      }, main)
    }, main)
  }

  private fun bind(p: ProcessCameraProvider) {
    val owner = owner ?: throw IllegalStateException("No screen to show the camera on")
    // Macro is a back camera of its own that focuses nearer than the main one: where the nearest is
    // the main camera itself (its wide lens below 1× included), it focuses near by itself already.
    val closest = if (facing != "front") closestFocusing(p)?.takeIf { it != mainBackId(p) } else null
    val macroOn = macro && closest != null
    val base = when {
      macroOn -> CameraSelector.Builder().addCameraFilter { infos -> infos.filter { idOf(it) == closest } }.build()
      facing == "front" -> CameraSelector.DEFAULT_FRONT_CAMERA
      else -> CameraSelector.DEFAULT_BACK_CAMERA
    }
    val effects = if (macroOn) emptyList() else effectsOf(base)
    val photo = mode == "photo"
    // What the camera itself can do, without an Extension: RAW beside the JPEG, and Pro.
    val baseInfo = runCatching { p.getCameraInfo(base) }.getOrNull()
    val rawHere = photo && baseInfo != null && runCatching {
      ImageCapture.getImageCaptureCapabilities(baseInfo).supportedOutputFormats.contains(ImageCapture.OUTPUT_FORMAT_RAW_JPEG)
    }.getOrDefault(false)
    val proRanges = baseInfo?.let { proRangesOf(it) }
    val stackOn = stack && photo
    val rawOn = raw && rawHere && !stackOn
    val wanted = if (photo && !macroOn && !rawOn && !pro && !stackOn) EFFECTS[effect] else null
    val ext = extensions
    val selector = if (wanted != null && ext != null && effects.contains(effect)) ext.getExtensionEnabledCameraSelector(base, wanted) else base
    extended = selector !== base

    val ratio = if (photo) AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY else AspectRatioStrategy.RATIO_16_9_FALLBACK_AUTO_STRATEGY
    val shown = Preview.Builder()
      .setResolutionSelector(ResolutionSelector.Builder().setAspectRatioStrategy(ratio).build())
      .build()
    shown.surfaceProvider = preview.surfaceProvider
    val cases = UseCaseGroup.Builder().addUseCase(shown)
    // What shows is what is kept: the photo and the video are cut to the screen's shape.
    viewPortOf()?.let { cases.setViewPort(it) }

    var hdrSupported = false
    if (photo) {
      val capture = ImageCapture.Builder()
        .setResolutionSelector(
          ResolutionSelector.Builder()
            .setAspectRatioStrategy(ratio)
            .setResolutionStrategy(ResolutionStrategy.HIGHEST_AVAILABLE_STRATEGY)
            .build(),
        )
        // Night of our own takes its photos one after another: the camera's quickest way.
        .setCaptureMode(if (stackOn) ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY else ImageCapture.CAPTURE_MODE_MAXIMIZE_QUALITY)
        .setFlashMode(flashMode())
      // Ultra HDR where this camera (with its Extension, if any) makes it, and RAW is not asked.
      val formats = runCatching {
        ImageCapture.getImageCaptureCapabilities(p.getCameraInfo(selector)).supportedOutputFormats
      }.getOrDefault(emptySet())
      ultraHdrHere = formats.contains(ImageCapture.OUTPUT_FORMAT_JPEG_ULTRA_HDR)
      when {
        rawOn -> capture.setOutputFormat(ImageCapture.OUTPUT_FORMAT_RAW_JPEG)
        ultraHdr && ultraHdrHere && !stackOn -> capture.setOutputFormat(ImageCapture.OUTPUT_FORMAT_JPEG_ULTRA_HDR)
      }
      rawBound = rawOn
      stackBound = stackOn
      val built = capture.build()
      imageCapture = built
      videoCapture = null
      cases.addUseCase(built)
    } else {
      ultraHdrHere = false
      rawBound = false
      stackBound = false
      val info = selector.filter(p.availableCameraInfos).firstOrNull()
      val capabilities = info?.let { Recorder.getVideoCapabilities(it) }
      hdrSupported = capabilities?.supportedDynamicRanges?.contains(DynamicRange.HLG_10_BIT) == true
      val wantedQuality = QUALITIES[quality] ?: Quality.FHD
      val recorder = Recorder.Builder()
        .setExecutor(main)
        .setQualitySelector(QualitySelector.from(wantedQuality, FallbackStrategy.lowerQualityOrHigherThan(wantedQuality)))
        .build()
      val capture = VideoCapture.Builder(recorder).apply {
        if (hdrVideo && hdrSupported) setDynamicRange(DynamicRange.HLG_10_BIT)
        if (capabilities?.isStabilizationSupported == true) setVideoStabilizationEnabled(true)
      }.build()
      videoCapture = capture
      imageCapture = null
      cases.addUseCase(capture)
    }

    camera?.cameraInfo?.cameraState?.removeObservers(owner)
    p.unbindAll()
    val cam = p.bindToLifecycle(owner, selector, cases.build())
    camera = cam
    told = false
    applyZoom()
    applyTorch()
    proBound = if (extended || !pro) null else proRanges
    applyOptions()
    val front = runCatching { p.hasCamera(CameraSelector.DEFAULT_FRONT_CAMERA) }.getOrDefault(false)
    cam.cameraInfo.cameraState.observe(owner) { state ->
      if (state.type == CameraState.Type.OPEN && !told) {
        told = true
        tellReady(cam, effects, hdrSupported, front, closest != null, rawHere, proRanges)
      }
      state.error?.let { error ->
        if (state.type == CameraState.Type.CLOSED || error.type == CameraState.ErrorType.CRITICAL) {
          fail("stopped", "The camera stopped. Another app may be using it.")
        }
      }
    }
  }

  // The screen's ViewPort: PreviewView's own once it is laid out, else one of this view's size; null
  // before it has a size (onSizeChanged binds again then).
  private fun viewPortOf(): ViewPort? {
    preview.viewPort?.let { return it }
    if (width <= 0 || height <= 0) return null
    return ViewPort.Builder(Rational(width, height), display?.rotation ?: Surface.ROTATION_0)
      .setScaleType(ViewPort.FILL_CENTER)
      .build()
  }

  // A new size is a new shape to cut to: bound again (update() waits while it records).
  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    if (w > 0 && h > 0 && (w != oldw || h != oldh)) {
      dirty = true
      post { update() }
    }
  }

  // What this camera can do, for the buttons JavaScript shows.
  private fun tellReady(cam: Camera, effects: List<String>, hdrSupported: Boolean, front: Boolean, macroHere: Boolean, rawHere: Boolean, proRanges: ProRanges?) {
    val zoomState = cam.cameraInfo.zoomState.value
    val exposure = cam.cameraInfo.exposureState
    val range = exposure.exposureCompensationRange
    onReady(
      mapOf(
        "effects" to effects,
        "minZoom" to (zoomState?.minZoomRatio ?: 1f).toDouble(),
        "maxZoom" to (zoomState?.maxZoomRatio ?: 1f).toDouble(),
        "exposure" to exposure.isExposureCompensationSupported,
        "exposureMin" to range.lower,
        "exposureMax" to range.upper,
        "exposureStep" to exposure.exposureCompensationStep.toDouble(),
        "hdrVideo" to hdrSupported,
        "flash" to cam.cameraInfo.hasFlashUnit(),
        "front" to front,
        "macro" to macroHere,
        "ultraHdr" to ultraHdrHere,
        "raw" to rawHere,
        "stack" to true,
      ) + (
        // Pro's ranges only where it has them: the event's values may not be null.
        proRanges?.let {
          mapOf(
            "pro" to mapOf(
              "isoMin" to it.iso.lower,
              "isoMax" to it.iso.upper,
              "shutterMin" to it.shutter.lower.toDouble(),
              "shutterMax" to it.shutter.upper.toDouble(),
              "focusNear" to it.focusNear.toDouble(),
            ),
          )
        } ?: emptyMap()
      ),
    )
  }

  /** What Pro may set on a camera: its ISO, its exposure times (ns, at most PRO_LONGEST), how near it focuses (0: it does not). */
  class ProRanges(val iso: Range<Int>, val shutter: Range<Long>, val focusNear: Float)

  // Pro's ranges where the camera lets its sensor be set by hand (MANUAL_SENSOR); null where not.
  @OptIn(ExperimentalCamera2Interop::class)
  private fun proRangesOf(info: CameraInfo): ProRanges? = runCatching {
    val c2 = Camera2CameraInfo.from(info)
    val caps = c2.getCameraCharacteristic(CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES) ?: return null
    if (!caps.contains(CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES_MANUAL_SENSOR)) return null
    val iso = c2.getCameraCharacteristic(CameraCharacteristics.SENSOR_INFO_SENSITIVITY_RANGE) ?: return null
    val times = c2.getCameraCharacteristic(CameraCharacteristics.SENSOR_INFO_EXPOSURE_TIME_RANGE) ?: return null
    val longest = minOf(times.upper, PRO_LONGEST)
    if (longest < times.lower) return null
    val near = c2.getCameraCharacteristic(CameraCharacteristics.LENS_INFO_MINIMUM_FOCUS_DISTANCE) ?: 0f
    ProRanges(iso, Range(times.lower, longest), near)
  }.getOrNull()

  // The back camera that focuses closest, for Macro, from what Android says of each: the nearest it
  // focuses (in diopters, larger is nearer), and whether it has a macro focus of its own. Null where
  // no back camera says it focuses near at all (a fixed-focus lens, say).
  @OptIn(ExperimentalCamera2Interop::class)
  private fun closestFocusing(p: ProcessCameraProvider): String? {
    var best: String? = null
    var bestNear = 0f
    for (info in runCatching { p.availableCameraInfos }.getOrDefault(emptyList())) {
      val c2 = runCatching { Camera2CameraInfo.from(info) }.getOrNull() ?: continue
      if (c2.getCameraCharacteristic(CameraCharacteristics.LENS_FACING) != CameraCharacteristics.LENS_FACING_BACK) continue
      val near = c2.getCameraCharacteristic(CameraCharacteristics.LENS_INFO_MINIMUM_FOCUS_DISTANCE) ?: 0f
      val macroFocus = c2.getCameraCharacteristic(CameraCharacteristics.CONTROL_AF_AVAILABLE_MODES)?.contains(CaptureRequest.CONTROL_AF_MODE_MACRO) == true
      // Near enough: 10 cm, or 20 cm with a macro focus of its own. A camera with one counts as a
      // little nearer than one as near without.
      if (near < MACRO_NEAREST && !(macroFocus && near >= MACRO_NEAREST_WITH_FOCUS)) continue
      val score = near + if (macroFocus) 0.5f else 0f
      if (score > bestNear) {
        best = c2.getCameraId()
        bestNear = score
      }
    }
    return best
  }

  private fun mainBackId(p: ProcessCameraProvider): String? =
    runCatching { idOf(p.getCameraInfo(CameraSelector.DEFAULT_BACK_CAMERA)) }.getOrNull()

  @OptIn(ExperimentalCamera2Interop::class)
  private fun idOf(info: CameraInfo): String? = runCatching { Camera2CameraInfo.from(info).getCameraId() }.getOrNull()

  // What is asked of the camera beyond CameraX's own, all at once (each call replaces the last):
  // Pro's ISO, exposure time and focus, each by hand where set. With none, the camera's own again:
  // the same camera bound anew keeps what was asked of it before. Macro asks nothing of the focus:
  // the camera's continuous focus reaches as near as its lens goes, where its macro focus
  // (CONTROL_AF_MODE_MACRO) moves the lens only when a focus is triggered, and goes back after.
  @OptIn(ExperimentalCamera2Interop::class)
  private fun applyOptions() {
    val cam = camera ?: return
    val control = runCatching { Camera2CameraControl.from(cam.cameraControl) }.getOrNull() ?: return
    val options = CaptureRequestOptions.Builder()
    var any = false
    val ranges = proBound
    val focusByHand = ranges != null && ranges.focusNear > 0f && proFocus >= 0.0
    if (ranges != null) {
      val iso = proIso
      val shutter = proShutter.toLong()
      if (iso > 0 || shutter > 0) {
        // By hand, the camera sets neither: what is not set here is ISO 400 or 1/60 s, kept within
        // what the camera can.
        val isoSet = (if (iso > 0) iso else PRO_ISO).coerceIn(ranges.iso.lower, ranges.iso.upper)
        val shutterSet = (if (shutter > 0) shutter else PRO_SHUTTER).coerceIn(ranges.shutter.lower, ranges.shutter.upper)
        options.setCaptureRequestOption(CaptureRequest.CONTROL_AE_MODE, CaptureRequest.CONTROL_AE_MODE_OFF)
        options.setCaptureRequestOption(CaptureRequest.SENSOR_SENSITIVITY, isoSet)
        options.setCaptureRequestOption(CaptureRequest.SENSOR_EXPOSURE_TIME, shutterSet)
        options.setCaptureRequestOption(CaptureRequest.SENSOR_FRAME_DURATION, maxOf(shutterSet, FRAME_33MS))
        any = true
      }
      if (focusByHand) {
        options.setCaptureRequestOption(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_OFF)
        options.setCaptureRequestOption(CaptureRequest.LENS_FOCUS_DISTANCE, proFocus.toFloat().coerceIn(0f, ranges.focusNear))
        any = true
      }
    }
    runCatching { if (any) control.setCaptureRequestOptions(options.build()) else control.clearCaptureRequestOptions() }
  }

  // The histogram: a small copy of the picture shown, read a few times a second, its brightness
  // counted in HISTOGRAM_BINS steps. Read from what the screen shows (the TextureView inside
  // PreviewView), so it needs nothing more of the camera and works in every mode. Nothing of it is
  // kept, and the copy never leaves this view.
  private var histogramBitmap: Bitmap? = null
  private val histogramTick = object : Runnable {
    override fun run() {
      if (!histogram || gone) return
      readHistogram()
      postDelayed(this, HISTOGRAM_EVERY_MS)
    }
  }

  private fun startHistogram() {
    removeCallbacks(histogramTick)
    if (!gone) postDelayed(histogramTick, HISTOGRAM_EVERY_MS)
  }

  private fun stopHistogram() {
    removeCallbacks(histogramTick)
    histogramBitmap?.recycle()
    histogramBitmap = null
  }

  private fun readHistogram() {
    val texture = textureOf(preview) ?: return
    if (!texture.isAvailable || texture.width <= 0 || texture.height <= 0) return
    val small = histogramBitmap ?: run {
      val w = HISTOGRAM_SIDE
      val h = (HISTOGRAM_SIDE.toLong() * texture.height / texture.width).toInt().coerceIn(1, HISTOGRAM_SIDE * 3)
      Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).also { histogramBitmap = it }
    }
    val drawn = runCatching { texture.getBitmap(small) }.getOrNull() ?: return
    val pixels = IntArray(drawn.width * drawn.height)
    drawn.getPixels(pixels, 0, drawn.width, 0, 0, drawn.width, drawn.height)
    val bins = histogramOf(pixels)
    runCatching { onHistogram(mapOf("bins" to bins.toList())) }
  }

  private fun textureOf(view: View): TextureView? {
    if (view is TextureView) return view
    if (view is ViewGroup) for (i in 0 until view.childCount) textureOf(view.getChildAt(i))?.let { return it }
    return null
  }

  // The Extensions this camera has, by their names.
  private fun effectsOf(base: CameraSelector): List<String> {
    val ext = extensions ?: return emptyList()
    return EFFECTS.filter { (_, value) -> runCatching { ext.isExtensionAvailable(base, value) }.getOrDefault(false) }.keys.toList()
  }

  private fun flashMode() = when (flash) {
    "on" -> ImageCapture.FLASH_MODE_ON
    "auto" -> ImageCapture.FLASH_MODE_AUTO
    else -> ImageCapture.FLASH_MODE_OFF
  }

  private fun applyZoom() {
    val cam = camera ?: return
    val state = cam.cameraInfo.zoomState.value
    val ratio = if (state == null) zoom else zoom.coerceIn(state.minZoomRatio, state.maxZoomRatio)
    cam.cameraControl.setZoomRatio(ratio)
  }

  private fun applyTorch() {
    val cam = camera ?: return
    if (!cam.cameraInfo.hasFlashUnit()) return
    cam.cameraControl.enableTorch(torch && mode == "video")
  }

  // What went wrong: `kind` ("open" or "stopped") for the words JavaScript shows in the owner's
  // language (components/erevos-camera.tsx cameraTrouble), `message` in English, for no one but a log.
  private fun fail(kind: String, message: String) {
    runCatching { onFail(mapOf("kind" to kind, "message" to message)) }
  }

  /** Focuses and meters at a point of the view, in points as JavaScript has them; false where this camera cannot. */
  fun focusAt(x: Double, y: Double): Boolean {
    val cam = camera ?: return false
    val density = resources.displayMetrics.density
    val point = preview.meteringPointFactory.createPoint((x * density).toFloat(), (y * density).toFloat())
    val action = FocusMeteringAction.Builder(point, FocusMeteringAction.FLAG_AF or FocusMeteringAction.FLAG_AE)
      .setAutoCancelDuration(5, TimeUnit.SECONDS)
      .build()
    if (!cam.cameraInfo.isFocusMeteringSupported(action)) return false
    cam.cameraControl.startFocusAndMetering(action)
    return true
  }

  /** Brighter or darker, by steps of exposure (tellReady's exposureMin to exposureMax). */
  fun setExposure(index: Int) {
    val cam = camera ?: return
    val exposure = cam.cameraInfo.exposureState
    if (!exposure.isExposureCompensationSupported) return
    val range = exposure.exposureCompensationRange
    cam.cameraControl.setExposureCompensationIndex(index.coerceIn(range.lower, range.upper))
  }

  /**
   * Takes a photo into memory and resolves with it cleaned (CleanPhoto.kt): its JPEG bytes, width
   * and height, and its small picture. A night photo takes a few seconds: how far it has come is told as onProcessing.
   */
  fun takePhoto(silent: Boolean, promise: Promise) {
    val capture = imageCapture
    if (capture == null) {
      promise.reject("ERR_CAMERA", "The camera is not ready", null)
      return
    }
    if (rawBound) {
      takeWithRaw(capture, silent, promise)
      return
    }
    if (stackBound) {
      takeStacked(capture, silent, promise)
      return
    }
    capture.takePicture(
      main,
      object : ImageCapture.OnImageCapturedCallback() {
        override fun onCaptureStarted() {
          if (!silent) sound.play(MediaActionSound.SHUTTER_CLICK)
        }

        override fun onCaptureProcessProgressed(progress: Int) {
          runCatching { onProcessing(mapOf("progress" to progress)) }
        }

        override fun onCaptureSuccess(image: ImageProxy) {
          val rotation = image.imageInfo.rotationDegrees
          // The part of the picture the screen showed (the ViewPort's cut): CameraX names it but
          // leaves the JPEG whole when a photo is taken into memory, so it is cut when drawn anew.
          val crop = Rect(image.cropRect)
          val full = Rect(0, 0, image.width, image.height)
          val jpeg = try {
            val buffer = image.planes[0].buffer
            buffer.rewind()
            ByteArray(buffer.remaining()).also { buffer.get(it) }
          } catch (e: Throwable) {
            promise.reject("ERR_PHOTO", e.message ?: "The photo could not be read", e)
            return
          } finally {
            image.close()
          }
          Thread({
            try {
              val clean = CleanPhoto.of(jpeg, rotation, crop = crop.takeIf { it != full }, cropOf = full)
              val photo = mutableMapOf<String, Any>("data" to clean.bytes, "width" to clean.width, "height" to clean.height)
              clean.thumb?.let { photo["thumb"] = it }
              promise.resolve(photo)
            } catch (e: Throwable) {
              promise.reject("ERR_PHOTO", e.message ?: "The photo could not be drawn", e)
            } finally {
              jpeg.fill(0)
            }
          }, "erevos-camera-photo").start()
        }

        override fun onError(exception: ImageCaptureException) {
          promise.reject("ERR_PHOTO", exception.message ?: "The photo could not be taken", exception)
        }
      },
    )
  }

  /**
   * Night of our own (#230): STACK_PHOTOS photos taken into memory one after another (the shutter
   * sounds once), merged (NightMerge.kt), then cleaned, turned and cut as takePhoto's one is. How far
   * it has come is told as onProcessing: the taking to 50, the merging after. Should the camera fail
   * after two or more, those are merged; before, the promise rejects. Nothing is written anywhere.
   */
  private fun takeStacked(capture: ImageCapture, silent: Boolean, promise: Promise) {
    val jpegs = ArrayList<ByteArray>(STACK_PHOTOS)
    var rotation = 0
    var crop: Rect? = null
    var full: Rect? = null
    var settled = false

    fun merge() {
      if (settled) return
      settled = true
      Thread({
        try {
          val made = NightMerge.of(jpegs) { done -> main.execute { runCatching { onProcessing(mapOf("progress" to 50 + done / 2)) } } }
          try {
            val clean = CleanPhoto.of(made.bytes, rotation, crop = crop?.takeIf { it != full }, cropOf = full)
            val photo = mutableMapOf<String, Any>("data" to clean.bytes, "width" to clean.width, "height" to clean.height)
            clean.thumb?.let { photo["thumb"] = it }
            // For the debug log: how many photos, how large each was and how large the one made is.
            photo["night"] = mapOf("photos" to jpegs.size, "taken" to made.takenWidth * made.takenHeight, "made" to made.width * made.height)
            // After the progress already on its way to the screen, so none comes after the photo.
            main.execute { promise.resolve(photo) }
          } finally {
            made.bytes.fill(0)
          }
        } catch (e: Throwable) {
          main.execute { promise.reject("ERR_PHOTO", e.message ?: "The night photo could not be drawn", e) }
        } finally {
          for (jpeg in jpegs) jpeg.fill(0)
        }
      }, "erevos-camera-night").start()
    }

    fun next() {
      capture.takePicture(
        main,
        object : ImageCapture.OnImageCapturedCallback() {
          override fun onCaptureStarted() {
            if (jpegs.isEmpty() && !silent) sound.play(MediaActionSound.SHUTTER_CLICK)
          }

          override fun onCaptureSuccess(image: ImageProxy) {
            try {
              if (jpegs.isEmpty()) {
                // As the first one stands: its EXIF turn where it has one (the merged photo has
                // none), else CameraX's.
                rotation = image.imageInfo.rotationDegrees
                crop = Rect(image.cropRect)
                full = Rect(0, 0, image.width, image.height)
              }
              val buffer = image.planes[0].buffer
              buffer.rewind()
              val jpeg = ByteArray(buffer.remaining()).also { buffer.get(it) }
              if (jpegs.isEmpty()) rotation = CleanPhoto.turnOf(jpeg, rotation)
              jpegs.add(jpeg)
            } catch (e: Throwable) {
              onError(ImageCaptureException(ImageCapture.ERROR_UNKNOWN, e.message ?: "The photo could not be read", e))
              return
            } finally {
              image.close()
            }
            runCatching { onProcessing(mapOf("progress" to 50 * jpegs.size / STACK_PHOTOS)) }
            if (jpegs.size < STACK_PHOTOS && !gone) next() else merge()
          }

          override fun onError(exception: ImageCaptureException) {
            if (settled) return
            if (jpegs.size >= 2) {
              merge()
              return
            }
            settled = true
            for (jpeg in jpegs) jpeg.fill(0)
            promise.reject("ERR_PHOTO", exception.message ?: "The photo could not be taken", exception)
          }
        },
      )
    }
    next()
  }

  /**
   * RAW (#230): the photo as takePhoto gives it, and beside it as the sensor saw it, a DNG in the
   * app's cache cleaned where it lies (DngClean.kt), its file:// link as "raw". CameraX writes both
   * to files here (it makes a DNG only so): the JPEG is read, deleted, and cleaned in memory as
   * takePhoto's is. A DNG that cannot be cleaned is deleted, and the photo comes without it
   * ("rawLost"); anything left in the cache goes as Erevos starts (lib/camera-cache.ts).
   */
  private fun takeWithRaw(capture: ImageCapture, silent: Boolean, promise: Promise) {
    val folder = File(context.cacheDir, CAMERA_FOLDER).apply { mkdirs() }
    val name = "erevos-camera-${UUID.randomUUID()}"
    val dng = File(folder, "$name.dng")
    val jpegFile = File(folder, "$name.jpg")
    var saved = 0
    var failed = false
    capture.takePicture(
      ImageCapture.OutputFileOptions.Builder(dng).build(),
      ImageCapture.OutputFileOptions.Builder(jpegFile).build(),
      main,
      object : ImageCapture.OnImageSavedCallback {
        override fun onCaptureStarted() {
          if (!silent) sound.play(MediaActionSound.SHUTTER_CLICK)
        }

        override fun onImageSaved(results: ImageCapture.OutputFileResults) {
          saved += 1
          if (failed) {
            jpegFile.delete()
            dng.delete()
            return
          }
          if (saved < 2) return
          Thread({ cleanBoth(jpegFile, dng, promise) }, "erevos-camera-photo").start()
        }

        override fun onError(exception: ImageCaptureException) {
          if (failed) return
          failed = true
          jpegFile.delete()
          dng.delete()
          promise.reject("ERR_PHOTO", exception.message ?: "The photo could not be taken", exception)
        }
      },
    )
  }

  private fun cleanBoth(jpegFile: File, dng: File, promise: Promise) {
    var jpeg: ByteArray? = null
    try {
      jpeg = jpegFile.readBytes()
      jpegFile.delete()
      // CameraX has turned and cut it when writing it: its EXIF says how it stands.
      val clean = CleanPhoto.of(jpeg, 0)
      val photo = mutableMapOf<String, Any>("data" to clean.bytes, "width" to clean.width, "height" to clean.height)
      clean.thumb?.let { photo["thumb"] = it }
      val rawKept = dng.length() > 0 && runCatching { DngClean.clean(dng) }.isSuccess
      if (rawKept) photo["raw"] = Uri.fromFile(dng).toString() else {
        dng.delete()
        photo["rawLost"] = true
      }
      promise.resolve(photo)
    } catch (e: Throwable) {
      dng.delete()
      promise.reject("ERR_PHOTO", e.message ?: "The photo could not be drawn", e)
    } finally {
      jpeg?.fill(0)
      jpegFile.delete()
    }
  }

  /**
   * Records a video into the app's cache until stopRecording, and resolves then with its file://
   * link; with sound unless `muted` or the microphone is not allowed. A video that fails is
   * deleted, and the promise rejects.
   */
  @SuppressLint("MissingPermission")
  fun record(muted: Boolean, silent: Boolean, promise: Promise) {
    val capture = videoCapture
    if (capture == null || recording != null) {
      promise.reject("ERR_CAMERA", "The camera is not ready", null)
      return
    }
    val folder = File(context.cacheDir, CAMERA_FOLDER).apply { mkdirs() }
    val file = File(folder, "erevos-camera-${UUID.randomUUID()}.mp4")
    val audio = !muted && ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
    val pending = capture.output.prepareRecording(context, FileOutputOptions.Builder(file).build())
    if (audio) pending.withAudioEnabled()
    if (!silent) sound.play(MediaActionSound.START_VIDEO_RECORDING)
    try {
      recording = pending.start(main) { event ->
        if (event !is VideoRecordEvent.Finalize) return@start
        recording = null
        if (!silent && !gone) sound.play(MediaActionSound.STOP_VIDEO_RECORDING)
        val kept = event.error in KEPT && file.exists() && file.length() > 0
        if (kept) {
          promise.resolve(mapOf("uri" to Uri.fromFile(file).toString()))
        } else {
          file.delete()
          promise.reject("ERR_VIDEO", event.cause?.message ?: "The video could not be recorded", event.cause)
        }
        update()
      }
    } catch (e: Throwable) {
      recording = null
      file.delete()
      promise.reject("ERR_VIDEO", e.message ?: "The video could not be recorded", e)
    }
  }

  fun stopRecording() {
    recording?.stop()
  }

  /** The view goes: the camera is let go, and a video being filmed stops (and is kept). */
  fun release() {
    gone = true
    stopHistogram()
    turned.disable()
    recording?.stop()
    owner?.let { camera?.cameraInfo?.cameraState?.removeObservers(it) }
    camera = null
    imageCapture = null
    videoCapture = null
    runCatching { provider?.unbindAll() }
    runCatching { sound.release() }
  }

  companion object {
    // The cache folder of the videos being recorded: what is left there when Erevos stopped before
    // keeping one goes as Erevos starts (lib/camera-cache.ts CAMERA_FOLDER).
    private const val CAMERA_FOLDER = "Camera"

    // Pro: the longest exposure it offers (1 s), what stands for the one not set by hand (ISO 400,
    // 1/60 s), and the shortest time between pictures (30 a second).
    private const val PRO_LONGEST = 1_000_000_000L

    // Night of our own: how many photos make one.
    private const val STACK_PHOTOS = 6
    private const val PRO_ISO = 400
    private const val PRO_SHUTTER = 16_666_667L
    private const val FRAME_33MS = 33_333_333L

    private val EFFECTS = linkedMapOf(
      "night" to ExtensionMode.NIGHT,
      "hdr" to ExtensionMode.HDR,
      "bokeh" to ExtensionMode.BOKEH,
      "auto" to ExtensionMode.AUTO,
    )
    private val QUALITIES = mapOf("720p" to Quality.HD, "1080p" to Quality.FHD, "2160p" to Quality.UHD)

    // Macro is offered where a back camera focuses at least this near, in diopters: 10 cm; or 20 cm
    // where it has a macro focus of its own.
    private const val MACRO_NEAREST = 10f
    private const val MACRO_NEAREST_WITH_FOCUS = 5f

    private const val HISTOGRAM_EVERY_MS = 250L
    // The width of the small copy the histogram is counted from, in pixels.
    private const val HISTOGRAM_SIDE = 96
    const val HISTOGRAM_BINS = 64

    /**
     * How many pixels of `pixels` (ARGB) fall in each of HISTOGRAM_BINS steps of brightness (Rec.
     * 709 luma), each given out of 1000 of the fullest step, so the tallest bar is 1000.
     */
    fun histogramOf(pixels: IntArray): IntArray {
      val counts = IntArray(HISTOGRAM_BINS)
      for (c in pixels) {
        val r = (c shr 16) and 0xff
        val g = (c shr 8) and 0xff
        val b = c and 0xff
        val y = (r * 54 + g * 183 + b * 19) shr 8
        counts[(y * HISTOGRAM_BINS) shr 8]++
      }
      val most = counts.maxOrNull()?.coerceAtLeast(1) ?: 1
      for (i in counts.indices) counts[i] = ((counts[i].toLong() * 1000) / most).toInt()
      return counts
    }

    // A video ends with one of these and is still whole: stopped, or cut short by a limit or by the camera closing.
    private val KEPT = setOf(
      VideoRecordEvent.Finalize.ERROR_NONE,
      VideoRecordEvent.Finalize.ERROR_FILE_SIZE_LIMIT_REACHED,
      VideoRecordEvent.Finalize.ERROR_DURATION_LIMIT_REACHED,
      VideoRecordEvent.Finalize.ERROR_SOURCE_INACTIVE,
    )
  }
}
