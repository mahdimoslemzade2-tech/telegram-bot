#!/usr/bin/env node
// Minimal patcher — mirrors v1 that built successfully, with extra permissions.
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const androidDir = path.resolve(__dirname, '..', 'android');
if (!existsSync(androidDir)) {
  console.error('android/ not found; run npx cap add android first');
  process.exit(0);
}

// 1. AndroidManifest — cleartext + extra permissions
const manifestPath = path.join(androidDir, 'app/src/main/AndroidManifest.xml');
let manifest = readFileSync(manifestPath, 'utf8');
if (!manifest.includes('usesCleartextTraffic')) {
  manifest = manifest.replace(/<application/, '<application android:usesCleartextTraffic="true"');
}
const perms = [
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
    manifest = manifest.replace('</manifest>', `    <uses-permission android:name="${p}"/>\n</manifest>`);
  }
}
writeFileSync(manifestPath, manifest, 'utf8');
console.log('✓ AndroidManifest.xml patched');

// 2. strings.xml — app name
const stringsPath = path.join(androidDir, 'app/src/main/res/values/strings.xml');
if (existsSync(stringsPath)) {
  let s = readFileSync(stringsPath, 'utf8');
  s = s.replace(/<string name="app_name">[^<]*<\/string>/, '<string name="app_name">G95 MESSAGE</string>');
  s = s.replace(/<string name="title_activity_main">[^<]*<\/string>/, '<string name="title_activity_main">G95 MESSAGE</string>');
  writeFileSync(stringsPath, s, 'utf8');
  console.log('✓ strings.xml patched');
}

// 3. colors.xml (add navy colorPrimary so status bar looks G95)
const colorsDir = path.join(androidDir, 'app/src/main/res/values');
mkdirSync(colorsDir, { recursive: true });
const colorsPath = path.join(colorsDir, 'colors.xml');
if (!existsSync(colorsPath)) {
  writeFileSync(colorsPath,
`<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#1b2b7a</color>
    <color name="colorPrimaryDark">#0a0f2c</color>
    <color name="colorAccent">#3b82f6</color>
</resources>
`, 'utf8');
  console.log('✓ colors.xml written');
}

// Override adaptive-icon background color to G95 navy. Capacitor creates
// values/ic_launcher_background.xml defaulting to white; replace it.
const icBgPath = path.join(colorsDir, 'ic_launcher_background.xml');
if (existsSync(icBgPath)) {
  writeFileSync(icBgPath,
`<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0a0f2c</color>
</resources>
`, 'utf8');
  console.log('✓ ic_launcher_background color overridden to navy');
}

// 4. Adaptive icon (G95 logo foreground + navy background)
const drawableDir = path.join(androidDir, 'app/src/main/res/drawable');
mkdirSync(drawableDir, { recursive: true });
const publicIcon = path.resolve(androidDir, '../public/icon-512.png');
if (existsSync(publicIcon)) {
  copyFileSync(publicIcon, path.join(drawableDir, 'ic_launcher_foreground.png'));
}
const mipmapAny = path.join(androidDir, 'app/src/main/res/mipmap-anydpi-v26');
mkdirSync(mipmapAny, { recursive: true });
const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@drawable/ic_launcher_foreground"/>
</adaptive-icon>
`;
writeFileSync(path.join(mipmapAny, 'ic_launcher.xml'), adaptiveXml, 'utf8');
writeFileSync(path.join(mipmapAny, 'ic_launcher_round.xml'), adaptiveXml, 'utf8');
console.log('✓ adaptive icons written');

console.log('\n✅ Android patching complete.');
