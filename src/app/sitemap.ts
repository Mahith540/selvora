import type { MetadataRoute } from "next";
import { categoryPath } from "@/lib/catalog/selectors";
import { getCatalog } from "@/lib/catalog/server";
import { absoluteUrl } from "@/lib/whatsapp";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getCatalog();
  const now = new Date();
  const statics = ["/", "/shop", "/about", "/shipping-returns", "/privacy"].map((p) => ({
    url: absoluteUrl(p),
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: p === "/" ? 1 : 0.8,
  }));
  const categories = catalog.categories
    .filter((c) => c.isActive)
    .map((c) => ({
      url: absoluteUrl(`/shop/${categoryPath(catalog, c.id).map((x) => x.slug).join("/")}`),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));
  const products = catalog.products
    .filter((p) => p.isPublished)
    .map((p) => ({
      url: absoluteUrl(`/product/${p.slug}`),
      lastModified: new Date(p.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.6,
      images: p.images.slice(0, 3).map((i) => i.url),
    }));
  return [...statics, ...categories, ...products];
}
