#!/usr/bin/env node
// Patches the Capacitor-generated Android project to:
//  - Add required permissions (camera, mic, storage, vibrate, internet)
//  - Enable cleartext (http://) traffic for dev testing
//  - Set hardware acceleration
//  - Set G95 navy color palette for primary/status/nav bars
//  - Enable minify + proguard for release builds
//  - Configure signing: use environment keystore if provided, else fall back to
//    debug keystore so release APK is still installable.
//  - Add adaptive icon foreground/background
//  - network_security_config allowing cleartext for LAN
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const androidDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'android');
if (!existsSync(androidDir)) {
  console.error('Android project not found. Run `npx cap add android` first.');
  process.exit(0);
}

/* ---------- AndroidManifest ---------- */
const manifestPath = path.join(androidDir, 'app/src/main/AndroidManifest.xml');
let manifest = readFileSync(manifestPath, 'utf8');

const PERMS = `
    <uses-permission android:name="android.permission.INTERNET"/>
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE"/>
    <uses-permission android:name="android.permission.CAMERA"/>
    <uses-permission android:name="android.permission.RECORD_AUDIO"/>
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32"/>
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES"/>
    <uses-permission android:name="android.permission.READ_MEDIA_VIDEO"/>
    <uses-permission android:name="android.permission.VIBRATE"/>
    <uses-permission android:name="android.permission.WAKE_LOCK"/>
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS"/>
    <uses-feature android:name="android.hardware.camera" android:required="false"/>
    <uses-feature android:name="android.hardware.microphone" android:required="false"/>
`;
if (!manifest.includes('android.permission.CAMERA')) {
  manifest = manifest.replace(/<application/, PERMS + '\n    <application');
}
if (!manifest.includes('usesCleartextTraffic')) {
  manifest = manifest.replace(/<application/, '<application android:usesCleartextTraffic="true" android:hardwareAccelerated="true"');
} else if (!manifest.includes('hardwareAccelerated')) {
  manifest = manifest.replace(/<application/, '<application android:hardwareAccelerated="true"');
}
if (!manifest.includes('networkSecurityConfig')) {
  manifest = manifest.replace(/<application/, '<application android:networkSecurityConfig="@xml/network_security_config"');
}
writeFileSync(manifestPath, manifest, 'utf8');
console.log('✓ AndroidManifest.xml patched');

/* ---------- strings.xml ---------- */
const stringsPath = path.join(androidDir, 'app/src/main/res/values/strings.xml');
if (existsSync(stringsPath)) {
  let strings = readFileSync(stringsPath, 'utf8');
  strings = strings.replace(/<string name="app_name">[^<]*<\/string>/, '<string name="app_name">G95 MESSAGE</string>');
  strings = strings.replace(/<string name="title_activity_main">[^<]*<\/string>/, '<string name="title_activity_main">G95 MESSAGE</string>');
  if (!strings.includes('fileprovider')) {
    strings = strings.replace('</resources>', '<string name="fileprovider_authority">com.g95.message.fileprovider</string>\n</resources>');
  }
  writeFileSync(stringsPath, strings, 'utf8');
  console.log('✓ strings.xml patched');
}

/* ---------- colors.xml ---------- */
const colorsDir = path.join(androidDir, 'app/src/main/res/values');
const colorsPath = path.join(colorsDir, 'colors.xml');
mkdirSync(colorsDir, { recursive: true });
const colorsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#1b2b7a</color>
    <color name="colorPrimaryDark">#0a0f2c</color>
    <color name="colorAccent">#3b82f6</color>
    <color name="colorOnPrimary">#ffffff</color>
    <color name="colorNavigationBar">#0a0f2c</color>
    <color name="colorStatusBar">#0a0f2c</color>
    <color name="ic_launcher_background">#0a0f2c</color>
</resources>
`;
writeFileSync(colorsPath, colorsXml, 'utf8');
console.log('✓ colors.xml written');

/* ---------- styles.xml ---------- */
const stylesPath = path.join(colorsDir, 'styles.xml');
const stylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="@style/BridgeTheme">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
        <item name="android:statusBarColor">@color/colorStatusBar</item>
        <item name="android:navigationBarColor">@color/colorNavigationBar</item>
        <item name="android:windowLightStatusBar">false</item>
        <item name="android:windowLightNavigationBar">false</item>
        <item name="android:windowBackground">@color/colorPrimaryDark</item>
    </style>
</resources>
`;
writeFileSync(stylesPath, stylesXml, 'utf8');
console.log('✓ styles.xml written');

