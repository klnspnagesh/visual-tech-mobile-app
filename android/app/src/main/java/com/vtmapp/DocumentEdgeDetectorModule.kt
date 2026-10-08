package com.vtmapp

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.graphics.RectF
import android.media.ExifInterface
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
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
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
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

        private const val LIVE_TEXT_MAX_DIM = 1280.0
        private const val LIVE_MIN_AREA_FRACTION = 0.05
        private const val LIVE_BORDER_MARGIN = 0.015
        private const val LIVE_MIN_LINE_CHARS = 3
        private const val LIVE_MIN_TEXT_LINES = 3
        private const val LIVE_MIN_TEXT_CHARS = 20
        private const val LIVE_LINE_LINK_FACTOR = 2.0
        private const val LIVE_TEXT_PAD_LINES = 2.0
        private const val LIVE_TEXT_COVERAGE = 0.7
        private const val LIVE_TEXT_TIMEOUT_MS = 3000L

        private val liveExecutor = Executors.newSingleThreadExecutor()
        private val liveRecognizer by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }
    }

    private data class LiveQuad(val quad: Array<Point>, val source: String)

    private class LiveTextLine(val corners: List<Point>, val box: RectF, val center: Point, val weight: Int)

    private class EdgeContours(val contours: List<MatOfPoint>, val scale: Double, val width: Int, val height: Int)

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

            try {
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
                try {
                    outFile.outputStream().use { out -> cropped.compress(Bitmap.CompressFormat.JPEG, 95, out) }
                } finally {
                    cropped.recycle()
                }

                result.putString("path", "file://${outFile.absolutePath}")
                result.putBoolean("cropped", true)
                promise.resolve(result)
            } finally {
                bitmap.recycle()
            }
        } catch (e: Exception) {
            promise.reject("EDGE_DETECT_FAILED", e.message ?: "Document edge detection failed", e)
        }
    }

    @ReactMethod
    fun detectQuad(imagePath: String, promise: Promise) {
        liveExecutor.execute {
            try {
                if (!openCvReady) {
                    openCvReady = OpenCVLoader.initLocal()
                }
                val bitmap = decodeBitmapWithOrientation(imagePath.removePrefix("file://"))
                    ?: throw IllegalArgumentException("Could not decode image at $imagePath")
                val width = bitmap.width
                val height = bitmap.height
                val live = findLiveQuad(bitmap)
                bitmap.recycle()
                val result = Arguments.createMap()
                result.putInt("width", width)
                result.putInt("height", height)
                if (live == null) {
                    result.putBoolean("found", false)
                    promise.resolve(result)
                    return@execute
                }
                val ordered = orderCorners(live.quad)
                val corners = Arguments.createArray()
                for (point in ordered) {
                    corners.pushDouble(point.x / width)
                    corners.pushDouble(point.y / height)
                }
                val areaFraction = polygonArea(ordered.toTypedArray()) / (width.toDouble() * height)
                result.putBoolean("found", true)
                result.putArray("corners", corners)
                result.putDouble("areaFraction", areaFraction)
                result.putString("source", live.source)
                promise.resolve(result)
            } catch (e: Exception) {
                promise.reject("EDGE_DETECT_FAILED", e.message ?: "Quad detection failed", e)
            }
        }
    }

    @ReactMethod
    fun cropToQuad(imagePath: String, corners: ReadableArray, viewAspect: Double, promise: Promise) {
        try {
            if (!openCvReady) {
                openCvReady = OpenCVLoader.initLocal()
            }
            if (corners.size() != 8) throw IllegalArgumentException("Expected 8 corner values")
            val bitmap = decodeBitmapWithOrientation(imagePath.removePrefix("file://"))
                ?: throw IllegalArgumentException("Could not decode image at $imagePath")
            val photoWidth = bitmap.width.toDouble()
            val photoHeight = bitmap.height.toDouble()
            val photoAspect = photoWidth / photoHeight
            var visibleWidth = photoWidth
            var visibleHeight = photoHeight
            if (viewAspect > 0) {
                if (viewAspect < photoAspect) {
                    visibleWidth = photoHeight * viewAspect
                } else {
                    visibleHeight = photoWidth / viewAspect
                }
            }
            val offsetX = (photoWidth - visibleWidth) / 2.0
            val offsetY = (photoHeight - visibleHeight) / 2.0
            val quad = Array(4) { i ->
                Point(
                    (offsetX + corners.getDouble(i * 2) * visibleWidth).coerceIn(0.0, photoWidth - 1),
                    (offsetY + corners.getDouble(i * 2 + 1) * visibleHeight).coerceIn(0.0, photoHeight - 1),
                )
            }
            val cropped = try {
                warpToQuad(bitmap, quad)
            } finally {
                bitmap.recycle()
            }
            val outFile = File(reactApplicationContext.cacheDir, "edge_live_${System.currentTimeMillis()}.jpg")
            try {
                outFile.outputStream().use { out -> cropped.compress(Bitmap.CompressFormat.JPEG, 95, out) }
            } finally {
                cropped.recycle()
            }
            val result = Arguments.createMap()
            result.putString("path", "file://${outFile.absolutePath}")
            result.putBoolean("cropped", true)
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("EDGE_CROP_FAILED", e.message ?: "Quad crop failed", e)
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
            val rotated = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
            if (rotated !== bitmap) bitmap.recycle()
            rotated
        } catch (e: Exception) {
            bitmap
        }
    }

    private data class QuadDetection(val quad: Array<Point>?, val summary: String)

    private fun edgeContours(bitmap: Bitmap): EdgeContours {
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

        val workWidth = workBitmap.width
        val workHeight = workBitmap.height
        val src = Mat()
        val gray = Mat()
        val edges = Mat()
        val kernel = Mat()
        val hierarchy = Mat()
        val contours = mutableListOf<MatOfPoint>()
        try {
            Utils.bitmapToMat(workBitmap, src)
            Imgproc.cvtColor(src, gray, Imgproc.COLOR_RGBA2GRAY)
            Imgproc.GaussianBlur(gray, gray, Size(5.0, 5.0), 0.0)
            Imgproc.Canny(gray, edges, 50.0, 150.0)
            Imgproc.dilate(edges, edges, kernel, Point(-1.0, -1.0), 2)
            Imgproc.findContours(edges, contours, hierarchy, Imgproc.RETR_LIST, Imgproc.CHAIN_APPROX_SIMPLE)
        } finally {
            src.release()
            gray.release()
            edges.release()
            kernel.release()
            hierarchy.release()
            if (workBitmap !== bitmap) workBitmap.recycle()
        }

        return EdgeContours(contours, scale, workWidth, workHeight)
    }

    private fun EdgeContours.release() {
        contours.forEach { it.release() }
    }

    private fun findLiveQuad(bitmap: Bitmap): LiveQuad? {
        val edgeQuads = findLiveEdgeQuads(bitmap)
        val cluster = findTextCluster(bitmap)
        if (cluster == null) {
            val best = edgeQuads.maxByOrNull { liveEdgeScore(it, bitmap) } ?: return null
            return LiveQuad(best, "edges")
        }
        val totalWeight = cluster.sumOf { it.weight }
        val edgeMatch = edgeQuads
            .filter { quad ->
                val polygon = MatOfPoint2f(*orderCorners(quad).toTypedArray())
                try {
                    val covered = cluster
                        .filter { Imgproc.pointPolygonTest(polygon, it.center, false) >= 0 }
                        .sumOf { it.weight }
                    covered >= totalWeight * LIVE_TEXT_COVERAGE
                } finally {
                    polygon.release()
                }
            }
            .minByOrNull { polygonArea(it) }
        if (edgeMatch != null) return LiveQuad(edgeMatch, "edges+text")
        return LiveQuad(textClusterQuad(cluster, bitmap), "text")
    }

    private fun findLiveEdgeQuads(bitmap: Bitmap): List<Array<Point>> {
        val edges = edgeContours(bitmap)
        val workArea = edges.width.toDouble() * edges.height.toDouble()
        val marginX = edges.width * LIVE_BORDER_MARGIN
        val marginY = edges.height * LIVE_BORDER_MARGIN
        val quads = mutableListOf<Array<Point>>()
        try {
            for (contour in edges.contours) {
                val area = Imgproc.contourArea(contour)
                if (area < workArea * LIVE_MIN_AREA_FRACTION) continue
                val quad = quadFromContour(contour) ?: continue
                val quadArea = polygonArea(quad)
                if (quadArea <= 0 || area / quadArea < MIN_SOLIDITY) continue
                val touchesBorder = quad.any {
                    it.x < marginX || it.y < marginY || it.x > edges.width - marginX || it.y > edges.height - marginY
                }
                if (touchesBorder) continue
                quads.add(quad.map { Point(it.x / edges.scale, it.y / edges.scale) }.toTypedArray())
            }
        } finally {
            edges.release()
        }
        return quads
    }

    private fun liveEdgeScore(quad: Array<Point>, bitmap: Bitmap): Double {
        val areaFraction = polygonArea(quad) / (bitmap.width.toDouble() * bitmap.height)
        val centerX = quad.sumOf { it.x } / quad.size / bitmap.width
        val centerY = quad.sumOf { it.y } / quad.size / bitmap.height
        val centerness = 1.0 - min(1.0, hypot(centerX - 0.5, centerY - 0.5) / 0.5)
        return areaFraction * (0.5 + 0.5 * centerness)
    }

    private fun findTextCluster(bitmap: Bitmap): List<LiveTextLine>? {
        val scale = (LIVE_TEXT_MAX_DIM / max(bitmap.width, bitmap.height)).coerceAtMost(1.0)
        val input = if (scale < 1.0) {
            Bitmap.createScaledBitmap(
                bitmap,
                (bitmap.width * scale).toInt().coerceAtLeast(1),
                (bitmap.height * scale).toInt().coerceAtLeast(1),
                true,
            )
        } else {
            bitmap
        }
        val text = Tasks.await(
            liveRecognizer.process(InputImage.fromBitmap(input, 0)),
            LIVE_TEXT_TIMEOUT_MS,
            TimeUnit.MILLISECONDS,
        )
        if (input !== bitmap) input.recycle()
        val lines = text.textBlocks.flatMap { it.lines }.mapNotNull { line ->
            val box = line.boundingBox ?: return@mapNotNull null
            val cornerPoints = line.cornerPoints ?: return@mapNotNull null
            val weight = line.text.count { it.isLetterOrDigit() }
            if (weight < LIVE_MIN_LINE_CHARS) return@mapNotNull null
            LiveTextLine(
                cornerPoints.map { Point(it.x / scale, it.y / scale) },
                RectF(
                    (box.left / scale).toFloat(),
                    (box.top / scale).toFloat(),
                    (box.right / scale).toFloat(),
                    (box.bottom / scale).toFloat(),
                ),
                Point(box.exactCenterX() / scale, box.exactCenterY() / scale),
                weight,
            )
        }
        if (lines.size < LIVE_MIN_TEXT_LINES) return null

        val parent = IntArray(lines.size) { it }
        fun root(index: Int): Int {
            var current = index
            while (parent[current] != current) {
                parent[current] = parent[parent[current]]
                current = parent[current]
            }
            return current
        }
        for (i in lines.indices) {
            for (j in i + 1 until lines.size) {
                val a = lines[i].box
                val b = lines[j].box
                val gap = (LIVE_LINE_LINK_FACTOR * max(a.height(), b.height())).toFloat()
                val expanded = RectF(a.left - gap, a.top - gap, a.right + gap, a.bottom + gap)
                if (RectF.intersects(expanded, b)) parent[root(i)] = root(j)
            }
        }
        val best = lines.indices
            .groupBy { root(it) }
            .values
            .map { group -> group.map { lines[it] } }
            .maxByOrNull { group -> group.sumOf { it.weight } }
            ?: return null
        if (best.size < LIVE_MIN_TEXT_LINES || best.sumOf { it.weight } < LIVE_MIN_TEXT_CHARS) return null
        return best
    }

    private fun textClusterQuad(cluster: List<LiveTextLine>, bitmap: Bitmap): Array<Point> {
        val points = cluster.flatMap { it.corners }
        val lineHeights = cluster.map { it.box.height().toDouble() }.sorted()
        val pad = LIVE_TEXT_PAD_LINES * lineHeights[lineHeights.size / 2]
        val left = (points.minOf { it.x } - pad).coerceIn(0.0, bitmap.width - 1.0)
        val top = (points.minOf { it.y } - pad).coerceIn(0.0, bitmap.height - 1.0)
        val right = (points.maxOf { it.x } + pad).coerceIn(0.0, bitmap.width - 1.0)
        val bottom = (points.maxOf { it.y } + pad).coerceIn(0.0, bitmap.height - 1.0)
        return arrayOf(Point(left, top), Point(right, top), Point(right, bottom), Point(left, bottom))
    }

    /** Finds the largest convex quadrilateral contour, scaled to full-resolution coordinates. */
    private fun findDocumentQuad(bitmap: Bitmap): QuadDetection {
        val edges = edgeContours(bitmap)
        try {
            return findDocumentQuad(edges)
        } finally {
            edges.release()
        }
    }

    private fun findDocumentQuad(edges: EdgeContours): QuadDetection {
        val contours = edges.contours
        val scale = edges.scale
        val workArea = edges.width.toDouble() * edges.height.toDouble()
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

        hullIndices.release()
        if (indices.size < 3) return null

        val contourPoints = contour.toArray()
        val hullPoints = indices.map { contourPoints[it] }.toTypedArray()
        val hullMat = MatOfPoint2f(*hullPoints)
        val approx = MatOfPoint2f()
        try {
            val perimeter = Imgproc.arcLength(hullMat, true)
            Imgproc.approxPolyDP(hullMat, approx, 0.02 * perimeter, true)
            val approxPoints = approx.toArray()

            if (approxPoints.size == 4) return approxPoints

            val rect = Imgproc.minAreaRect(hullMat)
            val rectPoints = arrayOf(Point(), Point(), Point(), Point())
            rect.points(rectPoints)
            return rectPoints
        } finally {
            hullMat.release()
            approx.release()
        }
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
        val srcPoints = MatOfPoint2f(tl, tr, br, bl)
        val dstPoints = MatOfPoint2f(
            Point(0.0, 0.0),
            Point((maxWidth - 1).toDouble(), 0.0),
            Point((maxWidth - 1).toDouble(), (maxHeight - 1).toDouble()),
            Point(0.0, (maxHeight - 1).toDouble()),
        )
        val warped = Mat()
        var transform: Mat? = null
        try {
            Utils.bitmapToMat(bitmap, src)
            transform = Imgproc.getPerspectiveTransform(srcPoints, dstPoints)
            Imgproc.warpPerspective(src, warped, transform, Size(maxWidth.toDouble(), maxHeight.toDouble()))

            val outBitmap = Bitmap.createBitmap(maxWidth, maxHeight, Bitmap.Config.ARGB_8888)
            Utils.matToBitmap(warped, outBitmap)
            return outBitmap
        } finally {
            src.release()
            srcPoints.release()
            dstPoints.release()
            warped.release()
            transform?.release()
        }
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
