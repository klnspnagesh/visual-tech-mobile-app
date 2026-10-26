package com.vtmapp

import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.os.ParcelFileDescriptor
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileOutputStream

class PdfThumbnailModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "PdfThumbnail"

    @ReactMethod
    fun generate(pdfPath: String, outputPath: String, maxSize: Double, promise: Promise) {
        Thread {
            try {
                promise.resolve(
                    render(
                        pdfPath.removePrefix("file://"),
                        outputPath.removePrefix("file://"),
                        maxSize.toInt().coerceAtLeast(1),
                    )
                )
            } catch (e: Throwable) {
                promise.reject("PDF_THUMBNAIL_FAILED", e.message ?: "PDF thumbnail failed", e)
            }
        }.start()
    }

    private fun render(pdfPath: String, outputPath: String, maxSize: Int): String {
        val descriptor = ParcelFileDescriptor.open(File(pdfPath), ParcelFileDescriptor.MODE_READ_ONLY)
        val renderer = try {
            PdfRenderer(descriptor)
        } catch (e: Throwable) {
            descriptor.close()
            throw e
        }
        renderer.use {
            if (it.pageCount < 1) throw IllegalStateException("PDF has no pages")
            it.openPage(0).use { page ->
                val scale = maxSize.toFloat() / maxOf(page.width, page.height)
                val width = maxOf(1, (page.width * scale).toInt())
                val height = maxOf(1, (page.height * scale).toInt())
                val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
                try {
                    bitmap.eraseColor(Color.WHITE)
                    page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                    val output = File(outputPath)
                    output.parentFile?.mkdirs()
                    FileOutputStream(output).use { stream ->
                        bitmap.compress(Bitmap.CompressFormat.JPEG, 80, stream)
                    }
                    return output.absolutePath
                } finally {
                    bitmap.recycle()
                }
            }
        }
    }
}
