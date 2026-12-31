import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "25mb",
    },
  },
  async headers() {
    const noindexHeader = [{ key: "X-Robots-Tag", value: "noindex, noarchive" }];
    return [
      { source: "/favicon.ico", headers: noindexHeader },
      { source: "/opengraph-image", headers: noindexHeader },
      { source: "/:path*/opengraph-image", headers: noindexHeader },
      { source: "/twitter-image", headers: noindexHeader },
      { source: "/:path*/twitter-image", headers: noindexHeader },
      { source: "/logo/:path*", headers: noindexHeader },
      { source: "/brand/:path*", headers: noindexHeader },
      { source: "/branding/:path*", headers: noindexHeader },
      { source: "/wasm/:path*", headers: noindexHeader },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
