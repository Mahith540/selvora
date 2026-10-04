import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/whatsapp";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/bag", "/wishlist"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
