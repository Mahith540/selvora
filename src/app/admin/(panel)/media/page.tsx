"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowDown, ArrowUp, Check, Trash2 } from "lucide-react";
import { PageTitle } from "@/components/admin/shell";
import { SingleImage } from "@/components/admin/single-image";
import { useCatalog } from "@/components/store/catalog-provider";
import { Button } from "@/components/ui/button";
import { mutate, reorder } from "@/lib/admin/mutate";
import { deleteImage } from "@/lib/admin/upload";
import type { MediaSlot, SiteMedia } from "@/lib/types";

const SLOTS: { slot: MediaSlot; title: string; hint: string; max?: number; link?: boolean }[] = [
  { slot: "hero", title: "Homepage hero", hint: "The 3 photos at the top of the homepage. First one is the big one.", max: 3, link: true },
  { slot: "banner", title: "Weaver banner", hint: "The dark “From the loom” band. Caption is the headline.", max: 1, link: true },
  { slot: "designer", title: "Designer photo", hint: "Your photo for “Our story” — on the homepage and About page.", max: 1 },
  { slot: "process", title: "Behind the scenes", hint: "Your process: looms, sourcing, stitching, packing." },
  { slot: "lookbook", title: "Lookbook", hint: "Past work and real weddings, shown on /lookbook." },
  { slot: "gallery", title: "Customer gallery", hint: "#WornWithSelvora photos. Caption = their Instagram handle." },
];

export default function MediaPage() {
  const { media } = useCatalog();
  return (
    <>
      <PageTitle title="Homepage & lookbook" description="Upload, caption and reorder photos. They appear on the store instantly." />
      <div className="flex flex-col gap-6">
        {SLOTS.map((s) => {
          const items = media.filter((m) => m.slot === s.slot).sort((a, b) => a.sort - b.sort);
          const full = s.max !== undefined && items.length >= s.max;
          return (
            <section key={s.slot} className="rounded-2xl border bg-card p-4 md:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-2xl">{s.title}</h2>
                <span className="text-sm text-muted-foreground">{items.length}{s.max ? ` / ${s.max}` : ""} photos</span>
              </div>
              <p className="text-sm text-muted-foreground">{s.hint}</p>
              <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((m, i) => (
                  <li key={m.id}><MediaItem m={m} index={i} ids={items.map((x) => x.id)} withLink={s.link} /></li>
                ))}
                {!full && (
                  <li>
                    <SingleImage
                      url={null}
                      folder={`media/${s.slot}`}
                      label={`Add a photo to ${s.title}`}
                      aspect="aspect-[4/3]"
                      onUploaded={(img) =>
                        mutate("Photo added", (sb) =>
                          sb.from("site_media").insert({
                            slot: s.slot,
                            url: img.url,
                            storage_path: img.storagePath,
                            alt: "",
                            sort: (items.at(-1)?.sort ?? 0) + 1,
                          }),
                        )
                      }
                    />
                    <p className="mt-1 text-center text-sm text-muted-foreground">Tap to add a photo</p>
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}

function MediaItem({ m, index, ids, withLink }: { m: SiteMedia; index: number; ids: string[]; withLink?: boolean }) {
  const [alt, setAlt] = useState(m.alt);
  const [caption, setCaption] = useState(m.caption ?? "");
  const [link, setLink] = useState(m.link ?? "");
  const dirty = alt !== m.alt || caption !== (m.caption ?? "") || link !== (m.link ?? "");
  return (
    <div className="overflow-hidden rounded-xl border">
      <div className="relative aspect-[4/3] bg-sand">
        <Image src={m.url} alt={m.alt} fill sizes="320px" className="object-cover" />
      </div>
      <div className="flex flex-col gap-2 p-3">
        <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Caption" aria-label="Caption" className="h-10 rounded-lg border bg-background px-3" />
        <input value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Describe the photo (for screen readers)" aria-label="Alt text" className="h-10 rounded-lg border bg-background px-3 text-sm" />
        {withLink && <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Link, e.g. /shop/sarees" aria-label="Link" className="h-10 rounded-lg border bg-background px-3 text-sm" />}
        <div className="flex items-center gap-1">
          {dirty && (
            <Button size="lg" onClick={() => mutate("Saved", (sb) => sb.from("site_media").update({ alt: alt.trim(), caption: caption.trim() || null, link: link.trim() || null }).eq("id", m.id))}>
              <Check aria-hidden /> Save
            </Button>
          )}
          <button type="button" onClick={() => reorder("site_media", ids, index, -1)} disabled={index === 0} className="grid size-11 place-items-center rounded-lg hover:bg-muted disabled:opacity-30" aria-label="Move earlier"><ArrowUp className="size-5" /></button>
          <button type="button" onClick={() => reorder("site_media", ids, index, 1)} disabled={index === ids.length - 1} className="grid size-11 place-items-center rounded-lg hover:bg-muted disabled:opacity-30" aria-label="Move later"><ArrowDown className="size-5" /></button>
          <button
            type="button"
            onClick={async () => {
              if (!confirm("Remove this photo?")) return;
              if (await mutate("Photo removed", (c) => c.from("site_media").delete().eq("id", m.id))) await deleteImage(m.storagePath);
            }}
            className="ml-auto grid size-11 place-items-center rounded-lg text-destructive hover:bg-destructive/10"
            aria-label="Remove photo"
          >
            <Trash2 className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
