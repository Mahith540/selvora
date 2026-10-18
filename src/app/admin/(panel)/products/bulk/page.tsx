"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowDown, ArrowLeft, ArrowUp, Check, ExternalLink, ImagePlus, Loader2, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { PageTitle } from "@/components/admin/shell";
import { useCatalog } from "@/components/store/catalog-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { revalidateStore } from "@/lib/admin/actions";
import { groupKey, guessCategory, parsePhotoName, sortByRole, titleCase, type PhotoRole } from "@/lib/admin/bulk";
import { slugify } from "@/lib/admin/mutate";
import { uploadImage } from "@/lib/admin/upload";
import { childCategories, topCategories } from "@/lib/catalog/selectors";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface Photo {
  id: string;
  file: File;
  preview: string;
  role: PhotoRole;
  name: string;
  isAi: boolean;
}

interface Group {
  key: string;
  name: string;
  /** Name generated from the file names — lets us keep improving it until the owner edits it. */
  autoName: string;
  categoryId: string;
  price: string;
  colour: string;
  colourHex: string;
  sizes: string;
  published: boolean;
  featured: boolean;
  photos: Photo[];
  status: "idle" | "uploading" | "done" | "error";
  message?: string;
  productId?: string;
  slug?: string;
}

const ROLE_LABEL: Record<PhotoRole, string> = { front: "Front", pallu: "Pallu", blouse: "Blouse", other: "Photo" };

