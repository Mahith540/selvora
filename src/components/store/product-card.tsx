"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useCatalog } from "@/components/store/catalog-provider";
import { WhatsAppButton } from "@/components/store/whatsapp";
import { formatPrice } from "@/config/site";
import { categoryPath, coverImage, discountPct, newestIds, productUrl } from "@/lib/catalog/selectors";
import type { Product } from "@/lib/types";
import { absoluteUrl, productMessage } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { useHydrated, useShop } from "@/stores/shop";
import { AiBadge } from "./ai-badge";
import { StockBadge } from "./stock-badge";

const SHOW_WHOLE = new Set(["ruby-and-emerald-necklace-set", "black-thread-necklace"]);

export function ProductCard({
  product,
  priority,
  sizes = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
  showCta = true,
}: {
  product: Product;
  priority?: boolean;
  sizes?: string;
  showCta?: boolean;
}) {
  const catalog = useCatalog();
  const hydrated = useHydrated();
  const wished = useShop((s) => s.wishlist.includes(product.id));
  const toggle = useShop((s) => s.toggleWishlist);

  const cover = coverImage(product);
  const second = product.images[1];
  const path = categoryPath(catalog, product.categoryId);
  const pct = discountPct(product);
  const isNew = newestIds(catalog).has(product.id);
  const soldOut = product.stockStatus === "sold_out";
  const href = productUrl(product);
  // These pieces are shot wide; show the whole piece instead of cropping it into the portrait card
  const showWhole = SHOW_WHOLE.has(product.slug);

  return (
    <article className="group relative flex flex-col" aria-labelledby={`p-${product.id}`}>
      <div className="relative overflow-hidden rounded-lg bg-sand">
        <Link href={href} tabIndex={-1} aria-hidden className="block aspect-[3/4]">
          {cover && showWhole && (
            // Soft, blurred copy of the photo fills the frame behind the full (uncropped) piece
            <Image src={cover.urlSm ?? cover.url} alt="" fill sizes="200px" className="scale-125 object-cover blur-2xl saturate-125" />
          )}
          {cover && (
            <Image
              src={cover.urlMd ?? cover.url}
              alt={cover.alt}
              fill
              sizes={sizes}
              priority={priority}
              className={cn(
                showWhole ? "object-contain drop-shadow-[0_8px_18px_rgb(34_27_23/0.18)]" : "object-cover",
                "transition duration-700 ease-out motion-safe:group-hover:scale-[1.03]",
                second && "md:group-hover:opacity-0",
                soldOut && "grayscale-[60%] opacity-80",
              )}
            />
          )}
          {second && (
            <Image
              src={second.urlMd ?? second.url}
              alt=""
              fill
              sizes={sizes}
              className="hidden object-cover opacity-0 transition duration-700 md:block md:group-hover:opacity-100"
            />
          )}
        </Link>

        {cover?.isAi && <AiBadge className="absolute bottom-2 left-2" />}
        <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1.5">
          {product.stockStatus !== "in_stock" && <StockBadge status={product.stockStatus} />}
          {pct > 0 && !soldOut && (
            <span className="rounded-full bg-madder px-2.5 py-0.5 text-[0.78rem] font-semibold text-primary-foreground">
              {pct}% off
            </span>
          )}
          {isNew && !soldOut && (
            <span className="rounded-full bg-card/95 px-2.5 py-0.5 text-[0.78rem] font-medium text-ink">New</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggle(product.id)}
          aria-pressed={hydrated ? wished : false}
          aria-label={`${hydrated && wished ? "Remove from" : "Save to"} wishlist: ${product.name}`}
          className="absolute right-2 top-2 z-10 grid size-11 place-items-center rounded-full bg-card/90 text-ink shadow-sm backdrop-blur transition hover:bg-card active:scale-95"
        >
          <Heart className={cn("size-5 transition", hydrated && wished && "fill-madder text-madder")} />
        </button>
      </div>

      <div className="selvedge-thin mt-3 opacity-80" aria-hidden />

      <div className="flex flex-1 flex-col gap-1 pt-2.5">
        <p className="text-[0.8rem] uppercase tracking-[0.12em] text-muted-foreground">
          {path.map((c) => c.name).join(" · ")}
        </p>
        <h3 id={`p-${product.id}`} className="font-display text-[1.08rem] leading-snug md:text-[1.15rem]">
          <Link href={href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none group-has-[a:focus-visible]:underline">
            {product.name}
          </Link>
        </h3>
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-semibold">{formatPrice(product.price)}</span>
          {pct > 0 && (
            <s className="text-sm text-muted-foreground">
              <span className="sr-only">was </span>
              {formatPrice(product.compareAtPrice!)}
            </s>
          )}
        </p>
      </div>

      {showCta && (
        <div className="relative z-10 mt-3">
          {soldOut ? (
            <WhatsAppButton
              variant="outline"
              size="lg"
              className="w-full"
              source="card"
              productIds={[product.id]}
              srContext={product.name}
              message={`Hi Selvora! *${product.name}* is sold out — could you let me know if it'll be restocked, or suggest something similar?\n${absoluteUrl(href)}`}
            >
              Ask for restock
            </WhatsAppButton>
          ) : (
            <WhatsAppButton
              variant="whatsapp-outline"
              size="lg"
              className="w-full"
              source="card"
              productIds={[product.id]}
              srContext={product.name}
              message={productMessage({
                name: product.name,
                category: path.map((c) => c.name).join(" / "),
                price: product.price,
                url: absoluteUrl(href),
              })}
            >
              <span className="sm:hidden">Order</span>
              <span className="hidden sm:inline">Order on WhatsApp</span>
            </WhatsAppButton>
          )}
        </div>
      )}
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col" aria-hidden>
      <div className="skeleton-shimmer aspect-[3/4] rounded-lg" />
      <div className="mt-4 h-3 w-1/3 rounded skeleton-shimmer" />
      <div className="mt-2 h-4 w-3/4 rounded skeleton-shimmer" />
      <div className="mt-2 h-4 w-1/4 rounded skeleton-shimmer" />
      <div className="mt-3 h-11 rounded-lg skeleton-shimmer" />
    </div>
  );
}
