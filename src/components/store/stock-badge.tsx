import { stockLabel } from "@/lib/catalog/selectors";
import type { StockStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function StockBadge({ status, className }: { status: StockStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.78rem] font-semibold",
        status === "sold_out" && "bg-ink text-ivory",
        status === "low" && "bg-[#fbecc8] text-warning",
        status === "in_stock" && "bg-[#e3efe5] text-success",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          status === "sold_out" && "bg-ivory",
          status === "low" && "bg-warning motion-safe:animate-pulse",
          status === "in_stock" && "bg-success",
        )}
      />
      {stockLabel[status]}
    </span>
  );
}
