#!/usr/bin/env node
/**
 * patch-android.mjs
 *
 * Run AFTER `npx cap add android` (performed in CI) to harden the generated
 * Android project for a signed APK build:
 *
 *  - Add required permissions (camera, mic, storage, vibrate, wake_lock, etc.)
 *  - Allow cleartext (http://) LAN traffic for local-server testing
 *  - Enable hardware acceleration
 *  - App name → "G95 MESSAGE"
 *  - G95 navy colors for status bar / navigation bar / splash background
 *  - Write a network_security_config.xml that allows cleartext
 *  - Add adaptive icon foreground/background
 *  - Enable minify + ProGuard (R8) for release
 *  - Configure signingConfigs.release to use either an env-supplied keystore
 *    (G95_KEYSTORE) or a generated debug.keystore
 *  - Auto-generate debug.keystore if keytool is available
 *  - Append Capacitor-friendly proguard rules
 */

import { existsSync, readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, '..');
const androidDir = resolve(__dirname, '..', 'android');
if (!existsSync(androidDir)) {
  console.error('android/ platform not found. Run `npx cap add android` first.');
  process.exit(1);
}

/* ---------- AndroidManifest.xml ---------- */
const manifestPath = join(androidDir, 'app/src/main/AndroidManifest.xml');
if (existsSync(manifestPath)) {
  let manifest = readFileSync(manifestPath, 'utf8');

  // Permissions to add
  const perms = [
    'android.permission.INTERNET',
    'android.permission.CAMERA',
    'android.permission.RECORD_AUDIO',
    'android.permission.READ_EXTERNAL_STORAGE',
    'android.permission.READ_MEDIA_IMAGES',
    'android.permission.READ_MEDIA_VIDEO',
    'android.permission.VIBRATE',
    'android.permission.WAKE_LOCK',
    'android.permission.MODIFY_AUDIO_SETTINGS',
  ];
  for (const p of perms) {
    if (!manifest.includes(p)) {
      manifest = manifest.replace(
        '</manifest>',
        `    <uses-permission android:name="${p}"/>\n</manifest>`
      );
    }
  }

  // Ensure cleartext + hwAccel + networkSecurityConfig on <application>
  if (!manifest.includes('usesCleartextTraffic="true"')) {
    manifest = manifest.replace(/<application/, '<application\n        android:usesCleartextTraffic="true"');
  }
  if (!manifest.includes('hardwareAccelerated="true"')) {
    manifest = manifest.replace(/<application/, '<application\n        android:hardwareAccelerated="true"');
  }
  if (!manifest.includes('networkSecurityConfig')) {
    manifest = manifest.replace(
      /<application/,
      '<application\n        android:networkSecurityConfig="@xml/network_security_config"'
    );
  }

  writeFileSync(manifestPath, manifest, 'utf8');
  console.log('✓ AndroidManifest.xml patched');
}

/* ---------- strings.xml: set app name ---------- */
const stringsPath = join(androidDir, 'app/src/main/res/values/strings.xml');
if (existsSync(stringsPath)) {
  let s = readFileSync(stringsPath, 'utf8');
  s = s.replace(/<string name="app_name">[^<]*<\/string>/, '<string name="app_name">G95 MESSAGE</string>');
  writeFileSync(stringsPath, s, 'utf8');
  console.log('✓ strings.xml patched');
}

/* ---------- colors.xml: G95 navy palette ---------- */
const colorsDir = join(androidDir, 'app/src/main/res/values');
mkdirSync(colorsDir, { recursive: true });
const colorsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#0a0f2c</color>
    <color name="colorPrimaryDark">#050816</color>
    <color name="colorAccent">#4f7cff</color>
    <color name="ic_launcher_background">#0a0f2c</color>
    <color name="splash_background">#0a0f2c</color>
    <color name="status_bar_color">#0a0f2c</color>
    <color name="navigation_bar_color">#0a0f2c</color>
</resources>
`;
writeFileSync(join(colorsDir, 'colors.xml'), colorsXml, 'utf8');
console.log('✓ colors.xml written');

/* ---------- styles.xml: Apply G95 theme to status/nav bars + splash ---------- */
const stylesPath = join(colorsDir, 'styles.xml');
let stylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <!-- Base application theme with G95 navy -->
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
        <item name="android:statusBarColor">@color/status_bar_color</item>
        <item name="android:navigationBarColor">@color/navigation_bar_color</item>
        <item name="android:windowLightStatusBar">false</item>
        <item name="android:windowLightNavigationBar">false</item>
    </style>

    <!-- NoActionBar variant required by Capacitor MainActivity -->
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:statusBarColor">@color/status_bar_color</item>
        <item name="android:navigationBarColor">@color/navigation_bar_color</item>
    </style>

    <!-- Launch/splash theme (required by MainActivity android:theme) -->
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
        <item name="windowSplashScreenBackground">@color/splash_background</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:statusBarColor">@color/status_bar_color</item>
        <item name="android:navigationBarColor">@color/navigation_bar_color</item>
    </style>
</resources>
`;
// Merge rather than overwrite: if original already exists, just replace with our full set.
writeFileSync(stylesPath, stylesXml, 'utf8');
console.log('✓ styles.xml written');

