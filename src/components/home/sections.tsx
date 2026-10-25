"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Quote } from "lucide-react";
import { SectionHeading, Selvedge } from "@/components/brand/brand";
import { useCatalog } from "@/components/store/catalog-provider";
import { ProductCard } from "@/components/store/product-card";
import { Rail } from "@/components/store/rail";
import { WhatsAppButton } from "@/components/store/whatsapp";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/config/site";
import { publicProducts, shopChildCategories as childCategories, shopTopCategories as topCategories } from "@/lib/catalog/selectors";
import type { SiteMedia } from "@/lib/types";
import { generalMessage } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

const bySlot = (media: SiteMedia[], slot: SiteMedia["slot"]) => media.filter((m) => m.slot === slot).sort((a, b) => a.sort - b.sort);

/* ---------------------------------------------------------------- Hero */
export function Hero() {
  const catalog = useCatalog();
  const { media } = catalog;
  const hasDresses = topCategories(catalog).some((c) => c.slug === "dresses");
  const [main, second, third] = bySlot(media, "hero");

  return (
    <section aria-labelledby="hero-title" className="container-page pt-4 md:pt-10">
      <div className="grid items-center gap-6 md:grid-cols-[1fr_1.15fr] md:gap-12">
        <div className="order-2 md:order-1">
          <p className="mb-4 flex items-center gap-2 text-[0.82rem] font-medium uppercase tracking-[0.2em] text-madder">
            <span aria-hidden className="inline-block size-1.5 rotate-45 bg-zari" />
            Hyderabad · Pieces worth searching for
          </p>
          <h1 id="hero-title" className="text-[2.6rem] leading-[1.04] text-balance sm:text-[3.4rem] lg:text-[4.4rem]" style={{ fontVariationSettings: '"SOFT" 100, "opsz" 144' }}>
            Woven stories, <em className="text-madder">worn by you.</em>
          </h1>
          <p className="mt-5 max-w-md text-lg text-muted-foreground text-pretty">
            Ikkat, Banarasi, Jamdani, Kashmiri and pure silk sarees{hasDresses ? " — plus easy dresses under ₹2,000" : ""}. See something you love? Just message us.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="/shop/sarees" className={cn(buttonVariants({ size: "xl" }), "font-semibold")}>
              Shop sarees <ArrowRight aria-hidden />
            </Link>
            <Link href={hasDresses ? "/shop/dresses" : "/about"} className={cn(buttonVariants({ size: "xl", variant: "outline" }), "font-semibold")}>
              {hasDresses ? "Shop dresses" : "Our story"}
            </Link>
          </div>
          <p className="mt-5 text-[0.95rem] text-muted-foreground">
            Real daylight photos & fit help on{" "}
            <WhatsAppButton variant="link" size="default" source="float" message={generalMessage()} className="h-auto p-0 text-[0.95rem] text-whatsapp [&_svg]:size-4">
              WhatsApp
            </WhatsAppButton>
          </p>
        </div>

        <div className="order-1 grid grid-cols-[1.6fr_1fr] gap-2.5 md:order-2 md:gap-4">
          {main && (
            <HeroTile media={main} className="row-span-2 aspect-[3/4.2]" priority sizes="(min-width: 768px) 34vw, 62vw" />
          )}
          {second && <HeroTile media={second} className="aspect-[3/4]" sizes="(min-width: 768px) 20vw, 36vw" />}
          {third && <HeroTile media={third} className="aspect-[3/4]" sizes="(min-width: 768px) 20vw, 36vw" />}
        </div>
      </div>
    </section>
  );
}

