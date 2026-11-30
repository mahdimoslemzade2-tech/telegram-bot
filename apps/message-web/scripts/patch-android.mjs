#!/usr/bin/env node
/**
 * patch-android.mjs — minimal Capacitor Android patcher.
 *
 *  - Add required permissions (camera, mic, storage, vibrate, wake_lock, etc.)
 *  - Allow cleartext (http://) LAN traffic for local-server testing
 *  - Enable hardware acceleration
 *  - App name → "G95 MESSAGE"
 *  - Network security config (cleartext)
 *  - Adaptive icon with G95 logo foreground / navy background
 */

import { existsSync, readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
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
      manifest = manifest.replace('</manifest>', `    <uses-permission android:name="${p}"/>\n</manifest>`);
    }
  }

  const addAppAttr = (attr) => {
    const key = attr.split('=')[0];
    if (manifest.includes(key)) return;
    manifest = manifest.replace(/<application(\s)/, `<application ${attr}$1`);
  };
  addAppAttr('android:usesCleartextTraffic="true"');
  addAppAttr('android:hardwareAccelerated="true"');
  addAppAttr('android:networkSecurityConfig="@xml/network_security_config"');

  writeFileSync(manifestPath, manifest, 'utf8');
  console.log('✓ AndroidManifest.xml patched');
}

/* ---------- strings.xml ---------- */
const stringsPath = join(androidDir, 'app/src/main/res/values/strings.xml');
if (existsSync(stringsPath)) {
  let s = readFileSync(stringsPath, 'utf8');
  s = s.replace(/<string name="app_name">[^<]*<\/string>/, '<string name="app_name">G95 MESSAGE</string>');
  s = s.replace(/<string name="title_activity_main">[^<]*<\/string>/, '<string name="title_activity_main">G95 MESSAGE</string>');
  writeFileSync(stringsPath, s, 'utf8');
  console.log('✓ strings.xml patched');
}

/* ---------- network_security_config.xml ---------- */
const xmlDir = join(androidDir, 'app/src/main/res/xml');
mkdirSync(xmlDir, { recursive: true });
writeFileSync(join(xmlDir, 'network_security_config.xml'),
`<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="true">
        <trust-anchors><certificates src="system"/></trust-anchors>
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
const colorsDir = join(androidDir, 'app/src/main/res/values');
mkdirSync(colorsDir, { recursive: true });
const colorsPath = join(colorsDir, 'colors.xml');
let colorsXml = existsSync(colorsPath)
  ? readFileSync(colorsPath, 'utf8')
  : '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n</resources>\n';
if (!colorsXml.includes('ic_launcher_background')) {
  colorsXml = colorsXml.replace('</resources>', '    <color name="ic_launcher_background">#0a0f2c</color>\n</resources>');
  writeFileSync(colorsPath, colorsXml, 'utf8');
}
console.log('✓ adaptive icons written');

console.log('\n✅ Android patching complete.');
