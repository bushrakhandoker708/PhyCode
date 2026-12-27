/** @type {import('next').NextConfig} */
const path = require('path');

const nextConfig = {
  reactStrictMode: true,
  // The tests build into their own folder, so they never touch a running dev server.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Plain safety headers for every page. No content policy yet: the 3D scenes, workers and video embeds would need it tested first.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
  poweredByHeader: false,
  async redirects() {
    // /dsa is the address of the roadmap. Old links keep working.
    return [
      { source: '/dsa/dsaHome', destination: '/dsa', permanent: false },
      // The menu names match these addresses too.
      { source: '/journal', destination: '/review', permanent: false },
      { source: '/missions', destination: '/practice', permanent: false },
      { source: '/laboratory', destination: '/experiment', permanent: false },
      { source: '/discover', destination: '/', permanent: false },
      // The demo page became the start-here section of the home page.
      { source: '/demo', destination: '/#start', permanent: false },
    ];
  },
  transpilePackages: ['react', 'react-dom'],
  webpack: (config, { isServer }) => {
    // Add @ alias support
    config.resolve.alias['@'] = path.resolve(__dirname, 'src');

    // Prevent 'fs' errors in client builds
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
      };
    }

    return config;
  },
};

module.exports = nextConfig;
