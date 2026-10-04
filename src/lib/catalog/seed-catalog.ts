import { seedCategories, seedMedia, seedOccasions, seedProducts, seedTestimonials, unsplash } from "@/data/seed";
import type { Catalog, MediaSlot } from "@/lib/types";

const DAY = 86_400_000;

/** Builds an in-memory catalog from seed data (ids = slugs). Used before Supabase is connected. */
export function buildSeedCatalog(now = Date.now()): Catalog {
  const categories = seedCategories.map((c, i) => ({
    id: c.slug,
    parentId: c.parent,
    name: c.name,
    slug: c.slug,
    description: c.description,
    image: unsplash(c.image, 900),
    sort: i,
    isActive: true,
  }));

  const occasions = seedOccasions.map((o, i) => ({
    id: o.slug,
    name: o.name,
    slug: o.slug,
    kind: o.kind,
    blurb: o.blurb,
    image: unsplash(o.image, 700),
    sort: i,
  }));

  const products = seedProducts.map((p) => {
    const created = new Date(now - p.daysAgo * DAY).toISOString();
    const colours = p.colours ?? [{ name: null, hex: null }];
    const sizes = p.sizes ?? [null];
    return {
      id: p.slug,
      slug: p.slug,
      name: p.name,
      categoryId: p.category,
      price: p.price,
      compareAtPrice: p.compareAt ?? null,
      description: p.description,
      fabric: p.fabric,
      fabricStory: p.fabricStory,
      care: p.care,
      stylingTips: p.styling,
      drapingGuide: p.draping ?? null,
      stockStatus: p.stock,
      isFeatured: Boolean(p.featured),
      isPublished: true,
      tags: p.tags,
      occasionIds: p.occasions,
      images: p.images.map((img, i) => ({
        id: `${p.slug}-img-${i}`,
        url: unsplash(img.id, 1400),
        urlMd: unsplash(img.id, 800),
        urlSm: unsplash(img.id, 420),
        alt: img.alt,
        sort: i,
        isCover: i === 0,
      })),
      variants: colours.flatMap((c, ci) =>
        sizes.map((s, si) => ({
          id: `${p.slug}-v-${ci}-${si}`,
          colour: c.name,
          colourHex: c.hex,
          size: s,
          // make one size per dress scarce so the UI shows mixed states
          stockStatus: p.stock === "sold_out" ? ("sold_out" as const) : s === "XXL" ? ("low" as const) : ("in_stock" as const),
        })),
      ),
      createdAt: created,
      updatedAt: created,
    };
  });

  const testimonials = seedTestimonials.map((t, i) => ({
    id: `t-${i}`,
    name: t.name,
    location: t.location,
    quote: t.quote,
    photo: unsplash(t.photo, 500),
    productId: t.product,
    isPublished: true,
    sort: i,
  }));

  const media = seedMedia.map((m, i) => ({
    id: `m-${i}`,
    slot: m.slot as MediaSlot,
    url: unsplash(m.id, m.slot === "hero" || m.slot === "banner" ? 1800 : 900),
    alt: m.alt,
    caption: m.caption,
    link: m.link,
    sort: i,
  }));

  return { generatedAt: new Date(now).toISOString(), categories, occasions, products, testimonials, media };
}
