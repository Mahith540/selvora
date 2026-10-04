"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Clock, MapPin, MessageCircleHeart, Quote, X } from "lucide-react";
import { InstagramIcon } from "@/components/brand/icons";
import { SectionHeading, Selvedge } from "@/components/brand/brand";
import { useCatalog } from "@/components/store/catalog-provider";
import { SizeGuide } from "@/components/store/size-guide";
import { WhatsAppButton } from "@/components/store/whatsapp";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/config/site";
import type { SiteMedia } from "@/lib/types";
import { generalMessage } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

const bySlot = (media: SiteMedia[], slot: SiteMedia["slot"]) => media.filter((m) => m.slot === slot).sort((a, b) => a.sort - b.sort);

/* =============================================================== LOOKBOOK */
export function Lookbook() {
  const { media, testimonials } = useCatalog();
  const looks = bySlot(media, "lookbook");
  const process = bySlot(media, "process");
  const designer = bySlot(media, "designer")[0];
  const [open, setOpen] = useState<SiteMedia | null>(null);

  return (
    <>
      <section className="container-page pt-8 md:pt-14">
        <p className="mb-3 flex items-center gap-2 text-[0.82rem] font-medium uppercase tracking-[0.2em] text-madder">
          <span aria-hidden className="inline-block size-1.5 rotate-45 bg-zari" /> Portfolio
        </p>
        <h1 className="max-w-3xl text-[2.6rem] leading-[1.05] text-balance md:text-[4rem]">
          A few of the stories we&rsquo;ve <em className="text-madder">woven into</em>.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
          Weddings, festivals, first sarees and fiftieth anniversaries. Every photo here is a real customer, a real loom, or a real moment in our studio.
        </p>
      </section>

      {/* editorial masonry */}
      <section aria-label="Lookbook" className="container-page mt-10 md:mt-14">
        <ul className="columns-2 gap-3 md:columns-3 md:gap-5 [&>li]:mb-3 md:[&>li]:mb-5">
          {looks.map((m, i) => (
            <li key={m.id} className="break-inside-avoid">
              <button type="button" onClick={() => setOpen(m)} className="group block w-full text-left" aria-label={`Open: ${m.caption ?? m.alt}`}>
                <span className={cn("relative block overflow-hidden rounded-xl bg-sand", i % 3 === 0 ? "aspect-[3/4]" : i % 3 === 1 ? "aspect-[4/5]" : "aspect-[1/1]")}>
                  <Image src={m.url} alt={m.alt} fill sizes="(min-width: 768px) 33vw, 50vw" className="object-cover transition duration-700 motion-safe:group-hover:scale-[1.03]" />
                </span>
                {m.caption && <span className="mt-2 block font-display text-[1.05rem] italic">{m.caption}</span>}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* designer profile */}
      <section aria-labelledby="designer-title" className="mt-20 bg-ink py-16 text-ivory md:mt-28 md:py-24">
        <div className="container-page grid items-center gap-10 md:grid-cols-[0.9fr_1.1fr]">
          {designer && (
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl">
              <Image src={designer.url} alt={designer.alt} fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
            </div>
          )}
          <div>
            <p className="text-[0.8rem] uppercase tracking-[0.2em] text-zari">The designer</p>
            <h2 id="designer-title" className="mt-3 text-[2.2rem] md:text-[3rem]">{site.designer.name}</h2>
            <p className="mt-1 text-ivory/70">{site.designer.role}, {site.city}</p>
            <blockquote className="mt-8 border-l-2 border-zari pl-5 font-display text-2xl italic md:text-3xl">&ldquo;{site.designer.quote}&rdquo;</blockquote>
            <div className="mt-8 space-y-4 text-lg text-ivory/85">
              {site.story.map((p) => <p key={p}>{p}</p>)}
            </div>
          </div>
        </div>
      </section>

      {/* process */}
      {process.length > 0 && (
        <section aria-labelledby="process-title" className="container-page mt-20 md:mt-28">
          <SectionHeading id="process-title" eyebrow="How it's made" title="From loom to your doorstep" />
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {process.map((m, i) => (
              <li key={m.id}>
                <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-sand">
                  <Image src={m.url} alt={m.alt} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
                  <span className="absolute left-3 top-3 grid size-10 place-items-center rounded-full bg-card font-display text-lg">{i + 1}</span>
                </div>
                <p className="mt-3 font-display text-xl">{m.caption}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* press / customer love */}
      {testimonials.length > 0 && (
        <section aria-labelledby="love-title" className="container-page mt-20 md:mt-28">
          <SectionHeading id="love-title" eyebrow="Customer love" title="In their words" />
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.filter((t) => t.isPublished).map((t) => (
              <li key={t.id} className="rounded-2xl border bg-card p-6">
                <Quote className="size-6 text-zari" aria-hidden />
                <p className="mt-3 text-[1.05rem] leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                <p className="mt-4 font-semibold">{t.name}<span className="font-normal text-muted-foreground"> · {t.location}</span></p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <CtaBand />

      <Dialog open={Boolean(open)} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent showCloseButton={false} className="max-h-[95dvh] max-w-[95vw] bg-ink p-0 text-ivory ring-0 sm:max-w-3xl">
          <DialogTitle className="sr-only">{open?.caption ?? "Lookbook photo"}</DialogTitle>
          {open && (
            <figure>
              <div className="relative h-[80dvh] w-full">
                <Image src={open.url} alt={open.alt} fill sizes="95vw" className="object-contain" />
              </div>
              {open.caption && <figcaption className="p-4 font-display text-xl italic">{open.caption}</figcaption>}
            </figure>
          )}
          <button type="button" onClick={() => setOpen(null)} className="absolute right-3 top-3 grid size-12 place-items-center rounded-full bg-ivory/15 backdrop-blur" aria-label="Close">
            <X className="size-6" />
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ================================================================== ABOUT */
export function About() {
  const { media } = useCatalog();
  const designer = bySlot(media, "designer")[0];
  const process = bySlot(media, "process");

  return (
    <>
      <section className="container-page pt-8 md:pt-14">
        <div className="grid items-end gap-8 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="mb-3 flex items-center gap-2 text-[0.82rem] font-medium uppercase tracking-[0.2em] text-madder">
              <span aria-hidden className="inline-block size-1.5 rotate-45 bg-zari" /> Our story
            </p>
            <h1 className="text-[2.6rem] leading-[1.05] text-balance md:text-[4rem]">
              Hello, we&rsquo;re <em className="text-madder">Selvora</em>.
            </h1>
          </div>
          <p className="text-lg text-muted-foreground md:pb-2">
            The name comes from <strong className="font-semibold text-ink">selvedge</strong> — the woven edge that keeps a fabric from unravelling. That&rsquo;s what we want to be for the craft: the edge that holds it together.
          </p>
        </div>
      </section>

      <section className="container-page mt-10 grid gap-10 md:mt-16 md:grid-cols-2 md:gap-14">
        {designer && (
          <figure>
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
              <Image src={designer.url} alt={designer.alt} fill priority sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
            </div>
            <figcaption className="mt-3 text-muted-foreground">{site.designer.name} — {site.designer.role}</figcaption>
          </figure>
        )}
        <div className="space-y-5 text-lg leading-relaxed md:pt-6">
          {site.story.map((p) => <p key={p}>{p}</p>)}
          <blockquote className="border-l-2 border-zari pl-5 font-display text-2xl italic">&ldquo;{site.designer.quote}&rdquo;</blockquote>
          <ul className="grid gap-3 pt-2 sm:grid-cols-2">
            {[
              ["Straight from weavers", "No middlemen, fair and on-time payment."],
              ["Real photos, always", "Ask for daylight photos or a video before you decide."],
              ["Help that's human", "Fit, draping, gifting — just message us."],
              ["Packed by hand", "In Hyderabad, with a note about who made your piece."],
            ].map(([t, d]) => (
              <li key={t} className="rounded-xl bg-muted p-4">
                <p className="font-semibold">{t}</p>
                <p className="text-[0.95rem] text-muted-foreground">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {process.length > 0 && (
        <section aria-label="Behind the scenes" className="mt-20 md:mt-28">
          <Selvedge />
          <ul className="no-scrollbar flex gap-3 overflow-x-auto px-4 py-6 md:justify-center">
            {process.map((m) => (
              <li key={m.id} className="w-60 shrink-0">
                <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-sand">
                  <Image src={m.url} alt={m.alt} fill sizes="240px" className="object-cover" />
                </div>
                <p className="mt-2 text-[0.95rem]">{m.caption}</p>
              </li>
            ))}
          </ul>
          <Selvedge />
        </section>
      )}

      {/* care + size guide */}
      <section className="container-page mt-20 grid gap-10 md:mt-28 md:grid-cols-2">
        <div id="care" className="scroll-mt-28">
          <SectionHeading eyebrow="Fabric care" title="Love it for decades" className="md:mb-6" />
          <dl className="space-y-4">
            {[
              ["Pure silk & Banarasi", "Dry clean the first time. Store folded in muslin, refold every few months, keep away from perfume and naphthalene."],
              ["Venkatagiri, Jamdani & Ikkat", "Gentle hand wash in cold water, dry in shade. Starch lightly and iron while slightly damp."],
              ["Bandhani & Dola silk", "Dry clean only — water can loosen the dye knots and sheen."],
              ["Cotton dresses", "Machine wash cold, gentle cycle, inside out. Dry in shade, warm iron."],
            ].map(([t, d]) => (
              <div key={t} className="rounded-xl border bg-card p-4">
                <dt className="font-display text-lg">{t}</dt>
                <dd className="mt-1 text-muted-foreground">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div id="size-guide" className="scroll-mt-28">
          <SectionHeading eyebrow="Dresses" title="Size guide" className="md:mb-6" />
          <SizeGuide />
          <WhatsAppButton source="size-help" variant="whatsapp-outline" className="mt-5 w-full sm:w-auto" message="Hi Selvora! Could you help me pick a dress size? My measurements are: bust __, waist __, hip __.">
            Chat with us for fit advice
          </WhatsAppButton>
        </div>
      </section>

      <Contact />
    </>
  );
}

/* ================================================================ CONTACT */
export function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="container-page mt-20 scroll-mt-28 md:mt-28">
      <div className="overflow-hidden rounded-2xl border bg-card">
        <div className="selvedge" aria-hidden />
        <div className="grid gap-8 p-6 md:grid-cols-2 md:p-10">
          <div>
            <h2 id="contact-title" className="text-[2rem] md:text-[2.6rem]">Come say hello</h2>
            <p className="mt-3 text-lg text-muted-foreground">The fastest way to reach us is WhatsApp — a real person replies during studio hours.</p>
            <WhatsAppButton source="contact" className="mt-6 w-full sm:w-auto" message={generalMessage()}>
              WhatsApp +91 {site.whatsappNumber.slice(-10, -5)} {site.whatsappNumber.slice(-5)}
            </WhatsAppButton>
            <ul className="mt-6 space-y-3 text-[1.02rem]">
              <li className="flex items-center gap-3"><MapPin className="size-5 text-madder" aria-hidden /> {site.city}, {site.region}</li>
              <li className="flex items-center gap-3"><Clock className="size-5 text-madder" aria-hidden /> {site.hours}</li>
              <li>
                <a href={`https://instagram.com/${site.instagram}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:underline">
                  <InstagramIcon className="text-madder" /> @{site.instagram}
                </a>
              </li>
              <li className="flex items-center gap-3"><MessageCircleHeart className="size-5 text-madder" aria-hidden /> Shipping across India</li>
            </ul>
          </div>
          <div className="relative min-h-72 overflow-hidden rounded-xl bg-sand">
            <iframe
              title={`Map of ${site.city}`}
              src={`https://www.google.com/maps?q=${encodeURIComponent(site.mapQuery)}&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="absolute inset-0 h-full w-full border-0 grayscale-[30%]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function CtaBand() {
  return (
    <section className="container-page mt-20 md:mt-28">
      <div className="pallu rounded-2xl p-1.5">
        <div className="flex flex-col items-center gap-5 rounded-xl bg-background px-6 py-12 text-center">
          <h2 className="max-w-xl text-[2rem] text-balance md:text-[2.6rem]">Planning something special? Let&rsquo;s talk.</h2>
          <p className="max-w-lg text-lg text-muted-foreground">Bridal trousseau, bridesmaid sets, gifting for the family — tell us the occasion and budget, we&rsquo;ll put together options.</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <WhatsAppButton source="contact" message="Hi Selvora! I'm planning for an occasion and would love some help putting options together.">
              Plan with us on WhatsApp
            </WhatsAppButton>
            <Link href="/shop" className={cn(buttonVariants({ variant: "outline", size: "xl" }))}>
              Browse the shop <ArrowRight aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
