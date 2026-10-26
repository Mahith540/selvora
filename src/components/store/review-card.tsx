"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BadgeCheck, Quote } from "lucide-react";
import type { Product, Testimonial } from "@/lib/types";
import { cn } from "@/lib/utils";

const LONG = 320; // characters before "Read more"

/** Customer review card — shared by the home page and product pages. */
export function ReviewCard({ review, product, className }: { review: Testimonial; product?: Product; className?: string }) {
  const [open, setOpen] = useState(false);
  const long = review.quote.length > LONG;
  return (
    <figure className={cn("flex h-full flex-col rounded-2xl bg-card p-6 shadow-sm", className)}>
      <Quote className="size-7 text-zari" aria-hidden />
      <blockquote className={cn("mt-3 flex-1 text-[1.05rem] leading-relaxed text-pretty", long && !open && "line-clamp-6")}>&ldquo;{review.quote}&rdquo;</blockquote>
      {long && (
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="mt-2 self-start text-[0.95rem] font-medium text-madder underline-offset-4 hover:underline">
          {open ? "Show less" : "Read more"}
        </button>
      )}
      <figcaption className="mt-5 flex items-center gap-3">
        {review.photo && (
          <span className="relative size-12 shrink-0 overflow-hidden rounded-full bg-sand">
            <Image src={review.photo} alt="" fill sizes="48px" className="object-cover" />
          </span>
        )}
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold">{review.name}</span>
            {review.isVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#e3efe5] px-2 py-0.5 text-[0.75rem] font-semibold text-success">
                <BadgeCheck className="size-3.5" aria-hidden /> Verified purchase
              </span>
            )}
          </span>
          {(review.location || product) && (
            <span className="block text-sm text-muted-foreground">
              {review.location}
              {review.location && product && " · "}
              {product && (
                <Link href={`/product/${product.slug}`} className="underline hover:text-madder">
                  {product.name}
                </Link>
              )}
            </span>
          )}
        </span>
      </figcaption>
    </figure>
  );
}
