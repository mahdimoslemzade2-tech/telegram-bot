import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.g95.message',
  appName: 'G95 MESSAGE',
  webDir: 'out',
  backgroundColor: '#0a0f2c',
  android: {
    allowMixedContent: true, // allow http:// in debug for easy local testing
    captureInput: true,
    webContentsDebuggingEnabled: false, // flip true for debugging only
  },
  server: {
    androidScheme: 'https',
    cleartext: true, // allow http:// (dev server on local network)
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#0a0f2c',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0a0f2c',
      overlaysWebView: false,
    },
  },
};

export default config;
