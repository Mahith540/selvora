/**
 * Loads the demo catalog (src/data/seed.ts) into Supabase.
 *
 *   npm run seed:catalog            # insert/update by slug (safe to re-run)
 *   npm run seed:catalog -- --reset # wipe catalog tables first
 *
 * Uses the service-role key from .env.local. Images stay as Unsplash URLs
 * until you replace them from /admin.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { seedCategories, seedMedia, seedOccasions, seedProducts, seedTestimonials, unsplash } from "../src/data/seed";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("✖ Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false } });
const reset = process.argv.includes("--reset");
const DAY = 86_400_000;

function check<T>(res: { data: T; error: { message: string } | null }, what: string): NonNullable<T> {
  if (res.error) {
    console.error(`✖ ${what}: ${res.error.message}`);
    process.exit(1);
  }
  return res.data as NonNullable<T>;
}

async function main() {
  if (reset) {
    console.log("… wiping catalog tables");
    const none = "00000000-0000-0000-0000-000000000000";
    for (const t of ["product_occasions", "product_variants", "product_images", "testimonials", "products", "site_media", "occasions"]) {
      check(await sb.from(t).delete().neq(t === "product_occasions" ? "product_id" : "id", none), `wipe ${t}`);
    }
    check(await sb.from("categories").delete().not("parent_id", "is", null), "wipe sub-categories");
    check(await sb.from("categories").delete().neq("id", none), "wipe categories");
  }

  // Categories (parents first)
  const catIds = new Map<string, string>();
  for (const pass of [false, true]) {
    for (const [i, c] of seedCategories.entries()) {
      if (Boolean(c.parent) !== pass) continue;
      const row = check(
        await sb
          .from("categories")
          .upsert(
            { slug: c.slug, name: c.name, description: c.description, image: unsplash(c.image, 900), sort: i, parent_id: c.parent ? catIds.get(c.parent) : null },
            { onConflict: "slug" },
          )
          .select("id")
          .single(),
        `category ${c.slug}`,
      );
      catIds.set(c.slug, row.id);
    }
  }
  console.log(`✓ ${catIds.size} categories`);

  const occIds = new Map<string, string>();
  for (const [i, o] of seedOccasions.entries()) {
    const row = check(
      await sb.from("occasions").upsert({ slug: o.slug, name: o.name, kind: o.kind, blurb: o.blurb, image: unsplash(o.image, 700), sort: i }, { onConflict: "slug" }).select("id").single(),
      `occasion ${o.slug}`,
    );
    occIds.set(o.slug, row.id);
  }
  console.log(`✓ ${occIds.size} occasions`);

  const prodIds = new Map<string, string>();
  for (const p of seedProducts) {
    const created = new Date(Date.now() - p.daysAgo * DAY).toISOString();
    const row = check(
      await sb
        .from("products")
        .upsert(
          {
            slug: p.slug,
            name: p.name,
            category_id: catIds.get(p.category),
            price: p.price,
            compare_at_price: p.compareAt ?? null,
            description: p.description,
            fabric: p.fabric,
            fabric_story: p.fabricStory,
            care: p.care,
            styling_tips: p.styling,
            draping_guide: p.draping ?? null,
            stock_status: p.stock,
            is_featured: Boolean(p.featured),
            is_published: true,
            tags: p.tags,
            created_at: created,
          },
          { onConflict: "slug" },
        )
        .select("id")
        .single(),
      `product ${p.slug}`,
    );
    prodIds.set(p.slug, row.id);

    // Replace children
    check(await sb.from("product_images").delete().eq("product_id", row.id), "clear images");
    check(await sb.from("product_variants").delete().eq("product_id", row.id), "clear variants");
    check(await sb.from("product_occasions").delete().eq("product_id", row.id), "clear occasions");

    check(
      await sb.from("product_images").insert(
        p.images.map((img, i) => ({
          product_id: row.id,
          url: unsplash(img.id, 1400),
          url_md: unsplash(img.id, 800),
          url_sm: unsplash(img.id, 420),
          alt: img.alt,
          sort: i,
          is_cover: i === 0,
        })),
      ),
      "images",
    );

    const colours = p.colours ?? [{ name: null, hex: null }];
    const sizes = p.sizes ?? [null];
    check(
      await sb.from("product_variants").insert(
        colours.flatMap((c) =>
          sizes.map((s) => ({
            product_id: row.id,
            colour: c.name,
            colour_hex: c.hex,
            size: s,
            stock_status: p.stock === "sold_out" ? "sold_out" : s === "XXL" ? "low" : "in_stock",
          })),
        ),
      ),
      "variants",
    );

    check(
      await sb.from("product_occasions").insert(p.occasions.map((o) => ({ product_id: row.id, occasion_id: occIds.get(o) }))),
      "product occasions",
    );
  }
  console.log(`✓ ${prodIds.size} products (with images, variants, occasions)`);

  const { count: tCount } = await sb.from("testimonials").select("*", { count: "exact", head: true });
  if (!tCount) {
    check(
      await sb.from("testimonials").insert(
        seedTestimonials.map((t, i) => ({
          name: t.name,
          location: t.location,
          quote: t.quote,
          photo: unsplash(t.photo, 500),
          product_id: t.product ? prodIds.get(t.product) ?? null : null,
          sort: i,
        })),
      ),
      "testimonials",
    );
    console.log(`✓ ${seedTestimonials.length} testimonials`);
  }

  const { count: mCount } = await sb.from("site_media").select("*", { count: "exact", head: true });
  if (!mCount) {
    check(
      await sb.from("site_media").insert(
        seedMedia.map((m, i) => ({
          slot: m.slot,
          url: unsplash(m.id, m.slot === "hero" || m.slot === "banner" ? 1800 : 900),
          alt: m.alt,
          caption: m.caption,
          link: m.link,
          sort: i,
        })),
      ),
      "site media",
    );
    console.log(`✓ ${seedMedia.length} homepage/lookbook images`);
  }

  console.log("\nDone. Open the site — it now reads from Supabase.\n");
}

main();
