import type { SupabaseClient } from "@supabase/supabase-js";
import type { Catalog, Category, Occasion, Product, SiteMedia, Testimonial } from "@/lib/types";

/* Row shapes as stored in Postgres (snake_case). */
interface CategoryRow { id: string; parent_id: string | null; name: string; slug: string; description: string | null; image: string | null; sort: number; is_active: boolean }
interface OccasionRow { id: string; name: string; slug: string; kind: "occasion" | "mood"; blurb: string | null; image: string | null; sort: number }
interface ImageRow { id: string; storage_path?: string | null; is_ai?: boolean; url: string; url_md: string | null; url_sm: string | null; alt: string | null; sort: number; is_cover: boolean }
interface VariantRow { id: string; colour: string | null; colour_hex: string | null; size: string | null; stock_status: Product["stockStatus"] }
export interface ProductRow {
  id: string; slug: string; name: string; category_id: string; price: number; compare_at_price: number | null;
  description: string | null; fabric: string | null; fabric_story: string | null; care: string | null;
  styling_tips: string | null; draping_guide: string | null; stock_status: Product["stockStatus"];
  is_featured: boolean; is_published: boolean; tags: string[] | null; created_at: string; updated_at: string;
  product_images?: ImageRow[]; product_variants?: VariantRow[]; product_occasions?: { occasion_id: string }[];
}
interface TestimonialRow { id: string; name: string; location: string | null; quote: string; photo: string | null; product_id: string | null; is_published: boolean; is_verified?: boolean; sort: number }
interface MediaRow { id: string; slot: SiteMedia["slot"]; url: string; storage_path?: string | null; alt: string | null; caption: string | null; link: string | null; sort: number }

export const PRODUCT_SELECT = "*, product_images(*), product_variants(*), product_occasions(occasion_id)";

export const mapCategory = (r: CategoryRow): Category => ({
  id: r.id, parentId: r.parent_id, name: r.name, slug: r.slug, description: r.description, image: r.image, sort: r.sort, isActive: r.is_active,
});

export const mapOccasion = (r: OccasionRow): Occasion => ({
  id: r.id, name: r.name, slug: r.slug, kind: r.kind, blurb: r.blurb, image: r.image, sort: r.sort,
});

export function mapProduct(r: ProductRow): Product {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    categoryId: r.category_id,
    price: r.price,
    compareAtPrice: r.compare_at_price,
    description: r.description ?? "",
    fabric: r.fabric,
    fabricStory: r.fabric_story,
    care: r.care,
    stylingTips: r.styling_tips,
    drapingGuide: r.draping_guide,
    stockStatus: r.stock_status,
    isFeatured: r.is_featured,
    isPublished: r.is_published,
    tags: r.tags ?? [],
    occasionIds: (r.product_occasions ?? []).map((o) => o.occasion_id),
    images: (r.product_images ?? [])
      .map((i) => ({ id: i.id, url: i.url, urlMd: i.url_md, urlSm: i.url_sm, alt: i.alt ?? r.name, sort: i.sort, isCover: i.is_cover, storagePath: i.storage_path ?? null, isAi: Boolean(i.is_ai) }))
      .sort((a, b) => Number(b.isCover) - Number(a.isCover) || a.sort - b.sort),
    variants: (r.product_variants ?? []).map((v) => ({
      id: v.id, colour: v.colour, colourHex: v.colour_hex, size: v.size, stockStatus: v.stock_status,
    })),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

const mapTestimonial = (r: TestimonialRow): Testimonial => ({
  id: r.id, name: r.name, location: r.location, quote: r.quote, photo: r.photo, productId: r.product_id, isPublished: r.is_published, isVerified: Boolean(r.is_verified), sort: r.sort,
});

const mapMedia = (r: MediaRow): SiteMedia => ({
  id: r.id, slot: r.slot, url: r.url, alt: r.alt ?? "", caption: r.caption, link: r.link, sort: r.sort, storagePath: r.storage_path ?? null,
});

/**
 * Loads the whole public catalog in 5 parallel queries.
 * A boutique catalog is small (hundreds of products), so loading it once and
 * filtering in the browser gives instant filters and trivially-live updates.
 * RLS guarantees anon users only ever receive published rows.
 */
export async function fetchCatalog(sb: SupabaseClient): Promise<Catalog> {
  const [cats, occ, prods, tests, media] = await Promise.all([
    sb.from("categories").select("*").order("sort"),
    sb.from("occasions").select("*").order("sort"),
    sb.from("products").select(PRODUCT_SELECT).order("created_at", { ascending: false }),
    sb.from("testimonials").select("*").order("sort"),
    sb.from("site_media").select("*").order("sort"),
  ]);
  const err = cats.error ?? occ.error ?? prods.error ?? tests.error ?? media.error;
  if (err) throw new Error(`Catalog fetch failed: ${err.message}`);

  return {
    generatedAt: new Date().toISOString(),
    categories: (cats.data as CategoryRow[]).map(mapCategory),
    occasions: (occ.data as OccasionRow[]).map(mapOccasion),
    products: (prods.data as ProductRow[]).map(mapProduct),
    testimonials: (tests.data as TestimonialRow[]).map(mapTestimonial),
    media: (media.data as MediaRow[]).map(mapMedia),
  };
}
