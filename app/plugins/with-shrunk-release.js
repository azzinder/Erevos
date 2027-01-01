// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The release build's Java and Kotlin go through R8, which leaves out the code nothing uses (of
// androidx, Kotlin, Media3, CameraX and the other libraries): a smaller APK that starts faster.
// Only that: names are never changed (-dontobfuscate) and code is never rewritten (-dontoptimize),
// as Erevos reaches much of its native code by name, through JNI to its Rust core and lyrebird,
// Android's own component names, React Native's and Expo's modules, and libraries that look
// classes up as they run. Every class of React Native, Expo, Erevos's own modules and the React
// Native libraries is kept whole; the libraries' own rules (consumer ProGuard files) keep what
// they reach by name. Resources are not shrunk: the app finds some by name.
const fs = require('fs');
const path = require('path');
const { withDangerousMod, withGradleProperties } = require('expo/config-plugins');

const PROPERTIES = {
  'android.enableMinifyInReleaseBuilds': 'true',
  'android.enableShrinkResourcesInReleaseBuilds': 'false',
  // Gradle's memory: with the 2 GB of Expo's template, F-Droid's build of 3.0.2, which compiles
  // every library from source, ran out of it as it packed the APK. It changes nothing in the APK.
  'org.gradle.jvmargs': '-Xmx4096m -XX:MaxMetaspaceSize=1024m',
};

const MARK = '# with-shrunk-release';

const RULES = `${MARK}: only unused code left out, nothing renamed or rewritten.
-dontobfuscate
-dontoptimize
-keepattributes *

# Native methods, by the names JNI finds them (the Erevos core, lyrebird, WebRTC, Hermes).
-keepclasseswithmembernames,includedescriptorclasses class * { native <methods>; }

# React Native, Hermes and Expo, and every module and view they reach by name.
-keep class com.facebook.** { *; }
-keep class expo.modules.** { *; }
-keep class app.erevos.** { *; }
-keep class * implements com.facebook.react.bridge.NativeModule { *; }
-keep class * implements com.facebook.react.ReactPackage { *; }
-keep class * extends com.facebook.react.uimanager.ViewManager { *; }
-keep class * extends expo.modules.kotlin.modules.Module { *; }

# The React Native libraries Erevos uses (node_modules/*/android).
-keep class com.horcrux.svg.** { *; }
-keep class com.oney.WebRTCModule.** { *; }
-keep class org.webrtc.** { *; }
-keep class com.quickbase64.** { *; }
-keep class com.reactnativekeyboardcontroller.** { *; }
-keep class com.swmansion.** { *; }
-keep class com.th3rdwave.safeareacontext.** { *; }
-keep class com.modules.plugin.** { *; }

# Libraries Erevos's own modules use that read their data or classes by name.
-keep class com.google.i18n.phonenumbers.** { *; }
-keep class no.nordicsemi.android.dfu.** { *; }
-keep class rikka.shizuku.** { *; }
-keep class moe.shizuku.** { *; }

# What a library names but the app never runs is not an error.
-dontwarn javax.annotation.**
-dontwarn org.conscrypt.**
-dontwarn org.bouncycastle.**
-dontwarn org.openjsse.**
# WebRTC's AV1 decoder (react-native-webrtc's org.jitsi:webrtc) names a class its build leaves out;
# it is reached only if that decoder is asked for, and org.webrtc is kept whole above.
-dontwarn org.webrtc.Dav1dDecoder$Natives
`;

module.exports = function withShrunkRelease(config) {
  config = withGradleProperties(config, (c) => {
    for (const [key, value] of Object.entries(PROPERTIES)) {
      c.modResults = c.modResults.filter((item) => !(item.type === 'property' && item.key === key));
      c.modResults.push({ type: 'property', key, value });
    }
    return c;
  });
  return withDangerousMod(config, [
    'android',
    async (c) => {
      const file = path.join(c.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const before = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      if (!before.includes(MARK)) fs.writeFileSync(file, `${before.trimEnd()}\n\n${RULES}`);
      return c;
    },
  ]);
};
module.exports.RULES = RULES;
module.exports.PROPERTIES = PROPERTIES;
