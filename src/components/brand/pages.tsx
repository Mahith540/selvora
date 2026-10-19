"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Clock, Gift, HeartHandshake, MapPin, MessageCircleHeart, Quote, Sparkles, X } from "lucide-react";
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
const STYLING_MESSAGE = [
  "Hi Selvora! I'd like to book a personal styling session.",
  "",
  "Occasion: ",
  "Saree or dress: ",
  "Colours I love: ",
  "Budget: ",
].join("\n");

const EARLY_MESSAGE = "Hi Selvora! I saw you're just getting started — I'd love to hear about your first-customer offers. I'm looking for: ";

const PERKS = [
  { icon: Gift, title: "The best deals", body: "First-customer offers you won't see later." },
  { icon: HeartHandshake, title: "Extra attention", body: "Daylight photos, videos and as many questions as you like." },
  { icon: MessageCircleHeart, title: "A direct line", body: "Talk to the people behind every piece, not a call centre." },
];

export function About() {
  const { media } = useCatalog();
  const designer = bySlot(media, "designer")[0];
  const process = bySlot(media, "process");

  return (
    <>
      {/* Hero */}
      <section className="container-page pt-8 md:pt-14">
        <p className="mb-3 flex items-center gap-2 text-[0.82rem] font-medium uppercase tracking-[0.2em] text-madder">
          <span aria-hidden className="inline-block size-1.5 rotate-45 bg-zari" /> About Selvora
        </p>
        <h1 className="max-w-3xl text-[2.6rem] leading-[1.05] text-balance md:text-[4.2rem]" style={{ fontVariationSettings: '"SOFT" 100, "opsz" 144' }}>
          Pieces worth <em className="text-madder">searching for.</em>
        </h1>
      </section>

      {/* Story */}
      <section className="container-page mt-10 grid gap-10 md:mt-14 md:grid-cols-2 md:gap-14">
        {designer && (
          <figure>
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
              <Image src={designer.url} alt={designer.alt} fill priority sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
            </div>
          </figure>
        )}
        <div className="space-y-5 text-lg leading-relaxed text-pretty md:pt-6">
          {site.story.map((p) => <p key={p}>{p}</p>)}
          <p className="font-display text-2xl italic text-madder">Every piece on this site was chosen by us, for you.</p>
        </div>
      </section>

      {/* Just getting started — early customer perks */}
      <section aria-labelledby="early-title" className="container-page mt-16 md:mt-24">
        <div className="pallu rounded-2xl p-1.5">
          <div className="grid gap-8 rounded-xl bg-background p-6 md:grid-cols-[1.2fr_1fr] md:items-center md:p-10">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-madder px-3 py-1 text-[0.8rem] font-semibold uppercase tracking-[0.12em] text-primary-foreground">
                <Sparkles className="size-4" aria-hidden /> New boutique
              </p>
              <h2 id="early-title" className="mt-4 scroll-mt-32 text-[2rem] text-balance md:text-[2.8rem]">We&rsquo;re just getting started</h2>
              <p className="mt-2 font-display text-xl italic text-madder">Selvora is new, and that&rsquo;s your advantage.</p>
              <p className="mt-4 text-lg text-muted-foreground text-pretty">
                As a young brand, we&rsquo;re building our name one customer at a time. So our first customers get our best. Message us, tell us what you&rsquo;re looking for, and let&rsquo;s work out something that makes you happy.
              </p>
            </div>
            <div>
              <ul className="space-y-3">
                {PERKS.map(({ icon: Icon, title, body }) => (
                  <li key={title} className="flex gap-3 rounded-xl bg-muted p-4">
                    <Icon className="mt-0.5 size-5 shrink-0 text-madder" aria-hidden />
                    <span>
                      <span className="block font-semibold">{title}</span>
                      <span className="block text-[0.95rem] text-muted-foreground">{body}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <WhatsAppButton source="contact" className="mt-5 w-full" message={EARLY_MESSAGE}>
                Ask about first-customer offers
              </WhatsAppButton>
              <p className="mt-3 text-center text-[0.95rem] text-muted-foreground">Be one of the first to wear Selvora, and be part of how we grow.</p>
            </div>
          </div>
        </div>
      </section>

      {/* What you can count on */}
      <section aria-labelledby="promise-title" className="container-page mt-16 md:mt-24">
        <SectionHeading id="promise-title" eyebrow="Our promise" title="What you can count on" />
        <ul className="grid gap-4 md:grid-cols-3">
          {site.promises.map((p, i) => (
            <li key={p.title} className="relative overflow-hidden rounded-2xl border bg-card p-6">
              <span aria-hidden className="font-display text-5xl italic text-zari/70">0{i + 1}</span>
              <h3 className="mt-3 text-2xl">{p.title}</h3>
              <p className="mt-2 text-[1.02rem] text-muted-foreground">{p.body}</p>
              <div className="selvedge-thin absolute inset-x-0 bottom-0" aria-hidden />
            </li>
          ))}
        </ul>
      </section>

      {/* Personal styling session */}
      <section aria-labelledby="styling-title" className="mt-16 bg-ink py-14 text-ivory md:mt-24 md:py-20">
        <div className="container-page grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-[0.8rem] uppercase tracking-[0.2em] text-zari">Your personal styling session</p>
            <h2 id="styling-title" className="mt-3 text-[2.2rem] text-balance md:text-[3rem]">Not sure what to pick? Don&rsquo;t scroll alone.</h2>
            <p className="mt-5 text-lg text-ivory/85 text-pretty">
              Reach out to us for a personalised session, and we&rsquo;ll help you choose the right saree or dress for you. Tell us the occasion, your style, your colours, and your budget, and we&rsquo;ll shortlist pieces that suit you.
            </p>
            <p className="mt-4 text-lg text-ivory/85">No pressure, no pushy sales. Just honest advice from people who&rsquo;ve seen every piece up close.</p>
          </div>
          <div className="rounded-2xl bg-ivory/5 p-6 ring-1 ring-ivory/10">
            <p className="font-medium">Wedding, festive, office, or a gift for someone special — we&rsquo;re happy to help with all of it.</p>
            <ol className="mt-5 space-y-3">
              {["Tell us the occasion and your budget", "Share your style and favourite colours", "Get a shortlist of pieces that suit you"].map((step, i) => (
                <li key={step} className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-zari font-display text-lg text-ink">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            <WhatsAppButton source="contact" className="mt-6 w-full" message={STYLING_MESSAGE}>
              Book your session on WhatsApp
            </WhatsAppButton>
          </div>
        </div>
      </section>

      {/* Why Selvora */}
      <section aria-labelledby="why-title" className="container-page mt-16 text-center md:mt-24">
        <p className="flex items-center justify-center gap-2 text-[0.82rem] font-medium uppercase tracking-[0.2em] text-madder">
          <span aria-hidden className="inline-block size-1.5 rotate-45 bg-zari" /> Why Selvora
        </p>
        <p className="mx-auto mt-5 max-w-3xl text-xl leading-relaxed text-pretty md:text-2xl">
          An outfit isn&rsquo;t just something you wear. It&rsquo;s the one people ask about, the one you remember, the one that gets passed down. We want yours to be that one.
        </p>
        <Selvedge className="mx-auto my-8 max-w-xs" />
        <h2 id="why-title" className="text-[2.4rem] italic text-madder md:text-[3.6rem]" style={{ fontVariationSettings: '"SOFT" 100, "opsz" 144' }}>
          Wear something no one else has.
        </h2>
        <Link href="/shop" className={cn(buttonVariants({ size: "xl" }), "mt-8")}>
          Explore the collection <ArrowRight aria-hidden />
        </Link>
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
              {site.instagram && (
                <li>
                  <a href={`https://instagram.com/${site.instagram}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:underline">
                    <InstagramIcon className="text-madder" /> @{site.instagram}
                  </a>
                </li>
              )}
              <li className="flex items-center gap-3"><MessageCircleHeart className="size-5 text-madder" aria-hidden /> Delivering in {site.deliveryAreas.join(" & ")} · <Link href="/shipping-returns" className="underline hover:text-madder">Shipping & returns</Link></li>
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