export default function BulkAddPage() {
  const catalog = useCatalog();
  const [groups, setGroups] = useState<Group[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const previews = useRef(new Set<string>());

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const tops = topCategories(catalog);
  const update = (key: string, patch: Partial<Group>) => setGroups((gs) => gs.map((g) => (g.key === key ? { ...g, ...patch } : g)));

  function addFiles(list: FileList | File[]) {
    const files = [...list].filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;
    // Side effects (object URLs, ids) happen once, here — the state updater below stays pure.
    const incoming = files.map((file) => {
      const { base, role } = parsePhotoName(file.name);
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      const photo: Photo = { id: crypto.randomUUID(), file, preview, role, name: file.name, isAi: false };
      return { key: groupKey(base) || file.name.toLowerCase(), base, photo };
    });
    setGroups((current) => {
      const next = current.map((g) => ({ ...g, photos: [...g.photos] }));
      for (const { key, base, photo } of incoming) {
        const existing = next.find((g) => g.key === key && g.status !== "done");
        if (existing) {
          existing.photos = sortByRole([...existing.photos, photo]);
          // Prefer the most complete spelling (e.g. "… Border Saree" over "… Border") unless the name was edited
          if (titleCase(base).length > existing.name.length && existing.name === existing.autoName) existing.name = existing.autoName = titleCase(base);
        } else {
          const name = titleCase(base);
          next.push({
            key, name, autoName: name, categoryId: guessCategory(name, catalog.categories), price: "", colour: "", colourHex: "#8e2b36",
            sizes: "", published: true, featured: false, photos: [photo], status: "idle",
          });
        }
      }
      return next;
    });
  }

  function movePhoto(photoId: string, fromKey: string, toKey: string) {
    setGroups((gs) => {
      const photo = gs.find((g) => g.key === fromKey)?.photos.find((p) => p.id === photoId);
      if (!photo) return gs;
      return gs
        .map((g) => {
          if (g.key === fromKey) return { ...g, photos: g.photos.filter((p) => p.id !== photoId) };
          if (g.key === toKey) return { ...g, photos: sortByRole([...g.photos, photo]) };
          return g;
        })
        .filter((g) => g.photos.length > 0 || g.status === "done");
    });
  }

  function shiftPhoto(key: string, index: number, delta: number) {
    setGroups((gs) =>
      gs.map((g) => {
        if (g.key !== key) return g;
        const j = index + delta;
        if (j < 0 || j >= g.photos.length) return g;
        const photos = [...g.photos];
        [photos[index], photos[j]] = [photos[j], photos[index]];
        return { ...g, photos };
      }),
    );
  }

  const removePhoto = (key: string, id: string) =>
    setGroups((gs) => gs.map((g) => (g.key === key ? { ...g, photos: g.photos.filter((p) => p.id !== id) } : g)).filter((g) => g.photos.length > 0 || g.status === "done"));

  // ---- validation (live)
  const problems = useMemo(() => {
    const out: Record<string, string[]> = {};
    const existingNames = new Map(catalog.products.map((p) => [p.name.trim().toLowerCase(), p.name]));
    const existingSlugs = new Map(catalog.products.map((p) => [p.slug, p.name]));
    const pending = groups.filter((g) => g.status !== "done");
    for (const g of pending) {
      const list: string[] = [];
      const n = g.name.trim().toLowerCase();
      if (!n) list.push("Add a name");
      else if (existingNames.has(n)) list.push(`“${existingNames.get(n)}” already exists — add the colour to the name, e.g. “${g.name.trim()} – ${g.colour.trim() || "Red"}”`);
      else if (pending.some((o) => o !== g && o.name.trim().toLowerCase() === n)) list.push("Another saree in this batch has the same name — add the colour to tell them apart");
      else if (existingSlugs.has(slugify(g.name))) list.push(`Too close to “${existingSlugs.get(slugify(g.name))}” — add the colour to the name, e.g. “${g.name.trim()} – ${g.colour.trim() || "Red"}”`);
      if (!g.categoryId) list.push("Choose a category");
      if (!g.price || Number(g.price) <= 0) list.push("Set a price");
      if (!g.photos.length) list.push("Add at least one photo");
      if (list.length) out[g.key] = list;
    }
    return out;
  }, [groups, catalog.products]);

  const pending = groups.filter((g) => g.status !== "done");
  const ready = pending.length > 0 && Object.keys(problems).length === 0;
  const loners = pending.filter((g) => g.photos.length === 1);

  async function uploadAll() {
    const sb = getBrowserSupabase();
    if (!sb || !ready) return;
    setBusy(true);
    let ok = 0;
    for (const g of pending) {
      update(g.key, { status: "uploading", message: "Uploading photos…" });
      try {
        const id = crypto.randomUUID();
        const slug = slugify(g.name);
        const uploaded = [];
        for (const [i, p] of g.photos.entries()) {
          update(g.key, { message: `Uploading photo ${i + 1} of ${g.photos.length}…` });
          uploaded.push({ up: await uploadImage(p.file, `products/${id}`), p });
        }
        update(g.key, { message: "Saving…" });
        const { error: pErr } = await sb.from("products").insert({
          id, slug, name: g.name.trim(), category_id: g.categoryId, price: Math.round(Number(g.price)),
          stock_status: "in_stock", is_featured: g.featured, is_published: g.published,
          tags: g.name.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && w !== "saree"),
        });
        if (pErr) throw pErr;
        const { error: iErr } = await sb.from("product_images").insert(
          uploaded.map(({ up, p }, i) => ({
            id: crypto.randomUUID(), product_id: id, url: up.url, url_md: up.urlMd, url_sm: up.urlSm, storage_path: up.storagePath,
            alt: `${g.name.trim()} — ${p.isAi ? "AI-generated model" : ROLE_LABEL[p.role].toLowerCase()}`, sort: i, is_cover: i === 0, is_ai: p.isAi,
          })),
        );
        if (iErr) throw iErr;
        const sizes = g.sizes.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
        const { error: vErr } = await sb.from("product_variants").insert(
          (sizes.length ? sizes : [null]).map((size) => ({
            product_id: id, colour: g.colour.trim() || null, colour_hex: g.colour.trim() ? g.colourHex : null, size, stock_status: "in_stock",
          })),
        );
        if (vErr) throw vErr;
        update(g.key, { status: "done", message: undefined, productId: id, slug });
        ok++;
      } catch (e) {
        update(g.key, { status: "error", message: (e as Error).message });
      }
    }
    await revalidateStore().catch(() => undefined);
    setBusy(false);
    if (ok) toast.success(`${ok} ${ok === 1 ? "product" : "products"} added — live on the store now`);
  }

  const categoryOptions = tops.map((t) => (
    <optgroup key={t.id} label={t.name}>
      {childCategories(catalog, t.id).map((c) => (
        <option key={c.id} value={c.id}>{c.name}</option>
      ))}
      <option value={t.id}>{t.name} (general)</option>
    </optgroup>
  ));

  return (
    <div className="pb-28">
      <Link href="/admin/products" className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "mb-2")}>
        <ArrowLeft aria-hidden /> Products
      </Link>
      <PageTitle
        title="Bulk add products"
        description="Drop all your photos at once. Photos are grouped by file name — “Patola F.png”, “Patola P.png” and “Patola B.png” become one saree with front, pallu and blouse in that order."
      />

      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
        className={cn("flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed bg-card p-8 text-center transition", dragOver && "border-madder bg-accent")}
      >
        <ImagePlus className="size-10 text-madder" aria-hidden />
        <p className="text-lg font-medium">Drag all your photos here</p>
        <p className="max-w-lg text-sm text-muted-foreground">
          Tip: name files like <code className="rounded bg-muted px-1">Saree name F</code> (front), <code className="rounded bg-muted px-1">P</code> (pallu), <code className="rounded bg-muted px-1">B</code> (blouse). Photos are resized and compressed automatically.
        </p>
        <Button size="xl" className="mt-2" onClick={() => inputRef.current?.click()}>Choose photos</Button>
        <input ref={inputRef} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
      </div>

      {loners.length > 0 && (
        <p className="mt-4 flex gap-2 rounded-xl border border-zari bg-[#fbf3e1] p-3 text-[0.95rem]">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
          <span>
            <strong>{loners.length} {loners.length === 1 ? "saree has" : "sarees have"} only one photo</strong> ({loners.map((g) => g.name).join(", ")}). If a photo belongs with another saree, use “Move to…” under it.
          </span>
        </p>
      )}

      <ul className="mt-6 flex flex-col gap-4">
        {groups.map((g) => {
          const errs = problems[g.key] ?? [];
          const done = g.status === "done";
          return (
            <li key={g.key} className={cn("rounded-2xl border bg-card p-4 md:p-5", done && "border-success/50 bg-[#f1f7f2]", g.status === "error" && "border-destructive")}>
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  {done ? (
                    <p className="flex items-center gap-2 font-display text-xl"><Check className="size-5 text-success" aria-hidden /> {g.name}</p>
                  ) : (
                    <input value={g.name} onChange={(e) => update(g.key, { name: e.target.value })} aria-label="Product name" className="h-12 w-full rounded-lg border bg-background px-3 font-display text-xl" />
                  )}
                  {g.message && <p className={cn("mt-1 flex items-center gap-2 text-sm", g.status === "error" ? "text-destructive" : "text-muted-foreground")}>{g.status === "uploading" && <Loader2 className="size-4 animate-spin" aria-hidden />}{g.message}</p>}
                </div>
                {done ? (
                  <div className="flex gap-2">
                    <a href={`/product/${g.slug}`} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", size: "lg" })}><ExternalLink aria-hidden /> View</a>
                    <Link href={`/admin/products/${g.productId}`} className={buttonVariants({ variant: "outline", size: "lg" })}>Add details</Link>
                  </div>
                ) : (
                  <button type="button" disabled={busy} onClick={() => setGroups((gs) => gs.filter((x) => x.key !== g.key))} className="grid size-11 place-items-center rounded-lg text-destructive hover:bg-destructive/10 disabled:opacity-40" aria-label={`Remove ${g.name}`}>
                    <Trash2 className="size-5" />
                  </button>
                )}
              </div>

              {!done && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="flex flex-col gap-1 text-sm font-medium">Category
                    <select value={g.categoryId} onChange={(e) => update(g.key, { categoryId: e.target.value })} className={cn("h-11 rounded-lg border bg-background px-2 text-base font-normal", !g.categoryId && "border-destructive")}>
                      <option value="">Choose…</option>
                      {categoryOptions}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium">Price (₹)
                    <input inputMode="numeric" value={g.price} onChange={(e) => update(g.key, { price: e.target.value.replace(/\D/g, "") })} placeholder="e.g. 4500" className={cn("h-11 rounded-lg border bg-background px-3 text-base font-normal", !g.price && "border-destructive")} />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium">Colour
                    <span className="flex gap-2">
                      <input type="color" value={g.colourHex} onChange={(e) => update(g.key, { colourHex: e.target.value })} aria-label="Colour swatch" className="h-11 w-12 shrink-0 cursor-pointer rounded-lg border bg-card p-1" />
                      <input value={g.colour} onChange={(e) => update(g.key, { colour: e.target.value })} placeholder="e.g. Royal blue" className="h-11 min-w-0 flex-1 rounded-lg border bg-background px-3 text-base font-normal" />
                    </span>
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium">Sizes <span className="font-normal text-muted-foreground">(dresses only)</span>
                    <input value={g.sizes} onChange={(e) => update(g.key, { sizes: e.target.value })} placeholder="e.g. L, XL" className="h-11 rounded-lg border bg-background px-3 text-base font-normal" />
                  </label>
                  <label className="flex items-center gap-2 text-[0.95rem]"><input type="checkbox" checked={g.published} onChange={(e) => update(g.key, { published: e.target.checked })} className="size-5 accent-[var(--primary)]" /> Visible on store</label>
                  <label className="flex items-center gap-2 text-[0.95rem]"><input type="checkbox" checked={g.featured} onChange={(e) => update(g.key, { featured: e.target.checked })} className="size-5 accent-[var(--primary)]" /> Feature on homepage</label>
                </div>
              )}

              <ul className="mt-4 flex gap-3 overflow-x-auto pb-1">
                {g.photos.map((p, i) => (
                  <li key={p.id} className="w-36 shrink-0 overflow-hidden rounded-xl border bg-background">
                    <div className="relative aspect-[3/4] bg-sand">
                      {/* eslint-disable-next-line @next/next/no-img-element -- local preview (blob:) */}
                      <img src={p.preview} alt="" className="absolute inset-0 size-full object-cover" />
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-card/90 px-2 py-0.5 text-xs font-semibold">{i === 0 ? "Cover" : ROLE_LABEL[p.role]}</span>
                      {p.isAi && <span className="absolute bottom-1.5 left-1.5 rounded-full bg-ink/80 px-2 py-0.5 text-xs font-semibold text-ivory">AI model</span>}
                    </div>
                    <p className="truncate px-2 pt-1.5 text-xs text-muted-foreground" title={p.name}>{p.name}</p>
                    {!done && (
                      <div className="flex flex-col gap-1 p-2">
                        <div className="flex items-center">
                          <button type="button" disabled={i === 0 || busy} onClick={() => shiftPhoto(g.key, i, -1)} className="grid size-9 place-items-center rounded-md hover:bg-muted disabled:opacity-30" aria-label="Move earlier"><ArrowUp className="size-4 -rotate-90" /></button>
                          <button type="button" disabled={i === g.photos.length - 1 || busy} onClick={() => shiftPhoto(g.key, i, 1)} className="grid size-9 place-items-center rounded-md hover:bg-muted disabled:opacity-30" aria-label="Move later"><ArrowDown className="size-4 -rotate-90" /></button>
                          <button type="button" disabled={busy} onClick={() => removePhoto(g.key, p.id)} className="ml-auto grid size-9 place-items-center rounded-md text-destructive hover:bg-destructive/10" aria-label="Remove photo"><X className="size-4" /></button>
                        </div>
                        <label className="flex items-center gap-1.5 text-xs">
                          <input type="checkbox" checked={p.isAi} onChange={(e) => update(g.key, { photos: g.photos.map((x) => (x.id === p.id ? { ...x, isAi: e.target.checked } : x)) })} className="size-4 accent-[var(--primary)]" /> AI model photo
                        </label>
                        {groups.filter((o) => o.status !== "done").length > 1 && (
                          <select value="" disabled={busy} onChange={(e) => e.target.value && movePhoto(p.id, g.key, e.target.value)} aria-label="Move this photo to another saree" className="h-9 rounded-md border bg-card px-1 text-xs">
                            <option value="">Move to…</option>
                            {groups.filter((o) => o.key !== g.key && o.status !== "done").map((o) => <option key={o.key} value={o.key}>{o.name}</option>)}
                          </select>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>

              {!done && errs.length > 0 && (
                <ul className="mt-3 space-y-1 text-sm text-destructive">
                  {errs.map((e) => <li key={e} className="flex gap-1.5"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />{e}</li>)}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      {groups.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 backdrop-blur lg:left-64">
          <div className="flex flex-wrap items-center justify-end gap-3 px-4 py-3 md:px-8">
            <p className="mr-auto text-[0.95rem] text-muted-foreground">
              {pending.length} to add · {groups.reduce((n, g) => n + (g.status === "done" ? 0 : g.photos.length), 0)} photos
              {pending.length > 0 && !ready && <span className="text-destructive"> · fix the red items first</span>}
            </p>
            {groups.some((g) => g.status === "done") && (
              <Button variant="ghost" size="xl" disabled={busy} onClick={() => setGroups((gs) => gs.filter((g) => g.status !== "done"))}>Clear finished</Button>
            )}
            <Button size="xl" disabled={!ready || busy} onClick={uploadAll} className="min-w-44">
              {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Upload aria-hidden />}
              {busy ? "Uploading…" : `Upload all (${pending.length})`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
