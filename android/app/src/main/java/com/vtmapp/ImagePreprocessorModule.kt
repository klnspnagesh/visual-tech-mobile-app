package com.vtmapp

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Base64
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import org.json.JSONObject
import org.opencv.android.OpenCVLoader
import org.opencv.android.Utils
import org.opencv.core.Core
import org.opencv.core.CvType
import org.opencv.core.Mat
import org.opencv.core.MatOfFloat
import org.opencv.core.MatOfInt
import org.opencv.core.Scalar
import org.opencv.core.Size
import org.opencv.imgproc.Imgproc
import java.io.ByteArrayOutputStream
import kotlin.math.max
import kotlin.math.min

/**
 * Mirrors ios/VTMAPP/ImagePreprocessorModule.swift (Core Image) and the
 * retired android/app/src/main/python/dataplate_preprocess.py (Pillow) step
 * for step: resolution cap -> grayscale -> glare/illumination flatten
 * (blur-subtract) -> 1%-cutoff autocontrast -> median filter -> unsharp mask
 * -> JPEG q95. Uses OpenCV directly instead of a Python runtime — OpenCV is
 * already bundled in this app for DocumentEdgeDetectorModule's edge-crop
 * step, so this adds no new dependency weight.
 */
class ImagePreprocessorModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        private var openCvReady = false
        private const val MAX_DIM = 3000.0
    }

    override fun getName(): String = "ImagePreprocessor"

    @ReactMethod
    fun preprocessImage(base64Image: String, promise: Promise) {
        Thread {
            // Catches Throwable, not just Exception — a native OpenCV load
            // failure (UnsatisfiedLinkError) or other Error must still
            // resolve the promise, or the awaiting JS call hangs forever
            // instead of falling back like the old Chaquopy path did.
            val result = try {
                if (!openCvReady) {
                    openCvReady = OpenCVLoader.initLocal()
                }
                if (!openCvReady) {
                    jsonResult(success = false, error = "OpenCV failed to initialize")
                } else {
                    preprocess(base64Image)
                }
            } catch (e: Throwable) {
                jsonResult(success = false, error = e.message ?: "Preprocessing failed")
            }
            promise.resolve(result)
        }.start()
    }

    private fun MutableList<Mat>.new(): Mat = Mat().also { add(it) }

    private fun preprocess(base64Image: String): String {
        // Every intermediate Mat is tracked here and released in `finally` —
        // OpenCV Mats own native (off-heap) memory that the JVM GC doesn't
        // reclaim, so leaving these unreleased leaks native memory on every
        // scan.
        val mats = mutableListOf<Mat>()
        return try {
            val bytes = Base64.decode(base64Image, Base64.DEFAULT)
            val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                ?: return jsonResult(success = false, error = "Could not decode image")

            val src = mats.new()
            Utils.bitmapToMat(bitmap, src)

            // Resolution cap — ML Kit accuracy doesn't improve past ~3000px.
            val longestSide = max(bitmap.width, bitmap.height).toDouble()
            val working = if (longestSide > MAX_DIM) {
                val scale = MAX_DIM / longestSide
                val resized = mats.new()
                Imgproc.resize(
                    src, resized,
                    Size(bitmap.width * scale, bitmap.height * scale),
                    0.0, 0.0, Imgproc.INTER_LANCZOS4,
                )
                resized
            } else {
                src
            }

            // Grayscale — eliminates color noise. OpenCV's default RGBA2GRAY
            // already uses the ITU-R 601-2 luma weights (0.299/0.587/0.114),
            // matching Pillow's convert('L') exactly.
            val gray = mats.new()
            Imgproc.cvtColor(working, gray, Imgproc.COLOR_RGBA2GRAY)

            val flattened = flattenGlare(gray, mats)
            val contrasted = autocontrast(flattened, cutoffPercent = 1.0, mats)

            val median = mats.new()
            Imgproc.medianBlur(contrasted, median, 3)

            val sharpened = unsharpMask(median, radius = 1.5, percent = 150.0, threshold = 3.0, mats)

            val rgb = mats.new()
            Imgproc.cvtColor(sharpened, rgb, Imgproc.COLOR_GRAY2RGB)
            val outBitmap = Bitmap.createBitmap(rgb.cols(), rgb.rows(), Bitmap.Config.ARGB_8888)
            Utils.matToBitmap(rgb, outBitmap)

            val stream = ByteArrayOutputStream()
            outBitmap.compress(Bitmap.CompressFormat.JPEG, 95, stream)
            val encoded = Base64.encodeToString(stream.toByteArray(), Base64.NO_WRAP)
            jsonResult(success = true, data = encoded)
        } catch (e: Exception) {
            jsonResult(success = false, error = e.message ?: "Preprocessing failed")
        } finally {
            mats.forEach { it.release() }
        }
    }

    /**
     * Illumination/glare correction — glossy embossed metal dataplates
     * rarely have even lighting; a bright glare hotspot or a shadowed corner
     * defeats any single global contrast/threshold value. Estimate the local
     * background by heavily blurring the image, then subtract it from the
     * original with a white offset: where a pixel matches its local
     * background this converges to uniform white regardless of the local
     * glare/shadow level; where a pixel is darker than its local background
     * (actual text) it stays darker.
     *
     * Computed in CV_16S rather than directly on 8-bit Mats — img-background
     * needs to go negative before the +255 offset is applied, and a plain
     * 8-bit Core.subtract would saturate at 0 first and lose that.
     */
    private fun flattenGlare(gray: Mat, mats: MutableList<Mat>): Mat {
        val radius = max(15.0, min(gray.rows(), gray.cols()) / 40.0)

        // The background estimate is a heavy low-pass blur — a true Gaussian
        // kernel grows with sigma (~6*sigma+1), so computing it at full
        // resolution on a multi-megapixel photo is expensive (this was the
        // dominant cost of the whole pipeline, ~5s on-device). Blur a
        // downsampled copy instead and scale back up: a heavy blur discards
        // fine detail anyway, so the downsample loses nothing the blur
        // wasn't already going to erase.
        val longestSide = max(gray.rows(), gray.cols()).toDouble()
        val blurScale = (600.0 / longestSide).coerceAtMost(1.0)
        val background = mats.new()
        if (blurScale < 1.0) {
            val small = mats.new()
            Imgproc.resize(
                gray, small,
                Size(gray.cols() * blurScale, gray.rows() * blurScale),
                0.0, 0.0, Imgproc.INTER_AREA,
            )
            val smallBlurred = mats.new()
            Imgproc.GaussianBlur(small, smallBlurred, Size(0.0, 0.0), radius * blurScale)
            Imgproc.resize(smallBlurred, background, gray.size(), 0.0, 0.0, Imgproc.INTER_LINEAR)
        } else {
            Imgproc.GaussianBlur(gray, background, Size(0.0, 0.0), radius)
        }

        val gray16 = mats.new()
        val bg16 = mats.new()
        gray.convertTo(gray16, CvType.CV_16S)
        background.convertTo(bg16, CvType.CV_16S)

        val diff16 = mats.new()
        Core.subtract(gray16, bg16, diff16)
        Core.add(diff16, Scalar(255.0), diff16)

        val result = mats.new()
        diff16.convertTo(result, CvType.CV_8U)
        return result
    }

    /**
     * Percentile-clip-then-linear-stretch, matching PIL's
     * ImageOps.autocontrast(cutoff=N): clip cutoffPercent% of pixels at each
     * histogram end, then linearly stretch the remaining range to [0,255].
     * Same approach as the iOS Swift port's autocontrast() helper.
     */
    private fun autocontrast(gray: Mat, cutoffPercent: Double, mats: MutableList<Mat>): Mat {
        val hist = mats.new()
        val noMask = mats.new()
        Imgproc.calcHist(
            listOf(gray), MatOfInt(0), noMask, hist,
            MatOfInt(256), MatOfFloat(0f, 256f),
        )
        val counts = FloatArray(256)
        hist.get(0, 0, counts)

        val total = counts.sumOf { it.toDouble() }
        if (total <= 0) return gray
        val cut = total * cutoffPercent / 100.0

        var cumulative = 0.0
        var lo = 0
        for (i in 0..255) {
            cumulative += counts[i]
            if (cumulative >= cut) { lo = i; break }
        }
        cumulative = 0.0
        var hi = 255
        for (i in 255 downTo 0) {
            cumulative += counts[i]
            if (cumulative >= cut) { hi = i; break }
        }
        if (hi <= lo) return gray

        val scale = 255.0 / (hi - lo)
        val offset = -lo * scale
        val result = mats.new()
        gray.convertTo(result, CvType.CV_8U, scale, offset)
        return result
    }

    /**
     * Unsharp mask matching PIL's UnsharpMask(radius, percent, threshold):
     * sharpen by blending in (original - blurred) scaled by percent/100, but
     * only where the local diff exceeds threshold — this is what keeps it
     * from amplifying noise introduced by the flatten/median steps and the
     * metal's own texture, instead of just recovering crisp text edges.
     */
    private fun unsharpMask(
        gray: Mat,
        radius: Double,
        percent: Double,
        threshold: Double,
        mats: MutableList<Mat>,
    ): Mat {
        val blurred = mats.new()
        Imgproc.GaussianBlur(gray, blurred, Size(0.0, 0.0), radius)

        val gray16 = mats.new()
        val blurred16 = mats.new()
        gray.convertTo(gray16, CvType.CV_16S)
        blurred.convertTo(blurred16, CvType.CV_16S)

        val diff16 = mats.new()
        Core.subtract(gray16, blurred16, diff16)

        val sharpened16 = mats.new()
        Core.addWeighted(gray16, 1.0, diff16, percent / 100.0, 0.0, sharpened16)
        val sharpened8 = mats.new()
        sharpened16.convertTo(sharpened8, CvType.CV_8U)

        val absDiff16 = mats.new()
        Core.absdiff(gray16, blurred16, absDiff16)
        val absDiff8 = mats.new()
        absDiff16.convertTo(absDiff8, CvType.CV_8U)
        val mask = mats.new()
        Imgproc.threshold(absDiff8, mask, threshold, 255.0, Imgproc.THRESH_BINARY)

        val result = gray.clone()
        mats.add(result)
        sharpened8.copyTo(result, mask)
        return result
    }

    private fun jsonResult(success: Boolean, data: String? = null, error: String? = null): String {
        val obj = JSONObject()
        obj.put("success", success)
        if (data != null) obj.put("data", data)
        if (error != null) obj.put("error", error)
        return obj.toString()
    }
}
