/** @type {import('next').NextConfig} */
const path = require('path');

const nextConfig = {
  reactStrictMode: true,
  // The tests build into their own folder, so they never touch a running dev server.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  async redirects() {
    // /dsa is the address of the roadmap. Old links keep working.
    return [
      { source: '/dsa/dsaHome', destination: '/dsa', permanent: false },
      // The menu names match these addresses too.
      { source: '/journal', destination: '/review', permanent: false },
      { source: '/missions', destination: '/practice', permanent: false },
      { source: '/laboratory', destination: '/experiment', permanent: false },
      { source: '/discover', destination: '/', permanent: false },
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
