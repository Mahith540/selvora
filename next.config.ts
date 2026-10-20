import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : null;

const nextConfig: NextConfig = {
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    deviceSizes: [400, 640, 828, 1080, 1280, 1600],
    imageSizes: [96, 160, 240, 320],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      ...(supabaseHost ? [{ protocol: "https" as const, hostname: supabaseHost }] : []),
    ],
  },
  poweredByHeader: false,
  async redirects() {
    // One canonical address: www and the old workers.dev URL forward to selvora.life
    return [
      ...["www.selvora.life", "selvora.selvora-boutique.workers.dev"].map((host) => ({
        source: "/:path*",
        has: [{ type: "host" as const, value: host }],
        destination: "https://selvora.life/:path*",
        permanent: true,
      })),
      // Lookbook is closed for now — send old links home (temporary, so it can reopen later)
      { source: "/lookbook", destination: "/", permanent: false },
      // Renamed products keep their old links working
      { source: "/product/fancy-0-to-100-double-shade", destination: "/product/royal-blue-double-shade-saree", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;

// Lets `next dev` use Cloudflare bindings locally.
initOpenNextCloudflareForDev();
