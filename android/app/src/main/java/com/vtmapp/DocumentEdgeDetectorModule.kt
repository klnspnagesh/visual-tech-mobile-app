package com.vtmapp

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import org.opencv.android.OpenCVLoader
import org.opencv.android.Utils
import org.opencv.core.Mat
import org.opencv.core.MatOfInt
import org.opencv.core.MatOfPoint
import org.opencv.core.MatOfPoint2f
import org.opencv.core.Point
import org.opencv.core.Size
import org.opencv.imgproc.Imgproc
import java.io.File
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.sqrt

/**
 * Real document-edge detection: Canny edge detection + contour finding +
 * perspective correction, the same technique CamScanner-style apps use.
 * This replaced an earlier Pillow-only row/column density heuristic that
 * proved unreliable on plates with mixed-weight text (bold values next to
 * lighter labels) — that approach had no way to distinguish "less dense
 * text" from "background", whereas finding the plate's actual quadrilateral
 * boundary doesn't depend on text weight at all.
 */
class DocumentEdgeDetectorModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        private var openCvReady = false

        // Detection runs on a downscaled copy for speed; the found quad's
        // corners are mapped back to full resolution before warping, so the
        // final cropped output is taken from the original, not a downscale.
        private const val DETECTION_MAX_DIM = 1000.0

        // A detected quad smaller than this fraction of the (downscaled)
        // frame is more likely noise than the actual plate — skip cropping
        // rather than risk a bad detection, same philosophy as before.
        private const val MIN_AREA_FRACTION = 0.15

        // How much of the candidate quad's own area the original contour
        // must actually fill (contourArea / quadArea) to be accepted as
        // "roughly rectangular" — guards the minAreaRect fallback against
        // accepting an elongated or irregular blob just because it's large.
        private const val MIN_SOLIDITY = 0.7
    }

    override fun getName(): String = "DocumentEdgeDetector"

    @ReactMethod
    fun detectAndCrop(imagePath: String, promise: Promise) {
        try {
            if (!openCvReady) {
                openCvReady = OpenCVLoader.initLocal()
            }

            val path = imagePath.removePrefix("file://")
            val bitmap = decodeBitmapWithOrientation(path)
                ?: throw IllegalArgumentException("Could not decode image at $imagePath")

            val detection = findDocumentQuad(bitmap)
            val quad = detection.quad
            val result = Arguments.createMap()
            result.putString("debug", detection.summary)
            if (quad == null) {
                // No confident quad — still return the EXIF-corrected image (saved
                // upright) so OCR and the preview aren't rotated on the fallback path.
                val orientedFile = File(reactApplicationContext.cacheDir, "edge_oriented_${System.currentTimeMillis()}.jpg")
                orientedFile.outputStream().use { out -> bitmap.compress(Bitmap.CompressFormat.JPEG, 95, out) }
                result.putString("path", "file://${orientedFile.absolutePath}")
                result.putBoolean("cropped", false)
                promise.resolve(result)
                return
            }

            val cropped = warpToQuad(bitmap, quad)
            val outFile = File(reactApplicationContext.cacheDir, "edge_crop_${System.currentTimeMillis()}.jpg")
            outFile.outputStream().use { out -> cropped.compress(Bitmap.CompressFormat.JPEG, 95, out) }

            result.putString("path", "file://${outFile.absolutePath}")
            result.putBoolean("cropped", true)
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("EDGE_DETECT_FAILED", e.message ?: "Document edge detection failed", e)
        }
    }

    /** Decode a JPEG applying its EXIF orientation, so photos taken in any
     *  rotation are upright before detection/OCR (BitmapFactory ignores EXIF). */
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

    private data class QuadDetection(val quad: Array<Point>?, val summary: String)

    /** Finds the largest convex quadrilateral contour, scaled to full-resolution coordinates. */
    private fun findDocumentQuad(bitmap: Bitmap): QuadDetection {
        val scale = (DETECTION_MAX_DIM / max(bitmap.width, bitmap.height)).coerceAtMost(1.0)
        val workBitmap = if (scale < 1.0) {
            Bitmap.createScaledBitmap(
                bitmap,
                (bitmap.width * scale).toInt().coerceAtLeast(1),
                (bitmap.height * scale).toInt().coerceAtLeast(1),
                true,
            )
        } else {
            bitmap
        }

        val src = Mat()
        Utils.bitmapToMat(workBitmap, src)

        val gray = Mat()
        Imgproc.cvtColor(src, gray, Imgproc.COLOR_RGBA2GRAY)
        Imgproc.GaussianBlur(gray, gray, Size(5.0, 5.0), 0.0)

        val edges = Mat()
        Imgproc.Canny(gray, edges, 50.0, 150.0)
        Imgproc.dilate(edges, edges, Mat(), Point(-1.0, -1.0), 2)

        val contours = mutableListOf<MatOfPoint>()
        val hierarchy = Mat()
        Imgproc.findContours(edges, contours, hierarchy, Imgproc.RETR_LIST, Imgproc.CHAIN_APPROX_SIMPLE)

        val workArea = workBitmap.width.toDouble() * workBitmap.height.toDouble()
        val minAreaThreshold = workArea * MIN_AREA_FRACTION
        var bestQuad: Array<Point>? = null
        var bestArea = 0.0

        // Diagnostics on the largest few contours regardless of whether they
        // pass — this is what tells us WHY detection failed (no contour big
        // enough? big enough but rejected on solidity?) instead of guessing.
        val candidateDebug = contours
            .map { Imgproc.contourArea(it) to it }
            .sortedByDescending { it.first }
            .take(5)
            .map { (area, contour) ->
                val quad = quadFromContour(contour)
                val quadArea = quad?.let(::polygonArea) ?: 0.0
                val solidity = if (quadArea > 0) area / quadArea else 0.0
                "area=${area.toInt()}(${(area / workArea * 100).toInt()}%) " +
                    "quadPoints=${quad?.size ?: 0} solidity=${"%.2f".format(solidity)}"
            }

        for (contour in contours) {
            val area = Imgproc.contourArea(contour)
            if (area < minAreaThreshold || area <= bestArea) continue

            val quad = quadFromContour(contour) ?: continue
            val quadArea = polygonArea(quad)
            if (quadArea <= 0 || area / quadArea < MIN_SOLIDITY) continue

            bestQuad = quad
            bestArea = area
        }

        val summary = "workArea=${workArea.toInt()} minAreaFraction=$MIN_AREA_FRACTION " +
            "totalContours=${contours.size} top5=[${candidateDebug.joinToString("; ")}]"

        val found = bestQuad ?: return QuadDetection(null, summary)
        val inverseScale = 1.0 / scale
        val scaled = found.map { Point(it.x * inverseScale, it.y * inverseScale) }.toTypedArray()
        return QuadDetection(scaled, summary)
    }

    /**
     * Reduces a contour to a usable 4-point convex quad. Real photos rarely
     * give a boundary that simplifies cleanly to 4 points on the first try —
     * glare, screw holes, or slightly rounded plate corners all add extra
     * vertices or small concave dents. Taking the convex hull first removes
     * dents by construction; if the hull still doesn't simplify to exactly 4
     * points (e.g. genuinely rounded corners), its minimum-area bounding
     * rectangle is always exactly 4 points and always convex.
     */
    private fun quadFromContour(contour: MatOfPoint): Array<Point>? {
        val hullIndices = MatOfInt()
        Imgproc.convexHull(contour, hullIndices)
        val indices = hullIndices.toArray()
        if (indices.size < 3) return null

        val contourPoints = contour.toArray()
        val hullPoints = indices.map { contourPoints[it] }.toTypedArray()
        val hullMat = MatOfPoint2f(*hullPoints)

        val perimeter = Imgproc.arcLength(hullMat, true)
        val approx = MatOfPoint2f()
        Imgproc.approxPolyDP(hullMat, approx, 0.02 * perimeter, true)
        val approxPoints = approx.toArray()

        if (approxPoints.size == 4) return approxPoints

        val rect = Imgproc.minAreaRect(hullMat)
        val rectPoints = arrayOf(Point(), Point(), Point(), Point())
        rect.points(rectPoints)
        return rectPoints
    }

    private fun polygonArea(points: Array<Point>): Double {
        var area = 0.0
        for (i in points.indices) {
            val j = (i + 1) % points.size
            area += points[i].x * points[j].y - points[j].x * points[i].y
        }
        return abs(area) / 2.0
    }

    /** Orders 4 corners tl/tr/br/bl, then perspective-warps the FULL-RES bitmap to a straightened crop. */
    private fun warpToQuad(bitmap: Bitmap, quad: Array<Point>): Bitmap {
        val (tl, tr, br, bl) = orderCorners(quad)

        val maxWidth = max(distance(tl, tr), distance(bl, br)).toInt().coerceAtLeast(1)
        val maxHeight = max(distance(tl, bl), distance(tr, br)).toInt().coerceAtLeast(1)

        val src = Mat()
        Utils.bitmapToMat(bitmap, src)

        val srcPoints = MatOfPoint2f(tl, tr, br, bl)
        val dstPoints = MatOfPoint2f(
            Point(0.0, 0.0),
            Point((maxWidth - 1).toDouble(), 0.0),
            Point((maxWidth - 1).toDouble(), (maxHeight - 1).toDouble()),
            Point(0.0, (maxHeight - 1).toDouble()),
        )

        val transform = Imgproc.getPerspectiveTransform(srcPoints, dstPoints)
        val warped = Mat()
        Imgproc.warpPerspective(src, warped, transform, Size(maxWidth.toDouble(), maxHeight.toDouble()))

        val outBitmap = Bitmap.createBitmap(maxWidth, maxHeight, Bitmap.Config.ARGB_8888)
        Utils.matToBitmap(warped, outBitmap)
        return outBitmap
    }

    private fun distance(a: Point, b: Point): Double {
        val dx = a.x - b.x
        val dy = a.y - b.y
        return sqrt(dx * dx + dy * dy)
    }

    /** Orders 4 unsorted corner points as (top-left, top-right, bottom-right, bottom-left). */
    private fun orderCorners(points: Array<Point>): List<Point> {
        val sums = points.map { it.x + it.y }
        val diffs = points.map { it.x - it.y }
        val tl = points[sums.indices.minByOrNull { sums[it] }!!]
        val br = points[sums.indices.maxByOrNull { sums[it] }!!]
        val tr = points[diffs.indices.maxByOrNull { diffs[it] }!!]
        val bl = points[diffs.indices.minByOrNull { diffs[it] }!!]
        return listOf(tl, tr, br, bl)
    }
}
