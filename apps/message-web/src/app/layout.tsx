import './globals.css';
import type { Metadata, Viewport } from 'next';
import { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'G95 MESSAGE',
  description: 'Decentralized, resilient, multilingual messenger',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg', apple: '/icon-192.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0a0f2c' },
    { media: '(prefers-color-scheme: light)', color: '#e0e7ff' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  // html attributes (lang/dir/class) are set client-side by useTheme/useLang
  // to avoid hydration flicker. Default to dark + fa.
  return (
    <html lang="fa" dir="rtl" className="dark">
      <body>{children}</body>
    </html>
  );
}
