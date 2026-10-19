import type { Catalog, Category, Product, StockStatus } from "@/lib/types";

export const topCategories = (c: Catalog) =>
  c.categories.filter((x) => !x.parentId && x.isActive).sort((a, b) => a.sort - b.sort);

export const childCategories = (c: Catalog, parentId: string) =>
  c.categories.filter((x) => x.parentId === parentId && x.isActive).sort((a, b) => a.sort - b.sort);

export const categoryBySlug = (c: Catalog, slug: string) => c.categories.find((x) => x.slug === slug);

/** Returns [top, sub?] for a product's category. */
export function categoryPath(c: Catalog, categoryId: string): Category[] {
  const cat = c.categories.find((x) => x.id === categoryId);
  if (!cat) return [];
  const parent = cat.parentId ? c.categories.find((x) => x.id === cat.parentId) : undefined;
  return parent ? [parent, cat] : [cat];
}

/** All category ids under (and including) a category. */
export function descendantIds(c: Catalog, id: string): Set<string> {
  const ids = new Set([id]);
  c.categories.forEach((x) => x.parentId === id && ids.add(x.id));
  return ids;
}

export const publicProducts = (c: Catalog) => c.products.filter((p) => p.isPublished);

export const coverImage = (p: Product) => p.images.find((i) => i.isCover) ?? p.images[0];

export const discountPct = (p: Product) =>
  p.compareAtPrice && p.compareAtPrice > p.price ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;

export const isDress = (c: Catalog, p: Product) => categoryPath(c, p.categoryId)[0]?.slug === "dresses";

export const stockLabel: Record<StockStatus, string> = {
  in_stock: "In stock",
  low: "Only a few left",
  sold_out: "Sold out",
};

export function uniqueColours(products: Product[]) {
  const map = new Map<string, string | null>();
  products.forEach((p) => p.variants.forEach((v) => v.colour && !map.has(v.colour) && map.set(v.colour, v.colourHex)));
  return [...map.entries()].map(([name, hex]) => ({ name, hex }));
}

export function uniqueFabrics(products: Product[]) {
  const set = new Set<string>();
  products.forEach((p) => p.fabric && set.add(fabricFamily(p.fabric)));
  return [...set].sort();
}

/** Collapses detailed fabric strings ("Pure mulberry silk, gold zari") into filterable families. */
export function fabricFamily(fabric: string): string {
  const f = fabric.toLowerCase();
  const families = ["tissue", "organza", "tussar", "katan", "velvet", "georgette", "satin", "voile", "mulmul", "crepe", "rayon", "cotton silk", "silk", "cotton", "net"];
  const hit = families.find((x) => f.includes(x));
  if (!hit) return fabric.split(",")[0].trim();
  if (hit === "katan") return "Silk";
  if (hit === "mulmul" || hit === "voile") return "Cotton";
  return hit.replace(/\b\w/g, (m) => m.toUpperCase());
}

export type SortKey = "featured" | "newest" | "price-asc" | "price-desc";

export interface ProductFilters {
  categoryIds?: Set<string> | null;
  occasions?: string[];
  colours?: string[];
  fabrics?: string[];
  sizes?: string[];
  minPrice?: number | null;
  maxPrice?: number | null;
  inStockOnly?: boolean;
  q?: string;
  sort?: SortKey;
}

export function filterProducts(c: Catalog, f: ProductFilters): Product[] {
  const q = f.q?.trim().toLowerCase();
  const occasionIds = f.occasions?.length
    ? new Set(c.occasions.filter((o) => f.occasions!.includes(o.slug)).map((o) => o.id))
    : null;

  const list = publicProducts(c).filter((p) => {
    if (f.categoryIds && !f.categoryIds.has(p.categoryId)) return false;
    if (occasionIds && !p.occasionIds.some((id) => occasionIds.has(id))) return false;
    if (f.colours?.length && !p.variants.some((v) => v.colour && f.colours!.includes(v.colour))) return false;
    if (f.fabrics?.length && !(p.fabric && f.fabrics.includes(fabricFamily(p.fabric)))) return false;
    if (f.sizes?.length && !p.variants.some((v) => v.size && f.sizes!.includes(v.size) && v.stockStatus !== "sold_out")) return false;
    if (f.minPrice != null && p.price < f.minPrice) return false;
    if (f.maxPrice != null && p.price > f.maxPrice) return false;
    if (f.inStockOnly && p.stockStatus === "sold_out") return false;
    if (q && !searchText(c, p).includes(q)) return false;
    return true;
  });

  const sold = (p: Product) => (p.stockStatus === "sold_out" ? 1 : 0);
  switch (f.sort ?? "featured") {
    case "newest":
      return list.sort((a, b) => sold(a) - sold(b) || b.createdAt.localeCompare(a.createdAt));
    case "price-asc":
      return list.sort((a, b) => sold(a) - sold(b) || a.price - b.price);
    case "price-desc":
      return list.sort((a, b) => sold(a) - sold(b) || b.price - a.price);
    default:
      return list.sort((a, b) => sold(a) - sold(b) || Number(b.isFeatured) - Number(a.isFeatured) || b.createdAt.localeCompare(a.createdAt));
  }
}

export function searchText(c: Catalog, p: Product) {
  const cats = categoryPath(c, p.categoryId).map((x) => x.name);
  const occ = c.occasions.filter((o) => p.occasionIds.includes(o.id)).map((o) => o.name);
  return [p.name, p.fabric, p.description, ...p.tags, ...cats, ...occ, ...p.variants.map((v) => v.colour)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function productUrl(p: Pick<Product, "slug">) {
  return `/product/${p.slug}`;
}

const newestCache = new WeakMap<Catalog, Set<string>>();

/** The 8 most recently added products get a "New" badge (deterministic — no clock in render). */
export function newestIds(c: Catalog): Set<string> {
  let ids = newestCache.get(c);
  if (!ids) {
    ids = new Set([...publicProducts(c)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8).map((p) => p.id));
    newestCache.set(c, ids);
  }
  return ids;
}

/** Ids of categories that have at least one published product (counting sub-categories for top-level ones). */
export function stockedCategoryIds(c: Catalog): Set<string> {
  const ids = new Set<string>();
  for (const p of publicProducts(c)) {
    ids.add(p.categoryId);
    const parent = c.categories.find((x) => x.id === p.categoryId)?.parentId;
    if (parent) ids.add(parent);
  }
  return ids;
}

/** Storefront versions: hide categories with nothing to buy (they reappear as soon as a product is published). */
export const shopTopCategories = (c: Catalog) => {
  const stocked = stockedCategoryIds(c);
  return topCategories(c).filter((x) => stocked.has(x.id));
};
export const shopChildCategories = (c: Catalog, parentId: string) => {
  const stocked = stockedCategoryIds(c);
  return childCategories(c, parentId).filter((x) => stocked.has(x.id));
};
