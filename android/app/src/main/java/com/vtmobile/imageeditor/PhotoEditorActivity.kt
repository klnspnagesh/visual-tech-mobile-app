package com.vtmobile.imageeditor

import android.content.Intent
import android.graphics.*
import android.os.Bundle
import android.text.Spannable
import android.text.SpannableString
import android.text.style.RelativeSizeSpan
import android.util.Log
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.View
import android.view.ViewGroup
import android.widget.*
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import java.io.File
import java.io.FileOutputStream
import java.util.*

class PhotoEditorActivity : AppCompatActivity() {

    companion object {
        private const val TAG = "PhotoEditor"
        private const val MAX_EDIT_PIXELS = 16_000_000L
        private const val MODE_MARK   = 0
        private const val MODE_CROP   = 1
        private const val MODE_FLIP   = 2
        private const val MODE_ROTATE = 3
        private const val MODE_NONE   = -1

        // Crop presets as width / height — every crop consumer reads the ratio that way
        private const val RATIO_1_1  = 1f
        private const val RATIO_4_3  = 4f / 3f
        private const val RATIO_16_9 = 16f / 9f

        // UI theme colours
        private val C_BG_DARK       = Color.parseColor("#000000")
        private val C_TOOLBAR       = Color.parseColor("#1C1C1E")
        private val C_PANEL         = Color.parseColor("#2C2C2E")
        private val C_BTN           = Color.parseColor("#3A3A3C")
        private val C_BTN_ACTIVE    = Color.parseColor("#0A84FF")
        private val C_BTN_GREEN     = Color.parseColor("#30D158")
        private val C_ICON_INACTIVE = Color.parseColor("#8E8E93")
        private val C_DIVIDER       = Color.parseColor("#3A3A3C")
        private const val BTN_RADIUS = 10f
    }

    private lateinit var imageView: ImageView
    private lateinit var drawingCanvas: DrawingCanvas
    private lateinit var rootLayout: LinearLayout
    private var originalBitmap: Bitmap? = null
    private var displayBitmap: Bitmap? = null
    private var imagePath: String = ""
    private var editMode = MODE_NONE
    private var activeButton: Button? = null

    private val strokes = mutableListOf<Path>()
    private val strokeColors = mutableListOf<Int>()
    // In image pixels (like the paths), so a stroke keeps its size relative to the
    // image through crop/rotate and is saved exactly as thick as it looked on screen
    private val strokeWidths = mutableListOf<Float>()

    private data class StrokeState(val paths: List<Path>, val colors: List<Int>, val widths: List<Float>)
    private val undoStack = mutableListOf<StrokeState>()

    // Crop state
    private var cropRect = RectF()
    private var cropAspectRatio = 0f  // width / height: 0 = free, else one of the RATIO_* presets
    private var isDraggingCropCorner = false
    private var draggedCorner = -1  // 0=TL, 1=TR, 2=BR, 3=BL, -1=none
    private lateinit var aspectRatioButtons: Map<String, Button>
    private val CORNER_SIZE = 40f  // Size of drag handles

    // Crop preview state
    private var isCropPreviewActive = false
    private var previewBitmap: Bitmap? = null
    private var cropButtonRef: Button? = null
    private val savedCropRect = RectF()
    private var savedCropAspectRatio = 0f
    private var cropWasCommitted = false
    private var committedCropWidth = 0
    private var committedCropHeight = 0

    // Flip / Rotate state
    private var rotateButton: Button? = null
    private var flipPanelRef: View? = null
    private var rotatePanelRef: View? = null

    // Undo/Redo panel — shown above toolbar when Mark is active
    private var markActionsPanelRef: View? = null
    private var undoButton: Button? = null
    private var redoButton: Button? = null

    // Brush color and width (mutable for sliders)
    private var brushColor = Color.RED
    private var brushWidth = 10f

    // Canvas container reference (for crop horizontal padding)
    private lateinit var canvasContainerRef: FrameLayout

    // Color slider reference
    private var colorSliderRef: View? = null
    private var brushSizeSliderRef: BrushSizeSliderView? = null

    // Toolbar slot indicator dots — Button → indicator View
    private val toolIndicators = mutableMapOf<Button, View>()

    // Save state
    private var saveButton: Button? = null
    private var closeButton: Button? = null
    private val toolbarButtonsList = mutableListOf<Button>()
    private var headerProgressBar: ProgressBar? = null
    private var isSaving = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        imagePath = intent.getStringExtra("imagePath") ?: run {
            Toast.makeText(this, "No image provided", Toast.LENGTH_SHORT).show()
            finish()
            return
        }

