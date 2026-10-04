"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useDeferredValue, useId, useMemo, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useCatalog } from "@/components/store/catalog-provider";
import { formatPrice } from "@/config/site";
import { categoryPath, coverImage, productUrl, publicProducts, searchText } from "@/lib/catalog/selectors";
import { cn } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp";

const POPULAR = ["Kanjivaram", "Cotton", "Lehenga", "Bridal", "Pastel", "Anarkali", "Office"];

export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const catalog = useCatalog();
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const dq = useDeferredValue(q.trim().toLowerCase());

  const results = useMemo(() => {
    if (!dq) return [];
    const words = dq.split(/\s+/);
    return publicProducts(catalog)
      .map((p) => ({ p, text: searchText(catalog, p), name: p.name.toLowerCase() }))
      .filter((x) => words.every((w) => x.text.includes(w)))
      .sort((a, b) => Number(b.name.includes(dq)) - Number(a.name.includes(dq)))
      .slice(0, 6)
      .map((x) => x.p);
  }, [catalog, dq]);

  const cats = useMemo(
    () => (dq ? catalog.categories.filter((c) => c.isActive && c.name.toLowerCase().includes(dq)).slice(0, 3) : []),
    [catalog, dq],
  );

  const go = (href: string) => {
    onOpenChange(false);
    setQ("");
    router.push(href);
  };

  const submit = () => {
    if (results[active] && q) return go(productUrl(results[active]));
    if (q.trim()) go(`/shop?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-0 max-w-none translate-y-0 gap-0 rounded-none p-0 sm:top-20 sm:max-w-2xl sm:rounded-2xl max-sm:h-dvh max-sm:max-w-full max-sm:ring-0"
      >
        <DialogTitle className="sr-only">Search Selvora</DialogTitle>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex items-center gap-2 border-b px-4"
        >
          <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              }
            }}
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls={listId}
            aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
            aria-autocomplete="list"
            placeholder="Search sarees, dresses, fabrics…"
            className="h-16 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground"
            enterKeyHint="search"
          />
          <button type="button" onClick={() => onOpenChange(false)} className="grid size-11 place-items-center rounded-full hover:bg-muted" aria-label="Close search">
            <X className="size-5" />
          </button>
        </form>

        <div className="max-h-[70dvh] overflow-y-auto p-4 max-sm:max-h-none max-sm:flex-1">
          {!dq && (
            <div>
              <p className="mb-3 text-[0.8rem] uppercase tracking-[0.16em] text-muted-foreground">Popular right now</p>
              <ul className="flex flex-wrap gap-2">
                {POPULAR.map((t) => (
                  <li key={t}>
                    <button type="button" onClick={() => setQ(t)} className="h-11 rounded-full border px-4 hover:border-ink">
                      {t}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mb-3 mt-6 text-[0.8rem] uppercase tracking-[0.16em] text-muted-foreground">Shop by occasion</p>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {catalog.occasions.filter((o) => o.kind === "occasion").map((o) => (
                  <li key={o.id}>
                    <button type="button" onClick={() => go(`/shop?occasion=${o.slug}`)} className="flex h-12 w-full items-center justify-between rounded-lg bg-muted px-4 text-left hover:bg-sand">
                      {o.name} <ArrowRight className="size-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {dq && cats.length > 0 && (
            <ul className="mb-3 flex flex-wrap gap-2">
              {cats.map((c) => {
                const path = categoryPath(catalog, c.id);
                const href = `/shop/${path.map((x) => x.slug).join("/")}`;
                return (
                  <li key={c.id}>
                    <button type="button" onClick={() => go(href)} className="h-10 rounded-full bg-accent px-4 text-accent-foreground">
                      {path.map((x) => x.name).join(" · ")}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {dq && (
            <ul id={listId} role="listbox" aria-label="Suggestions" className="flex flex-col">
              {results.map((p, i) => {
                const img = coverImage(p);
                return (
                  <li key={p.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                    <button
                      type="button"
                      onMouseEnter={() => setActive(i)}
                      onClick={() => go(productUrl(p))}
                      className={cn("flex w-full items-center gap-4 rounded-lg p-2 text-left", i === active && "bg-muted")}
                    >
                      <span className="relative h-20 w-16 shrink-0 overflow-hidden rounded-md bg-sand">
                        {img && <Image src={img.urlSm ?? img.url} alt="" fill sizes="64px" className="object-cover" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-lg">{p.name}</span>
                        <span className="block text-sm text-muted-foreground">
                          {categoryPath(catalog, p.categoryId).map((c) => c.name).join(" · ")} · {formatPrice(p.price)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
              {results.length === 0 && (
                <li className="py-8 text-center text-muted-foreground">
                  Nothing matches “{q}” yet — try a fabric or colour, or{" "}
                  <a className="text-madder underline" href={waLink(`Hi Selvora! I'm looking for: ${q}`)} target="_blank" rel="noopener noreferrer">
                    ask us on WhatsApp
                  </a>
                  .
                </li>
              )}
            </ul>
          )}
          {dq && results.length > 0 && (
            <button type="button" onClick={() => go(`/shop?q=${encodeURIComponent(q.trim())}`)} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-lg border font-medium hover:border-ink">
              See all results for “{q.trim()}” <ArrowRight className="size-4" aria-hidden />
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
