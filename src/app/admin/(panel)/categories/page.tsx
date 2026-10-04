"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Check, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageTitle } from "@/components/admin/shell";
import { SingleImage } from "@/components/admin/single-image";
import { useCatalog } from "@/components/store/catalog-provider";
import { Button } from "@/components/ui/button";
import { mutate, reorder, slugify } from "@/lib/admin/mutate";
import type { Category, Occasion } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function CategoriesPage() {
  const catalog = useCatalog();
  const tops = catalog.categories.filter((c) => !c.parentId).sort((a, b) => a.sort - b.sort);

  return (
    <>
      <PageTitle title="Categories & occasions" description="Rename, reorder or add — the store menu, filters and pages update instantly." />

      <div className="flex flex-col gap-8">
        {tops.map((top) => {
          const subs = catalog.categories.filter((c) => c.parentId === top.id).sort((a, b) => a.sort - b.sort);
          return (
            <section key={top.id} className="rounded-2xl border bg-card p-4 md:p-5">
              <CategoryRow cat={top} siblings={tops} isTop />
              <ul className="mt-4 flex flex-col gap-2 border-l-2 border-zari/50 pl-3 md:pl-5">
                {subs.map((c) => (
                  <li key={c.id}>
                    <CategoryRow cat={c} siblings={subs} />
                  </li>
                ))}
              </ul>
              <AddCategory parentId={top.id} parentName={top.name} nextSort={(subs.at(-1)?.sort ?? 0) + 1} />
            </section>
          );
        })}
        <AddCategory parentId={null} parentName={null} nextSort={(tops.at(-1)?.sort ?? 0) + 1} />

        <section className="rounded-2xl border bg-card p-4 md:p-5">
          <h2 className="font-display text-2xl">Occasions & moods</h2>
          <p className="text-sm text-muted-foreground">Powers “Shop by occasion” on the homepage and the filters.</p>
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {catalog.occasions.map((o) => (
              <li key={o.id}><OccasionRow occ={o} siblings={catalog.occasions} /></li>
            ))}
          </ul>
          <AddOccasion nextSort={(catalog.occasions.at(-1)?.sort ?? 0) + 1} />
        </section>
      </div>
    </>
  );
}

function CategoryRow({ cat, siblings, isTop }: { cat: Category; siblings: Category[]; isTop?: boolean }) {
  const catalog = useCatalog();
  const [name, setName] = useState(cat.name);
  const [description, setDescription] = useState(cat.description ?? "");
  const dirty = name !== cat.name || description !== (cat.description ?? "");
  const productCount = catalog.products.filter((p) => p.categoryId === cat.id).length;
  const idx = siblings.findIndex((s) => s.id === cat.id);

  const swap = (d: number) => reorder("categories", siblings.map((x) => x.id), idx, d);

  return (
    <div className={cn("grid gap-3 rounded-xl p-2 sm:grid-cols-[5rem_1fr_auto]", !cat.isActive && "opacity-60")}>
      <SingleImage
        url={cat.image}
        folder="categories"
        label={`Change photo for ${cat.name}`}
        className="w-20"
        onUploaded={(img) => mutate("Photo updated", (sb) => sb.from("categories").update({ image: img.urlMd }).eq("id", cat.id))}
      />
      <div className="flex min-w-0 flex-col gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Category name" className={cn("h-11 rounded-lg border bg-background px-3 font-display", isTop ? "text-2xl" : "text-lg")} />
        <input value={description} onChange={(e) => setDescription(e.target.value)} aria-label="Short description" placeholder="Short description" className="h-10 rounded-lg border bg-background px-3 text-[0.95rem]" />
        <p className="text-sm text-muted-foreground">/shop/…/{cat.slug} · {productCount} product{productCount === 1 ? "" : "s"}{!cat.isActive && " · hidden"}</p>
      </div>
      <div className="flex flex-wrap items-start gap-1">
        {dirty && (
          <Button size="lg" onClick={() => mutate("Category saved", (sb) => sb.from("categories").update({ name: name.trim(), description: description.trim() || null }).eq("id", cat.id))}>
            <Check aria-hidden /> Save
          </Button>
        )}
        <IconBtn label="Move up" onClick={() => swap(-1)} disabled={idx === 0}><ArrowUp /></IconBtn>
        <IconBtn label="Move down" onClick={() => swap(1)} disabled={idx === siblings.length - 1}><ArrowDown /></IconBtn>
        <IconBtn
          label={cat.isActive ? "Hide from store" : "Show on store"}
          onClick={() => mutate(cat.isActive ? "Hidden" : "Visible again", (sb) => sb.from("categories").update({ is_active: !cat.isActive }).eq("id", cat.id))}
        >
          {cat.isActive ? <Eye /> : <EyeOff />}
        </IconBtn>
        <IconBtn
          label="Delete"
          danger
          onClick={() => {
            const subs = catalog.categories.filter((c) => c.parentId === cat.id);
            const hasProducts = productCount > 0 || catalog.products.some((p) => subs.some((s) => s.id === p.categoryId));
            if (hasProducts) return toast.error("Move or delete its products first", { description: "Or hide the category instead." });
            if (confirm(`Delete “${cat.name}”${subs.length ? " and its sub-categories" : ""}?`)) void mutate("Category deleted", (sb) => sb.from("categories").delete().eq("id", cat.id));
          }}
        >
          <Trash2 />
        </IconBtn>
      </div>
    </div>
  );
}

