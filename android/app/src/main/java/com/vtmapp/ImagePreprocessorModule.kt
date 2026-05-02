package com.vtmapp

import com.chaquo.python.Python
import com.chaquo.python.android.AndroidPlatform
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class ImagePreprocessorModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "ImagePreprocessor"

    @ReactMethod
    fun preprocessImage(base64Image: String, promise: Promise) {
        Thread {
            try {
                if (!Python.isStarted()) {
                    Python.start(AndroidPlatform(reactApplicationContext))
                }
                val py = Python.getInstance()
                val module = py.getModule("dataplate_preprocess")
                val result = module.callAttr("preprocess", base64Image).toString()
                promise.resolve(result)
            } catch (e: Exception) {
                promise.reject("PREPROCESS_ERROR", e.message ?: "Preprocessing failed")
            }
        }.start()
    }
}
