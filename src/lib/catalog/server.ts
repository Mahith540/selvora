import "server-only";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getPublicSupabase } from "@/lib/supabase/server";
import type { Catalog } from "@/lib/types";
import { fetchCatalog } from "./fetch";
import { buildSeedCatalog } from "./seed-catalog";

/** Kept so admin saves can still call updateTag (a no-op with the static-assets cache). */
export const CATALOG_TAG = "catalog";

/**
 * Server-side catalog for SEO/first paint.
 * Read fresh every time a page is rendered: at deploy for pre-built pages, and on
 * demand for products added after the last deploy (so they never 404).
 * The browser then loads the live catalog and stays in sync over Supabase Realtime.
 */
export async function getCatalog(): Promise<Catalog> {
  if (!isSupabaseConfigured) return buildSeedCatalog();
  return fetchCatalog(getPublicSupabase());
}
