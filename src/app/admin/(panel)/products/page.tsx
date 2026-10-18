"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Eye, EyeOff, Pencil, Plus, Search, Star, Upload } from "lucide-react";
import { PageTitle } from "@/components/admin/shell";
import { StockToggle } from "@/components/admin/stock-toggle";
import { useCatalog } from "@/components/store/catalog-provider";
import { buttonVariants } from "@/components/ui/button";
import { mutate } from "@/lib/admin/mutate";
import { categoryPath, coverImage } from "@/lib/catalog/selectors";
import type { StockStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

type Filter = "all" | StockStatus | "featured" | "hidden";

export default function ProductsAdminPage() {
  const catalog = useCatalog();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const products = useMemo(() => {
    const term = q.trim().toLowerCase();
    return catalog.products
      .filter((p) => !term || p.name.toLowerCase().includes(term) || p.slug.includes(term))
      .filter((p) =>
        filter === "all" ? true : filter === "featured" ? p.isFeatured : filter === "hidden" ? !p.isPublished : p.stockStatus === filter,
      );
  }, [catalog.products, q, filter]);

  const setStock = (id: string, stock_status: StockStatus) =>
    mutate("Stock updated", (sb) => sb.from("products").update({ stock_status }).eq("id", id));
  const setFlag = (id: string, patch: Record<string, boolean>, label: string) =>
    mutate(label, (sb) => sb.from("products").update(patch).eq("id", id));

  const counts = {
    all: catalog.products.length,
    in_stock: catalog.products.filter((p) => p.stockStatus === "in_stock").length,
    low: catalog.products.filter((p) => p.stockStatus === "low").length,
    sold_out: catalog.products.filter((p) => p.stockStatus === "sold_out").length,
    featured: catalog.products.filter((p) => p.isFeatured).length,
    hidden: catalog.products.filter((p) => !p.isPublished).length,
  };

  return (
    <>
      <PageTitle
        title="Products"
        description="Changes go live on the storefront instantly."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/products/bulk" className={buttonVariants({ size: "xl" })}>
              <Upload aria-hidden /> Bulk add from photos
            </Link>
            <Link href="/admin/products/new" className={buttonVariants({ size: "xl", variant: "outline" })}>
              <Plus aria-hidden /> Add one product
            </Link>
          </div>
        }
      />

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <label className="relative flex-1 md:max-w-sm">
          <span className="sr-only">Search products</span>
          <Search className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name…" className="h-11 w-full rounded-lg border bg-card pl-10 pr-3" />
        </label>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0" role="tablist" aria-label="Filter products">
          {(
            [
              ["all", "All"],
              ["in_stock", "In stock"],
              ["low", "Low"],
              ["sold_out", "Sold out"],
              ["featured", "Featured"],
              ["hidden", "Hidden"],
            ] as [Filter, string][]
          ).map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => setFilter(k)} className={cn("h-10 shrink-0 rounded-full border px-4 text-[0.92rem]", filter === k ? "border-ink bg-ink text-ivory" : "bg-card")}>
              {l} <span className="opacity-60">{counts[k]}</span>
            </button>
          ))}
        </div>
      </div>

      <ul className="flex flex-col gap-3">
        {products.map((p) => {
          const img = coverImage(p);
          return (
            <li key={p.id} className={cn("flex flex-col gap-4 rounded-xl border bg-card p-3 md:flex-row md:items-center", !p.isPublished && "opacity-70")}>
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-md bg-sand">
                  {img && <Image src={img.urlSm ?? img.url} alt="" fill sizes="64px" className="object-cover" />}
                </div>
                <div className="min-w-0">
                  <Link href={`/admin/products/${p.id}`} className="block truncate font-display text-lg hover:underline">{p.name}</Link>
                  <PriceInput id={p.id} name={p.name} price={p.price} />
                  <p className="text-sm text-muted-foreground">
                    {categoryPath(catalog, p.categoryId).map((c) => c.name).join(" · ")}
                    {!p.isPublished && <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs font-semibold">Hidden</span>}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StockToggle size="sm" label={`Stock for ${p.name}`} value={p.stockStatus} onChange={(v) => setStock(p.id, v)} />
                <button
                  type="button"
                  aria-pressed={p.isFeatured}
                  onClick={() => setFlag(p.id, { is_featured: !p.isFeatured }, p.isFeatured ? "Removed from featured" : "Featured on homepage")}
                  className={cn("flex h-10 items-center gap-1.5 rounded-lg border px-3 text-[0.88rem]", p.isFeatured && "border-zari bg-zari/10 text-warning")}
                >
                  <Star className={cn("size-4", p.isFeatured && "fill-current")} aria-hidden /> Featured
                </button>
                <button
                  type="button"
                  aria-pressed={p.isPublished}
                  onClick={() => setFlag(p.id, { is_published: !p.isPublished }, p.isPublished ? "Hidden from store" : "Visible on store")}
                  className="flex h-10 items-center gap-1.5 rounded-lg border px-3 text-[0.88rem]"
                  aria-label={p.isPublished ? `Hide ${p.name} from store` : `Show ${p.name} on store`}
                >
                  {p.isPublished ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}
                  {p.isPublished ? "Visible" : "Hidden"}
                </button>
                <Link href={`/admin/products/${p.id}`} className={buttonVariants({ variant: "outline", size: "lg" })}>
                  <Pencil aria-hidden /> Edit
                </Link>
              </div>
            </li>
          );
        })}
        {products.length === 0 && <li className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">No products match.</li>}
      </ul>
    </>
  );
}

/** Edit the price right in the list: type and press Enter (or tap away). */
function PriceInput({ id, name, price }: { id: string; name: string; price: number }) {
  const [value, setValue] = useState(String(price));
  const [prev, setPrev] = useState(price);
  if (price !== prev) {
    setPrev(price);
    setValue(String(price));
  }
  const save = () => {
    const n = Math.round(Number(value));
    if (!value || !Number.isFinite(n) || n <= 0) return setValue(String(price));
    if (n !== price) void mutate(`Price updated to ₹${n.toLocaleString("en-IN")}`, (sb) => sb.from("products").update({ price: n }).eq("id", id));
  };
  return (
    <label className="my-1 flex w-fit items-center gap-1 rounded-lg border bg-background pl-2.5 focus-within:ring-2 focus-within:ring-ring/40">
      <span className="text-muted-foreground">₹</span>
      <input
        inputMode="numeric"
        value={value}
        onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))}
        onBlur={save}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
        aria-label={`Price for ${name}`}
        className="h-9 w-24 bg-transparent pr-2 font-semibold outline-none"
      />
    </label>
  );
}
