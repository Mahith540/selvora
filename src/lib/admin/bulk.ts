/**
 * Groups bulk-uploaded photos into products by file name — the same convention
 * the boutique already uses when saving photos:
 *
 *   "Patola F.png"            → Patola, front (cover)
 *   "Patola saree P.png"      → Patola, pallu
 *   "Soft silk saree B.png"   → Soft silk saree, blouse
 *   "Mangalagiri … S.png"     → saree body (also a cover)
 *
 * Case, extra spaces and the word "saree" don't matter for grouping.
 */
import type { Category } from "@/lib/types";

export type PhotoRole = "front" | "pallu" | "blouse" | "other";

const ROLE_SUFFIX: Record<string, PhotoRole> = {
  f: "front",
  front: "front",
  s: "front",
  p: "pallu",
  pallu: "pallu",
  pallo: "pallu",
  palo: "pallu",
  b: "blouse",
  blouse: "blouse",
};

const ROLE_ORDER: Record<PhotoRole, number> = { front: 0, pallu: 1, blouse: 2, other: 3 };

const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

/** "Patola saree P .png" → { base: "Patola saree", role: "pallu" } */
export function parsePhotoName(fileName: string): { base: string; role: PhotoRole } {
  const stem = tidy(fileName.replace(/\.[a-z0-9]+$/i, ""));
  const words = stem.split(" ");
  const last = words.at(-1)?.toLowerCase() ?? "";
  if (words.length > 1 && ROLE_SUFFIX[last]) return { base: words.slice(0, -1).join(" "), role: ROLE_SUFFIX[last] };
  return { base: stem, role: "other" };
}

/** Grouping key: lower-case, single spaces, ignoring the word "saree" anywhere. */
export function groupKey(base: string) {
  return tidy(base.toLowerCase().replace(/\b(saree|sari)\b/g, " "));
}

/** "patu with skylap border saree" → "Patu with Skylap Border Saree" */
export function titleCase(s: string) {
  const small = new Set(["by", "with", "and", "of", "to", "in", "the", "a"]);
  return tidy(s)
    .split(" ")
    .map((w, i) => (i > 0 && small.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

export function sortByRole<T extends { role: PhotoRole; name: string }>(photos: T[]) {
  return [...photos].sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.name.localeCompare(b.name));
}

/** Best-guess sub-category from the saree name. Returns a category id or "". */
export function guessCategory(name: string, categories: Category[]): string {
  const n = name.toLowerCase();
  const bySlug = (slug: string) => categories.find((c) => c.slug === slug && c.isActive)?.id;
  const rules: [RegExp, string][] = [
    [/patola|ikkat|ikat/, "ikkat-patola"],
    [/jamdani|jhamdhani|jamdhani/, "jamdani"],
    [/banaras|banaris|benaras/, "banarasi"],
    [/bandhani|bandhej/, "bandhani"],
    [/kashmi/, "kashmir-emporium"],
    [/venkatagiri/, "venkatagiri-pattu"],
    [/dola/, "dola-silk"],
    [/cotton|lenin|linen|kalankari|kalamkari|mulmul/, "cotton-sarees"],
    [/fancy|viscose|liva|georgette|chiffon|crepe|organza|printed/, "fancy-sarees"],
    [/silk|pattu|patu|tissue|tusser|tussar|tasar/, "pure-silk"],
  ];
  for (const [re, slug] of rules) {
    const id = re.test(n) ? bySlug(slug) : undefined;
    if (id) return id;
  }
  return "";
}
