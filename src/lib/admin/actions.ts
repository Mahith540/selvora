"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "./auth";
import { CATALOG_TAG } from "@/lib/catalog/server";

/**
 * Called after every admin save. Open storefront tabs already update over
 * Realtime; this refreshes the server-rendered HTML (SEO, first paint, sitemap).
 */
export async function revalidateStore() {
  await requireAdmin();
  updateTag(CATALOG_TAG);
  revalidatePath("/", "layout");
}
