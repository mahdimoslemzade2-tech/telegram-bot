#!/usr/bin/env node
/**
 * patch-android.mjs
 *
 * Minimal, surgical patcher for the Capacitor-generated Android project.
 * Goal: produce a signed installable APK without breaking Capacitor's own
 * resources/styles.
 *
 *  - Add required permissions (camera, mic, storage, vibrate, wake_lock, etc.)
 *  - Allow cleartext (http://) LAN traffic
 *  - Enable hardware acceleration
 *  - App name → "G95 MESSAGE"
 *  - Write network_security_config.xml (allow cleartext) and reference it
 *  - Copy G95 icon as adaptive-icon foreground
 *  - Insert signingConfigs.release (env keystore or auto-generated debug.keystore)
 *  - Attach signingConfigs.release to the release buildType
 *  - Auto-generate debug.keystore if keytool is available
 */

import { existsSync, readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const androidDir = resolve(__dirname, '..', 'android');
if (!existsSync(androidDir)) {
  console.error('android/ platform not found. Run `npx cap add android` first.');
  process.exit(1);
}

/* ---------- AndroidManifest.xml ---------- */
const manifestPath = join(androidDir, 'app/src/main/AndroidManifest.xml');
if (existsSync(manifestPath)) {
  let manifest = readFileSync(manifestPath, 'utf8');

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

  // Add attributes to the <application> tag. We append one at a time; each
  // regex matches the (possibly already-modified) opening tag.
  const addAppAttr = (attr) => {
    if (manifest.includes(attr.split('=')[0])) return; // already present
    manifest = manifest.replace(/<application(\s)/, `<application ${attr}$1`);
  };
  addAppAttr('android:usesCleartextTraffic="true"');
  addAppAttr('android:hardwareAccelerated="true"');
  addAppAttr('android:networkSecurityConfig="@xml/network_security_config"');

  writeFileSync(manifestPath, manifest, 'utf8');
  console.log('✓ AndroidManifest.xml patched');
}

/* ---------- strings.xml: app name ---------- */
const stringsPath = join(androidDir, 'app/src/main/res/values/strings.xml');
if (existsSync(stringsPath)) {
  let s = readFileSync(stringsPath, 'utf8');
  s = s.replace(/<string name="app_name">[^<]*<\/string>/, '<string name="app_name">G95 MESSAGE</string>');
  s = s.replace(/<string name="title_activity_main">[^<]*<\/string>/, '<string name="title_activity_main">G95 MESSAGE</string>');
  writeFileSync(stringsPath, s, 'utf8');
  console.log('✓ strings.xml patched');
}

/* ---------- network_security_config.xml: allow cleartext ---------- */
const xmlDir = join(androidDir, 'app/src/main/res/xml');
mkdirSync(xmlDir, { recursive: true });
writeFileSync(join(xmlDir, 'network_security_config.xml'),
`<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="true">
        <trust-anchors>
            <certificates src="system"/>
        </trust-anchors>
    </base-config>
</network-security-config>
`, 'utf8');
console.log('✓ network_security_config.xml written');

/* ---------- Adaptive icons ---------- */
const drawableDir = join(androidDir, 'app/src/main/res/drawable');
mkdirSync(drawableDir, { recursive: true });
const publicIcon = resolve(androidDir, '../public/icon-512.png');
if (existsSync(publicIcon)) {
  copyFileSync(publicIcon, join(drawableDir, 'ic_launcher_foreground.png'));
  copyFileSync(publicIcon, join(drawableDir, 'splash.png'));
}
// Adaptive icon XML references @drawable/ic_launcher_foreground.png and @color/ic_launcher_background
const mipmapAny = join(androidDir, 'app/src/main/res/mipmap-anydpi-v26');
mkdirSync(mipmapAny, { recursive: true });
const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@drawable/ic_launcher_foreground"/>
</adaptive-icon>
`;
writeFileSync(join(mipmapAny, 'ic_launcher.xml'), adaptive, 'utf8');
writeFileSync(join(mipmapAny, 'ic_launcher_round.xml'), adaptive, 'utf8');
// Define ic_launcher_background color if not present in colors.xml
const colorsDir = join(androidDir, 'app/src/main/res/values');
mkdirSync(colorsDir, { recursive: true });
const colorsPath = join(colorsDir, 'colors.xml');
let colorsXml = existsSync(colorsPath) ? readFileSync(colorsPath, 'utf8') : '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n</resources>\n';
if (!colorsXml.includes('ic_launcher_background')) {
  colorsXml = colorsXml.replace('</resources>', '    <color name="ic_launcher_background">#0a0f2c</color>\n</resources>');
  writeFileSync(colorsPath, colorsXml, 'utf8');
}
console.log('✓ adaptive icons written');

/* ---------- build.gradle: signingConfigs + release signing ---------- */
const gradlePath = join(androidDir, 'app/build.gradle');
if (existsSync(gradlePath)) {
  let gradle = readFileSync(gradlePath, 'utf8');

  // 1) Insert signingConfigs block before buildTypes (if not present).
  //    Use a project-file relative path ("debug.keystore") so it resolves
  //    to <projectDir>/debug.keystore regardless of where the build runs.
  if (!gradle.includes('signingConfigs {')) {
    const block = `
    signingConfigs {
        release {
            def ksFile = rootProject.file(System.getenv("G95_KEYSTORE") ?: "debug.keystore")
            if (ksFile.exists()) {
                storeFile ksFile
                storePassword System.getenv("G95_KEYSTORE_PASSWORD") ?: "android"
                keyAlias System.getenv("G95_KEY_ALIAS") ?: "androiddebugkey"
                keyPassword System.getenv("G95_KEY_PASSWORD") ?: "android"
            }
        }
    }
`;
    gradle = gradle.replace(/(\s*)buildTypes\s*\{/, block + '\n$1buildTypes {');
  }

  // 2) Attach signingConfig signingConfigs.release to the release buildType.
  //    Match from "buildTypes {" through the first "release {" (no nested brace
  //    in Capacitor's default so [^{]* works) and inject signingConfig right
  //    after release {.
  if (!gradle.includes('signingConfig signingConfigs.release')) {
    gradle = gradle.replace(
      /(buildTypes\s*\{[^{}]*release\s*\{)/,
      '$1\n            signingConfig signingConfigs.release'
    );
  }

  writeFileSync(gradlePath, gradle, 'utf8');
  console.log('✓ build.gradle patched (signing)');
}

/* ---------- Generate debug.keystore if missing (placed in android/ root = rootProject) ---------- */
const debugKeystore = join(androidDir, 'debug.keystore');
if (!existsSync(debugKeystore)) {
  try {
    execSync(
      `keytool -genkey -v -keystore "${debugKeystore}" -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=G95, OU=G95, O=G95, L=Tehran, ST=THR, C=IR"`,
      { stdio: 'inherit' }
    );
    console.log('✓ debug.keystore generated');
  } catch {
    console.log('⚠ keytool not available; CI will generate keystore separately');
  }
}

console.log('\n✅ Android patching complete.');
