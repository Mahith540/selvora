import "server-only";

import { unstable_cache } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getPublicSupabase } from "@/lib/supabase/server";
import type { Catalog } from "@/lib/types";
import { fetchCatalog } from "./fetch";
import { buildSeedCatalog } from "./seed-catalog";

export const CATALOG_TAG = "catalog";

const cachedCatalog = unstable_cache(
  async (): Promise<Catalog> => fetchCatalog(getPublicSupabase()),
  ["catalog-v1"],
  { tags: [CATALOG_TAG], revalidate: 300 },
);

/**
 * Server-side catalog for SEO/first paint. Cached for 5 min and busted instantly
 * by admin saves; the browser then keeps it live over Supabase Realtime.
 */
export async function getCatalog(): Promise<Catalog> {
  if (!isSupabaseConfigured) return buildSeedCatalog();
  return cachedCatalog();
}
