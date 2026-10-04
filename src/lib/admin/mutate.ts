"use client";

import { toast } from "sonner";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { revalidateStore } from "./actions";

/**
 * Runs an admin write with the signed-in browser client (RLS: admin only),
 * shows a toast, then refreshes server-rendered storefront pages.
 */
export async function mutate<T>(
  label: string,
  fn: (sb: NonNullable<ReturnType<typeof getBrowserSupabase>>) => PromiseLike<{ data?: T; error: { message: string } | null }>,
  opts: { silent?: boolean } = {},
): Promise<T | null> {
  const sb = getBrowserSupabase();
  if (!sb) {
    toast.error("Supabase is not configured");
    return null;
  }
  const { data, error } = await fn(sb);
  if (error) {
    toast.error(`${label} failed`, { description: error.message });
    return null;
  }
  if (!opts.silent) toast.success(label);
  void revalidateStore().catch(() => undefined);
  return (data ?? (true as T)) as T;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Moves item at `index` by `delta` and rewrites `sort` = position for the whole list. */
export function reorder(table: string, ids: string[], index: number, delta: number) {
  const j = index + delta;
  if (j < 0 || j >= ids.length) return;
  const next = [...ids];
  [next[index], next[j]] = [next[j], next[index]];
  return mutate("Order updated", (sb) =>
    Promise.all(next.map((id, sort) => sb.from(table).update({ sort }).eq("id", id))).then((r) => r.find((x) => x.error) ?? r[0]),
  );
}
