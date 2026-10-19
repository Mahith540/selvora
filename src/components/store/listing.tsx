"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Check, SlidersHorizontal, X } from "lucide-react";
import { useCatalog } from "@/components/store/catalog-provider";
import { ProductCard } from "@/components/store/product-card";
import { WhatsAppButton } from "@/components/store/whatsapp";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  categoryBySlug,
  shopChildCategories as childCategories,
  descendantIds,
  filterProducts,
  publicProducts,
  uniqueColours,
  uniqueFabrics,
  type SortKey,
} from "@/lib/catalog/selectors";
import { formatPrice } from "@/config/site";
import { cn } from "@/lib/utils";

const SORTS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Recommended" },
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

const PRICES = [
  { id: "u2", label: `Under ${formatPrice(2000)}`, min: null, max: 2000 },
  { id: "2-10", label: `${formatPrice(2000)} – ${formatPrice(10000)}`, min: 2001, max: 10000 },
  { id: "10-25", label: `${formatPrice(10000)} – ${formatPrice(25000)}`, min: 10001, max: 25000 },
  { id: "25p", label: `Above ${formatPrice(25000)}`, min: 25001, max: null },
] as const;

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL"];

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

export function Listing({ categorySlug, subSlug }: { categorySlug?: string; subSlug?: string }) {
  const catalog = useCatalog();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);

  const top = categorySlug ? categoryBySlug(catalog, categorySlug) : undefined;
  const sub = subSlug ? categoryBySlug(catalog, subSlug) : undefined;
  const scope = sub ?? top;

  const f = {
    occasions: list(params.get("occasion")),
    colours: list(params.get("colour")),
    fabrics: list(params.get("fabric")),
    sizes: list(params.get("size")),
    price: params.get("price"),
    inStockOnly: params.get("instock") === "1",
    sort: (params.get("sort") as SortKey) || "featured",
    q: params.get("q") ?? "",
  };
  const price = PRICES.find((p) => p.id === f.price);

  const scoped = useMemo(() => {
    const ids = scope ? descendantIds(catalog, scope.id) : null;
    return publicProducts(catalog).filter((p) => !ids || ids.has(p.categoryId));
  }, [catalog, scope]);

  const products = useMemo(
    () =>
      filterProducts(catalog, {
        categoryIds: scope ? descendantIds(catalog, scope.id) : null,
        occasions: f.occasions,
        colours: f.colours,
        fabrics: f.fabrics,
        sizes: f.sizes,
        minPrice: price?.min ?? null,
        maxPrice: price?.max ?? null,
        inStockOnly: f.inStockOnly,
        q: f.q,
        sort: f.sort,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalog, scope, params],
  );

  const colours = uniqueColours(scoped);
  const fabrics = uniqueFabrics(scoped);
  const sizes = [...new Set(scoped.flatMap((p) => p.variants.map((v) => v.size)).filter(Boolean) as string[])].sort(
    (a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b),
  );
  const occasions = catalog.occasions;

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    const qs = next.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };
  const toggleIn = (key: string, values: string[], v: string) =>
    update({ [key]: (values.includes(v) ? values.filter((x) => x !== v) : [...values, v]).join(",") || null });

  const activeChips = [
    ...f.occasions.map((v) => ({ label: occasions.find((o) => o.slug === v)?.name ?? v, clear: () => toggleIn("occasion", f.occasions, v) })),
    ...f.colours.map((v) => ({ label: v, clear: () => toggleIn("colour", f.colours, v) })),
    ...f.fabrics.map((v) => ({ label: v, clear: () => toggleIn("fabric", f.fabrics, v) })),
    ...f.sizes.map((v) => ({ label: `Size ${v}`, clear: () => toggleIn("size", f.sizes, v) })),
    ...(price ? [{ label: price.label, clear: () => update({ price: null }) }] : []),
    ...(f.inStockOnly ? [{ label: "In stock", clear: () => update({ instock: null }) }] : []),
    ...(f.q ? [{ label: `“${f.q}”`, clear: () => update({ q: null }) }] : []),
  ];
  const clearAll = () => update({ occasion: null, colour: null, fabric: null, size: null, price: null, instock: null, q: null });

  const occasionTitle = f.occasions.length === 1 ? occasions.find((o) => o.slug === f.occasions[0]) : undefined;
  const title = scope?.name ?? occasionTitle?.name ?? (f.q ? `Results for “${f.q}”` : "Shop everything");
  const intro = scope?.description ?? occasionTitle?.blurb ?? "Sarees and dresses, all in one place.";
  const children = top ? childCategories(catalog, top.id) : [];

  const filtersUi = (
    <div className="flex flex-col gap-7">
      <FilterGroup title="Occasion & mood">
        <div className="flex flex-wrap gap-2">
          {occasions.map((o) => (
            <Chip key={o.id} active={f.occasions.includes(o.slug)} onClick={() => toggleIn("occasion", f.occasions, o.slug)}>
              {o.name}
            </Chip>
          ))}
        </div>
      </FilterGroup>
      <FilterGroup title="Price">
        <div className="flex flex-col gap-1">
          {PRICES.map((p) => (
            <CheckRow key={p.id} checked={f.price === p.id} onClick={() => update({ price: f.price === p.id ? null : p.id })} radio>
              {p.label}
            </CheckRow>
          ))}
        </div>
      </FilterGroup>
      {colours.length > 0 && (
        <FilterGroup title="Colour">
          <div className="flex flex-wrap gap-2">
            {colours.map((c) => (
              <Chip key={c.name} active={f.colours.includes(c.name)} onClick={() => toggleIn("colour", f.colours, c.name)}>
                <span aria-hidden className="size-4 rounded-full border border-ink/15" style={{ background: c.hex ?? undefined }} />
                {c.name}
              </Chip>
            ))}
          </div>
        </FilterGroup>
      )}
      {fabrics.length > 0 && (
        <FilterGroup title="Fabric">
          <div className="flex flex-wrap gap-2">
            {fabrics.map((fb) => (
              <Chip key={fb} active={f.fabrics.includes(fb)} onClick={() => toggleIn("fabric", f.fabrics, fb)}>
                {fb}
              </Chip>
            ))}
          </div>
        </FilterGroup>
      )}
      {sizes.length > 0 && (
        <FilterGroup title="Size (dresses)">
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => (
              <Chip key={s} active={f.sizes.includes(s)} onClick={() => toggleIn("size", f.sizes, s)} className="min-w-14 justify-center">
                {s}
              </Chip>
            ))}
          </div>
        </FilterGroup>
      )}
      <FilterGroup title="Availability">
        <CheckRow checked={f.inStockOnly} onClick={() => update({ instock: f.inStockOnly ? null : "1" })}>
          Hide sold-out pieces
        </CheckRow>
      </FilterGroup>
    </div>
  );

  return (
    <div className="container-page pt-6 md:pt-10">
      <nav aria-label="Breadcrumb" className="mb-4 text-[0.92rem] text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link href="/" className="hover:text-ink hover:underline">Home</Link></li>
          <li aria-hidden>/</li>
          <li>{top ? <Link href="/shop" className="hover:text-ink hover:underline">Shop</Link> : <span aria-current="page">Shop</span>}</li>
          {top && (
            <>
              <li aria-hidden>/</li>
              <li>{sub ? <Link href={`/shop/${top.slug}`} className="hover:text-ink hover:underline">{top.name}</Link> : <span aria-current="page">{top.name}</span>}</li>
            </>
          )}
          {sub && (
            <>
              <li aria-hidden>/</li>
              <li aria-current="page">{sub.name}</li>
            </>
          )}
        </ol>
      </nav>

      <header className="mb-6 md:mb-8">
        <h1 className="text-[2.2rem] md:text-[3.2rem]">{sub && top ? `${sub.name} ${top.name.toLowerCase()}` : title}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground md:text-lg">{intro}</p>
      </header>

      {top && children.length > 0 && (
        <ul className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" aria-label={`${top.name} categories`}>
          <li>
            <Link href={`/shop/${top.slug}${params.toString() ? `?${params}` : ""}`} aria-current={!sub ? "page" : undefined} className="inline-flex h-11 shrink-0 items-center rounded-full border px-4 whitespace-nowrap aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-ivory">
              All {top.name.toLowerCase()}
            </Link>
          </li>
          {children.map((c) => (
            <li key={c.id}>
              <Link href={`/shop/${top.slug}/${c.slug}${params.toString() ? `?${params}` : ""}`} aria-current={sub?.id === c.id ? "page" : undefined} className="inline-flex h-11 shrink-0 items-center rounded-full border px-4 whitespace-nowrap hover:border-ink aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-ivory">
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="md:grid md:grid-cols-[15rem_1fr] md:gap-10 lg:grid-cols-[17rem_1fr]">
        <aside className="hidden md:block" aria-label="Filters">
          <div className="sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto pb-8 pr-2">{filtersUi}</div>
        </aside>

        <section aria-label="Products">
          <div className="sticky top-16 z-30 -mx-4 mb-4 flex items-center gap-2 border-b bg-background/95 px-4 py-2.5 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:py-0">
            <Button variant="outline" size="lg" className="md:hidden" onClick={() => setSheetOpen(true)}>
              <SlidersHorizontal aria-hidden /> Filters
              {activeChips.length > 0 && <span className="grid size-6 place-items-center rounded-full bg-madder text-xs text-primary-foreground">{activeChips.length}</span>}
            </Button>
            <p className="mr-auto min-w-0 truncate text-[0.95rem] text-muted-foreground" aria-live="polite">
              {products.length} {products.length === 1 ? "piece" : "pieces"}
            </p>
            <label className="flex min-w-0 items-center gap-2 text-[0.95rem]">
              <span className="hidden sm:inline text-muted-foreground">Sort</span>
              <select
                value={f.sort}
                onChange={(e) => update({ sort: e.target.value === "featured" ? null : e.target.value })}
                className="h-11 w-[8.75rem] rounded-lg border bg-card px-2.5 text-[0.95rem] sm:w-auto sm:px-3 sm:pr-8"
                aria-label="Sort products"
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </label>
          </div>

          {activeChips.length > 0 && (
            <div className="mb-5 flex flex-wrap items-center gap-2">
              {activeChips.map((c) => (
                <button key={c.label} type="button" onClick={c.clear} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-accent pl-3.5 pr-2.5 text-[0.92rem] text-accent-foreground hover:bg-accent/70">
                  {c.label} <X className="size-4" aria-hidden />
                  <span className="sr-only">— remove filter</span>
                </button>
              ))}
              <button type="button" onClick={clearAll} className="h-10 px-2 text-[0.92rem] font-medium underline underline-offset-4">
                Clear all
              </button>
            </div>
          )}

          {products.length > 0 ? (
            <ul className="grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-3 md:gap-x-6">
              {products.map((p, i) => (
                <li key={p.id}>
                  <ProductCard product={p} priority={i < 4} sizes="(min-width: 1024px) 26vw, (min-width: 768px) 35vw, 50vw" />
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed p-10 text-center">
              <p className="font-display text-2xl">Nothing here just yet.</p>
              <p className="mx-auto mt-2 max-w-md text-muted-foreground">
                Try removing a filter — or tell us what you&rsquo;re looking for. We often have pieces that aren&rsquo;t online yet.
              </p>
              <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
                {activeChips.length > 0 && (
                  <Button variant="outline" size="xl" onClick={clearAll}>Clear filters</Button>
                )}
                <WhatsAppButton source="contact" message={`Hi Selvora! I'm looking for ${title.toLowerCase()}${f.q ? ` (${f.q})` : ""}. Do you have anything?`}>
                  Ask us on WhatsApp
                </WhatsAppButton>
              </div>
            </div>
          )}
        </section>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="max-h-[88dvh] rounded-t-2xl bg-background p-0">
          <SheetHeader className="border-b px-5 py-4">
            <SheetTitle className="font-display text-2xl">Filters</SheetTitle>
          </SheetHeader>
          <div className="overflow-y-auto px-5 py-5">{filtersUi}</div>
          <SheetFooter className="flex-row gap-3 border-t px-5 py-4" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
            <Button variant="outline" size="xl" className="flex-1" onClick={clearAll}>Clear</Button>
            <Button size="xl" className="flex-[2]" onClick={() => setSheetOpen(false)}>
              Show {products.length} {products.length === 1 ? "piece" : "pieces"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-[0.8rem] font-medium uppercase tracking-[0.14em] text-muted-foreground">{title}</legend>
      {children}
    </fieldset>
  );
}

function Chip({ active, onClick, children, className }: { active: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-full border bg-card px-3.5 text-[0.92rem] transition hover:border-ink",
        active && "border-ink bg-ink text-ivory hover:border-ink",
        className,
      )}
    >
      {children}
    </button>
  );
}

function CheckRow({ checked, onClick, children, radio }: { checked: boolean; onClick: () => void; children: React.ReactNode; radio?: boolean }) {
  return (
    <button type="button" role={radio ? "radio" : "checkbox"} aria-checked={checked} onClick={onClick} className="flex min-h-11 items-center gap-3 rounded-md text-left text-[0.98rem]">
      <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center border-2 transition", radio ? "rounded-full" : "rounded", checked ? "border-madder bg-madder text-primary-foreground" : "border-input bg-card")}>
        {checked && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      {children}
    </button>
  );
}
