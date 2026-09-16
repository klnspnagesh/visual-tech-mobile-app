package com.vtmapp

import android.content.Intent
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class ShareOverlayModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName() = "ShareOverlayModule"

    // MainActivity is launchMode="singleTask"; relaunching it with CLEAR_TOP finishes
    // whatever system UI (e.g. the share chooser) is stacked above it in the same task,
    // without destroying/recreating the existing instance.
    @ReactMethod
    fun dismissSystemShareSheet() {
        val activity = reactApplicationContext.currentActivity ?: return
        val intent = Intent(activity, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        activity.startActivity(intent)
    }
}
