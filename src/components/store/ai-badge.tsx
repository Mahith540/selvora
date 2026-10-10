import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/** Marks photos that use an AI-generated model. */
export function AiBadge({ className }: { className?: string }) {
  return (
    <span className={cn("pointer-events-none inline-flex items-center gap-1 rounded-full bg-ink/80 px-2.5 py-1 text-[0.75rem] font-semibold text-ivory backdrop-blur", className)}>
      <Sparkles className="size-3.5" aria-hidden /> AI model
    </span>
  );
}
