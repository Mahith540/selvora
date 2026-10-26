"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, BadgeCheck, Check, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { PageTitle } from "@/components/admin/shell";
import { SingleImage } from "@/components/admin/single-image";
import { useCatalog } from "@/components/store/catalog-provider";
import { Button } from "@/components/ui/button";
import { mutate, reorder } from "@/lib/admin/mutate";
import type { Testimonial } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function TestimonialsPage() {
  const { testimonials } = useCatalog();
  const items = [...testimonials].sort((a, b) => a.sort - b.sort);
  const ids = items.map((t) => t.id);
  return (
    <>
      <PageTitle title="Testimonials" description="Kind words from customers, shown on the homepage and lookbook." />
      <ul className="flex flex-col gap-3">
        {items.map((t, i) => (
          <li key={t.id}><Row t={t} index={i} ids={ids} /></li>
        ))}
      </ul>
      <NewTestimonial nextSort={(items.at(-1)?.sort ?? 0) + 1} />
    </>
  );
}

function Row({ t, index, ids }: { t: Testimonial; index: number; ids: string[] }) {
  const { products } = useCatalog();
  const [name, setName] = useState(t.name);
  const [location, setLocation] = useState(t.location ?? "");
  const [quote, setQuote] = useState(t.quote);
  const [productId, setProductId] = useState(t.productId ?? "");
  const dirty = name !== t.name || location !== (t.location ?? "") || quote !== t.quote || productId !== (t.productId ?? "");
  return (
    <div className={cn("grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-[5.5rem_1fr]", !t.isPublished && "opacity-60")}>
      <SingleImage url={t.photo} folder="testimonials" label={`Change photo for ${t.name}`} aspect="aspect-square" className="w-20 rounded-full" onUploaded={(img) => mutate("Photo updated", (sb) => sb.from("testimonials").update({ photo: img.urlSm, storage_path: img.storagePath }).eq("id", t.id))} />
      <div className="flex flex-col gap-2">
        <div className="grid gap-2 sm:grid-cols-2">
          <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Name" className="h-11 rounded-lg border bg-background px-3" />
          <input value={location} onChange={(e) => setLocation(e.target.value)} aria-label="City" placeholder="City" className="h-11 rounded-lg border bg-background px-3" />
        </div>
        <textarea value={quote} onChange={(e) => setQuote(e.target.value)} aria-label="What they said" rows={3} className="rounded-lg border bg-background px-3 py-2" />
        <select value={productId} onChange={(e) => setProductId(e.target.value)} aria-label="Product they bought" className="h-11 rounded-lg border bg-background px-3">
          <option value="">No product linked</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <div className="flex flex-wrap items-center gap-1">
          {dirty && (
            <Button size="lg" onClick={() => mutate("Saved", (sb) => sb.from("testimonials").update({ name: name.trim(), location: location.trim() || null, quote: quote.trim(), product_id: productId || null }).eq("id", t.id))}>
              <Check aria-hidden /> Save
            </Button>
          )}
          <IconBtn label="Move up" disabled={index === 0} onClick={() => reorder("testimonials", ids, index, -1)}><ArrowUp /></IconBtn>
          <IconBtn label="Move down" disabled={index === ids.length - 1} onClick={() => reorder("testimonials", ids, index, 1)}><ArrowDown /></IconBtn>
          <button
            type="button"
            aria-pressed={Boolean(t.isVerified)}
            onClick={() => mutate(t.isVerified ? "Verified badge removed" : "Marked as verified purchase", (sb) => sb.from("testimonials").update({ is_verified: !t.isVerified }).eq("id", t.id))}
            className={cn("flex h-11 items-center gap-1.5 rounded-lg border px-3 text-[0.88rem]", t.isVerified && "border-success/40 bg-[#e3efe5] text-success")}
          >
            <BadgeCheck className="size-4" aria-hidden /> {t.isVerified ? "Verified purchase" : "Mark verified"}
          </button>
          <IconBtn label={t.isPublished ? "Hide" : "Show"} onClick={() => mutate(t.isPublished ? "Hidden" : "Visible", (sb) => sb.from("testimonials").update({ is_published: !t.isPublished }).eq("id", t.id))}>{t.isPublished ? <Eye /> : <EyeOff />}</IconBtn>
          <IconBtn label="Delete" danger onClick={() => confirm(`Delete ${t.name}'s testimonial?`) && void mutate("Deleted", (sb) => sb.from("testimonials").delete().eq("id", t.id))}><Trash2 /></IconBtn>
        </div>
      </div>
    </div>
  );
}

function NewTestimonial({ nextSort }: { nextSort: number }) {
  const [name, setName] = useState("");
  const [quote, setQuote] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim() || !quote.trim()) return;
        if (await mutate("Testimonial added", (sb) => sb.from("testimonials").insert({ name: name.trim(), quote: quote.trim(), sort: nextSort }))) {
          setName("");
          setQuote("");
        }
      }}
      className="mt-6 flex flex-col gap-2 rounded-2xl border border-dashed bg-card p-4"
    >
      <h2 className="font-display text-xl">Add a testimonial</h2>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name" aria-label="Customer name" className="h-11 rounded-lg border bg-background px-3" />
      <textarea value={quote} onChange={(e) => setQuote(e.target.value)} placeholder="What they said (paste from WhatsApp)" aria-label="What they said" rows={3} className="rounded-lg border bg-background px-3 py-2" />
      <Button type="submit" size="xl" className="self-start" disabled={!name.trim() || !quote.trim()}><Plus aria-hidden /> Add</Button>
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