function HeroTile({ media, className, priority, sizes }: { media: SiteMedia; className?: string; priority?: boolean; sizes: string }) {
  const inner = (
    <>
      <Image src={media.url} alt={media.alt} fill priority={priority} sizes={sizes} className="object-cover transition duration-700 motion-safe:group-hover:scale-[1.03]" />
      {media.caption && (
        <span className="absolute bottom-2 left-2 rounded-full bg-card/92 px-3 py-1 text-[0.8rem] font-medium text-ink backdrop-blur md:bottom-3 md:left-3 md:text-sm">
          {media.caption}
        </span>
      )}
    </>
  );
  const cls = cn("group relative block overflow-hidden rounded-xl bg-sand", className);
  return media.link ? (
    <Link href={media.link} className={cls}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/* ---------------------------------------------------- Shop by occasion */
export function ShopByOccasion() {
  const { occasions } = useCatalog();
  const occ = occasions.filter((o) => o.kind === "occasion");
  const moods = occasions.filter((o) => o.kind === "mood");

  return (
    <section aria-labelledby="occasion-title" className="container-page mt-20 md:mt-28">
      <SectionHeading id="occasion-title" eyebrow="Shop by occasion" title="What are you dressing for?" intro="Start with the moment, not the menu. We'll show you what works." />
      <Rail label="Occasions" itemClassName="w-[44%] sm:w-[30%] lg:w-[calc(20%-0.8rem)]">
        {occ.map((o, i) => (
          <Link key={o.id} href={`/shop?occasion=${o.slug}`} className="group block">
            <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-sand">
              {o.image && <Image src={o.image} alt="" fill sizes="(min-width: 1024px) 20vw, 45vw" className="object-cover transition duration-700 motion-safe:group-hover:scale-105" priority={i < 2} />}
              <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" aria-hidden />
              <div className="absolute inset-x-0 bottom-0 p-3 text-ivory md:p-4">
                <span className="block font-display text-[1.4rem] leading-tight md:text-2xl">{o.name}</span>
                <span className="mt-0.5 block text-[0.85rem] text-ivory/85">{o.blurb}</span>
              </div>
            </div>
          </Link>
        ))}
      </Rail>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[0.95rem] text-muted-foreground">Or by mood:</span>
        {moods.map((m) => (
          <Link key={m.id} href={`/shop?occasion=${m.slug}`} className="inline-flex h-11 items-center rounded-full border bg-card px-4 text-[0.95rem] transition hover:border-madder hover:text-madder">
            {m.name}
          </Link>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------- Category tiles */
export function CategoryTiles() {
  const catalog = useCatalog();
  const tops = topCategories(catalog);
  return (
    <section aria-labelledby="cat-title" className="container-page mt-20 md:mt-28">
      <SectionHeading
        id="cat-title"
        eyebrow="The collections"
        title={tops.length === 1 ? "The collection" : tops.length === 2 ? "Two wardrobes, one boutique" : "Everything for the look, in one boutique"}
      />
      <div className={cn("grid gap-4 md:gap-6", tops.length === 2 && "md:grid-cols-2", tops.length >= 3 && "md:grid-cols-2 lg:grid-cols-3")}>
        {tops.map((top) => (
          <div key={top.id} className="overflow-hidden rounded-2xl border bg-card">
            <Link href={`/shop/${top.slug}`} className="group relative block aspect-[16/11] overflow-hidden bg-sand md:aspect-[4/3]">
              {top.image && <Image src={top.image} alt="" fill sizes="(min-width: 768px) 48vw, 100vw" className="object-cover transition duration-700 motion-safe:group-hover:scale-[1.03]" />}
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" aria-hidden />
              <div className="absolute bottom-0 left-0 p-5 text-ivory md:p-7">
                <h3 className="text-[2.2rem] md:text-5xl">{top.name}</h3>
                <p className="mt-1 max-w-sm text-ivory/85">{top.description}</p>
              </div>
            </Link>
            <Selvedge />
            <ul className="flex flex-wrap gap-2 p-4 md:p-5">
              {childCategories(catalog, top.id).map((c) => (
                <li key={c.id}>
                  <Link href={`/shop/${top.slug}/${c.slug}`} className="inline-flex h-11 items-center rounded-full bg-muted px-4 text-[0.95rem] hover:bg-accent hover:text-accent-foreground">
                    {c.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={`/shop/${top.slug}`} className="inline-flex h-11 items-center gap-1 px-3 text-[0.95rem] font-medium text-madder hover:underline">
                  All {top.name.toLowerCase()} <ArrowRight className="size-4" aria-hidden />
                </Link>
              </li>
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ Featured */
export function FeaturedEdit() {
  const catalog = useCatalog();
  const featured = publicProducts(catalog)
    .filter((p) => p.isFeatured && p.stockStatus !== "sold_out")
    .slice(0, 8);
  if (!featured.length) return null;
  return (
    <section aria-labelledby="edit-title" className="container-page mt-20 md:mt-28">
      <SectionHeading
        id="edit-title"
        eyebrow="The Selvora edit"
        title="Pieces we can't stop talking about"
        action={
          <Link href="/shop" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
            Shop everything <ArrowRight aria-hidden />
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 lg:grid-cols-4 md:gap-x-6">
        {featured.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}

/* --------------------------------------------------------- Weaver banner */
export function WeaverBanner() {
  const { media } = useCatalog();
  const banner = bySlot(media, "banner")[0];
  if (!banner) return null;
  return (
    <section aria-labelledby="banner-title" className="mt-20 md:mt-28">
      <div className="pallu py-3 md:py-5">
        <div className="container-page">
          <div className="grid overflow-hidden rounded-2xl bg-ink text-ivory md:grid-cols-2">
            <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[26rem]">
              <Image src={banner.url} alt={banner.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
            </div>
            <div className="flex flex-col justify-center gap-5 p-6 md:p-12">
              <p className="text-[0.8rem] uppercase tracking-[0.2em] text-zari">From the loom</p>
              <h2 id="banner-title" className="text-[1.9rem] text-balance md:text-[2.6rem]">
                {banner.caption}
              </h2>
              <p className="text-ivory/80 md:text-lg">
                We research, travel and dig through weaving towns, small workshops and hidden markets. If a piece doesn&rsquo;t pass our eye for quality, craftsmanship and authenticity, it doesn&rsquo;t make it to Selvora.
              </p>
              {banner.link && (
                <Link href={banner.link} className={cn(buttonVariants({ size: "xl" }), "w-fit bg-ivory text-ink hover:bg-ivory/90")}>
                  Read our story <ArrowRight aria-hidden />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- New arrivals */
export function NewArrivals() {
  const catalog = useCatalog();
  const items = [...publicProducts(catalog)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10);
  return (
    <section aria-labelledby="new-title" className="container-page mt-20 md:mt-28">
      <SectionHeading
        id="new-title"
        eyebrow="Just in"
        title="New arrivals"
        action={
          <Link href="/shop?sort=newest" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
            See all new <ArrowRight aria-hidden />
          </Link>
        }
      />
      <Rail label="New arrivals" itemClassName="w-[46%] sm:w-[31%] lg:w-[calc(25%-0.75rem)]">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} sizes="(min-width: 1024px) 25vw, 46vw" />
        ))}
      </Rail>
    </section>
  );
}

/* ---------------------------------------------------------- Brand story */
export function BrandStory() {
  const { media } = useCatalog();
  const designer = bySlot(media, "designer")[0];
  const process = bySlot(media, "process").slice(0, 2);
  return (
    <section aria-labelledby="story-title" className="container-page mt-20 md:mt-28">
      <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
        <div className="relative">
          {designer && (
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
              <Image src={designer.url} alt={designer.alt} fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
            </div>
          )}
          {process[0] && (
            <div className="absolute -bottom-6 -right-2 hidden w-[42%] overflow-hidden rounded-xl border-4 border-background shadow-xl sm:block md:-right-8">
              <div className="relative aspect-square">
                <Image src={process[0].url} alt={process[0].alt} fill sizes="20vw" className="object-cover" />
              </div>
            </div>
          )}
        </div>
        <div>
          <SectionHeading id="story-title" eyebrow="Our story" title={<>Hello, we&rsquo;re Selvora.</>} className="mb-5 md:mb-6" />
          <div className="space-y-4 text-lg text-pretty">
            {site.story.slice(0, 2).map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <figure className="mt-7 border-l-2 border-zari pl-5">
            <blockquote className="font-display text-2xl italic">&ldquo;{site.designer.quote}&rdquo;</blockquote>
            <figcaption className="mt-2 text-muted-foreground">
              — {site.designer.name}, {site.designer.role}
            </figcaption>
          </figure>
          <Link href="/about" className={cn(buttonVariants({ size: "xl", variant: "outline" }), "mt-8")}>
            Read our story <ArrowRight aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- Testimonials */
export function Testimonials() {
  const { testimonials, products } = useCatalog();
  const items = testimonials.filter((t) => t.isPublished).sort((a, b) => a.sort - b.sort);
  if (!items.length) return null;
  return (
    <section aria-labelledby="love-title" className="mt-20 bg-sand/70 py-16 md:mt-28 md:py-24">
      <div className="container-page">
        <SectionHeading id="love-title" eyebrow="Customer love" title="Kind words from real people" align="center" />
        <Rail label="Testimonials" itemClassName="w-[85%] sm:w-[48%] lg:w-[calc(33.333%-0.7rem)]">
          {items.map((t) => {
            const product = products.find((p) => p.id === t.productId);
            return (
              <figure key={t.id} className="flex h-full flex-col rounded-2xl bg-card p-6 shadow-sm">
                <Quote className="size-7 text-zari" aria-hidden />
                <blockquote className="mt-3 flex-1 text-[1.05rem] leading-relaxed">&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  {t.photo && (
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-full bg-sand">
                      <Image src={t.photo} alt="" fill sizes="48px" className="object-cover" />
                    </span>
                  )}
                  <span>
                    <span className="block font-semibold">{t.name}</span>
                    <span className="block text-sm text-muted-foreground">
                      {t.location}
                      {product && (
                        <>
                          {" · "}
                          <Link href={`/product/${product.slug}`} className="underline hover:text-madder">
                            {product.name}
                          </Link>
                        </>
                      )}
                    </span>
                  </span>
                </figcaption>
              </figure>
            );
          })}
        </Rail>
      </div>
    </section>
  );
}

/* ----------------------------------------------------- Customer gallery */
export function Gallery() {
  const { media } = useCatalog();
  const items = bySlot(media, "gallery").slice(0, 6);
  if (!items.length) return null;
  return (
    <section aria-labelledby="gallery-title" className="container-page mt-20 md:mt-28">
      <SectionHeading
        id="gallery-title"
        eyebrow="#WornWithSelvora"
        title="Our pieces, your moments"
        intro={
          <>
            Tag us <a className="text-madder underline" href={`https://instagram.com/${site.instagram}`} target="_blank" rel="noopener noreferrer">@{site.instagram}</a> and we might feature you here.
          </>
        }
      />
      <ul className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-4 lg:grid-cols-6">
        {items.map((m, i) => (
          <li key={m.id} className={cn("relative overflow-hidden rounded-xl bg-sand", i % 3 === 1 ? "aspect-[3/4] lg:translate-y-6" : "aspect-[3/4]")}>
            <Image src={m.url} alt={m.alt} fill sizes="(min-width: 1024px) 16vw, (min-width: 768px) 33vw, 50vw" className="object-cover" />
            {m.caption && <span className="absolute bottom-2 left-2 rounded-full bg-card/90 px-2.5 py-0.5 text-[0.8rem]">{m.caption}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