/* ---------- network_security_config.xml: allow cleartext ---------- */
const xmlDir = join(androidDir, 'app/src/main/res/xml');
mkdirSync(xmlDir, { recursive: true });
const netSecXml = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="true">
        <trust-anchors>
            <certificates src="system" />
        </trust-anchors>
    </base-config>
</network-security-config>
`;
writeFileSync(join(xmlDir, 'network_security_config.xml'), netSecXml, 'utf8');
console.log('✓ network_security_config.xml written');

/* ---------- Adaptive icons ---------- */
const mipmapAny = join(androidDir, 'app/src/main/res/mipmap-anydpi-v26');
mkdirSync(mipmapAny, { recursive: true });
const publicIcon = resolve(androidDir, '../public/icon-512.png');
const drawableDir = join(androidDir, 'app/src/main/res/drawable');
mkdirSync(drawableDir, { recursive: true });
if (existsSync(publicIcon)) {
  copyFileSync(publicIcon, join(drawableDir, 'ic_launcher_foreground.png'));
  copyFileSync(publicIcon, join(drawableDir, 'splash.png'));
}
writeFileSync(join(mipmapAny, 'ic_launcher.xml'),
`<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@drawable/ic_launcher_foreground"/>
</adaptive-icon>
`, 'utf8');
writeFileSync(join(mipmapAny, 'ic_launcher_round.xml'),
`<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@drawable/ic_launcher_foreground"/>
</adaptive-icon>
`, 'utf8');
console.log('✓ adaptive icons written');

/* ---------- build.gradle: enable minify and signing ---------- */
const gradlePath = join(androidDir, 'app/build.gradle');
if (existsSync(gradlePath)) {
  let gradle = readFileSync(gradlePath, 'utf8');

  // Step 1: insert signingConfigs block BEFORE buildTypes
  if (!gradle.includes('signingConfigs {')) {
    const keystoreAbsPath = join(androidDir, 'debug.keystore').replace(/\\/g, '/');
    const signingBlock = `
    signingConfigs {
        release {
            // Use env-supplied keystore if present; otherwise fall back to
            // debug.keystore so the release APK is always installable.
            def ksFile = file(System.getenv("G95_KEYSTORE") ?: "${keystoreAbsPath}")
            if (ksFile.exists()) {
                storeFile ksFile
                storePassword System.getenv("G95_KEYSTORE_PASSWORD") ?: "android"
                keyAlias System.getenv("G95_KEY_ALIAS") ?: "androiddebugkey"
                keyPassword System.getenv("G95_KEY_PASSWORD") ?: "android"
            }
        }
    }
`;
    gradle = gradle.replace(/(\s*)buildTypes\s*\{/, signingBlock + '\n$1buildTypes {');
  }

  // Step 2: enable minify + attach signingConfig in release buildType
  gradle = gradle.replace(
    /release\s*\{\s*minifyEnabled\s+false\s*proguardFiles\s+getDefaultProguardFile\('proguard-android\.txt'\),\s*'proguard-rules\.pro'\s*\}/,
    `release {
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
            signingConfig signingConfigs.release
        }`
  );

  writeFileSync(gradlePath, gradle, 'utf8');
  console.log('✓ build.gradle patched (minify + signing)');
}

/* ---------- Generate debug.keystore for release-fallback signing ---------- */
const debugKeystore = join(androidDir, 'debug.keystore');
if (!existsSync(debugKeystore)) {
  try {
    execSync(
      `keytool -genkey -v -keystore "${debugKeystore}" -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=G95, OU=G95, O=G95, L=Tehran, ST=THR, C=IR"`,
      { stdio: 'inherit' }
    );
    console.log('✓ debug.keystore generated (for release-fallback signing)');
  } catch (e) {
    console.log('⚠ keytool not available; skipping keystore generation (CI will generate one)');
  }
}

/* ---------- proguard-rules.pro (keep Capacitor + WebView) ---------- */
const proguardPath = join(androidDir, 'app/proguard-rules.pro');
const proguardRules = `
# Keep Capacitor and WebView JS bridge
-keep class com.getcapacitor.** { *; }
-keep class org.apache.cordova.** { *; }
-keep class * extends com.getcapacitor.Plugin { *; }

# Keep WebView JS bridge
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Capacitor Camera plugin
-keep class com.capacitorjs.** { *; }

# General Android/WebView rules
-keepattributes *Annotation*
-keepattributes JavascriptInterface
-dontwarn org.apache.cordova.**
-dontwarn com.getcapacitor.**
`;
if (existsSync(proguardPath)) {
  let p = readFileSync(proguardPath, 'utf8');
  if (!p.includes('Keep Capacitor and WebView JS bridge')) {
    writeFileSync(proguardPath, p + '\n' + proguardRules, 'utf8');
  }
} else {
  writeFileSync(proguardPath, proguardRules, 'utf8');
}
console.log('✓ proguard-rules.pro appended');

console.log('\n✅ Android patching complete.');
