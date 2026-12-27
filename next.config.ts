import type { NextConfig } from "next";

const daily = [{ key: "Cache-Control", value: "public, max-age=86400" }];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  headers() {
    return [
      "/manifest.webmanifest",
      "/apple-icon",
      "/games/mochitsuki/art/:layer",
      "/games/cheese/art/:layer",
      "/games/kingyo/art/:layer",
      "/games/kakigori/art/:layer",
      "/games/kadouchi/art/:layer",
      "/games/shakutori/art/:layer",
    ].map((source) => ({ headers: daily, source }));
  },
  rewrites() {
    return [
      { source: "/", destination: "/en" },
      { source: "/down-south", destination: "/en/down-south" },
    ];
  },
  images: {
    qualities: [75, 85],
    remotePatterns: [{ hostname: "avatars.githubusercontent.com" }],
  },
  reactCompiler: true,
};

export default nextConfig;
