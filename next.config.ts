import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    serverActions: {
      bodySizeLimit: '20mb',
    },
  },
  async rewrites() {
    return [
      {
        source: '/collab-ws', // Frontend connection path
        destination: 'http://127.0.0.1:1234', // Forward to backend WebSocket
      },
      {
        source: '/collab-ws/:path*',
        destination: 'http://127.0.0.1:1234/:path*',
      },
    ];
  },
};

export default nextConfig;
