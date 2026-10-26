"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { BookOpen, Heart, MessageCircleHeart, Ruler, Scissors, ShoppingBag, Sparkles, Truck, Leaf, ShieldCheck } from "lucide-react";
import { Selvedge } from "@/components/brand/brand";
import { useCatalog } from "@/components/store/catalog-provider";
import { Gallery } from "@/components/store/gallery";
import { ProductCard } from "@/components/store/product-card";
import { ReviewCard } from "@/components/store/review-card";
import { SizeGuide } from "@/components/store/size-guide";
import { StockBadge } from "@/components/store/stock-badge";
import { WhatsAppButton } from "@/components/store/whatsapp";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatPrice, site } from "@/config/site";
import { categoryPath, discountPct, isDress, productUrl, publicProducts } from "@/lib/catalog/selectors";
import type { StockStatus } from "@/lib/types";
import { absoluteUrl, productMessage } from "@/lib/whatsapp";
import { trackView } from "@/lib/whatsapp/track";
import { cn } from "@/lib/utils";
import { useHydrated, useShop } from "@/stores/shop";

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL"];

export function ProductDetail({ slug }: { slug: string }) {
  const catalog = useCatalog();
  const product = catalog.products.find((p) => p.slug === slug && p.isPublished);
  const hydrated = useHydrated();
  const wished = useShop((s) => (product ? s.wishlist.includes(product.id) : false));
  const toggleWish = useShop((s) => s.toggleWishlist);
  const addToBag = useShop((s) => s.addToBag);
  const router = useRouter();

  const colours = useMemo(() => {
    const m = new Map<string, string | null>();
    product?.variants.forEach((v) => v.colour && !m.has(v.colour) && m.set(v.colour, v.colourHex));
    return [...m.entries()].map(([name, hex]) => ({ name, hex }));
  }, [product]);
  const [colour, setColour] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [sizeGuide, setSizeGuide] = useState(false);
  const [sizeError, setSizeError] = useState(false);

  useEffect(() => {
    if (product) trackView(product.id);
  }, [product]);

  if (!product) {
    // Unpublished or deleted while the page was open (live update).
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-3xl">This piece has found its home.</h1>
        <p className="mt-3 text-muted-foreground">It&rsquo;s no longer available — but we have plenty more.</p>
        <Link href="/shop" className="mt-6 inline-block font-medium text-madder underline">Keep browsing</Link>
      </div>
    );
  }

  const activeColour = colour ?? colours[0]?.name ?? null;
  const sizes = [...new Set(product.variants.filter((v) => !activeColour || v.colour === activeColour).map((v) => v.size).filter(Boolean) as string[])].sort(
    (a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b),
  );
  const variantStock = (s: string): StockStatus =>
    product.variants.find((v) => v.size === s && (!activeColour || v.colour === activeColour))?.stockStatus ?? "sold_out";

  const path = categoryPath(catalog, product.categoryId);
  const dress = isDress(catalog, product);
  const pct = discountPct(product);
  const soldOut = product.stockStatus === "sold_out";
  const needsSize = sizes.length > 0;
  const url = absoluteUrl(productUrl(product));
  const message = productMessage({
    name: product.name,
    category: path.map((c) => c.name).join(" / "),
    price: product.price,
    colour: colours.length > 1 || activeColour ? activeColour : null,
    size,
    url,
  });
  const occasions = catalog.occasions.filter((o) => product.occasionIds.includes(o.id));

  const reviews = catalog.testimonials.filter((t) => t.isPublished && t.productId === product.id).sort((a, b) => a.sort - b.sort);

  const related = publicProducts(catalog)
    .filter((p) => p.id !== product.id && p.stockStatus !== "sold_out")
    .map((p) => ({
      p,
      score: (p.categoryId === product.categoryId ? 3 : 0) + p.occasionIds.filter((o) => product.occasionIds.includes(o)).length,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.p);

  const onAddToBag = () => {
    if (needsSize && !size) {
      setSizeError(true);
      document.getElementById("size-picker")?.focus();
      return;
    }
    addToBag({ productId: product.id, colour: activeColour, size });
    toast.success("Added to your bag", {
      description: "Send the whole bag to us on WhatsApp when you're ready.",
      action: { label: "View bag", onClick: () => router.push("/bag") },
    });
  };

  const cta = soldOut ? (
    <WhatsAppButton
      variant="outline"
      className="w-full"
      source="product"
      productIds={[product.id]}
      message={`Hi Selvora! *${product.name}* is sold out — can you tell me if it'll come back, or show me something similar?\n${url}`}
    >
      Ask about a restock
    </WhatsAppButton>
  ) : (
    <WhatsAppButton className="w-full" source="product" productIds={[product.id]} message={message}>
      Order on WhatsApp
    </WhatsAppButton>
  );

  return (
    <>
      <div className="container-page pt-4 md:pt-8">
        <nav aria-label="Breadcrumb" className="mb-4 text-[0.92rem] text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link href="/" className="hover:text-ink hover:underline">Home</Link></li>
            {path.map((c, i) => (
              <li key={c.id} className="flex items-center gap-1.5">
                <span aria-hidden>/</span>
                <Link href={`/shop/${path.slice(0, i + 1).map((x) => x.slug).join("/")}`} className="hover:text-ink hover:underline">{c.name}</Link>
              </li>
            ))}
          </ol>
        </nav>

        <div className="grid gap-8 md:grid-cols-2 md:gap-12 lg:gap-16">
          <Gallery images={product.images} name={product.name} soldOut={soldOut} />

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StockBadge status={product.stockStatus} />
              {occasions.slice(0, 3).map((o) => (
                <Link key={o.id} href={`/shop?occasion=${o.slug}`} className="rounded-full border px-2.5 py-0.5 text-[0.8rem] hover:border-ink">
                  {o.name}
                </Link>
              ))}
            </div>
            <h1 className="mt-3 text-[2rem] leading-tight md:text-[2.6rem]">{product.name}</h1>
            <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-2xl font-semibold">{formatPrice(product.price)}</span>
              {pct > 0 && (
                <>
                  <s className="text-lg text-muted-foreground"><span className="sr-only">Was </span>{formatPrice(product.compareAtPrice!)}</s>
                  <span className="rounded-full bg-madder px-2.5 py-0.5 text-sm font-semibold text-primary-foreground">Save {pct}%</span>
                </>
              )}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">Inclusive of taxes · shipping charged separately</p>

            <p className="mt-5 text-[1.05rem] leading-relaxed text-pretty">{product.description}</p>

            {product.fabric && (
              <p className="mt-4 flex items-start gap-2 text-[0.98rem]">
                <Leaf className="mt-1 size-4 shrink-0 text-madder" aria-hidden />
                <span><span className="font-semibold">Fabric:</span> {product.fabric}</span>
              </p>
            )}

            <Selvedge thin className="my-6" />

            {colours.length > 1 && (
              <fieldset className="mb-6">
                <legend className="mb-3 text-[0.98rem]">
                  <span className="font-semibold">Colour:</span> {activeColour}
                </legend>
                <div className="flex flex-wrap gap-2">
                  {colours.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      aria-pressed={activeColour === c.name}
                      onClick={() => { setColour(c.name); setSize(null); }}
                      className={cn("flex h-11 items-center gap-2 rounded-full border-2 bg-card pl-1.5 pr-4 transition", activeColour === c.name ? "border-ink" : "border-border hover:border-ink/40")}
                    >
                      <span aria-hidden className="size-8 rounded-full border border-ink/10" style={{ background: c.hex ?? undefined }} />
                      {c.name}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {needsSize && (
              <fieldset className="mb-6">
                <div className="mb-3 flex items-center justify-between">
                  <legend className="text-[0.98rem]">
                    <span className="font-semibold">Size:</span> {size ?? <span className="text-muted-foreground">choose one</span>}
                  </legend>
                  <button type="button" onClick={() => setSizeGuide(true)} className="flex h-11 items-center gap-1.5 text-[0.95rem] font-medium text-madder underline-offset-4 hover:underline">
                    <Ruler className="size-4" aria-hidden /> Size guide
                  </button>
                </div>
                <div id="size-picker" tabIndex={-1} role="radiogroup" aria-label="Size" aria-invalid={sizeError} aria-describedby={sizeError ? "size-err" : undefined} className="grid grid-cols-4 gap-2 sm:grid-cols-6 outline-none">
                  {sizes.map((s) => {
                    const st = variantStock(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        role="radio"
                        aria-checked={size === s}
                        disabled={st === "sold_out"}
                        onClick={() => { setSize(s); setSizeError(false); }}
                        className={cn(
                          "relative h-12 rounded-lg border-2 bg-card font-medium transition disabled:cursor-not-allowed disabled:text-muted-foreground disabled:line-through disabled:opacity-60",
                          size === s ? "border-ink bg-ink text-ivory" : "border-border hover:border-ink/50",
                        )}
                      >
                        {s}
                        {st === "low" && <span className="absolute -top-2 right-1 rounded-full bg-[#fbecc8] px-1.5 text-[0.65rem] font-semibold text-warning">Few</span>}
                        {st === "sold_out" && <span className="sr-only"> (sold out)</span>}
                      </button>
                    );
                  })}
                </div>
                {sizeError && <p id="size-err" className="mt-2 text-[0.95rem] font-medium text-destructive" role="alert">Please choose a size first.</p>}
                <WhatsAppButton
                  variant="link"
                  size="default"
                  source="size-help"
                  productIds={[product.id]}
                  message={`Hi Selvora! I need help with the fit of *${product.name}*. My measurements are: bust __, waist __, hip __, height __.\n${url}`}
                  className="mt-2 h-auto px-0 text-[0.95rem] text-whatsapp [&_svg]:size-4"
                >
                  Not sure? Chat with us for fit advice
                </WhatsAppButton>
              </fieldset>
            )}

            <div className="flex flex-col gap-3">
              {cta}
              <div className="grid grid-cols-[1fr_auto] gap-3">
                <Button variant="outline" size="xl" onClick={onAddToBag} disabled={soldOut}>
                  <ShoppingBag aria-hidden /> Add to bag
                </Button>
                <Button
                  variant="outline"
                  size="xl"
                  onClick={() => toggleWish(product.id)}
                  aria-pressed={hydrated && wished}
                  aria-label={hydrated && wished ? "Remove from wishlist" : "Save to wishlist"}
                  className="px-4"
                >
                  <Heart className={cn(hydrated && wished && "fill-madder text-madder")} aria-hidden />
                  <span className="hidden sm:inline">{hydrated && wished ? "Saved" : "Save"}</span>
                </Button>
              </div>
            </div>

            <ul className="mt-6 grid gap-3 rounded-xl bg-muted p-4 text-[0.95rem] sm:p-5 xl:grid-cols-3">
              <li className="flex items-start gap-2"><MessageCircleHeart className="mt-0.5 size-5 shrink-0 text-madder" aria-hidden />Real daylight photos on request</li>
              <li className="flex items-start gap-2"><Truck className="mt-0.5 size-5 shrink-0 text-madder" aria-hidden />Delivery {site.delivery} · shipping extra</li>
              <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-madder" aria-hidden />Confirm before you pay — no surprises</li>
            </ul>

            <Accordion multiple defaultValue={["story"]} className="mt-6 border-t">
              {product.fabricStory && (
                <Detail value="story" icon={<Sparkles />} title="The fabric story">
                  {product.fabricStory}
                </Detail>
              )}
              {product.stylingTips && (
                <Detail value="style" icon={<Sparkles />} title="How to style it">
                  {product.stylingTips}
                </Detail>
              )}
              {product.drapingGuide && !dress && (
                <Detail value="drape" icon={<BookOpen />} title="Draping guide">
                  {product.drapingGuide}
                  <p className="mt-3">
                    Want a video call walkthrough?{" "}
                    <WhatsAppButton variant="link" size="default" source="product" productIds={[product.id]} message={`Hi Selvora! Could you help me drape *${product.name}*?`} className="h-auto p-0 text-[1rem] text-whatsapp [&_svg]:size-4">
                      Ask us
                    </WhatsAppButton>
                  </p>
                </Detail>
              )}
              {product.care && (
                <Detail value="care" icon={<Scissors />} title="Care">
                  {product.care}
                </Detail>
              )}
            </Accordion>
          </div>
        </div>

        {reviews.length > 0 && (
          <section aria-labelledby="reviews-title" className="mt-16 md:mt-20">
            <h2 id="reviews-title" className="mb-6 text-[1.85rem] md:text-[2.4rem]">What customers say</h2>
            <ul className="grid gap-4 md:grid-cols-2">
              {reviews.map((r) => (
                <li key={r.id}><ReviewCard review={r} className="bg-sand/50 shadow-none" /></li>
              ))}
            </ul>
          </section>
        )}

        {related.length > 0 && (
          <section aria-labelledby="related-title" className="mt-20 md:mt-28">
            <h2 id="related-title" className="mb-8 text-[1.85rem] md:text-[2.4rem]">You might also love</h2>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-4 md:gap-x-6">
              {related.map((p) => (
                <li key={p.id}><ProductCard product={p} /></li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Mobile sticky order bar (replaces the global bottom nav on product pages) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur-md md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="selvedge-thin opacity-70" aria-hidden />
        <div className="flex items-center gap-3 px-4 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-sm text-muted-foreground">{size ? `Size ${size}` : activeColour ?? product.name}</p>
            <p className="text-lg font-semibold leading-tight">{formatPrice(product.price)}</p>
          </div>
          <div className="flex-1">{cta}</div>
        </div>
      </div>

      <Dialog open={sizeGuide} onOpenChange={setSizeGuide}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto bg-background p-5 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Size guide</DialogTitle>
          </DialogHeader>
          <SizeGuide />
        </DialogContent>
      </Dialog>
    </>
  );
}

function Detail({ value, icon, title, children }: { value: string; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <AccordionItem value={value} className="border-b">
      <AccordionTrigger className="min-h-14 items-center py-3 text-[1.05rem] font-semibold hover:no-underline [&>svg:first-child]:size-5">
        <span className="flex items-center gap-3 [&_svg]:size-5 [&_svg]:text-madder">
          {icon}
          {title}
        </span>
      </AccordionTrigger>
      <AccordionContent>
        <div className="pb-4 text-[1rem] leading-relaxed text-pretty text-ink/90">{children}</div>
      </AccordionContent>
    </AccordionItem>
  );
}
