import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async redirects() {
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    if (site !== "https://id.kurage.space") return [];
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "kurage-id-puresaber\\.vercel\\.app" }],
        destination: site + "/:path*",
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
};
export default config;
