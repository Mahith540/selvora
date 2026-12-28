import type { Catalog } from "@/lib/types";

/**
 * Store-wide sale. Prices in the database stay untouched; the storefront shows
 * the reduced price (with the original struck through) only inside this window,
 * and switches back by itself when it ends. Set `percent: 0` to turn it off early.
 *
 * Past sales: Diwali Sale 2026 (10%, 31 Oct – 8 Nov).
 */
export const sale = {
  name: "New Year Sale",
  percent: 20,
  starts: "2026-12-28T00:00:00+05:30",
  /** Exclusive — the sale runs to the end of 4 Jan (IST). */
  ends: "2027-01-05T00:00:00+05:30",
  endsLabel: "4\u00a0Jan",
} as const;

export const saleStart = new Date(sale.starts).getTime();
export const saleEnd = new Date(sale.ends).getTime();

export const saleActiveAt = (t: number) => sale.percent > 0 && t >= saleStart && t < saleEnd;

export const salePrice = (price: number) => Math.round(price * (1 - sale.percent / 100));

/** The catalog as shoppers see it at time `t` — sale prices applied when the sale is on. */
export function applySale(c: Catalog, t: number): Catalog {
  if (!saleActiveAt(t)) return c;
  return {
    ...c,
    products: c.products.map((p) => ({
      ...p,
      price: salePrice(p.price),
      compareAtPrice: Math.max(p.compareAtPrice ?? 0, p.price),
    })),
  };
}