/* ---------- network_security_config.xml ---------- */
const xmlDir = path.join(androidDir, 'app/src/main/res/xml');
if (!existsSync(xmlDir)) mkdirSync(xmlDir, { recursive: true });
writeFileSync(path.join(xmlDir, 'network_security_config.xml'),
`<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="true">
        <trust-anchors>
            <certificates src="system"/>
            <certificates src="user"/>
        </trust-anchors>
    </base-config>
</network-security-config>
`, 'utf8');
console.log('✓ network_security_config.xml written');

/* ---------- Adaptive icons ---------- */
const mipmapAny = path.join(androidDir, 'app/src/main/res/mipmap-anydpi-v26');
mkdirSync(mipmapAny, { recursive: true });
// Copy our launcher icon as the foreground; solid navy as background.
const publicIcon = path.resolve(androidDir, '../public/icon-512.png');
const drawableDir = path.join(androidDir, 'app/src/main/res/drawable');
if (existsSync(drawableDir) && existsSync(publicIcon)) {
  copyFileSync(publicIcon, path.join(drawableDir, 'ic_launcher_foreground.png'));
  copyFileSync(publicIcon, path.join(drawableDir, 'splash.png'));
}
writeFileSync(path.join(mipmapAny, 'ic_launcher.xml'),
`<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@drawable/ic_launcher_foreground"/>
</adaptive-icon>
`, 'utf8');
writeFileSync(path.join(mipmapAny, 'ic_launcher_round.xml'),
`<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@drawable/ic_launcher_foreground"/>
</adaptive-icon>
`, 'utf8');
console.log('✓ adaptive icons written');

/* ---------- build.gradle: enable minify and signing ---------- */
const gradlePath = path.join(androidDir, 'app/build.gradle');
if (existsSync(gradlePath)) {
  let gradle = readFileSync(gradlePath, 'utf8');

  // Add signingConfig block before buildTypes
  if (!gradle.includes('signingConfigs')) {
    const signingBlock = `
    signingConfigs {
        release {
            // Use env-provided keystore if present; otherwise fall back to the
            // debug keystore so the release APK is still installable.
            def ksFile = file(System.getenv("G95_KEYSTORE") ?: "${path.join(androidDir, 'debug.keystore')}")
            if (ksFile.exists()) {
                storeFile ksFile
                storePassword System.getenv("G95_KEYSTORE_PASSWORD") ?: "android"
                keyAlias System.getenv("G95_KEY_ALIAS") ?: "androiddebugkey"
                keyPassword System.getenv("G95_KEY_PASSWORD") ?: "android"
            }
        }
    }
`;
    gradle = gradle.replace(/buildTypes\s*\{/, signingBlock + '\n    buildTypes {');
  }

  // Enable minify in release, apply signing
  gradle = gradle.replace(
    /buildTypes\s*\{[^}]*release\s*\{[^}]*\}/s,
    (m) => m.replace(/minifyEnabled\s+false/, 'minifyEnabled true')
            .replace(/proguardFiles\s+getDefaultProguardFile\('proguard-android.txt'\),\s*'proguard-rules.pro'/,
                     "proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'")
  );
  if (!gradle.includes('signingConfig signingConfigs.release')) {
    gradle = gradle.replace(/(release\s*\{)/, '$1\n            signingConfig signingConfigs.release');
  }

  writeFileSync(gradlePath, gradle, 'utf8');
  console.log('✓ build.gradle patched (minify + signing)');
}

/* ---------- Generate debug.keystore for release-fallback signing ---------- */
const debugKeystore = path.join(androidDir, 'debug.keystore');
if (!existsSync(debugKeystore)) {
  // Use keytool if available (it ships with JDK on CI).
  try {
    execSync(
      `keytool -genkey -v -keystore "${debugKeystore}" -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=G95, OU=G95, O=G95, L=Tehran, ST=THR, C=IR"`,
      { stdio: 'inherit' }
    );
    console.log('✓ debug.keystore generated (for release-fallback signing)');
  } catch (e) {
    console.log('⚠ keytool not available; skipping keystore generation (CI will use env keystore)');
  }
}

/* ---------- proguard-rules.pro (keep Capacitor + WebView) ---------- */
const proguardPath = path.join(androidDir, 'app/proguard-rules.pro');
const proguardRules = `
# Keep Capacitor and WebView JS bridge
-keep class com.getcapacitor.** { *; }
-keep class androidx.** { *; }
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
# Don't obfuscate Capacitor plugin entry points
-keep public class * extends com.getcapacitor.Plugin { *; }
`;
let existingProguard = existsSync(proguardPath) ? readFileSync(proguardPath, 'utf8') : '';
if (!existingProguard.includes('com.getcapacitor')) {
  writeFileSync(proguardPath, existingProguard + proguardRules, 'utf8');
  console.log('✓ proguard-rules.pro appended');
}

console.log('\n✅ Android patching complete.');
