"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, ExternalLink, Loader2, Plus, Trash2, X } from "lucide-react";
import { ImageManager, type EditableImage } from "@/components/admin/image-manager";
import { StockToggle } from "@/components/admin/stock-toggle";
import { useCatalog } from "@/components/store/catalog-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { mutate, slugify } from "@/lib/admin/mutate";
import { deleteImage } from "@/lib/admin/upload";
import { childCategories, topCategories } from "@/lib/catalog/selectors";
import { getBrowserSupabase } from "@/lib/supabase/client";
import type { Product, StockStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const SIZE_PRESETS = ["XS", "S", "M", "L", "XL", "XXL", "Free size"];

interface Colour { name: string; hex: string }

export function ProductForm({ product }: { product?: Product }) {
  const catalog = useCatalog();
  const router = useRouter();
  const isNew = !product;
  const [id] = useState(() => product?.id ?? crypto.randomUUID());

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [compareAt, setCompareAt] = useState(product?.compareAtPrice ? String(product.compareAtPrice) : "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [fabric, setFabric] = useState(product?.fabric ?? "");
  const [fabricStory, setFabricStory] = useState(product?.fabricStory ?? "");
  const [care, setCare] = useState(product?.care ?? "");
  const [styling, setStyling] = useState(product?.stylingTips ?? "");
  const [draping, setDraping] = useState(product?.drapingGuide ?? "");
  const [tags, setTags] = useState(product?.tags.join(", ") ?? "");
  const [stock, setStock] = useState<StockStatus>(product?.stockStatus ?? "in_stock");
  const [featured, setFeatured] = useState(product?.isFeatured ?? false);
  const [published, setPublished] = useState(product?.isPublished ?? true);
  const [occasionIds, setOccasionIds] = useState<string[]>(product?.occasionIds ?? []);
  const [images, setImages] = useState<EditableImage[]>(
    product?.images.map((i) => ({ key: i.id, id: i.id, url: i.url, urlMd: i.urlMd, urlSm: i.urlSm, storagePath: i.storagePath ?? null, alt: i.alt, isCover: i.isCover, isAi: Boolean(i.isAi) })) ?? [],
  );
  const [colours, setColours] = useState<Colour[]>(() => {
    const m = new Map<string, string>();
    product?.variants.forEach((v) => v.colour && m.set(v.colour, v.colourHex ?? "#999999"));
    return [...m.entries()].map(([n, h]) => ({ name: n, hex: h }));
  });
  const [sizes, setSizes] = useState<string[]>(() => [...new Set(product?.variants.map((v) => v.size).filter(Boolean) as string[])]);
  const [variantStock, setVariantStock] = useState<Record<string, StockStatus>>(() =>
    Object.fromEntries(product?.variants.map((v) => [`${v.colour ?? ""}|${v.size ?? ""}`, v.stockStatus]) ?? []),
  );
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [removedPaths, setRemovedPaths] = useState<string[]>([]);

  const tops = topCategories(catalog);
  const selectedTop = useMemo(() => {
    const c = catalog.categories.find((x) => x.id === categoryId);
    return c?.parentId ? catalog.categories.find((x) => x.id === c.parentId) : c;
  }, [catalog.categories, categoryId]);
  const isSaree = selectedTop?.slug === "sarees";

  const variantRows = useMemo(() => {
    const cs: (string | null)[] = colours.length ? colours.map((c) => c.name) : [null];
    const ss: (string | null)[] = sizes.length ? sizes : [null];
    return cs.flatMap((c) => ss.map((s) => ({ colour: c, size: s, key: `${c ?? ""}|${s ?? ""}` })));
  }, [colours, sizes]);

  const onImagesChange = (next: EditableImage[]) => {
    const gone = images.filter((i) => !next.some((n) => n.key === i.key) && i.storagePath).map((i) => i.storagePath!);
    if (gone.length) setRemovedPaths((r) => [...r, ...gone]);
    setImages(next);
  };

  function validate() {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = "Give the product a name";
    const finalSlug = slug || slugify(name);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(finalSlug)) e.slug = "Use lowercase letters, numbers and dashes";
    else if (catalog.products.some((p) => p.slug === finalSlug && p.id !== id)) e.slug = "Another product already uses this link";
    if (!categoryId) e.category = "Choose a category";
    const pr = Number(price);
    if (!price || !Number.isFinite(pr) || pr < 0) e.price = "Enter a price in rupees";
    if (compareAt && (!Number.isFinite(Number(compareAt)) || Number(compareAt) <= pr)) e.compareAt = "Original price should be higher than the selling price";
    if (!images.length) e.images = "Add at least one photo";
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error("Please fix the highlighted fields");
      document.getElementById(`f-${Object.keys(e)[0]}`)?.focus();
    }
    return Object.keys(e).length === 0;
  }

  async function save() {
    if (!validate()) return;
    const sb = getBrowserSupabase();
    if (!sb) return;
    setSaving(true);
    try {
      const finalSlug = slug || slugify(name);
      const row = {
        id,
        slug: finalSlug,
        name: name.trim(),
        category_id: categoryId,
        price: Math.round(Number(price)),
        compare_at_price: compareAt ? Math.round(Number(compareAt)) : null,
        description: description.trim() || null,
        fabric: fabric.trim() || null,
        fabric_story: fabricStory.trim() || null,
        care: care.trim() || null,
        styling_tips: styling.trim() || null,
        draping_guide: isSaree ? draping.trim() || null : null,
        stock_status: stock,
        is_featured: featured,
        is_published: published,
        tags: tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
      };
      const ok = await mutate("Product saved", (c) => c.from("products").upsert(row), { silent: true });
      if (!ok) return;

      // Images: remove dropped rows, then upsert all in order
      const keepIds = images.map((i) => i.id).filter(Boolean) as string[];
      const del = sb.from("product_images").delete().eq("product_id", id);
      const { error: delErr } = keepIds.length ? await del.not("id", "in", `(${keepIds.join(",")})`) : await del;
      if (delErr) throw delErr;
      // Bulk upsert needs identical keys on every row, so new photos get an id up front.
      const imgRows = images.map((img, i) => ({
        id: img.id ?? crypto.randomUUID(),
        product_id: id,
        url: img.url,
        url_md: img.urlMd,
        url_sm: img.urlSm,
        storage_path: img.storagePath,
        alt: img.alt.trim() || name.trim(),
        sort: i,
        is_cover: img.isCover,
        is_ai: Boolean(img.isAi),
      }));
      const { error: imgErr } = await sb.from("product_images").upsert(imgRows);
      if (imgErr) throw imgErr;
      await Promise.all(removedPaths.map((p) => deleteImage(p)));

      // Variants: replace
      const { error: vDel } = await sb.from("product_variants").delete().eq("product_id", id);
      if (vDel) throw vDel;
      const { error: vIns } = await sb.from("product_variants").insert(
        variantRows.map((v) => ({
          product_id: id,
          colour: v.colour,
          colour_hex: v.colour ? colours.find((c) => c.name === v.colour)?.hex ?? null : null,
          size: v.size,
          stock_status: stock === "sold_out" ? "sold_out" : variantStock[v.key] ?? "in_stock",
        })),
      );
      if (vIns) throw vIns;

      // Occasions: replace
      const { error: oDel } = await sb.from("product_occasions").delete().eq("product_id", id);
      if (oDel) throw oDel;
      if (occasionIds.length) {
        const { error: oIns } = await sb.from("product_occasions").insert(occasionIds.map((o) => ({ product_id: id, occasion_id: o })));
        if (oIns) throw oIns;
      }

      toast.success(isNew ? "Product added — it's live on the store" : "Saved — the store is already updated");
      setRemovedPaths([]);
      if (isNew) router.replace(`/admin/products/${id}`);
      router.refresh();
    } catch (e) {
      toast.error("Save failed", { description: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    const sb = getBrowserSupabase();
    if (!sb || !product) return;
    const { data: imgs } = await sb.from("product_images").select("storage_path").eq("product_id", id);
    const ok = await mutate("Product deleted", (c) => c.from("products").delete().eq("id", id));
    if (ok) {
      await Promise.all((imgs ?? []).map((i) => deleteImage(i.storage_path)));
      router.replace("/admin/products");
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="pb-28"
      noValidate
    >
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link href="/admin/products" className={buttonVariants({ variant: "ghost", size: "lg" })}>
          <ArrowLeft aria-hidden /> Products
        </Link>
        <h1 className="mr-auto text-3xl">{isNew ? "Add a product" : name || "Edit product"}</h1>
        {!isNew && published && (
          <a href={`/product/${product.slug}`} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", size: "lg" })}>
            <ExternalLink aria-hidden /> View on store
          </a>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-6">
          <Card title="Photos" hint="The first photo (or the one marked Cover) is shown on product cards.">
            <ImageManager images={images} onChange={onImagesChange} folder={`products/${id}`} defaultAlt={name} />
            {errors.images && <FieldError id="f-images">{errors.images}</FieldError>}
          </Card>

          <Card title="Basics">
            <Field label="Product name" error={errors.name} id="f-name">
              <input
                id="f-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                className={inputCls(errors.name)}
                placeholder="e.g. Indigo Pochampally Ikkat"
              />
            </Field>
            <Field label="Web link" hint={`selvora…/product/${slug || "…"}`} error={errors.slug} id="f-slug">
              <input
                id="f-slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
                className={inputCls(errors.slug)}
              />
            </Field>
            <Field label="Category" error={errors.category} id="f-category">
              <select id="f-category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputCls(errors.category)}>
                <option value="">Choose…</option>
                {tops.map((t) => (
                  <optgroup key={t.id} label={t.name}>
                    <option value={t.id}>{t.name} (general)</option>
                    {childCategories(catalog, t.id).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Price (₹)" error={errors.price} id="f-price">
                <input id="f-price" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))} className={inputCls(errors.price)} placeholder="1890" />
              </Field>
              <Field label="Original price (₹)" hint="Optional — shows a discount" error={errors.compareAt} id="f-compareAt">
                <input id="f-compareAt" inputMode="numeric" value={compareAt} onChange={(e) => setCompareAt(e.target.value.replace(/[^\d]/g, ""))} className={inputCls(errors.compareAt)} />
              </Field>
            </div>
            <Field label="Description" id="f-description">
              <textarea id="f-description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={textareaCls} placeholder="Two or three warm lines, like you'd describe it to a friend." />
            </Field>
          </Card>

          <Card title="Fabric & story">
            <Field label="Fabric" id="f-fabric">
              <input id="f-fabric" value={fabric} onChange={(e) => setFabric(e.target.value)} className={inputCls()} placeholder="e.g. Pure silk, gold zari" />
            </Field>
            <Field label="Fabric story" hint="Where it comes from, who weaves it" id="f-story">
              <textarea id="f-story" rows={3} value={fabricStory} onChange={(e) => setFabricStory(e.target.value)} className={textareaCls} />
            </Field>
            <Field label="How to style it" id="f-styling">
              <textarea id="f-styling" rows={2} value={styling} onChange={(e) => setStyling(e.target.value)} className={textareaCls} />
            </Field>
            {isSaree && (
              <Field label="Draping guide" id="f-draping">
                <textarea id="f-draping" rows={3} value={draping} onChange={(e) => setDraping(e.target.value)} className={textareaCls} />
              </Field>
            )}
            <Field label="Care" id="f-care">
              <textarea id="f-care" rows={2} value={care} onChange={(e) => setCare(e.target.value)} className={textareaCls} />
            </Field>
          </Card>

          <Card title="Colours & sizes" hint="Leave empty for one-of-a-kind pieces.">
            <div>
              <p className="mb-2 font-medium">Colours</p>
              <ul className="flex flex-col gap-2">
                {colours.map((c, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <input type="color" value={c.hex} onChange={(e) => setColours(colours.map((x, n) => (n === i ? { ...x, hex: e.target.value } : x)))} className="h-11 w-12 cursor-pointer rounded-lg border bg-card p-1" aria-label={`Swatch for ${c.name || "colour"}`} />
                    <input value={c.name} onChange={(e) => setColours(colours.map((x, n) => (n === i ? { ...x, name: e.target.value } : x)))} className={cn(inputCls(), "flex-1")} placeholder="Colour name" aria-label="Colour name" />
                    <button type="button" onClick={() => setColours(colours.filter((_, n) => n !== i))} className="grid size-11 place-items-center rounded-lg hover:bg-muted" aria-label={`Remove ${c.name || "colour"}`}>
                      <X className="size-5" />
                    </button>
                  </li>
                ))}
              </ul>
              <Button type="button" variant="outline" size="lg" className="mt-2" onClick={() => setColours([...colours, { name: "", hex: "#8e2b36" }])}>
                <Plus aria-hidden /> Add colour
              </Button>
            </div>
            <div>
              <p className="mb-2 font-medium">Sizes</p>
              <div className="flex flex-wrap gap-2">
                {SIZE_PRESETS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={sizes.includes(s)}
                    onClick={() => setSizes(sizes.includes(s) ? sizes.filter((x) => x !== s) : [...sizes, s].sort((a, b) => SIZE_PRESETS.indexOf(a) - SIZE_PRESETS.indexOf(b)))}
                    className={cn("h-11 min-w-12 rounded-lg border px-3 font-medium", sizes.includes(s) ? "border-ink bg-ink text-ivory" : "bg-card")}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            {variantRows.length > 1 && (
              <div>
                <p className="mb-2 font-medium">Stock per option</p>
                <ul className="divide-y rounded-lg border">
                  {variantRows.map((v) => (
                    <li key={v.key} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                      <span>{[v.colour, v.size].filter(Boolean).join(" · ")}</span>
                      <StockToggle size="sm" label={`Stock for ${[v.colour, v.size].filter(Boolean).join(" ")}`} value={variantStock[v.key] ?? "in_stock"} onChange={(s) => setVariantStock({ ...variantStock, [v.key]: s })} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card title="Status">
            <div>
              <p className="mb-2 font-medium">Stock</p>
              <StockToggle label="Overall stock" value={stock} onChange={setStock} />
            </div>
            <Toggle label="Visible on store" hint="Turn off to hide while you prepare it" checked={published} onChange={setPublished} />
            <Toggle label="Featured on homepage" hint="Shown in “The Selvora edit”" checked={featured} onChange={setFeatured} />
          </Card>

          <Card title="Occasions & moods">
            <div className="flex flex-wrap gap-2">
              {catalog.occasions.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={occasionIds.includes(o.id)}
                  onClick={() => setOccasionIds(occasionIds.includes(o.id) ? occasionIds.filter((x) => x !== o.id) : [...occasionIds, o.id])}
                  className={cn("h-10 rounded-full border px-3.5 text-[0.92rem]", occasionIds.includes(o.id) ? "border-ink bg-ink text-ivory" : "bg-card")}
                >
                  {o.name}
                </button>
              ))}
            </div>
          </Card>

          <Card title="Search tags" hint="Comma separated — helps search">
            <input value={tags} onChange={(e) => setTags(e.target.value)} className={inputCls()} placeholder="ikkat, handloom, blue" aria-label="Search tags" />
          </Card>

          {!isNew && (
            <Card title="Danger zone">
              <Button type="button" variant="destructive" size="lg" onClick={() => setConfirmDelete(true)}>
                <Trash2 aria-hidden /> Delete product
              </Button>
            </Card>
          )}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 backdrop-blur lg:left-64">
        <div className="flex items-center justify-end gap-3 px-4 py-3 md:px-8">
          <Link href="/admin/products" className={buttonVariants({ variant: "ghost", size: "xl" })}>Cancel</Link>
          <Button type="submit" size="xl" disabled={saving} className="min-w-40">
            {saving && <Loader2 className="animate-spin" aria-hidden />}
            {isNew ? "Add product" : "Save changes"}
          </Button>
        </div>
      </div>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="bg-background p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Delete “{name}”?</DialogTitle>
            <DialogDescription className="text-base">This removes it and its photos for good. To just hide it, turn off “Visible on store” instead.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="lg" onClick={() => setConfirmDelete(false)}>Keep it</Button>
            <Button variant="destructive" size="lg" onClick={() => { setConfirmDelete(false); void remove(); }}>Delete forever</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}

const inputCls = (err?: string) => cn("h-12 w-full rounded-lg border bg-background px-3 text-base", err && "border-destructive ring-2 ring-destructive/20");
const textareaCls = "w-full rounded-lg border bg-background px-3 py-2.5 text-base leading-relaxed";

export function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="font-display text-xl">{title}</h2>
      {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
      <div className="mt-4 flex flex-col gap-4">{children}</div>
    </section>
  );
}

function Field({ label, hint, error, id, children }: { label: string; hint?: string; error?: string; id: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">{label}</label>
      {children}
      {hint && !error && <p className="text-sm text-muted-foreground">{hint}</p>}
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

function FieldError({ children, id }: { children: React.ReactNode; id?: string }) {
  return <p id={id} tabIndex={id ? -1 : undefined} role="alert" className="text-sm font-medium text-destructive">{children}</p>;
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4">
      <span>
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} className="mt-1" />
    </label>
  );
}