        loadImage()
        createUI()
        setupWindowInsets()
    }

    private fun loadImage() {
        try {
            val path = if (imagePath.startsWith("file://")) {
                imagePath.substring(7)
            } else {
                imagePath
            }

            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeFile(path, bounds)
            var sampleSize = 1
            if (bounds.outWidth > 0 && bounds.outHeight > 0) {
                while ((bounds.outWidth.toLong() / sampleSize) * (bounds.outHeight.toLong() / sampleSize) > MAX_EDIT_PIXELS) {
                    sampleSize *= 2
                }
            }
            val options = BitmapFactory.Options().apply {
                inJustDecodeBounds = false
                inSampleSize = sampleSize
            }

            var bitmap = BitmapFactory.decodeFile(path, options)
                ?: throw Exception("Failed to load image")

            // Handle EXIF rotation
            try {
                val exif = android.media.ExifInterface(path)
                val orientation = exif.getAttributeInt(
                    android.media.ExifInterface.TAG_ORIENTATION,
                    android.media.ExifInterface.ORIENTATION_NORMAL
                )

                bitmap = when (orientation) {
                    android.media.ExifInterface.ORIENTATION_ROTATE_90 -> rotateBitmap(bitmap, 90f)
                    android.media.ExifInterface.ORIENTATION_ROTATE_180 -> rotateBitmap(bitmap, 180f)
                    android.media.ExifInterface.ORIENTATION_ROTATE_270 -> rotateBitmap(bitmap, 270f)
                    android.media.ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> rotateBitmap(bitmap, 0f, true)
                    android.media.ExifInterface.ORIENTATION_FLIP_VERTICAL -> rotateBitmap(bitmap, 180f, true)
                    android.media.ExifInterface.ORIENTATION_TRANSPOSE -> rotateBitmap(bitmap, 90f, true)
                    android.media.ExifInterface.ORIENTATION_TRANSVERSE -> rotateBitmap(bitmap, 270f, true)
                    else -> bitmap
                }
            } catch (e: Exception) {
                Log.w(TAG, "Could not read EXIF orientation: ${e.message}")
            }

            // Keep original resolution for marking
            displayBitmap = bitmap
            originalBitmap = bitmap

            Log.d(TAG, "Image loaded: ${displayBitmap!!.width}x${displayBitmap!!.height} (inSampleSize=$sampleSize)")
        } catch (e: Throwable) {
            Log.e(TAG, "Failed to load image", e)
            Toast.makeText(this, "Failed to load image", Toast.LENGTH_SHORT).show()
            finish()
        }
    }

    private fun rotateBitmap(bitmap: Bitmap, degrees: Float, flipHorizontal: Boolean = false): Bitmap {
        val matrix = android.graphics.Matrix().apply {
            postRotate(degrees)
            if (flipHorizontal) postScale(-1f, 1f)
        }
        val rotated = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
        if (rotated !== bitmap) bitmap.recycle()
        return rotated
    }

    private fun dpToPx(dp: Int): Int = (dp * resources.displayMetrics.density).toInt()

    private fun roundedBg(color: Int, radius: Float = BTN_RADIUS): android.graphics.drawable.GradientDrawable =
        android.graphics.drawable.GradientDrawable().apply { setColor(color); cornerRadius = radius }

    private fun chipBg(active: Boolean): android.graphics.drawable.GradientDrawable =
        android.graphics.drawable.GradientDrawable().apply {
            cornerRadius = dpToPx(20).toFloat()
            if (active) { setColor(C_BTN_ACTIVE) }
            else { setColor(Color.TRANSPARENT); setStroke(dpToPx(1), C_DIVIDER) }
        }

    private fun makeIconLabel(icon: String, label: String): SpannableString {
        val full = "$icon\n$label"
        val ss = SpannableString(full)
        ss.setSpan(RelativeSizeSpan(1.7f), 0, icon.length, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
        // Label rendered at 13sp (13/12 of the 12sp base) to match every panel button.
        ss.setSpan(RelativeSizeSpan(13f / 12f), icon.length + 1, full.length, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
        return ss
    }

    // Inline icon + label for panel buttons: icon is 1.5× the label text size
    private fun makePanelLabel(icon: String, label: String): SpannableString {
        val full = "$icon  $label"
        val ss = SpannableString(full)
        ss.setSpan(RelativeSizeSpan(1.5f), 0, icon.length, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
        return ss
    }

    private fun createUI() {
        rootLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(C_BG_DARK)
        }

        // Header — slim dark bar: [✕] [Edit Photo] [✓ Save]
        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(C_TOOLBAR)
            setPadding(dpToPx(12), dpToPx(8), dpToPx(12), dpToPx(8))
            gravity = android.view.Gravity.CENTER_VERTICAL
        }

        // Close — small ghost circle
        closeButton = Button(this).apply {
            text = "✕"
            setTextColor(Color.WHITE)
            background = roundedBg(C_BTN, dpToPx(22).toFloat())
            textSize = 15f
            isAllCaps = false
            minWidth = 0; minimumWidth = 0
            setPadding(0, 0, 0, 0)
            layoutParams = LinearLayout.LayoutParams(dpToPx(44), dpToPx(44))
            contentDescription = "photo_editor_close"
            setOnClickListener { if (!isSaving) finish() }
        }
        header.addView(closeButton!!)

        // Title
        val titleView = TextView(this).apply {
            text = "Edit Photo"
            setTextColor(Color.WHITE)
            textSize = 16f
            gravity = android.view.Gravity.CENTER
            typeface = android.graphics.Typeface.DEFAULT_BOLD
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        header.addView(titleView)

        // Save — pill button with spinner overlay in a FrameLayout
        val saveWrapper = FrameLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, dpToPx(44))
        }

        saveButton = Button(this).apply {
            text = "✓  Save"
            setTextColor(Color.WHITE)
            background = roundedBg(C_BTN_ACTIVE, dpToPx(22).toFloat())
            textSize = 13f
            isAllCaps = false
            setPadding(dpToPx(20), 0, dpToPx(20), 0)
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            contentDescription = "photo_editor_save"
            setOnClickListener { saveImage() }
        }
        saveWrapper.addView(saveButton!!)

        headerProgressBar = ProgressBar(this, null, android.R.attr.progressBarStyleSmall).apply {
            visibility = View.GONE
            indeterminateTintList = android.content.res.ColorStateList.valueOf(Color.WHITE)
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                android.view.Gravity.CENTER
            )
        }
        saveWrapper.addView(headerProgressBar!!)

        header.addView(saveWrapper)

        rootLayout.addView(header, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ))

        // Canvas Container
        val canvasContainer = FrameLayout(this).apply {
            setBackgroundColor(C_BG_DARK)
        }
        canvasContainerRef = canvasContainer

        imageView = ImageView(this).apply {
            setImageBitmap(displayBitmap)
            scaleType = ImageView.ScaleType.FIT_CENTER
        }
        canvasContainer.addView(imageView, FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ))

        drawingCanvas = DrawingCanvas(this).apply { contentDescription = "photo_editor_canvas" }
        canvasContainer.addView(drawingCanvas, FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ))

        val colorSlider = ColorSliderView(this).apply {
            visibility = View.GONE
            contentDescription = "photo_editor_color_slider"
            onColorChanged = { color ->
                brushColor = color
                brushSizeSliderRef?.invalidate()
            }
        }
        val sliderLp = FrameLayout.LayoutParams(dpToPx(52), dpToPx(220)).apply {
            gravity = android.view.Gravity.END or android.view.Gravity.CENTER_VERTICAL
            marginEnd = dpToPx(8)
        }
        canvasContainer.addView(colorSlider, sliderLp)
        colorSliderRef = colorSlider

        rootLayout.addView(canvasContainer, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            0,
            1f
        ))

        // Crop panel — shown above toolbar when Crop is active
        val aspectRatioPanel = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(C_TOOLBAR)
            setPadding(dpToPx(8), dpToPx(10), dpToPx(8), dpToPx(10))
            visibility = View.GONE
        }

        val freeBtn = createAspectRatioButton("Free", 0f)
        val ratio1x1Btn = createAspectRatioButton("1:1", RATIO_1_1)
        val ratio4x3Btn = createAspectRatioButton("4:3", RATIO_4_3)
        val ratio16x9Btn = createAspectRatioButton("16:9", RATIO_16_9)

        aspectRatioButtons = mapOf(
            "free" to freeBtn,
            "1:1" to ratio1x1Btn,
            "4:3" to ratio4x3Btn,
            "16:9" to ratio16x9Btn
        )

        val cropDoneBtn = Button(this).apply {
            text = "✓  Done"
            setTextColor(Color.WHITE)
            background = roundedBg(C_BTN_GREEN, dpToPx(18).toFloat())
            textSize = 13f
            isAllCaps = false
            gravity = android.view.Gravity.CENTER
            minWidth = 0; minimumWidth = 0
            minHeight = 0; minimumHeight = 0
            setPadding(dpToPx(4), dpToPx(10), dpToPx(4), dpToPx(10))
            contentDescription = "photo_editor_crop_done"
            setOnClickListener { applyCropPreview() }
        }

        val cropBtnH = dpToPx(40)
        val gapCrop = dpToPx(6)
        fun cropLp() = LinearLayout.LayoutParams(0, cropBtnH, 1f).apply { marginEnd = gapCrop }
        aspectRatioPanel.addView(freeBtn, cropLp())
        aspectRatioPanel.addView(ratio1x1Btn, cropLp())
        aspectRatioPanel.addView(ratio4x3Btn, cropLp())
        aspectRatioPanel.addView(ratio16x9Btn, cropLp())
        aspectRatioPanel.addView(cropDoneBtn, LinearLayout.LayoutParams(0, cropBtnH, 1f))

        rootLayout.addView(aspectRatioPanel, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ))

        aspectRatioPanelRef = aspectRatioPanel

        // Mark panel — shown above toolbar when Mark is active
        val markActionsPanel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(C_TOOLBAR)
            setPadding(dpToPx(16), dpToPx(6), dpToPx(16), dpToPx(8))
            visibility = View.GONE
        }

        // ── Brush size slider row ──────────────────────────────────────────
        val brushSizeSlider = BrushSizeSliderView(this).apply {
            contentDescription = "photo_editor_brush_size_slider"
            onSizeChanged = { size -> brushWidth = size; drawingCanvas.invalidate() }
        }
        brushSizeSliderRef = brushSizeSlider
        markActionsPanel.addView(brushSizeSlider, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, dpToPx(44)))

        // ── Undo / Redo / Done row ─────────────────────────────────────────
        val btnRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
        }

        val undoBtn = Button(this).apply {
            text = makePanelLabel("↶", "Undo")
            setTextColor(Color.WHITE)
            background = roundedBg(C_BTN, dpToPx(18).toFloat())
            textSize = 13f
            isAllCaps = false
            gravity = android.view.Gravity.CENTER
            setPadding(dpToPx(4), dpToPx(10), dpToPx(4), dpToPx(10))
            contentDescription = "photo_editor_undo"
            setOnClickListener { undo() }
        }
        undoButton = undoBtn

        val redoBtn = Button(this).apply {
            text = makePanelLabel("↷", "Redo")
            setTextColor(Color.WHITE)
            background = roundedBg(C_BTN, dpToPx(18).toFloat())
            textSize = 13f
            isAllCaps = false
            gravity = android.view.Gravity.CENTER
            setPadding(dpToPx(4), dpToPx(10), dpToPx(4), dpToPx(10))
            contentDescription = "photo_editor_redo"
            setOnClickListener { redo() }
        }
        redoButton = redoBtn

        val markDoneBtn = Button(this).apply {
            text = makePanelLabel("✓", "Done")
            setTextColor(Color.WHITE)
            background = roundedBg(C_BTN_GREEN, dpToPx(18).toFloat())
            textSize = 13f
            isAllCaps = false
            gravity = android.view.Gravity.CENTER
            setPadding(dpToPx(4), dpToPx(10), dpToPx(4), dpToPx(10))
            contentDescription = "photo_editor_done"
            setOnClickListener { deactivateCurrentMode() }
        }

        val markGap = dpToPx(8)
        fun markLp() = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = markGap }
        btnRow.addView(undoBtn, markLp())
        btnRow.addView(redoBtn, markLp())
        btnRow.addView(markDoneBtn, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        markActionsPanel.addView(btnRow, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))

        rootLayout.addView(markActionsPanel, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ))
        markActionsPanelRef = markActionsPanel

        // Flip panel — shown above toolbar when Flip is active
        val flipPanel = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(C_TOOLBAR)
            setPadding(dpToPx(16), dpToPx(8), dpToPx(16), dpToPx(8))
            visibility = View.GONE
        }

        val hFlipBtn = Button(this).apply {
            text = makePanelLabel("↔", "H-Flip")
            setTextColor(Color.WHITE)
            background = roundedBg(C_BTN, dpToPx(18).toFloat())
            textSize = 13f
            isAllCaps = false
            gravity = android.view.Gravity.CENTER
            setPadding(dpToPx(4), dpToPx(10), dpToPx(4), dpToPx(10))
            contentDescription = "photo_editor_flip_horizontal"
            setOnClickListener { performFlip(horizontal = true) }
        }
        val vFlipBtn = Button(this).apply {
            text = makePanelLabel("↕", "V-Flip")
            setTextColor(Color.WHITE)
            background = roundedBg(C_BTN, dpToPx(18).toFloat())
            textSize = 13f
            isAllCaps = false
            gravity = android.view.Gravity.CENTER
            setPadding(dpToPx(4), dpToPx(10), dpToPx(4), dpToPx(10))
            contentDescription = "photo_editor_flip_vertical"
            setOnClickListener { performFlip(horizontal = false) }
        }
        val flipDoneBtn = Button(this).apply {
            text = makePanelLabel("✓", "Done")
            setTextColor(Color.WHITE)
            background = roundedBg(C_BTN_GREEN, dpToPx(18).toFloat())
            textSize = 13f
            isAllCaps = false
            gravity = android.view.Gravity.CENTER
            setPadding(dpToPx(4), dpToPx(10), dpToPx(4), dpToPx(10))
            contentDescription = "photo_editor_flip_done"
            setOnClickListener { deactivateCurrentMode() }
        }

        val gapFlip = dpToPx(8)
        fun flipLp() = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = gapFlip }
        flipPanel.addView(hFlipBtn, flipLp())
        flipPanel.addView(vFlipBtn, flipLp())
        flipPanel.addView(flipDoneBtn, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))

        rootLayout.addView(flipPanel, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ))
        flipPanelRef = flipPanel

        // Rotate panel — shown above toolbar when Rotate is active
        val rotatePanel = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(C_TOOLBAR)
            setPadding(dpToPx(16), dpToPx(8), dpToPx(16), dpToPx(8))
            visibility = View.GONE
        }

        val rotateCWBtn = Button(this).apply {
            text = makePanelLabel("↻", "90°")
            setTextColor(Color.WHITE)
            background = roundedBg(C_BTN, dpToPx(18).toFloat())
            textSize = 13f
            isAllCaps = false
            gravity = android.view.Gravity.CENTER
            setPadding(dpToPx(4), dpToPx(10), dpToPx(4), dpToPx(10))
            contentDescription = "photo_editor_rotate_cw"
            setOnClickListener { performRotate(90f) }
        }
        val rotateCCWBtn = Button(this).apply {
            text = makePanelLabel("↺", "90°")
            setTextColor(Color.WHITE)
            background = roundedBg(C_BTN, dpToPx(18).toFloat())
            textSize = 13f
            isAllCaps = false
            gravity = android.view.Gravity.CENTER
            setPadding(dpToPx(4), dpToPx(10), dpToPx(4), dpToPx(10))
            contentDescription = "photo_editor_rotate_ccw"
            setOnClickListener { performRotate(270f) }
        }
        val rotateDoneBtn = Button(this).apply {
            text = makePanelLabel("✓", "Done")
            setTextColor(Color.WHITE)
            background = roundedBg(C_BTN_GREEN, dpToPx(18).toFloat())
            textSize = 13f
            isAllCaps = false
            gravity = android.view.Gravity.CENTER
            setPadding(dpToPx(4), dpToPx(10), dpToPx(4), dpToPx(10))
            contentDescription = "photo_editor_rotate_done"
            setOnClickListener { deactivateCurrentMode() }
        }

        val gapRotate = dpToPx(8)
        fun rotateLp() = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = gapRotate }
        rotatePanel.addView(rotateCWBtn, rotateLp())
        rotatePanel.addView(rotateCCWBtn, rotateLp())
        rotatePanel.addView(rotateDoneBtn, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))

        rootLayout.addView(rotatePanel, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ))
        rotatePanelRef = rotatePanel

        // Bottom Toolbar — icon+label slot buttons
        val toolbar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(C_TOOLBAR)
            setPadding(0, dpToPx(4), 0, dpToPx(4))
        }

        val (markBtn, markSlot) = createToolSlot("✎", "Mark", MODE_MARK)
        val (cropBtn, cropSlot) = createToolSlot("⌗", "Crop", MODE_CROP, aspectRatioPanel)
        cropButtonRef = cropBtn
        val (flipBtn, flipSlot)     = createToolSlot("⇆", "Flip", MODE_FLIP)
        val (rotateBtn, rotateSlot) = createToolSlot("↻", "Rotate", MODE_ROTATE)
        rotateButton = rotateBtn

        toolbar.addView(markSlot,   LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        toolbar.addView(cropSlot,   LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        toolbar.addView(flipSlot,   LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        toolbar.addView(rotateSlot, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        toolbarButtonsList.addAll(listOf(markBtn, cropBtn, flipBtn, rotateBtn, undoBtn, redoBtn))

        // Thin divider between canvas/panels and toolbar
        rootLayout.addView(View(this).apply { setBackgroundColor(C_DIVIDER) },
            LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dpToPx(1)))

        rootLayout.addView(toolbar, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ))

        setContentView(rootLayout)

        // Enforce hidden state after layout is attached
        aspectRatioPanelRef?.visibility = View.GONE
        markActionsPanelRef?.visibility = View.GONE
        flipPanelRef?.visibility = View.GONE
        rotatePanelRef?.visibility = View.GONE
    }

    private fun setupWindowInsets() {
        ViewCompat.setOnApplyWindowInsetsListener(rootLayout) { v, insets ->
            val systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom)
            insets
        }
    }

    private var aspectRatioPanelRef: View? = null

    private fun deactivateCurrentMode() {
        editMode = MODE_NONE
        drawingCanvas.setMode(MODE_NONE)
        drawingCanvas.resetZoom()
        activeButton?.let { btn ->
            btn.setTextColor(C_ICON_INACTIVE)
            toolIndicators[btn]?.visibility = View.INVISIBLE
        }
        activeButton = null
        aspectRatioPanelRef?.visibility = View.GONE
        markActionsPanelRef?.visibility = View.GONE
        flipPanelRef?.visibility = View.GONE
        rotatePanelRef?.visibility = View.GONE
        canvasContainerRef.setPadding(0, 0, 0, 0)
        colorSliderRef?.visibility = View.GONE
    }

    private fun createToolButton(icon: String, label: String, mode: Int, contextPanel: View? = null): Button {
        if (contextPanel != null) aspectRatioPanelRef = contextPanel
        return Button(this).apply {
            text = makeIconLabel(icon, label)
            setTextColor(C_ICON_INACTIVE)
            setBackgroundColor(Color.TRANSPARENT)
            textSize = 12f
            isAllCaps = false
            setSingleLine(false)
            gravity = android.view.Gravity.CENTER
            minWidth = 0; minimumWidth = 0
            setPadding(dpToPx(4), dpToPx(8), dpToPx(4), dpToPx(4))
            contentDescription = "photo_editor_tool_${label.lowercase()}"
            setOnClickListener {
                when {
                    mode >= 0 -> {
                        if (editMode == mode && activeButton == this) {
                            deactivateCurrentMode()
                            return@setOnClickListener
                        }
                        // Crop again while a crop preview is showing → back to the
                        // pre-crop image with the previous frame, so it can be adjusted
                        if (mode == MODE_CROP && isCropPreviewActive) {
                            canvasContainerRef.setPadding(dpToPx(24), 0, dpToPx(24), 0)
                            undoCropPreview()
                            return@setOnClickListener
                        }
                        if (isCropPreviewActive && mode != MODE_CROP) commitCropPreview()
                        editMode = mode
                        drawingCanvas.setMode(if (mode == MODE_FLIP || mode == MODE_ROTATE) MODE_NONE else mode)
                        drawingCanvas.visibility = View.VISIBLE
                        highlightToolButton(this)
                        if (mode != MODE_MARK) drawingCanvas.resetZoom()
                        markActionsPanelRef?.visibility = if (mode == MODE_MARK)   View.VISIBLE else View.GONE
                        flipPanelRef?.visibility        = if (mode == MODE_FLIP)   View.VISIBLE else View.GONE
                        rotatePanelRef?.visibility      = if (mode == MODE_ROTATE) View.VISIBLE else View.GONE
                        colorSliderRef?.visibility = if (mode == MODE_MARK) View.VISIBLE else View.GONE
                        if (mode == MODE_CROP) {
                            canvasContainerRef.setPadding(dpToPx(24), 0, dpToPx(24), 0)
                            aspectRatioPanelRef?.visibility = View.VISIBLE
                            cropAspectRatio = 0f
                            highlightAspectRatioButton("free")
                        } else {
                            canvasContainerRef.setPadding(0, 0, 0, 0)
                            aspectRatioPanelRef?.visibility = View.GONE
                        }
                    }
                    mode == -1 -> undo()
                    mode == -2 -> redo()
                }
            }
        }
    }

    private fun createToolSlot(icon: String, label: String, mode: Int, contextPanel: View? = null): Pair<Button, LinearLayout> {
        val btn = createToolButton(icon, label, mode, contextPanel)
        val dot = View(this).apply {
            background = roundedBg(C_BTN_ACTIVE, dpToPx(3).toFloat())
            visibility = View.INVISIBLE
        }
        toolIndicators[btn] = dot
        val dotLp = LinearLayout.LayoutParams(dpToPx(6), dpToPx(4)).also {
            it.gravity = android.view.Gravity.CENTER_HORIZONTAL
            it.topMargin = dpToPx(2)
        }
        val slot = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = android.view.Gravity.CENTER
            addView(btn, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))
            addView(dot, dotLp)
        }
        return Pair(btn, slot)
    }

    private fun createAspectRatioButton(label: String, aspectRatio: Float): Button {
        return Button(this).apply {
            text = label
            setTextColor(C_ICON_INACTIVE)
            background = chipBg(false)
            textSize = 13f
            isAllCaps = false
            gravity = android.view.Gravity.CENTER
            minWidth = 0; minimumWidth = 0
            minHeight = 0; minimumHeight = 0
            setPadding(dpToPx(4), dpToPx(10), dpToPx(4), dpToPx(10))
            contentDescription = "photo_editor_crop_${label.lowercase().replace(':', '_')}"
            setOnClickListener {
                cropAspectRatio = aspectRatio
                drawingCanvas.setCropAspectRatio(aspectRatio)
                highlightAspectRatioButton(label.lowercase())
            }
        }
    }

    private fun highlightAspectRatioButton(selected: String) {
        aspectRatioButtons.forEach { (label, btn) ->
            val active = label == selected
            btn.background = chipBg(active)
            btn.setTextColor(if (active) Color.WHITE else C_ICON_INACTIVE)
        }
    }

    private fun highlightToolButton(button: Button) {
        activeButton?.let { prev ->
            prev.setTextColor(C_ICON_INACTIVE)
            toolIndicators[prev]?.visibility = View.INVISIBLE
        }
        button.setTextColor(Color.WHITE)
        toolIndicators[button]?.visibility = View.VISIBLE
        activeButton = button
    }

    @Suppress("unused")
    private fun highlightButton(button: Button) = highlightToolButton(button)

    private fun performFlip(horizontal: Boolean = true) {
        if (isCropPreviewActive) commitCropPreview()
        val bitmap = displayBitmap ?: return

        val sx = if (horizontal) -1f else 1f
        val sy = if (horizontal) 1f else -1f
        val flipped = Bitmap.createBitmap(
            bitmap, 0, 0, bitmap.width, bitmap.height,
            android.graphics.Matrix().apply { postScale(sx, sy, bitmap.width / 2f, bitmap.height / 2f) }, true
        )
        displayBitmap = flipped
        imageView.setImageBitmap(flipped)

        if (strokes.isNotEmpty()) {
            val strokeMatrix = android.graphics.Matrix().apply {
                postScale(sx, sy,
                    if (horizontal) bitmap.width / 2f else 0f,
                    if (horizontal) 0f else bitmap.height / 2f)
            }
            strokes.forEach { it.transform(strokeMatrix) }
        }
        drawingCanvas.invalidate()
    }

    private fun performRotate(degrees: Float) {
        if (isCropPreviewActive) commitCropPreview()
        val bitmap = displayBitmap ?: return

        val rotMatrix = android.graphics.Matrix().apply { postRotate(degrees) }
        val rotated = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, rotMatrix, true)

        if (strokes.isNotEmpty()) {
            val strokeMatrix = android.graphics.Matrix().apply {
                setRotate(degrees)
                when (degrees) {
                    90f  -> postTranslate(bitmap.height.toFloat(), 0f)
                    180f -> postTranslate(bitmap.width.toFloat(), bitmap.height.toFloat())
                    270f -> postTranslate(0f, bitmap.width.toFloat())
                }
            }
            strokes.forEach { it.transform(strokeMatrix) }
        }

        displayBitmap = rotated
        imageView.setImageBitmap(rotated)
        cropRect.set(0f, 0f, rotated.width.toFloat(), rotated.height.toFloat())
        drawingCanvas.invalidate()
    }

    private fun undo() {
        if (isCropPreviewActive) { undoCropPreview(); return }
        if (strokes.isNotEmpty()) {
            // Push a deep copy so later flip transforms don't corrupt history
            undoStack.add(StrokeState(
                strokes.map { Path(it) },
                strokeColors.toList(),
                strokeWidths.toList()
            ))
            strokes.removeAt(strokes.size - 1)
            strokeColors.removeAt(strokeColors.size - 1)
            strokeWidths.removeAt(strokeWidths.size - 1)
            drawingCanvas.invalidate()
        }
    }

    private fun redo() {
        if (undoStack.isNotEmpty()) {
            val state = undoStack.removeAt(undoStack.size - 1)
            strokes.clear()
            strokes.addAll(state.paths)
            strokeColors.clear()
            strokeColors.addAll(state.colors)
            strokeWidths.clear()
            strokeWidths.addAll(state.widths)
            drawingCanvas.invalidate()
        }
    }

    private fun applyCropPreview() {
        try {
            val bitmap = displayBitmap ?: return

            // Save current crop state so undo can fully restore it
            savedCropRect.set(cropRect)
            savedCropAspectRatio = cropAspectRatio

            // Draw strokes on full-resolution copy first (same order as saveImage)
            val fullCopy = Bitmap.createBitmap(bitmap.width, bitmap.height, Bitmap.Config.ARGB_8888)
            val fullCanvas = Canvas(fullCopy)
            fullCanvas.drawBitmap(bitmap, 0f, 0f, null)

            if (strokes.isNotEmpty()) {
                val paint = Paint().apply {
                    isAntiAlias = true
                    style = Paint.Style.STROKE
                    strokeCap = Paint.Cap.ROUND
                    strokeJoin = Paint.Join.ROUND
                }
                for (i in strokes.indices) {
                    paint.color = strokeColors[i]
                    paint.strokeWidth = strokeWidths[i]
                    fullCanvas.drawPath(strokes[i], paint)
                }
            }

            // Apply crop to produce preview
            val cropped = if (cropRect.width() > 0 && cropRect.height() > 0 &&
                (cropRect.left > 0 || cropRect.top > 0 ||
                 cropRect.right < bitmap.width || cropRect.bottom < bitmap.height)) {
                val c = Bitmap.createBitmap(
                    fullCopy,
                    cropRect.left.toInt(), cropRect.top.toInt(),
                    cropRect.width().toInt(), cropRect.height().toInt()
                )
                fullCopy.recycle()
                c
            } else {
                fullCopy
            }

            previewBitmap = cropped
            isCropPreviewActive = true

            // Show cropped result in editor
            imageView.setImageBitmap(cropped)
            drawingCanvas.visibility = View.GONE

            // Hide aspect ratio panel
            aspectRatioPanelRef?.visibility = View.GONE

            // Deselect active toolbar button
            editMode = MODE_NONE
            activeButton?.let { btn ->
                btn.setTextColor(C_ICON_INACTIVE)
                toolIndicators[btn]?.visibility = View.INVISIBLE
            }
            activeButton = null

            Toast.makeText(this, "Cropped: ${cropped.width}×${cropped.height} — tap Crop to adjust or Save to confirm", Toast.LENGTH_LONG).show()
        } catch (e: Exception) {
            Log.e(TAG, "Crop preview failed: ${e.message}", e)
            Toast.makeText(this, "Failed to preview crop", Toast.LENGTH_SHORT).show()
        }
    }

    private fun undoCropPreview() {
        isCropPreviewActive = false
        previewBitmap?.recycle()
        previewBitmap = null

        // Restore full image in editor
        imageView.setImageBitmap(displayBitmap)
        drawingCanvas.visibility = View.VISIBLE

        // Re-enter crop mode, restoring the exact rect and ratio the user had before preview
        editMode = MODE_CROP
        cropAspectRatio = savedCropAspectRatio
        drawingCanvas.restoreCropMode(savedCropRect, savedCropAspectRatio)

        // Re-highlight the correct aspect ratio button
        val ratioKey = when (savedCropAspectRatio) {
            RATIO_1_1 -> "1:1"
            RATIO_4_3 -> "4:3"
            RATIO_16_9 -> "16:9"
            else -> "free"
        }
        highlightAspectRatioButton(ratioKey)

        // Show aspect ratio panel
        aspectRatioPanelRef?.visibility = View.VISIBLE

        // Re-highlight crop button
        cropButtonRef?.let { highlightButton(it) }

        Toast.makeText(this, "Adjust crop and tap Done again", Toast.LENGTH_SHORT).show()
    }

    private fun commitCropPreview() {
        if (!isCropPreviewActive || previewBitmap == null) return
        // Replace displayBitmap with the cropped image so marking coordinates are correct
        displayBitmap = previewBitmap
        committedCropWidth = previewBitmap!!.width
        committedCropHeight = previewBitmap!!.height
        previewBitmap = null
        isCropPreviewActive = false
        cropWasCommitted = true
        // Clear strokes — they were burned into displayBitmap during preview
        strokes.clear()
        strokeColors.clear()
        strokeWidths.clear()
        undoStack.clear()
        // Reset crop rect to the new full image
        cropRect.set(0f, 0f, displayBitmap!!.width.toFloat(), displayBitmap!!.height.toFloat())
        Log.d(TAG, "✂️ Crop committed: ${displayBitmap!!.width}×${displayBitmap!!.height}")
    }

    private fun setSavingState(saving: Boolean) {
        isSaving = saving
        runOnUiThread {
            // Hide the button text and show spinner in the same slot when saving
            saveButton?.visibility = if (saving) View.INVISIBLE else View.VISIBLE
            headerProgressBar?.visibility = if (saving) View.VISIBLE else View.GONE
            closeButton?.apply {
                isEnabled = !saving
                alpha = if (saving) 0.5f else 1f
            }
            toolbarButtonsList.forEach { btn ->
                btn.isEnabled = !saving
                btn.alpha = if (saving) 0.5f else 1f
            }
        }
    }

    private fun saveImage() {
        if (isSaving) return
        setSavingState(true)

        // Snapshot mutable state on the UI thread before handing off to background
        val snapshotBitmap = displayBitmap
        val snapshotStrokes = strokes.map { Path(it) }
        val snapshotColors = strokeColors.toList()
        val snapshotWidths = strokeWidths.toList()
        val snapshotEditMode = editMode
        val snapshotCropRect = RectF(cropRect)
        val snapshotIsCropPreview = isCropPreviewActive
        val snapshotPreviewBitmap = previewBitmap
        val snapshotCropWasCommitted = cropWasCommitted
        val snapshotCommittedW = committedCropWidth
        val snapshotCommittedH = committedCropHeight
        val snapshotImagePath = imagePath
        val snapshotSerializedStrokes = serializeStrokes()

        Thread {
            try {
                val originalPath = if (snapshotImagePath.startsWith("file://")) snapshotImagePath.substring(7) else snapshotImagePath
                val keepPng = originalPath.endsWith(".png", ignoreCase = true)
                val outputFormat = if (keepPng) Bitmap.CompressFormat.PNG else Bitmap.CompressFormat.JPEG
                val outputPath = originalPath.replaceFirst("\\.\\w+$".toRegex(), if (keepPng) ".png" else ".jpg")

                // If crop preview is active, save the already-composed preview bitmap directly
                if (snapshotIsCropPreview && snapshotPreviewBitmap != null) {
                    val bitmap = snapshotPreviewBitmap
                    FileOutputStream(File(outputPath)).use { bitmap.compress(outputFormat, 90, it) }
                    Log.d(TAG, "✅ Saved crop preview: ${bitmap.width}×${bitmap.height} → $outputPath")
                    runOnUiThread {
                        setResult(RESULT_OK, Intent().apply {
                            putExtra("imagePath", outputPath)
                            putExtra("strokes", snapshotSerializedStrokes)
                            putExtra("isCropped", true)
                            putExtra("cropWidth", bitmap.width)
                            putExtra("cropHeight", bitmap.height)
                        })
                        finish()
                    }
                    return@Thread
                }

                if (snapshotBitmap == null) throw Exception("No image loaded")

                Log.d(TAG, "========== SAVE IMAGE ==========")

                // Step 1: Draw strokes on a FULL-RESOLUTION copy first (strokes are in image coords)
                val fullBitmap = Bitmap.createBitmap(snapshotBitmap.width, snapshotBitmap.height, Bitmap.Config.ARGB_8888)
                val fullCanvas = Canvas(fullBitmap)
                fullCanvas.drawBitmap(snapshotBitmap, 0f, 0f, null)

                if (snapshotStrokes.isNotEmpty()) {
                    val paint = Paint().apply {
                        isAntiAlias = true
                        style = Paint.Style.STROKE
                        strokeCap = Paint.Cap.ROUND
                        strokeJoin = Paint.Join.ROUND
                    }

                    for (i in snapshotStrokes.indices) {
                        paint.color = snapshotColors[i]
                        paint.strokeWidth = snapshotWidths[i]
                        fullCanvas.drawPath(snapshotStrokes[i], paint)
                    }
                }

                // Step 2: Apply crop AFTER drawing strokes so coordinates stay consistent
                var isCropped = false
                val resultBitmap: Bitmap
                if (snapshotEditMode == MODE_CROP) {
                    if (snapshotCropRect.width() > 0 && snapshotCropRect.height() > 0 &&
                        (snapshotCropRect.left > 0 || snapshotCropRect.top > 0 ||
                         snapshotCropRect.right < snapshotBitmap.width || snapshotCropRect.bottom < snapshotBitmap.height)) {
                        try {
                            resultBitmap = Bitmap.createBitmap(
                                fullBitmap,
                                snapshotCropRect.left.toInt(), snapshotCropRect.top.toInt(),
                                snapshotCropRect.width().toInt(), snapshotCropRect.height().toInt()
                            )
                            fullBitmap.recycle()
                            isCropped = true
                            Log.d(TAG, "✂️ Cropped: ${resultBitmap.width}×${resultBitmap.height}")
                        } catch (e: Exception) {
                            Log.e(TAG, "✂️ Crop failed: ${e.message}")
                            throw e
                        }
                    } else {
                        resultBitmap = fullBitmap
                    }
                } else {
                    resultBitmap = fullBitmap
                }

                val savedFile = File(outputPath)
                FileOutputStream(savedFile).use { resultBitmap.compress(outputFormat, 90, it) }
                resultBitmap.recycle()
                Log.d(TAG, "✅ Saved: $outputPath")

                val finalIsCropped = isCropped || snapshotCropWasCommitted
                val finalCropWidth = if (isCropped) snapshotCropRect.width().toInt() else if (snapshotCropWasCommitted) snapshotCommittedW else 0
                val finalCropHeight = if (isCropped) snapshotCropRect.height().toInt() else if (snapshotCropWasCommitted) snapshotCommittedH else 0

                runOnUiThread {
                    imagePath = outputPath
                    setResult(RESULT_OK, Intent().apply {
                        putExtra("imagePath", outputPath)
                        putExtra("strokes", snapshotSerializedStrokes)
                        if (finalIsCropped) {
                            putExtra("isCropped", true)
                            putExtra("cropWidth", finalCropWidth)
                            putExtra("cropHeight", finalCropHeight)
                        }
                    })
                    finish()
                }

            } catch (e: Throwable) {
                Log.e(TAG, "Failed to save image: ${e.message}", e)
                val reason = if (e is OutOfMemoryError) "image is too large" else e.message
                runOnUiThread {
                    Toast.makeText(this, "Failed to save: $reason", Toast.LENGTH_SHORT).show()
                    setSavingState(false)
                }
            }
        }.start()
    }

    private fun serializeStrokes(): String {
        val sb = StringBuilder("[")
        strokes.indices.forEach { i ->
            if (i > 0) sb.append(",")
            sb.append("{\"color\":${strokeColors[i]},\"width\":${strokeWidths[i]}}")
        }
        sb.append("]")
        return sb.toString()
    }

    private fun createOutputFile(): File {
        val dir = File(cacheDir, "image_editor")
        if (!dir.exists()) dir.mkdirs()
        return File(dir, "image_${UUID.randomUUID()}.png")
    }

    private inner class BrushSizeSliderView(context: android.content.Context) : View(context) {
        private val minSize = 3f
        private val maxSize = 40f
        // Start at current brushWidth
        private var thumbFraction = (brushWidth - minSize) / (maxSize - minSize)
        var onSizeChanged: ((Float) -> Unit)? = null

        val currentSize: Float get() = minSize + thumbFraction * (maxSize - minSize)

        private val trackPadPx get() = dpToPx(22).toFloat()

        override fun onDraw(canvas: Canvas) {
            val w  = width.toFloat()
            val h  = height.toFloat()
            val cy = h / 2f
            val tl = trackPadPx
            val tr = w - trackPadPx
            val len = tr - tl

            // Tapered track: thin line on left → thick line on right
            val segments = 60
            for (i in 0 until segments) {
                val frac = i.toFloat() / segments
                val x1 = tl + frac * len
                val x2 = tl + (frac + 1f / segments) * len
                val sw = 2f + frac * 14f
                canvas.drawLine(x1, cy, x2, cy,
                    Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = Color.argb(180, 255, 255, 255)
                        strokeWidth = sw
                        strokeCap = Paint.Cap.ROUND
                    })
            }

            // Thumb
            val tx = tl + thumbFraction * len
            val thumbR = dpToPx(11).toFloat()
            // Shadow
            canvas.drawCircle(tx, cy, thumbR + dpToPx(2).toFloat(),
                Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(80, 0, 0, 0) })
            // White ring
            canvas.drawCircle(tx, cy, thumbR,
                Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE })
            // Current colour + size preview dot inside thumb
            val dotR = (currentSize / maxSize * thumbR * 0.75f).coerceIn(2f, thumbR - dpToPx(3).toFloat())
            canvas.drawCircle(tx, cy, dotR,
                Paint(Paint.ANTI_ALIAS_FLAG).apply { color = brushColor })
        }

        override fun onTouchEvent(event: MotionEvent): Boolean {
            if (event.action == MotionEvent.ACTION_DOWN ||
                event.action == MotionEvent.ACTION_MOVE) {
                val tl = trackPadPx
                val tr = width - trackPadPx
                thumbFraction = ((event.x - tl) / (tr - tl)).coerceIn(0f, 1f)
                onSizeChanged?.invoke(currentSize)
                invalidate()
                parent?.requestDisallowInterceptTouchEvent(true)
                return true
            }
            return false
        }
    }

    private inner class ColorSliderView(context: android.content.Context) : View(context) {
        private var thumbFraction = 0f
        var onColorChanged: ((Int) -> Unit)? = null
        private var gradient: android.graphics.LinearGradient? = null

        // Bar is narrower than the view so the thumb circle is fully contained
        private val barWidthDp = 14
        private val thumbRadiusDp = 14   // must fit within (viewWidthDp/2) — view is 52dp → 26dp > 14dp ✓

        // Ends at pink/magenta (300°) — visually distinct from red at the top.
        // Both hsvAt and the gradient use the same mapping so they always agree.
        private val maxHueDeg = 300f
        private val colorSteps = 60

        private fun hsvAt(f: Float): Int =
            Color.HSVToColor(floatArrayOf(f * maxHueDeg, 1f, 1f))

        override fun onSizeChanged(w: Int, h: Int, oldW: Int, oldH: Int) {
            super.onSizeChanged(w, h, oldW, oldH)
            val cx  = w / 2f
            val tr  = dpToPx(thumbRadiusDp).toFloat()
            val pad = tr + dpToPx(3).toFloat()  // shadow (tr+2dp) + 1dp safety
            val colors = IntArray(colorSteps + 1) { i ->
                hsvAt(i.toFloat() / colorSteps)
            }
            gradient = android.graphics.LinearGradient(
                cx, pad, cx, h - pad,
                colors, null, android.graphics.Shader.TileMode.CLAMP
            )
        }

        override fun onDraw(canvas: Canvas) {
            val w   = width.toFloat()
            val h   = height.toFloat()
            val cx  = w / 2f
            val barW  = dpToPx(barWidthDp).toFloat()
            val barRx = barW / 2f
            val tr  = dpToPx(thumbRadiusDp).toFloat()
            val pad = tr + dpToPx(3).toFloat()
            val top = pad
            val bot = h - pad

            // Gradient pill spans the thumb travel range
            val gradPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { shader = gradient }
            canvas.drawRoundRect(cx - barRx, top, cx + barRx, bot, barRx, barRx, gradPaint)

            // Thumb Y uses the same linear mapping as the touch input so position
            // and selected colour are always in perfect sync.
            val ty = top + thumbFraction * (bot - top)

            // Shadow
            canvas.drawCircle(cx, ty, tr + dpToPx(2).toFloat(),
                Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(80, 0, 0, 0) })
            // White ring
            canvas.drawCircle(cx, ty, tr,
                Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE })
            // Colour fill (3dp inset)
            canvas.drawCircle(cx, ty, tr - dpToPx(3).toFloat(),
                Paint(Paint.ANTI_ALIAS_FLAG).apply { color = hsvAt(thumbFraction) })
            // Thin white border on the fill circle
            canvas.drawCircle(cx, ty, tr - dpToPx(3).toFloat(),
                Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = Color.argb(80, 255, 255, 255)
                    strokeWidth = dpToPx(1).toFloat()
                    style = Paint.Style.STROKE
                })
        }

        override fun onTouchEvent(event: MotionEvent): Boolean {
            if (event.action == MotionEvent.ACTION_DOWN ||
                event.action == MotionEvent.ACTION_MOVE) {
                val h   = height.toFloat()
                val tr  = dpToPx(thumbRadiusDp).toFloat()
                val pad = tr + dpToPx(3).toFloat()
                thumbFraction = ((event.y - pad) / (h - 2 * pad)).coerceIn(0f, 1f)
                onColorChanged?.invoke(hsvAt(thumbFraction))
                invalidate()
                parent?.requestDisallowInterceptTouchEvent(true)
                return true
            }
            return false
        }
    }

    // Drawing Canvas
    private inner class DrawingCanvas(context: android.content.Context) : View(context) {
        private var currentPath: Path? = null
        private var currentMode = MODE_NONE
        private var currentCropAspectRatio = 0f

        // Zoom state (Mark mode only)
        private val zoomMatrix = android.graphics.Matrix()
        private var zoomScale = 1f
        private var isScaling = false
        private var lastZoomFocusX = 0f
        private var lastZoomFocusY = 0f

        private val scaleGestureDetector = ScaleGestureDetector(context,
            object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
                override fun onScaleBegin(detector: ScaleGestureDetector): Boolean {
                    return when (currentMode) {
                        MODE_MARK -> {
                            isScaling = true
                            currentPath = null
                            lastZoomFocusX = detector.focusX
                            lastZoomFocusY = detector.focusY
                            true
                        }
                        MODE_CROP -> {
                            if (currentCropAspectRatio > 0f) return false  // locked ratio — no pinch
                            isScaling = true
                            isDraggingCropCorner = false
                            touchMode = -1
                            true
                        }
                        else -> false
                    }
                }
                override fun onScale(detector: ScaleGestureDetector): Boolean {
                    when (currentMode) {
                        MODE_MARK -> {
                            val focusX = detector.focusX
                            val focusY = detector.focusY
                            zoomMatrix.postScale(detector.scaleFactor, detector.scaleFactor, focusX, focusY)
                            zoomMatrix.postTranslate(focusX - lastZoomFocusX, focusY - lastZoomFocusY)
                            lastZoomFocusX = focusX
                            lastZoomFocusY = focusY
                            val vals = FloatArray(9).also { zoomMatrix.getValues(it) }
                            val s = vals[android.graphics.Matrix.MSCALE_X]
                            when {
                                s < 1f -> zoomMatrix.reset()
                                s > 5f -> zoomMatrix.postScale(5f / s, 5f / s, focusX, focusY)
                            }
                            zoomScale = FloatArray(9).also { zoomMatrix.getValues(it) }[android.graphics.Matrix.MSCALE_X]
                            syncImageViewZoom()
                            invalidate()
                        }
                        MODE_CROP -> scaleCropRect(detector.scaleFactor, detector.focusX, detector.focusY)
                    }
                    return true
                }
                override fun onScaleEnd(detector: ScaleGestureDetector) { isScaling = false }
            })

        // Sync imageView's matrix so image and strokes zoom together
        private fun syncImageViewZoom() {
            val bitmapW = displayBitmap?.width?.toFloat() ?: return
            val bitmapH = displayBitmap?.height?.toFloat() ?: return
            val vw = imageView.width.toFloat()
            val vh = imageView.height.toFloat()
            if (vw == 0f || vh == 0f) return

            val s = minOf(vw / bitmapW, vh / bitmapH)
            val dx = (vw - bitmapW * s) / 2f
            val dy = (vh - bitmapH * s) / 2f

            val m = android.graphics.Matrix().apply {
                setScale(s, s)
                postTranslate(dx, dy)
                postConcat(zoomMatrix)
            }
            imageView.scaleType = ImageView.ScaleType.MATRIX
            imageView.imageMatrix = m
        }

        fun resetZoom() {
            zoomMatrix.reset()
            zoomScale = 1f
            isScaling = false
            imageView.scaleType = ImageView.ScaleType.FIT_CENTER
            invalidate()
        }

        fun setMode(mode: Int) {
            currentMode = mode
            if (mode == MODE_CROP) {
                // Initialize crop rect to full image area
                cropRect.set(0f, 0f, displayBitmap!!.width.toFloat(), displayBitmap!!.height.toFloat())
                currentCropAspectRatio = 0f  // Start with free crop
                post { canvasContainerRef.setPadding(dpToPx(24), 0, dpToPx(24), 0) }
            } else {
                post { canvasContainerRef.setPadding(0, 0, 0, 0) }
            }
            invalidate()
        }

        fun restoreCropMode(rect: RectF, aspectRatio: Float) {
            currentMode = MODE_CROP
            cropRect.set(rect)
            currentCropAspectRatio = aspectRatio
            invalidate()
        }

        fun setCropAspectRatio(ratio: Float) {
            currentCropAspectRatio = ratio
            if (ratio > 0) {
                // Reset to full image first, then apply aspect ratio constraint
                val imageWidth = displayBitmap!!.width.toFloat()
                val imageHeight = displayBitmap!!.height.toFloat()

                // Start with full image dimensions
                val width = imageWidth
                val height = width / ratio

                if (height <= imageHeight) {
                    // Width-constrained: use full width, adjust height
                    cropRect.set(0f, 0f, imageWidth, height)
                } else {
                    // Height-constrained: use full height, adjust width
                    val newWidth = imageHeight * ratio
                    cropRect.set(0f, 0f, newWidth, imageHeight)
                }

                Log.d(TAG, "✂️ ASPECT RATIO SET - Ratio: $ratio, Rect: ${cropRect.left.toInt()},${cropRect.top.toInt()},${cropRect.width().toInt()}×${cropRect.height().toInt()}")
            }
            invalidate()
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            if (displayBitmap == null) return

            if (zoomScale > 1f) canvas.concat(zoomMatrix)

            // Use uniform scaling to maintain aspect ratio
            val scaleX = width.toFloat() / displayBitmap!!.width.toFloat()
            val scaleY = height.toFloat() / displayBitmap!!.height.toFloat()
            val scale = minOf(scaleX, scaleY)

            // Calculate image offset due to FIT_CENTER
            val scaledWidth = displayBitmap!!.width * scale
            val scaledHeight = displayBitmap!!.height * scale
            val offsetX = (width - scaledWidth) / 2f
            val offsetY = (height - scaledHeight) / 2f

            // Transform and draw strokes for display
            val displayMatrix = android.graphics.Matrix().apply {
                setScale(scale, scale)
                postTranslate(offsetX, offsetY)
            }

            val paint = Paint().apply {
                isAntiAlias = true
                style = Paint.Style.STROKE
                strokeCap = Paint.Cap.ROUND
                strokeJoin = Paint.Join.ROUND
            }

            // Strokes only exist on the image (Save draws them onto it), so clip them to
            // the image rect — otherwise ink over the black margin shows but is dropped
            canvas.save()
            canvas.clipRect(offsetX, offsetY, offsetX + scaledWidth, offsetY + scaledHeight)

            // Draw saved strokes
            strokes.indices.forEach { i ->
                val displayPath = Path()
                strokes[i].transform(displayMatrix, displayPath)
                paint.color = strokeColors[i]
                paint.strokeWidth = strokeWidths[i] * scale
                canvas.drawPath(displayPath, paint)
            }

            // Draw current path (for marking)
            if (currentPath != null && currentMode == MODE_MARK) {
                val displayPath = Path()
                currentPath?.transform(displayMatrix, displayPath)
                paint.color = brushColor
                paint.strokeWidth = brushWidth
                canvas.drawPath(displayPath, paint)
            }
            canvas.restore()

            // Draw crop overlay and handles (for cropping)
            if (currentMode == MODE_CROP) {
                drawCropOverlay(canvas, displayMatrix)
            }
        }

        private fun drawCropOverlay(canvas: Canvas, displayMatrix: android.graphics.Matrix) {
            // Calculate scale and offset
            val scaleX = width.toFloat() / displayBitmap!!.width.toFloat()
            val scaleY = height.toFloat() / displayBitmap!!.height.toFloat()
            val scale = minOf(scaleX, scaleY)
            val scaledWidth = displayBitmap!!.width * scale
            val scaledHeight = displayBitmap!!.height * scale
            val offsetX = (width - scaledWidth) / 2f
            val offsetY = (height - scaledHeight) / 2f

            // Convert crop rect to display coordinates
            val displayCropRect = RectF(
                cropRect.left * scale + offsetX,
                cropRect.top * scale + offsetY,
                cropRect.right * scale + offsetX,
                cropRect.bottom * scale + offsetY
            )

            // Draw dimmed areas outside crop zone
            val dimPaint = Paint().apply {
                color = Color.argb(200, 0, 0, 0)
            }

            // Top
            canvas.drawRect(offsetX, offsetY, offsetX + scaledWidth, displayCropRect.top, dimPaint)
            // Left
            canvas.drawRect(offsetX, displayCropRect.top, displayCropRect.left, displayCropRect.bottom, dimPaint)
            // Right
            canvas.drawRect(displayCropRect.right, displayCropRect.top, offsetX + scaledWidth, displayCropRect.bottom, dimPaint)
            // Bottom
            canvas.drawRect(offsetX, displayCropRect.bottom, offsetX + scaledWidth, offsetY + scaledHeight, dimPaint)

            // Border — dark outline then white for any-background visibility
            val frameOutlinePaint = Paint().apply {
                color = Color.argb(153, 0, 0, 0)
                strokeWidth = 12f
                style = Paint.Style.STROKE
            }
            canvas.drawRect(displayCropRect, frameOutlinePaint)
            val framePaint = Paint().apply {
                color = Color.WHITE
                strokeWidth = 8f
                style = Paint.Style.STROKE
            }
            canvas.drawRect(displayCropRect, framePaint)

            // Grid (3x3) — dark outline then white
            val gridDarkPaint = Paint().apply {
                color = Color.argb(102, 0, 0, 0)
                strokeWidth = 6f
            }
            val gridPaint = Paint().apply {
                color = Color.WHITE
                strokeWidth = 4f
            }

            val cellWidth = displayCropRect.width() / 3f
            val cellHeight = displayCropRect.height() / 3f

            for (i in 1..2) {
                val x = displayCropRect.left + cellWidth * i
                canvas.drawLine(x, displayCropRect.top, x, displayCropRect.bottom, gridDarkPaint)
                canvas.drawLine(x, displayCropRect.top, x, displayCropRect.bottom, gridPaint)
                val y = displayCropRect.top + cellHeight * i
                canvas.drawLine(displayCropRect.left, y, displayCropRect.right, y, gridDarkPaint)
                canvas.drawLine(displayCropRect.left, y, displayCropRect.right, y, gridPaint)
            }

            val left   = displayCropRect.left
            val top    = displayCropRect.top
            val right  = displayCropRect.right
            val bottom = displayCropRect.bottom
            val centerX = displayCropRect.centerX()
            val centerY = displayCropRect.centerY()

            val armLen = dpToPx(30).toFloat()
            val handleStrokeW = dpToPx(2).toFloat()
            val hs = handleStrokeW / 2

            val cornerOutline = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(200, 0, 0, 0)
                strokeWidth = handleStrokeW + dpToPx(4).toFloat()
                style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND
            }
            val cornerFill = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#FFDE42")
                strokeWidth = handleStrokeW
                style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND
            }

            fun drawCorner(jx: Float, jy: Float, hDir: Float, vDir: Float) {
                val ax = jx + hDir * hs; val ay = jy + vDir * hs
                canvas.drawLine(ax, ay, ax + hDir * armLen, ay, cornerOutline)
                canvas.drawLine(ax, ay, ax, ay + vDir * armLen, cornerOutline)
                canvas.drawLine(ax, ay, ax + hDir * armLen, ay, cornerFill)
                canvas.drawLine(ax, ay, ax, ay + vDir * armLen, cornerFill)
            }
            drawCorner(left,  top,     1f,  1f)
            drawCorner(right, top,    -1f,  1f)
            drawCorner(right, bottom, -1f, -1f)
            drawCorner(left,  bottom,  1f, -1f)

            val notchHalf = dpToPx(12).toFloat()
            val notchStrokeW = dpToPx(3).toFloat()
            val ns = notchStrokeW / 2

            val notchOutline = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(200, 0, 0, 0)
                strokeWidth = notchStrokeW + dpToPx(4).toFloat()
                style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND
            }
            val notchFill = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#FFDE42")
                strokeWidth = notchStrokeW
                style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND
            }
            // Draw all outlines first, then all whites, so white is always on top
            canvas.drawLine(centerX - notchHalf, top + ns,    centerX + notchHalf, top + ns,    notchOutline)
            canvas.drawLine(centerX - notchHalf, bottom - ns, centerX + notchHalf, bottom - ns, notchOutline)
            canvas.drawLine(left + ns,  centerY - notchHalf, left + ns,  centerY + notchHalf, notchOutline)
            canvas.drawLine(right - ns, centerY - notchHalf, right - ns, centerY + notchHalf, notchOutline)
            canvas.drawLine(centerX - notchHalf, top + ns,    centerX + notchHalf, top + ns,    notchFill)
            canvas.drawLine(centerX - notchHalf, bottom - ns, centerX + notchHalf, bottom - ns, notchFill)
            canvas.drawLine(left + ns,  centerY - notchHalf, left + ns,  centerY + notchHalf, notchFill)
            canvas.drawLine(right - ns, centerY - notchHalf, right - ns, centerY + notchHalf, notchFill)
        }

        override fun onTouchEvent(event: MotionEvent): Boolean {
            if (currentMode == MODE_MARK) {
                scaleGestureDetector.onTouchEvent(event)
                // Cancel in-progress stroke when a second finger appears
                if (event.actionMasked == MotionEvent.ACTION_POINTER_DOWN) {
                    currentPath = null
                    invalidate()
                    return true
                }
                // Only draw with a single finger and when not actively pinching
                if (event.pointerCount == 1 && !isScaling) {
                    return handleMarkingTouch(event)
                }
                return true
            }

            if (currentMode == MODE_CROP) {
                scaleGestureDetector.onTouchEvent(event)
                // Second finger down → cancel corner drag, let pinch take over
                if (event.actionMasked == MotionEvent.ACTION_POINTER_DOWN) {
                    isDraggingCropCorner = false
                    touchMode = -1
                    return true
                }
                // Single finger and not actively pinching → normal corner/edge drag
                if (event.pointerCount == 1 && !isScaling) {
                    return handleCropTouch(event)
                }
                return true
            }

            return false
        }

        private fun handleMarkingTouch(event: MotionEvent): Boolean {
            val scale = minOf(width.toFloat() / displayBitmap!!.width, height.toFloat() / displayBitmap!!.height)
            val scaledWidth = displayBitmap!!.width * scale
            val scaledHeight = displayBitmap!!.height * scale
            val offsetX = (width - scaledWidth) / 2f
            val offsetY = (height - scaledHeight) / 2f

            // Account for zoom: invert the zoom matrix to get the logical canvas position
            val pts = floatArrayOf(event.x, event.y)
            if (zoomScale > 1f) {
                val inv = android.graphics.Matrix()
                zoomMatrix.invert(inv)
                inv.mapPoints(pts)
            }
            val x = (pts[0] - offsetX) / scale
            val y = (pts[1] - offsetY) / scale

            return when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    Log.d(TAG, "🖊️ STROKE START - Canvas: ${event.x},${event.y} → Image: ${x.toInt()},${y.toInt()}, Scale: $scale")
                    currentPath = Path().apply { moveTo(x, y) }
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    currentPath?.lineTo(x, y)
                    invalidate()
                    true
                }
                MotionEvent.ACTION_UP -> {
                    currentPath?.let {
                        strokes.add(it)
                        strokeColors.add(brushColor)
                        strokeWidths.add(brushWidth / scale)
                        Log.d(TAG, "🖊️ STROKE END #${strokes.size} - Width: $brushWidth px (${brushWidth / scale} image px), Color: ${String.format("#%06X", (brushColor and 0xFFFFFF))}")
                        currentPath = null
                        invalidate()
                    }
                    true
                }
                else -> false
            }
        }

        private var lastTouchX = 0f
        private var lastTouchY = 0f
        private var touchMode = -1  // -1: none, 0-3: corner, 4-7: edge (T,R,B,L), 8: center/move

        private fun scaleCropRect(scaleFactor: Float, focusScreenX: Float, focusScreenY: Float) {
            val bitmapW = displayBitmap?.width?.toFloat() ?: return
            val bitmapH = displayBitmap?.height?.toFloat() ?: return
            val dispScale = minOf(width / bitmapW, height / bitmapH)
            val offsetX = (width - bitmapW * dispScale) / 2f
            val offsetY = (height - bitmapH * dispScale) / 2f

            val minW = bitmapW * 0.05f
            val minH = bitmapH * 0.05f

            if (currentCropAspectRatio > 0f) {
                // Constrained: scale uniformly from crop centre so aspect ratio is preserved
                val cx = cropRect.centerX()
                val cy = cropRect.centerY()
                val halfW = (cropRect.width()  / 2f * scaleFactor).coerceAtLeast(minW / 2f)
                val halfH = (cropRect.height() / 2f * scaleFactor).coerceAtLeast(minH / 2f)
                val newLeft   = (cx - halfW).coerceIn(0f, bitmapW - minW)
                val newRight  = (cx + halfW).coerceIn(minW, bitmapW)
                val newTop    = (cy - halfH).coerceIn(0f, bitmapH - minH)
                val newBottom = (cy + halfH).coerceIn(minH, bitmapH)
                if (newRight - newLeft >= minW && newBottom - newTop >= minH)
                    cropRect.set(newLeft, newTop, newRight, newBottom)
            } else {
                // Free crop: scale from the pinch focus point so it feels natural
                val focusImgX = ((focusScreenX - offsetX) / dispScale).coerceIn(0f, bitmapW)
                val focusImgY = ((focusScreenY - offsetY) / dispScale).coerceIn(0f, bitmapH)
                val newLeft   = (focusImgX + (cropRect.left   - focusImgX) * scaleFactor).coerceIn(0f, bitmapW - minW)
                val newRight  = (focusImgX + (cropRect.right  - focusImgX) * scaleFactor).coerceIn(minW, bitmapW)
                val newTop    = (focusImgY + (cropRect.top    - focusImgY) * scaleFactor).coerceIn(0f, bitmapH - minH)
                val newBottom = (focusImgY + (cropRect.bottom - focusImgY) * scaleFactor).coerceIn(minH, bitmapH)
                if (newRight - newLeft >= minW && newBottom - newTop >= minH)
                    cropRect.set(newLeft, newTop, newRight, newBottom)
            }
            invalidate()
        }

        private fun handleCropTouch(event: MotionEvent): Boolean {
            // Calculate scale and offset (same as drawing)
            val scaleX = width.toFloat() / displayBitmap!!.width.toFloat()
            val scaleY = height.toFloat() / displayBitmap!!.height.toFloat()
            val scale = minOf(scaleX, scaleY)
            val scaledWidth = displayBitmap!!.width * scale
            val scaledHeight = displayBitmap!!.height * scale
            val offsetX = (width - scaledWidth) / 2f
            val offsetY = (height - scaledHeight) / 2f

            // Convert crop rect to display coordinates
            val displayCropRect = RectF(
                cropRect.left * scale + offsetX,
                cropRect.top * scale + offsetY,
                cropRect.right * scale + offsetX,
                cropRect.bottom * scale + offsetY
            )

            // Image coordinates
            val imageX = (event.x - offsetX) / scale
            val imageY = (event.y - offsetY) / scale

            // Touch targets in screen pixels — independent of image resolution
            val cornerSize = CORNER_SIZE   // 40 screen-px radius around each corner
            val edgeSize = 30f             // 30 screen-px band along each edge

            return when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    lastTouchX = imageX
                    lastTouchY = imageY

                    // Detect what's being touched (corner, edge, or center)
                    val largeEdgeSize = 60f  // wider band for left/right edges
                    touchMode = detectTouchTarget(displayCropRect, event.x, event.y, cornerSize, largeEdgeSize)
                    isDraggingCropCorner = touchMode >= 0

                    if (isDraggingCropCorner) {
                        Log.d(TAG, "✂️ CROP - Touch mode: $touchMode (${getTouchModeName(touchMode)})")
                    }
                    isDraggingCropCorner
                }
                MotionEvent.ACTION_MOVE -> {
                    if (isDraggingCropCorner) {
                        val deltaX = imageX - lastTouchX
                        val deltaY = imageY - lastTouchY
                        updateCropRect(touchMode, imageX, imageY, deltaX, deltaY)
                        lastTouchX = imageX
                        lastTouchY = imageY
                        invalidate()
                        true
                    } else {
                        false
                    }
                }
                MotionEvent.ACTION_UP -> {
                    if (isDraggingCropCorner) {
                        isDraggingCropCorner = false
                        touchMode = -1
                        Log.d(TAG, "✂️ CROP - Released, Rect: ${cropRect.left.toInt()},${cropRect.top.toInt()},${cropRect.right.toInt()},${cropRect.bottom.toInt()}")
                        invalidate()
                        true
                    } else {
                        false
                    }
                }
                else -> false
            }
        }

        private fun getTouchModeName(mode: Int): String {
            return when (mode) {
                0 -> "TL Corner"
                1 -> "TR Corner"
                2 -> "BR Corner"
                3 -> "BL Corner"
                4 -> "Top Edge"
                5 -> "Right Edge"
                6 -> "Bottom Edge"
                7 -> "Left Edge"
                8 -> "Move/Center"
                else -> "None"
            }
        }

        private fun detectTouchTarget(displayRect: RectF, touchX: Float, touchY: Float, cornerSize: Float, edgeSize: Float): Int {
            // Corner L-shape arm extent (must match the drawn arm length)
            val arm = dpToPx(30).toFloat()
            val pad = cornerSize  // extra outward padding around each arm
            val verticalEdgeSize = edgeSize * 1.5f

            // Corners: detect the entire L-shaped arm region so touching anywhere
            // along either arm gives reliable diagonal drag (highest priority).
            // TL — left edge band within top arm height + top edge band within left arm width
            if ((touchX <= displayRect.left + arm && touchY >= displayRect.top - pad && touchY <= displayRect.top + pad) ||
                (touchY <= displayRect.top + arm  && touchX >= displayRect.left - pad && touchX <= displayRect.left + pad))
                return 0

            // TR
            if ((touchX >= displayRect.right - arm && touchY >= displayRect.top - pad && touchY <= displayRect.top + pad) ||
                (touchY <= displayRect.top + arm   && touchX >= displayRect.right - pad && touchX <= displayRect.right + pad))
                return 1

            // BR
            if ((touchX >= displayRect.right - arm && touchY >= displayRect.bottom - pad && touchY <= displayRect.bottom + pad) ||
                (touchY >= displayRect.bottom - arm && touchX >= displayRect.right - pad && touchX <= displayRect.right + pad))
                return 2

            // BL
            if ((touchX <= displayRect.left + arm  && touchY >= displayRect.bottom - pad && touchY <= displayRect.bottom + pad) ||
                (touchY >= displayRect.bottom - arm && touchX >= displayRect.left - pad && touchX <= displayRect.left + pad))
                return 3

            // Edges (lower priority than corners)
            if (touchX >= displayRect.left - verticalEdgeSize && touchX <= displayRect.left + verticalEdgeSize &&
                touchY > displayRect.top + arm && touchY < displayRect.bottom - arm) return 7  // left

            if (touchX >= displayRect.right - verticalEdgeSize && touchX <= displayRect.right + verticalEdgeSize &&
                touchY > displayRect.top + arm && touchY < displayRect.bottom - arm) return 5  // right

            if (touchY >= displayRect.top - edgeSize && touchY <= displayRect.top + edgeSize &&
                touchX > displayRect.left + arm && touchX < displayRect.right - arm) return 4  // top

            if (touchY >= displayRect.bottom - edgeSize && touchY <= displayRect.bottom + edgeSize &&
                touchX > displayRect.left + arm && touchX < displayRect.right - arm) return 6  // bottom

            // Center move
            if (touchX > displayRect.left && touchX < displayRect.right &&
                touchY > displayRect.top && touchY < displayRect.bottom) return 8

            return -1
        }

        private fun updateCropRect(mode: Int, imageX: Float, imageY: Float, deltaX: Float, deltaY: Float) {
            val minWidth = displayBitmap!!.width * 0.2f   // Min 20% of image width
            val minHeight = displayBitmap!!.height * 0.2f  // Min 20% of image height

            when (mode) {
                // Corners (0-3)
                0 -> {  // Top-left corner
                    cropRect.left = imageX.coerceIn(0f, cropRect.right - minWidth)
                    cropRect.top = imageY.coerceIn(0f, cropRect.bottom - minHeight)
                }
                1 -> {  // Top-right corner
                    cropRect.right = imageX.coerceIn(cropRect.left + minWidth, displayBitmap!!.width.toFloat())
                    cropRect.top = imageY.coerceIn(0f, cropRect.bottom - minHeight)
                }
                2 -> {  // Bottom-right corner
                    cropRect.right = imageX.coerceIn(cropRect.left + minWidth, displayBitmap!!.width.toFloat())
                    cropRect.bottom = imageY.coerceIn(cropRect.top + minHeight, displayBitmap!!.height.toFloat())
                }
                3 -> {  // Bottom-left corner
                    cropRect.left = imageX.coerceIn(0f, cropRect.right - minWidth)
                    cropRect.bottom = imageY.coerceIn(cropRect.top + minHeight, displayBitmap!!.height.toFloat())
                }

                // Edges (4-7)
                4 -> {  // Top edge - drag up/down
                    cropRect.top = imageY.coerceIn(0f, cropRect.bottom - minHeight)
                }
                5 -> {  // Right edge - drag left/right
                    cropRect.right = imageX.coerceIn(cropRect.left + minWidth, displayBitmap!!.width.toFloat())
                }
                6 -> {  // Bottom edge - drag up/down
                    cropRect.bottom = imageY.coerceIn(cropRect.top + minHeight, displayBitmap!!.height.toFloat())
                }
                7 -> {  // Left edge - drag left/right
                    cropRect.left = imageX.coerceIn(0f, cropRect.right - minWidth)
                }

                // Center/Move - drag to move entire crop area
                8 -> {
                    val newLeft = (cropRect.left + deltaX).coerceIn(0f, displayBitmap!!.width - cropRect.width())
                    val newTop = (cropRect.top + deltaY).coerceIn(0f, displayBitmap!!.height - cropRect.height())
                    val offsetX = newLeft - cropRect.left
                    val offsetY = newTop - cropRect.top
                    cropRect.offset(offsetX, offsetY)
                }
            }

            // Apply aspect ratio constraint if set and not moving
            if (currentCropAspectRatio > 0 && mode != 8) {
                constrainToAspectRatio(mode)
            }
        }

        private fun constrainToAspectRatio(mode: Int) {
            if (currentCropAspectRatio <= 0f) return
            val bitmapW = displayBitmap!!.width.toFloat()
            val bitmapH = displayBitmap!!.height.toFloat()
            val r = currentCropAspectRatio  // width / height

            when (mode) {
                0 -> { // TL: bottom+right are anchors
                    var w = cropRect.width(); var h = w / r
                    if (h > cropRect.bottom)  { h = cropRect.bottom;          w = h * r }
                    if (w > cropRect.right)   { w = cropRect.right;           h = w / r }
                    cropRect.left = cropRect.right - w;  cropRect.top = cropRect.bottom - h
                }
                1 -> { // TR: bottom+left are anchors
                    var w = cropRect.width(); var h = w / r
                    if (h > cropRect.bottom)          { h = cropRect.bottom;         w = h * r }
                    if (cropRect.left + w > bitmapW)  { w = bitmapW - cropRect.left; h = w / r }
                    cropRect.right = cropRect.left + w;  cropRect.top = cropRect.bottom - h
                }
                2 -> { // BR: top+left are anchors
                    var w = cropRect.width(); var h = w / r
                    if (cropRect.top  + h > bitmapH)  { h = bitmapH - cropRect.top;  w = h * r }
                    if (cropRect.left + w > bitmapW)  { w = bitmapW - cropRect.left; h = w / r }
                    cropRect.right  = cropRect.left + w;  cropRect.bottom = cropRect.top + h
                }
                3 -> { // BL: top+right are anchors
                    var w = cropRect.width(); var h = w / r
                    if (cropRect.top + h > bitmapH)   { h = bitmapH - cropRect.top;  w = h * r }
                    if (w > cropRect.right)            { w = cropRect.right;          h = w / r }
                    cropRect.left = cropRect.right - w;  cropRect.bottom = cropRect.top + h
                }
                4 -> { // Top edge: top is flexible, recompute width keeping h-centre
                    val h = cropRect.height(); var w = h * r
                    if (w > bitmapW) { w = bitmapW; cropRect.top = cropRect.bottom - w / r }
                    val cx = cropRect.centerX()
                    var l = cx - w / 2f; var ri = cx + w / 2f
                    if (l < 0f)       { l = 0f;       ri = w }
                    if (ri > bitmapW) { ri = bitmapW; l = bitmapW - w }
                    cropRect.left = l; cropRect.right = ri
                }
                5 -> { // Right edge: right is flexible, recompute height keeping v-centre
                    val w = cropRect.width(); var h = w / r
                    if (h > bitmapH) { h = bitmapH; cropRect.right = cropRect.left + h * r }
                    val cy = cropRect.centerY()
                    var t = cy - h / 2f; var b = cy + h / 2f
                    if (t < 0f)       { t = 0f;       b = h }
                    if (b > bitmapH)  { b = bitmapH;  t = bitmapH - h }
                    cropRect.top = t; cropRect.bottom = b
                }
                6 -> { // Bottom edge: bottom is flexible, recompute width keeping h-centre
                    val h = cropRect.height(); var w = h * r
                    if (w > bitmapW) { w = bitmapW; cropRect.bottom = cropRect.top + w / r }
                    val cx = cropRect.centerX()
                    var l = cx - w / 2f; var ri = cx + w / 2f
                    if (l < 0f)       { l = 0f;       ri = w }
                    if (ri > bitmapW) { ri = bitmapW; l = bitmapW - w }
                    cropRect.left = l; cropRect.right = ri
                }
                7 -> { // Left edge: left is flexible, recompute height keeping v-centre
                    val w = cropRect.width(); var h = w / r
                    if (h > bitmapH) { h = bitmapH; cropRect.left = cropRect.right - h * r }
                    val cy = cropRect.centerY()
                    var t = cy - h / 2f; var b = cy + h / 2f
                    if (t < 0f)       { t = 0f;       b = h }
                    if (b > bitmapH)  { b = bitmapH;  t = bitmapH - h }
                    cropRect.top = t; cropRect.bottom = b
                }
            }
        }
    }
}
