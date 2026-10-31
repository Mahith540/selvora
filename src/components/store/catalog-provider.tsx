"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { applySale, saleActiveAt, saleEnd, saleStart } from "@/config/sale";
import { fetchCatalog } from "@/lib/catalog/fetch";
import { getBrowserSupabase } from "@/lib/supabase/client";
import type { Catalog } from "@/lib/types";

const CatalogContext = createContext<Catalog | null>(null);
const SaleContext = createContext(false);

const STALE_MS = 60_000;

const LIVE_TABLES = [
  "products",
  "product_images",
  "product_variants",
  "product_occasions",
  "categories",
  "occasions",
  "testimonials",
  "site_media",
] as const;

/**
 * Holds the catalog in the browser and keeps it live.
 * Any insert/update/delete in the catalog tables (from /admin) triggers a
 * debounced refetch, so prices, stock badges, new products and photos appear
 * on every open storefront tab within about a second — no refresh needed.
 */
export function CatalogProvider({ initial, withSale = false, children }: { initial: Catalog; withSale?: boolean; children: React.ReactNode }) {
  const [catalog, setCatalog] = useState(initial);
  // Clock for the sale window: starts at the snapshot time (so server and browser
  // render the same prices), then ticks over exactly when the sale starts or ends.
  const [tick, setTick] = useState(0);
  const now = Math.max(new Date(catalog.generatedAt).getTime(), tick);
  const onSale = withSale && saleActiveAt(now);
  const shown = useMemo(() => (withSale ? applySale(catalog, now) : catalog), [withSale, catalog, now]);

  useEffect(() => {
    if (!withSale) return;
    const timers = [saleStart, saleEnd, Date.now() + 1]
      .map((at) => at - Date.now())
      .filter((ms) => ms > 0 && ms < 2 ** 31 - 1)
      .map((ms) => setTimeout(() => setTick(Date.now()), ms));
    return () => timers.forEach(clearTimeout);
  }, [withSale]);
  const [prevInitial, setPrevInitial] = useState(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Server navigations deliver fresher data — adopt it.
  if (initial !== prevInitial) {
    setPrevInitial(initial);
    setCatalog(initial);
  }

  useEffect(() => {
    const sb = getBrowserSupabase();
    if (!sb) return;

    const refresh = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(async () => {
        try {
          setCatalog(await fetchCatalog(sb));
        } catch (e) {
          console.warn("[selvora] live refresh failed", e);
        }
      }, 400);
    };

    // Cached HTML can be minutes old — catch up once if so.
    if (Date.now() - new Date(initial.generatedAt).getTime() > STALE_MS) refresh();

    // Signed-in admin: give the socket their token first so changes to hidden
    // (unpublished) rows reach the Studio too. Anonymous shoppers skip this.
    let channel: ReturnType<typeof sb.channel> | null = null;
    let cancelled = false;
    void sb.auth.getSession().then(async ({ data }) => {
      if (cancelled) return;
      if (data.session) await sb.realtime.setAuth(data.session.access_token);
      channel = sb.channel("catalog-live");
      LIVE_TABLES.forEach((table) => channel!.on("postgres_changes", { event: "*", schema: "public", table }, refresh));
      channel.subscribe();
    });

    // Catch up after the tab was in the background (mobile browsers drop sockets).
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      cancelled = true;
      if (timer.current) clearTimeout(timer.current);
      if (channel) void sb.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- subscribe once; `initial` only seeds the staleness check
  }, []);

  return (
    <CatalogContext.Provider value={shown}>
      <SaleContext.Provider value={onSale}>{children}</SaleContext.Provider>
    </CatalogContext.Provider>
  );
}

export function useCatalog(): Catalog {
  const c = useContext(CatalogContext);
  if (!c) throw new Error("useCatalog must be used inside <CatalogProvider>");
  return c;
}

/** True while the store-wide sale is running (storefront only). */
export const useSaleActive = () => useContext(SaleContext);
