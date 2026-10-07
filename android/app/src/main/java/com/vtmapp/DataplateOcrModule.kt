package com.vtmapp

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.graphics.Rect
import android.media.ExifInterface
import android.net.Uri
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.Text
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.TextRecognizer
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import kotlin.math.abs

// Crop each detected row and re-recognize it at this many times its original
// size — small embossed dataplate characters get far more effective pixels
// per glyph this way than they ever would inside the full plate photo.
private const val ROW_ZOOM_SCALE = 3f

class DataplateOcrModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        private const val OCR_TIMEOUT_MS = 20_000L
        private const val ROW_OCR_TIMEOUT_MS = 5_000L
        private val ocrExecutor = Executors.newSingleThreadExecutor()
        private val recognizer: TextRecognizer by lazy {
            TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
        }
    }

    override fun getName(): String = "DataplateOcr"

    @ReactMethod
    fun recognizeText(imagePath: String, promise: Promise) {
        recognize(imagePath, 0, promise)
    }

    @ReactMethod
    fun recognizeTextRotated(imagePath: String, degrees: Int, promise: Promise) {
        recognize(imagePath, degrees, promise)
    }

    private fun recognize(imagePath: String, degrees: Int, promise: Promise) {
        ocrExecutor.execute {
            try {
                val path = imagePath.removePrefix("file://")
                val decoded = decodeBitmapWithOrientation(path)
                    ?: throw IllegalArgumentException("Could not decode image at $imagePath")
                val bitmap = if (degrees % 360 == 0) {
                    decoded
                } else {
                    val matrix = Matrix().apply { postRotate(degrees.toFloat()) }
                    val rotated = Bitmap.createBitmap(decoded, 0, 0, decoded.width, decoded.height, matrix, true)
                    if (rotated !== decoded) decoded.recycle()
                    rotated
                }

                val visionText = Tasks.await(
                    recognizer.process(InputImage.fromBitmap(bitmap, 0)),
                    OCR_TIMEOUT_MS,
                    TimeUnit.MILLISECONDS,
                )
                val result = refineByRow(bitmap, visionText)
                bitmap.recycle()
                promise.resolve(result)
            } catch (e: Exception) {
                promise.reject("OCR_FAILED", e.message ?: "Text recognition failed", e)
            }
        }
    }

    /** Decode applying EXIF orientation so rotated photos are upright before
     *  ML Kit runs (BitmapFactory.decodeFile ignores EXIF -> upside-down OCR). */
    private fun decodeBitmapWithOrientation(path: String): Bitmap? {
        val bitmap = BitmapFactory.decodeFile(path) ?: return null
        return try {
            val orientation = ExifInterface(path).getAttributeInt(
                ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
            val matrix = Matrix()
            when (orientation) {
                ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
                ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
                ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
                ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.preScale(-1f, 1f)
                ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.preScale(1f, -1f)
                ExifInterface.ORIENTATION_TRANSPOSE -> { matrix.postRotate(90f); matrix.preScale(-1f, 1f) }
                ExifInterface.ORIENTATION_TRANSVERSE -> { matrix.postRotate(270f); matrix.preScale(-1f, 1f) }
                else -> return bitmap
            }
            Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
        } catch (e: Exception) {
            bitmap
        }
    }

    /**
     * ML Kit's default block order breaks down on multi-column dataplates (e.g. an
     * English/French label pair side by side on the same row) — text from unrelated
     * columns ends up adjacent in the output string. Rebuild reading order from line
     * geometry instead: cluster lines into rows by vertical overlap, sort rows
     * top-to-bottom, and sort each row's lines left-to-right.
     */
    private fun groupIntoRows(visionText: Text): List<List<Text.Line>> {
        val lines = visionText.textBlocks
            .flatMap { it.lines }
            .filter { it.boundingBox != null }
            .sortedBy { it.boundingBox!!.top }

        val rows = mutableListOf<MutableList<Text.Line>>()
        for (line in lines) {
            val box = line.boundingBox!!
            val centerY = box.centerY()
            val currentRow = rows.lastOrNull()
            val belongsToCurrentRow = currentRow?.let { row ->
                val refBox = row.first().boundingBox!!
                abs(centerY - refBox.centerY()) <= maxOf(box.height(), refBox.height()) / 2
            } ?: false

            if (belongsToCurrentRow) {
                currentRow!!.add(line)
            } else {
                rows.add(mutableListOf(line))
            }
        }

        return rows.map { row -> row.sortedBy { it.boundingBox!!.left } }
    }

    private fun joinRow(row: List<Text.Line>): String = row.joinToString(" ") { it.text }

    /**
     * Second pass: crop each row out of the original (full-resolution) bitmap with
     * generous padding, upscale it, and re-run recognition on just that row in
     * isolation. Falls back to the first pass's text for a row if the crop fails
     * or comes back blank, so this can only improve on the first pass, never
     * regress it.
     */
    private fun refineByRow(bitmap: Bitmap, visionText: Text): WritableMap {
        val result = Arguments.createMap()
        val rows = groupIntoRows(visionText)
        if (rows.isEmpty()) {
            result.putString("text", "")
            return result
        }

        val finalRows = rows.indices.map { i ->
            val zoomedText = try {
                recognizeRowZoomed(bitmap, rows, i)
            } catch (_: Exception) {
                null
            }
            if (!zoomedText.isNullOrBlank()) zoomedText else joinRow(rows[i])
        }
        result.putString("text", finalRows.joinToString("\n"))
        return result
    }

    private fun rowUnion(row: List<Text.Line>): Rect {
        val union = Rect(row.first().boundingBox!!)
        for (line in row.drop(1)) union.union(line.boundingBox!!)
        return union
    }

    /**
     * Crops must never cross into a neighboring row's territory — on a dense
     * dataplate, rows can sit close enough together that a naive fixed-percent
     * padding overlaps the row above/below, causing that shared content to be
     * recognized twice (once per overlapping crop), each time with different
     * errors. Clamp top/bottom padding to at most the midpoint of the gap to
     * each neighbor instead, so adjacent crops can touch but never overlap.
     */
    private fun recognizeRowZoomed(
        bitmap: Bitmap,
        rows: List<List<Text.Line>>,
        index: Int,
    ): String? {
        val union = rowUnion(rows[index])

        val prevBottom = if (index > 0) rowUnion(rows[index - 1]).bottom else 0
        val nextTop = if (index < rows.size - 1) rowUnion(rows[index + 1]).top else bitmap.height

        val desiredPadY = (union.height() * 0.5f).toInt().coerceAtLeast(4)
        val padYAbove = minOf(desiredPadY, (union.top - prevBottom) / 2).coerceAtLeast(0)
        val padYBelow = minOf(desiredPadY, (nextTop - union.bottom) / 2).coerceAtLeast(0)
        val padX = (union.width() * 0.08f).toInt().coerceAtLeast(4)

        val left = (union.left - padX).coerceAtLeast(0)
        val top = (union.top - padYAbove).coerceAtLeast(0)
        val right = (union.right + padX).coerceAtMost(bitmap.width)
        val bottom = (union.bottom + padYBelow).coerceAtMost(bitmap.height)
        val cropWidth = (right - left).coerceAtLeast(1)
        val cropHeight = (bottom - top).coerceAtLeast(1)

        val cropped = Bitmap.createBitmap(bitmap, left, top, cropWidth, cropHeight)
        val scaled = Bitmap.createScaledBitmap(
            cropped,
            (cropWidth * ROW_ZOOM_SCALE).toInt().coerceAtLeast(1),
            (cropHeight * ROW_ZOOM_SCALE).toInt().coerceAtLeast(1),
            true,
        )
        if (cropped !== bitmap && cropped !== scaled) cropped.recycle()

        val text = Tasks.await(
            recognizer.process(InputImage.fromBitmap(scaled, 0)),
            ROW_OCR_TIMEOUT_MS,
            TimeUnit.MILLISECONDS,
        )
        if (scaled !== bitmap) scaled.recycle()
        return text.text.trim()
    }
}
