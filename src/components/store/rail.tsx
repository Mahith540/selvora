"use client";

import { Children, useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Horizontal scroller. On phones the next card peeks in (an obvious "there's more"),
 * and on every size there are real Prev/Next buttons — no hidden swipe-only gestures.
 */
export function Rail({ children, label, itemClassName }: { children: React.ReactNode; label: string; itemClassName?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    el?.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div className="relative">
      <ul
        ref={ref}
        aria-label={label}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 md:mx-0 md:gap-4 md:px-0 md:scroll-px-0"
      >
        {Children.map(children, (child) => (
          <li className={cn("shrink-0 snap-start", itemClassName)}>{child}</li>
        ))}
      </ul>
      <div className="mt-4 flex justify-end gap-2">
        <RailButton onClick={() => scroll(-1)} disabled={edges.start} label={`Previous ${label.toLowerCase()}`}>
          <ChevronLeft className="size-5" />
        </RailButton>
        <RailButton onClick={() => scroll(1)} disabled={edges.end} label={`More ${label.toLowerCase()}`}>
          <ChevronRight className="size-5" />
        </RailButton>
      </div>
    </div>
  );
}

function RailButton({ onClick, disabled, label, children }: { onClick: () => void; disabled: boolean; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="grid size-11 place-items-center rounded-full border bg-card transition hover:border-ink disabled:opacity-35"
    >
      {children}
    </button>
  );
}
