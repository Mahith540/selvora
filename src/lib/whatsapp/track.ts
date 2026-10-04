"use client";

import { getBrowserSupabase } from "@/lib/supabase/client";
import type { EnquirySource } from "./index";

/**
 * Logs a WhatsApp tap so the admin dashboard can show live enquiry counts.
 * Fire-and-forget: never blocks or breaks opening WhatsApp.
 * RLS allows anonymous INSERT only (no reads) on enquiry_events.
 */
export function trackEnquiry(source: EnquirySource, productIds: string[] = [], detail?: string) {
  const sb = getBrowserSupabase();
  if (!sb) return;
  const isUuid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);
  const rows = (productIds.length ? productIds : [null]).map((pid) => ({
    product_id: pid && isUuid(pid) ? pid : null,
    source,
    detail: detail?.slice(0, 200) ?? null,
    item_count: Math.max(productIds.length, 1),
  }));
  void sb.from("enquiry_events").insert(rows).then(({ error }) => {
    if (error) console.warn("[selvora] enquiry log failed", error.message);
  });
}

const viewed = new Set<string>();

/** Counts a product view once per page session (feeds "top viewed" in admin). */
export function trackView(productId: string) {
  const sb = getBrowserSupabase();
  if (!sb || viewed.has(productId)) return;
  viewed.add(productId);
  void sb.rpc("increment_product_view", { p_product_id: productId }).then(({ error }) => {
    if (error) console.warn("[selvora] view log failed", error.message);
  });
}
