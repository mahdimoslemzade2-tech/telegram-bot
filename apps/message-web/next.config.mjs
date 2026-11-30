import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IS_EXPORT = process.env.NEXT_EXPORT === '1';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  ...(IS_EXPORT ? { output: 'export', images: { unoptimized: true }, trailingSlash: true } : {}),
  webpack: (config) => {
    config.resolve.alias['@'] = path.resolve(__dirname, 'src');
    return config;
  },
  // Dev-only proxy so the web app on :3001 can talk to API on :3000 same-origin.
  async rewrites() {
    if (IS_EXPORT) return [];
    return [
      { source: '/api/:path*', destination: 'http://localhost:3000/api/:path*' },
      { source: '/health', destination: 'http://localhost:3000/health' },
    ];
  },
};

export default nextConfig;