function AddCategory({ parentId, parentName, nextSort }: { parentId: string | null; parentName: string | null; nextSort: number }) {
  const catalog = useCatalog();
  const [name, setName] = useState("");
  const add = async () => {
    const n = name.trim();
    if (!n) return;
    let slug = slugify(n);
    if (catalog.categories.some((c) => c.slug === slug)) slug = `${slug}-${slugify(parentName ?? "x")}`;
    const ok = await mutate(`“${n}” added`, (sb) => sb.from("categories").insert({ name: n, slug, parent_id: parentId, sort: nextSort }));
    if (ok) setName("");
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void add();
      }}
      className={cn("mt-3 flex gap-2", !parentId && "rounded-2xl border border-dashed bg-card p-4")}
    >
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={parentId ? `New ${parentName} sub-category…` : "New top-level category (e.g. Kurtis)…"} aria-label={parentId ? `New ${parentName} sub-category` : "New top-level category"} className="h-11 flex-1 rounded-lg border bg-background px-3" />
      <Button type="submit" size="lg" disabled={!name.trim()}>
        <Plus aria-hidden /> Add
      </Button>
    </form>
  );
}

function OccasionRow({ occ, siblings }: { occ: Occasion; siblings: Occasion[] }) {
  const [name, setName] = useState(occ.name);
  const [blurb, setBlurb] = useState(occ.blurb ?? "");
  const dirty = name !== occ.name || blurb !== (occ.blurb ?? "");
  const idx = siblings.findIndex((s) => s.id === occ.id);
  return (
    <div className="grid grid-cols-[4.5rem_1fr] gap-3 rounded-xl border p-2">
      <SingleImage url={occ.image} folder="occasions" label={`Change photo for ${occ.name}`} onUploaded={(img) => mutate("Photo updated", (sb) => sb.from("occasions").update({ image: img.urlMd }).eq("id", occ.id))} />
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Occasion name" className="h-10 min-w-0 flex-1 rounded-lg border bg-background px-3" />
          <select
            value={occ.kind}
            onChange={(e) => mutate("Updated", (sb) => sb.from("occasions").update({ kind: e.target.value }).eq("id", occ.id))}
            aria-label="Type"
            className="h-10 rounded-lg border bg-background px-2 text-sm"
          >
            <option value="occasion">Occasion</option>
            <option value="mood">Mood</option>
          </select>
        </div>
        <input value={blurb} onChange={(e) => setBlurb(e.target.value)} aria-label="Short line" placeholder="Short line" className="h-10 rounded-lg border bg-background px-3 text-sm" />
        <div className="flex flex-wrap gap-1">
          {dirty && (
            <Button size="lg" onClick={() => mutate("Saved", (sb) => sb.from("occasions").update({ name: name.trim(), blurb: blurb.trim() || null }).eq("id", occ.id))}>
              <Check aria-hidden /> Save
            </Button>
          )}
          <IconBtn label="Move earlier" disabled={idx === 0} onClick={() => reorder("occasions", siblings.map((x) => x.id), idx, -1)}><ArrowUp /></IconBtn>
          <IconBtn label="Move later" disabled={idx === siblings.length - 1} onClick={() => reorder("occasions", siblings.map((x) => x.id), idx, 1)}><ArrowDown /></IconBtn>
          <IconBtn label="Delete" danger onClick={() => confirm(`Delete “${occ.name}”? Products keep everything else.`) && void mutate("Deleted", (sb) => sb.from("occasions").delete().eq("id", occ.id))}><Trash2 /></IconBtn>
        </div>
      </div>
    </div>
  );
}

function AddOccasion({ nextSort }: { nextSort: number }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"occasion" | "mood">("occasion");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const n = name.trim();
        if (!n) return;
        if (await mutate(`“${n}” added`, (sb) => sb.from("occasions").insert({ name: n, slug: slugify(n), kind, sort: nextSort }))) setName("");
      }}
      className="mt-4 flex flex-wrap gap-2"
    >
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New occasion or mood (e.g. Haldi)…" aria-label="New occasion" className="h-11 min-w-48 flex-1 rounded-lg border bg-background px-3" />
      <select value={kind} onChange={(e) => setKind(e.target.value as "occasion" | "mood")} aria-label="Type" className="h-11 rounded-lg border bg-background px-2">
        <option value="occasion">Occasion</option>
        <option value="mood">Mood</option>
      </select>
      <Button type="submit" size="lg" disabled={!name.trim()}><Plus aria-hidden /> Add</Button>
    </form>
  );
}

function IconBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label} className={cn("grid size-11 place-items-center rounded-lg hover:bg-muted disabled:opacity-30 [&_svg]:size-5", danger && "text-destructive hover:bg-destructive/10")}>
      {children}
    </button>
  );
}
