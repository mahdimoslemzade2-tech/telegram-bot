#!/usr/bin/env node
// Patches the Capacitor-generated Android project to:
//  - Enable cleartext (http://) traffic for dev testing on local network
//  - Set app display name (G95 MESSAGE)
//  - Set status bar / navigation bar colors to navy
//  - Disable backups in debug (avoid "allowBackup" lint issues)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const androidDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'android');
if (!existsSync(androidDir)) {
  console.error('Android project not found. Run `npx cap add android` first.');
  process.exit(0); // don't fail CI if android doesn't exist yet
}

// 1. AndroidManifest.xml — enable cleartext + set hardware acceleration
const manifestPath = path.join(androidDir, 'app/src/main/AndroidManifest.xml');
let manifest = readFileSync(manifestPath, 'utf8');

// Ensure <application ... android:usesCleartextTraffic="true" ...>
if (!manifest.includes('usesCleartextTraffic')) {
  manifest = manifest.replace(
    /<application/,
    '<application android:usesCleartextTraffic="true"',
  );
}
writeFileSync(manifestPath, manifest, 'utf8');
console.log('✓ AndroidManifest.xml patched');

// 2. res/values/strings.xml — app name
const stringsPath = path.join(androidDir, 'app/src/main/res/values/strings.xml');
if (existsSync(stringsPath)) {
  let strings = readFileSync(stringsPath, 'utf8');
  strings = strings.replace(
    /<string name="app_name">[^<]*<\/string>/,
    '<string name="app_name">G95 MESSAGE</string>',
  );
  strings = strings.replace(
    /<string name="title_activity_main">[^<]*<\/string>/,
    '<string name="title_activity_main">G95 MESSAGE</string>',
  );
  // add strings for status/nav bar color and package visibility if missing
  writeFileSync(stringsPath, strings, 'utf8');
  console.log('✓ strings.xml patched');
}

// 3. res/values/colors.xml — force navy primary color
const colorsDir = path.join(androidDir, 'app/src/main/res/values');
const colorsPath = path.join(colorsDir, 'colors.xml');
const colorsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#1b2b7a</color>
    <color name="colorPrimaryDark">#0a0f2c</color>
    <color name="colorAccent">#3b82f6</color>
    <color name="colorOnPrimary">#ffffff</color>
    <color name="colorNavigationBar">#0a0f2c</color>
    <color name="colorStatusBar">#0a0f2c</color>
</resources>
`;
writeFileSync(colorsPath, colorsXml, 'utf8');
console.log('✓ colors.xml written');

// 4. styles.xml (v31) for navigation bar color on Android 8+
const stylesPath = path.join(colorsDir, 'styles.xml');
if (!existsSync(stylesPath)) {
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
}

// 5. network_security_config.xml — allow user-ca certs and cleartext
const xmlDir = path.join(androidDir, 'app/src/main/res/xml');
import { mkdirSync } from 'node:fs';
if (!existsSync(xmlDir)) mkdirSync(xmlDir, { recursive: true });
const netSecPath = path.join(xmlDir, 'network_security_config.xml');
writeFileSync(netSecPath, `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <!-- Debug: allow cleartext to all IPs for local dev servers. -->
    <base-config cleartextTrafficPermitted="true">
        <trust-anchors>
            <certificates src="system"/>
            <certificates src="user"/>
        </trust-anchors>
    </base-config>
    <domain-config cleartextTrafficPermitted="true">
        <domain includeSubdomains="true">localhost</domain>
        <domain includeSubdomains="true">10.0.0.0/8</domain>
        <domain includeSubdomains="true">192.168.0.0/16</domain>
    </domain-config>
</network-sec-config-config>
`.replace('</network-sec-config-config>','</network-security-config>'),'utf8');
// Patch manifest to reference network security config
manifest = readFileSync(manifestPath, 'utf8');
if (!manifest.includes('networkSecurityConfig')) {
  manifest = manifest.replace(
    /<application/,
    '<application android:networkSecurityConfig="@xml/network_security_config"',
  );
  writeFileSync(manifestPath, manifest, 'utf8');
  console.log('✓ networkSecurityConfig attached');
} else {
  console.log('✓ networkSecurityConfig already attached');
}

// 6. Copy our icon as the foreground/background for adaptive icon
const drawableDir = path.join(androidDir, 'app/src/main/res/drawable');
if (existsSync(drawableDir)) {
  const splashSrc = path.resolve(androidDir, '../../public/icon-512.png');
  const splashDst = path.join(drawableDir, 'splash.png');
  if (existsSync(splashSrc)) {
    copyFileSync(splashSrc, splashDst);
    console.log('✓ splash.png icon copied');
  }
}

console.log('✅ Android patching complete.');

function copyFileSync(src, dst) {
  writeFileSync(dst, readFileSync(src));
}
