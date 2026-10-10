"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Expand, Info, X, ZoomIn, ZoomOut } from "lucide-react";
import { AiBadge } from "./ai-badge";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { ProductImage } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Product gallery: swipe on phones, arrows + thumbnails everywhere (no swipe-only
 * interaction), and a full-screen viewer with zoom buttons and pinch-zoom.
 */
export function Gallery({ images, name, soldOut }: { images: ProductImage[]; name: string; soldOut?: boolean }) {
  const [emblaRef, embla] = useEmblaCarousel({ loop: images.length > 1 });
  const [index, setIndex] = useState(0);
  const [viewer, setViewer] = useState(false);

  useEffect(() => {
    if (!embla) return;
    const onSelect = () => setIndex(embla.selectedScrollSnap());
    embla.on("select", onSelect);
    embla.on("reInit", onSelect);
    return () => {
      embla.off("select", onSelect);
      embla.off("reInit", onSelect);
    };
  }, [embla]);

  const go = useCallback((i: number) => embla?.scrollTo(i), [embla]);

  if (!images.length) return <div className="aspect-[3/4] rounded-2xl bg-sand" />;

  return (
    <div className="md:sticky md:top-28" aria-roledescription="carousel" aria-label={`Photos of ${name}`}>
      <div className="relative">
        <div ref={emblaRef} className="overflow-hidden rounded-2xl bg-sand">
          <div className="flex touch-pan-y">
            {images.map((img, i) => (
              <div key={img.id} className="relative aspect-[3/4] min-w-0 flex-[0_0_100%]" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${images.length}`}>
                <button type="button" onClick={() => setViewer(true)} className="absolute inset-0 cursor-zoom-in" aria-label={`Open photo ${i + 1} full screen`}>
                  <Image
                    src={img.url}
                    alt={img.alt}
                    fill
                    priority={i === 0}
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className={cn("object-contain", soldOut && "grayscale-[50%]")}
                  />
                </button>
                {img.isAi && <AiBadge className="absolute left-3 top-3" />}
              </div>
            ))}
          </div>
        </div>

        <button type="button" onClick={() => setViewer(true)} className="absolute bottom-3 right-3 grid size-11 place-items-center rounded-full bg-card/90 shadow backdrop-blur" aria-label="View full screen">
          <Expand className="size-5" />
        </button>

        {images.length > 1 && (
          <>
            <button type="button" onClick={() => embla?.scrollPrev()} className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-card/90 shadow backdrop-blur" aria-label="Previous photo">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" onClick={() => embla?.scrollNext()} className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-card/90 shadow backdrop-blur" aria-label="Next photo">
              <ChevronRight className="size-5" />
            </button>
            <p className="absolute bottom-3 left-3 rounded-full bg-card/90 px-3 py-1 text-sm backdrop-blur" aria-live="polite">
              {index + 1} / {images.length}
            </p>
          </>
        )}
      </div>

      {images.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto no-scrollbar" aria-label="Choose photo">
          {images.map((img, i) => (
            <li key={img.id}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === index}
                aria-label={`Show photo ${i + 1}`}
                className={cn("relative block h-20 w-16 overflow-hidden rounded-lg border-2 bg-sand transition", i === index ? "border-ink" : "border-transparent opacity-70 hover:opacity-100")}
              >
                <Image src={img.urlSm ?? img.url} alt="" fill sizes="64px" className="object-cover" />
                {img.isAi && <span className="absolute inset-x-0 bottom-0 bg-ink/75 py-0.5 text-center text-[0.6rem] font-semibold text-ivory">AI</span>}
              </button>
            </li>
          ))}
        </ul>
      )}

      {images.some((i) => i.isAi) && <AiNotice current={Boolean(images[index]?.isAi)} />}

      <Viewer open={viewer} onOpenChange={setViewer} images={images} index={index} onIndex={go} name={name} />
    </div>
  );
}

function Viewer({
  open,
  onOpenChange,
  images,
  index,
  onIndex,
  name,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  images: ProductImage[];
  index: number;
  onIndex: (i: number) => void;
  name: string;
}) {
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const img = images[index];
  const step = (d: number) => {
    setZoom(false);
    onIndex((index + d + images.length) % images.length);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setZoom(false); onOpenChange(o); }}>
      <DialogContent showCloseButton={false} className="h-dvh max-h-none w-screen max-w-none rounded-none bg-ink p-0 text-ivory ring-0 sm:max-w-none">
        <DialogTitle className="sr-only">{name} — photo {index + 1}</DialogTitle>
        <div
          className="relative h-full w-full overflow-auto"
          style={{ touchAction: "pinch-zoom pan-x pan-y" }}
        >
          <div
            className={cn("relative h-full w-full transition-transform duration-300", zoom ? "cursor-zoom-out" : "cursor-zoom-in")}
            style={{ transform: zoom ? "scale(2.2)" : "none", transformOrigin: origin }}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
              setZoom((z) => !z);
            }}
          >
            {img && <Image src={img.url} alt={img.alt} fill sizes="100vw" className="object-contain" quality={85} />}
          </div>
        </div>
        {img?.isAi && (
          <p className="absolute inset-x-3 top-16 mx-auto max-w-md rounded-lg bg-ink/80 px-3 py-2 text-center text-sm text-ivory backdrop-blur" style={{ top: "max(4.5rem, calc(env(safe-area-inset-top) + 3.75rem))" }}>
            AI-generated model photo — colour and design may vary slightly from the actual saree.
          </p>
        )}
        <div className="absolute right-3 top-3 flex gap-2" style={{ top: "max(0.75rem, env(safe-area-inset-top))" }}>
          <button type="button" onClick={() => setZoom((z) => !z)} className="grid size-12 place-items-center rounded-full bg-ivory/15 backdrop-blur hover:bg-ivory/25" aria-label={zoom ? "Zoom out" : "Zoom in"}>
            {zoom ? <ZoomOut className="size-5" /> : <ZoomIn className="size-5" />}
          </button>
          <button type="button" onClick={() => onOpenChange(false)} className="grid size-12 place-items-center rounded-full bg-ivory/15 backdrop-blur hover:bg-ivory/25" aria-label="Close">
            <X className="size-6" />
          </button>
        </div>
        {images.length > 1 && (
          <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-4" style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}>
            <button type="button" onClick={() => step(-1)} className="grid size-12 place-items-center rounded-full bg-ivory/15 backdrop-blur" aria-label="Previous photo">
              <ChevronLeft className="size-6" />
            </button>
            <span className="min-w-14 text-center">{index + 1} / {images.length}</span>
            <button type="button" onClick={() => step(1)} className="grid size-12 place-items-center rounded-full bg-ivory/15 backdrop-blur" aria-label="Next photo">
              <ChevronRight className="size-6" />
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Shown under the gallery whenever a product has AI-model photos. */
function AiNotice({ current }: { current: boolean }) {
  return (
    <p role="note" className={cn("mt-3 flex gap-2.5 rounded-xl border px-3.5 py-3 text-[0.92rem] leading-snug transition-colors", current ? "border-zari bg-[#fbf3e1]" : "bg-card")}>
      <Info className="mt-0.5 size-4 shrink-0 text-madder" aria-hidden />
      <span>
        <strong className="font-semibold">Photos marked “AI model” use an AI-generated model.</strong> Colour and design may vary slightly from the actual saree — the flat-lay photos show the true colours. Ask us on WhatsApp for real daylight photos or a video.
      </span>
    </p>
  );
}
