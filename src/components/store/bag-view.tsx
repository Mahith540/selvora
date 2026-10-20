"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingBag, Heart } from "lucide-react";
import { useCatalog } from "@/components/store/catalog-provider";
import { ProductCard, ProductCardSkeleton } from "@/components/store/product-card";
import { StockBadge } from "@/components/store/stock-badge";
import { WhatsAppButton } from "@/components/store/whatsapp";
import { buttonVariants } from "@/components/ui/button";
import { formatPrice } from "@/config/site";
import { categoryPath, coverImage, productUrl } from "@/lib/catalog/selectors";
import { absoluteUrl, bagMessage } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { useHydrated, useShop } from "@/stores/shop";

export function BagView() {
  const catalog = useCatalog();
  const hydrated = useHydrated();
  const bag = useShop((s) => s.bag);
  const setQty = useShop((s) => s.setQty);
  const remove = useShop((s) => s.removeFromBag);

  const lines = bag
    .map((b) => ({ b, p: catalog.products.find((p) => p.id === b.productId && p.isPublished) }))
    .filter((x): x is { b: typeof x.b; p: NonNullable<typeof x.p> } => Boolean(x.p));
  const available = lines.filter((l) => l.p.stockStatus !== "sold_out");
  const total = available.reduce((s, l) => s + l.p.price * l.b.qty, 0);
  const count = available.reduce((s, l) => s + l.b.qty, 0);

  const message = bagMessage(
    available.map(({ b, p }) => ({
      name: p.name,
      category: categoryPath(catalog, p.categoryId).map((c) => c.name).join(" / "),
      price: p.price,
      qty: b.qty,
      colour: b.colour,
      size: b.size,
      url: absoluteUrl(productUrl(p)),
    })),
  );

  return (
    <div className="container-page pt-6 md:pt-10">
      <h1 className="text-[2.2rem] md:text-[3rem]">Your bag</h1>
      <p className="mt-2 max-w-xl text-muted-foreground md:text-lg">
        No checkout forms. Send your bag to us on WhatsApp — we&rsquo;ll confirm availability, delivery and payment with you personally.
      </p>

      {!hydrated ? (
        <div className="mt-8 grid max-w-md grid-cols-2 gap-4"><ProductCardSkeleton /><ProductCardSkeleton /></div>
      ) : lines.length === 0 ? (
        <Empty icon={<ShoppingBag className="size-8" />} title="Your bag is empty" text="Add pieces you love, then send them all to us in one message." />
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_24rem] lg:gap-12">
          <ul className="divide-y border-y">
            {lines.map(({ b, p }) => {
              const img = coverImage(p);
              const sold = p.stockStatus === "sold_out";
              return (
                <li key={b.key} className="flex gap-4 py-5">
                  <Link href={productUrl(p)} className="relative h-32 w-24 shrink-0 overflow-hidden rounded-lg bg-sand sm:h-40 sm:w-32">
                    {img && <Image src={img.urlSm ?? img.url} alt={img.alt} fill sizes="128px" className={cn("object-cover", sold && "grayscale")} />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="text-[0.8rem] uppercase tracking-[0.12em] text-muted-foreground">{categoryPath(catalog, p.categoryId).map((c) => c.name).join(" · ")}</p>
                    <Link href={productUrl(p)} className="font-display text-lg leading-snug hover:underline">{p.name}</Link>
                    <p className="mt-0.5 text-[0.95rem] text-muted-foreground">{[b.size && `Size ${b.size}`, b.colour].filter(Boolean).join(" · ")}</p>
                    {p.stockStatus !== "in_stock" && <StockBadge status={p.stockStatus} className="mt-1.5 w-fit" />}
                    <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                      <div className="flex items-center rounded-full border" role="group" aria-label={`Quantity of ${p.name}`}>
                        <button type="button" onClick={() => setQty(b.key, b.qty - 1)} disabled={b.qty <= 1 || sold} className="grid size-11 place-items-center rounded-full disabled:opacity-40" aria-label="Decrease quantity"><Minus className="size-4" /></button>
                        <span className="w-6 text-center font-medium" aria-live="polite">{b.qty}</span>
                        <button type="button" onClick={() => setQty(b.key, b.qty + 1)} disabled={b.qty >= 10 || sold} className="grid size-11 place-items-center rounded-full disabled:opacity-40" aria-label="Increase quantity"><Plus className="size-4" /></button>
                      </div>
                      <p className="font-semibold">{formatPrice(p.price * b.qty)}</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => remove(b.key)} className="grid size-11 shrink-0 place-items-center self-start rounded-full hover:bg-muted" aria-label={`Remove ${p.name} from bag`}>
                    <Trash2 className="size-5" />
                  </button>
                </li>
              );
            })}
          </ul>

          <aside className="h-fit rounded-2xl border bg-card p-5 lg:sticky lg:top-28" aria-label="Bag summary">
            <h2 className="font-display text-2xl">Summary</h2>
            <dl className="mt-4 space-y-2 text-[1rem]">
              <div className="flex justify-between"><dt>{count} {count === 1 ? "piece" : "pieces"}</dt><dd>{formatPrice(total)}</dd></div>
              <div className="flex justify-between text-muted-foreground"><dt>Shipping</dt><dd>Charged separately</dd></div>
              <div className="flex justify-between border-t pt-3 text-lg font-semibold"><dt>Total (excl. shipping)</dt><dd>{formatPrice(total)}</dd></div>
            </dl>
            {lines.length !== available.length && (
              <p className="mt-3 rounded-lg bg-muted p-3 text-sm">Sold-out pieces won&rsquo;t be included in your message.</p>
            )}
            <WhatsAppButton className="mt-5 w-full" source="bag" productIds={available.map((l) => l.p.id)} message={message} size="xl">
              Enquire about my bag
            </WhatsAppButton>
            <p className="mt-3 text-center text-sm text-muted-foreground">Opens WhatsApp with your list ready to send.</p>
          </aside>
        </div>
      )}
    </div>
  );
}

export function WishlistView() {
  const catalog = useCatalog();
  const hydrated = useHydrated();
  const ids = useShop((s) => s.wishlist);
  const products = ids.map((id) => catalog.products.find((p) => p.id === id && p.isPublished)).filter((p) => p !== undefined);

  return (
    <div className="container-page pt-6 md:pt-10">
      <h1 className="text-[2.2rem] md:text-[3rem]">Your wishlist</h1>
      <p className="mt-2 max-w-xl text-muted-foreground md:text-lg">Saved on this device — no account needed. Stock badges update live.</p>
      {!hydrated ? (
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4"><ProductCardSkeleton /><ProductCardSkeleton /></div>
      ) : products.length === 0 ? (
        <Empty icon={<Heart className="size-8" />} title="Nothing saved yet" text="Tap the heart on any piece to keep it here for later." />
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 lg:grid-cols-4 md:gap-x-6">
          {products.map((p) => (
            <li key={p.id}><ProductCard product={p} /></li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Empty({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed px-6 py-14 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-muted text-madder" aria-hidden>{icon}</span>
      <p className="mt-4 font-display text-2xl">{title}</p>
      <p className="mt-1 max-w-sm text-muted-foreground">{text}</p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link href="/shop/sarees" className={cn(buttonVariants({ size: "xl" }))}>Browse sarees</Link>
        <Link href="/shop/dresses" className={cn(buttonVariants({ size: "xl", variant: "outline" }))}>Browse dresses</Link>
      </div>
    </div>
  );
}
