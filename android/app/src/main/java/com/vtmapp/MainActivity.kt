package com.vtmapp

import android.app.Activity
import android.app.AlertDialog
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.os.Build
import android.os.Bundle
import android.util.Log
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import androidx.appcompat.app.AppCompatDelegate
import androidx.core.view.WindowCompat
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateManager
import com.google.android.play.core.appupdate.AppUpdateInfo
import com.google.android.play.core.install.model.UpdateAvailability
import com.google.android.play.core.install.model.AppUpdateType

class MainActivity : ReactActivity() {

    private lateinit var appUpdateManager: AppUpdateManager
    private val UPDATE_REQUEST_CODE = 123

    override fun getMainComponentName(): String = "VTMAPP"

    override fun createReactActivityDelegate(): ReactActivityDelegate =
        DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

    /**
     * Renders the app at the default font weight whatever the device's "Bold
     * text" setting (Android 12+) says. TextView applies that adjustment when it
     * draws, after React Native has measured the text at its normal weight, so
     * bold text came out wider than its box and clipped or truncated.
     *
     * Font size is deliberately not pinned: the device Font size is honoured,
     * in JS for React Native text (src/theme/scaleConfig.js, osTextScaleFor)
     * and natively for date pickers, dialogs and native-stack headers.
     *
     * fontWeightAdjustment is not in android:configChanges, so toggling Bold
     * text recreates the activity and this runs again. Configuration() starts
     * with every field undefined, so only this one field is overridden;
     * copying the full configuration would also pin orientation and screen
     * size, which this activity handles in place on rotation.
     */
    override fun attachBaseContext(newBase: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            super.attachBaseContext(newBase)
            return
        }
        val config = Configuration()
        config.fontWeightAdjustment = 0
        super.attachBaseContext(newBase.createConfigurationContext(config))
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        // null, not savedInstanceState: react-native-screens cannot restore its
        // fragments, so when Android recreates this activity after a settings
        // change (Font size, Bold text, Display size, language) passing the
        // saved state crashed the app with "Screen fragments should never be
        // restored". React Native rebuilds the screens itself.
        // https://github.com/software-mansion/react-native-screens/issues/17
        super.onCreate(null)
        AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO)
        WindowCompat.setDecorFitsSystemWindows(window, false)

        appUpdateManager = AppUpdateManagerFactory.create(this)

        val appUpdateInfoTask = appUpdateManager.appUpdateInfo

        appUpdateInfoTask.addOnSuccessListener { appUpdateInfo ->
            if (appUpdateInfo.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE &&
                appUpdateInfo.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE)) {

                try {
                    appUpdateManager.startUpdateFlowForResult(
                        appUpdateInfo,
                        AppUpdateType.IMMEDIATE,
                        this,
                        UPDATE_REQUEST_CODE
                    )
                } catch (e: Exception) {
                    Log.e("InAppUpdate", "Update failed: ${e.message}")
                }
            }
        }
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)

        if (requestCode == UPDATE_REQUEST_CODE) {
            if (resultCode != Activity.RESULT_OK) {
                Log.e("InAppUpdate", "User canceled or failed the update.")

                // Show a blocking dialog
                AlertDialog.Builder(this)
                    .setTitle("Update Required")
                    .setMessage("To continue using Visual Tech, you must update to the latest version.")
                    .setCancelable(false)
                    .setPositiveButton("Update Now") { _, _ ->
                        // Retry the update flow
                        val appUpdateInfoTask = appUpdateManager.appUpdateInfo
                        appUpdateInfoTask.addOnSuccessListener { appUpdateInfo ->
                            if (appUpdateInfo.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE &&
                                appUpdateInfo.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE)) {

                                try {
                                    appUpdateManager.startUpdateFlowForResult(
                                        appUpdateInfo,
                                        AppUpdateType.IMMEDIATE,
                                        this,
                                        UPDATE_REQUEST_CODE
                                    )
                                } catch (e: Exception) {
                                    Log.e("InAppUpdate", "Retry failed: ${e.message}")
                                    finishAffinity()
                                }
                            } else {
                                finishAffinity()
                            }
                        }
                    }
                    .setNegativeButton("Exit App") { _, _ ->
                        finishAffinity()
                    }
                    .show()
            }
        }
    }

}
