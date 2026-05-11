# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# react-native-reanimated
-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# react-native (core)
-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }
-keep class com.facebook.proguard.annotations.** { *; }
-keepclasseswithmembernames class * { native <methods>; }

# expo modules (custom + expo-modules-core)
-keep class expo.modules.** { *; }
-keep class * implements expo.modules.kotlin.modules.Module { *; }

# expo-hardware-dpop (custom native module — DPoP key storage / attestation)
-keep class expo.modules.hardwaredpop.** { *; }

# react-native-keychain
-keep class com.oblador.keychain.** { *; }

# react-native-mmkv
-keep class com.tencent.mmkv.** { *; }
-keep class com.reactnativemmkv.** { *; }

# react-native-passkey (FIDO2)
-keep class de.gangl.passkey.** { *; }
-keep class com.google.android.gms.fido.** { *; }
-keep class androidx.credentials.** { *; }

# react-native-svg
-keep class com.horcrux.svg.** { *; }

# react-native-gesture-handler
-keep class com.swmansion.gesturehandler.** { *; }

# react-native-screens
-keep class com.swmansion.rnscreens.** { *; }

# react-native-vision-camera
-keep class com.mrousavy.camera.** { *; }

# react-native-ssl-pinning
-keep class com.toyberman.** { *; }

# freerasp-react-native (RASP — runtime app protection)
-keep class com.aheaditec.talsec.security.** { *; }
-keep class com.aheaditec.freerasp.** { *; }

# Firebase (App Check + FCM)
-keep class com.google.firebase.** { *; }
-keep class com.google.android.gms.tasks.** { *; }

# Crypto libraries
-keep class org.bouncycastle.** { *; }
-keep class com.facebook.crypto.** { *; }

# Generic JSC/Hermes
-dontwarn org.mozilla.javascript.**
-dontwarn org.apache.xmlcommons.**

# OkHttp / network
-dontwarn okhttp3.**
-dontwarn okio.**
-dontwarn retrofit2.**

# Annotations & nullable
-dontwarn javax.annotation.**
-dontwarn org.jetbrains.annotations.**
-dontwarn kotlinx.coroutines.**

# Add any project specific keep options here:
