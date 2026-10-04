"use client";

import type { StockStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const OPTIONS: { value: StockStatus; label: string; cls: string }[] = [
  { value: "in_stock", label: "In stock", cls: "data-[on=true]:bg-success data-[on=true]:text-white" },
  { value: "low", label: "Low", cls: "data-[on=true]:bg-warning data-[on=true]:text-white" },
  { value: "sold_out", label: "Sold out", cls: "data-[on=true]:bg-ink data-[on=true]:text-ivory" },
];

export function StockToggle({ value, onChange, label, size = "md" }: { value: StockStatus; onChange: (v: StockStatus) => void; label: string; size?: "sm" | "md" }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border bg-card p-0.5">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          data-on={value === o.value}
          onClick={() => value !== o.value && onChange(o.value)}
          className={cn("rounded-md font-medium transition hover:bg-muted data-[on=true]:hover:opacity-90", size === "sm" ? "h-9 px-2.5 text-[0.82rem]" : "h-10 px-3 text-[0.9rem]", o.cls)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
