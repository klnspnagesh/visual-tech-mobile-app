package com.vtmobile.imageeditor

import android.app.Activity
import android.content.Intent
import com.facebook.react.bridge.*

class PhotoEditorModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext),
    ActivityEventListener {

    companion object {
        private const val PHOTO_EDITOR_REQUEST = 9999
    }

    private var editorPromise: Promise? = null

    init {
        reactContext.addActivityEventListener(this)
    }

    override fun getName() = "PhotoEditor"

    @ReactMethod
    fun openEditor(imagePath: String, promise: Promise) {
        editorPromise = promise

        val activity = reactApplicationContext.currentActivity
        if (activity == null) {
            promise.reject("E_NO_ACTIVITY", "No activity found")
            return
        }

        val intent = Intent(activity, PhotoEditorActivity::class.java).apply {
            putExtra("imagePath", imagePath)
        }
        activity.startActivityForResult(intent, PHOTO_EDITOR_REQUEST)
    }

    override fun onActivityResult(
        activity: Activity,
        requestCode: Int,
        resultCode: Int,
        data: Intent?
    ) {
        if (requestCode == PHOTO_EDITOR_REQUEST && editorPromise != null) {
            if (resultCode == Activity.RESULT_OK && data != null) {
                try {
                    val result = WritableNativeMap().apply {
                        putString("imagePath", data.getStringExtra("imagePath"))
                        putString("strokes", data.getStringExtra("strokes"))
                        putBoolean("isCropped", data.getBooleanExtra("isCropped", false))
                        putInt("cropWidth", data.getIntExtra("cropWidth", 0))
                        putInt("cropHeight", data.getIntExtra("cropHeight", 0))
                    }
                    editorPromise?.resolve(result)
                } catch (e: Exception) {
                    editorPromise?.reject("E_EDITOR_ERROR", e.message)
                }
            } else {
                editorPromise?.reject("E_EDITOR_CANCELLED", "Editor cancelled")
            }
            editorPromise = null
        }
    }

    override fun onNewIntent(intent: Intent) {}
}
