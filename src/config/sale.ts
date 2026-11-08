import type { Catalog } from "@/lib/types";

/**
 * Store-wide sale. Prices in the database stay untouched; the storefront shows
 * the reduced price (with the original struck through) only inside this window,
 * and switches back by itself when it ends. Set `percent: 0` to turn it off early.
 *
 * The Diwali Sale 2026 (31 Oct – 8 Nov) has ended, so `percent` is 0. To run a
 * future sale, set a new name, percent, starts, ends and endsLabel.
 */
export const sale = {
  name: "Diwali Sale",
  percent: 0,
  starts: "2026-10-31T00:00:00+05:30",
  /** Exclusive — the sale runs to the end of 8 Nov (IST). */
  ends: "2026-11-09T00:00:00+05:30",
  endsLabel: "8 Nov",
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
