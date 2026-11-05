# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

-repackageclasses
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# React Native

# Keep our interfaces so they can be used by other ProGuard rules.
# See http://sourceforge.net/p/proguard/bugs/466/
-keep,allowobfuscation @interface com.facebook.proguard.annotations.DoNotStrip
-keep,allowobfuscation @interface com.facebook.proguard.annotations.KeepGettersAndSetters
-keep,allowobfuscation @interface com.facebook.common.internal.DoNotStrip

# Do not strip any method/class that is annotated with @DoNotStrip
-keep @com.facebook.proguard.annotations.DoNotStrip class *
-keep @com.facebook.common.internal.DoNotStrip class *
-keepclassmembers class * {
    @com.facebook.proguard.annotations.DoNotStrip *;
    @com.facebook.common.internal.DoNotStrip *;
}

-keepclassmembers @com.facebook.proguard.annotations.KeepGettersAndSetters class * {
  void set*(***);
  *** get*();
}

-keep class * extends com.facebook.react.bridge.JavaScriptModule { *; }
-keep class * extends com.facebook.react.bridge.NativeModule { *; }
-keepclassmembers,includedescriptorclasses class * { native <methods>; }
-keepclassmembers class *  { @com.facebook.react.uimanager.UIProp <fields>; }
-keepclassmembers class *  { @com.facebook.react.uimanager.annotations.ReactProp <methods>; }
-keepclassmembers class *  { @com.facebook.react.uimanager.annotations.ReactPropGroup <methods>; }

-dontwarn com.facebook.react.**

# TextLayoutBuilder uses a non-public Android constructor within StaticLayout.
# See libs/proxy/src/main/java/com/facebook/fbui/textlayoutbuilder/proxy for details.
-dontwarn android.text.StaticLayout

# okhttp

-keepattributes Signature
-keepattributes *Annotation*
-dontwarn okhttp3.**

# okio

-keep class sun.misc.Unsafe { *; }
-dontwarn java.nio.file.*
-dontwarn org.codehaus.mojo.animal_sniffer.IgnoreJRERequirement
-dontwarn okio.**

-keepclassmembers class com.eko.RNBGDTaskConfig,
                        com.eko.RNBGDUploadTaskConfig,
                        com.eko.utils.StorageManager$PausedDownloadInfoData {
    <fields>;
}

-keep class android.print.** { *; }

-keepclassmembers class com.facebook.react.views.view.ReactViewGroup {
    void setPointerEvents(com.facebook.react.uimanager.PointerEvents);
}

-keep class com.mrousavy.camera.core.types.JSUnionValue { *; }
-keep class com.mrousavy.camera.core.types.Orientation { *; }
-keep class com.mrousavy.camera.core.types.PixelFormat { *; }

-keep class com.facebook.react.devsupport.CxxInspectorPackagerConnection { *; }
-keep class com.facebook.react.devsupport.CxxInspectorPackagerConnection$* { *; }
-keep interface com.facebook.react.interfaces.TaskInterface { *; }
-keep class com.facebook.react.runtime.cxxreactpackage.CxxReactPackage { *; }

-keep class org.opencv.core.CvException { *; }
-keep class org.opencv.core.MatOfInt { *; }

-keep class com.android.installreferrer.api.** { *; }
-keepclassmembers class com.google.android.gms.common.GoogleApiAvailability {
    public static *** getInstance();
    public int isGooglePlayServicesAvailable(android.content.Context);
}
-keepclassmembers class com.swmansion.rnscreens.ScreenFragment {
    public *** getScreen();
}

# pdfbox-android (via react-native-html-to-pdf) references the optional
# JPEG2000 decoder from com.gemalto.jp2:jp2-android, which isn't bundled.
-dontwarn com.gemalto.jp2.**
