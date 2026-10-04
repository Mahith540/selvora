import Link from "next/link";
import { cn } from "@/lib/utils";

/** Wordmark: Fraunces italic "Selvora" with a woven diamond in place of a tittle. */
export function Logo({ className, tone = "ink" }: { className?: string; tone?: "ink" | "ivory" }) {
  return (
    <Link
      href="/"
      aria-label="Selvora — home"
      className={cn(
        "inline-flex items-center gap-1.5 font-display text-[1.65rem] leading-none italic tracking-tight",
        tone === "ivory" ? "text-ivory" : "text-ink",
        className,
      )}
      style={{ fontVariationSettings: '"SOFT" 100, "opsz" 144' }}
    >
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className="shrink-0 -translate-y-px">
        <path d="M6 0 12 6 6 12 0 6Z" className="fill-madder" />
        <path d="M6 3 9 6 6 9 3 6Z" className="fill-zari" />
      </svg>
      Selvora
    </Link>
  );
}

/** The signature woven edge. Decorative only. */
export function Selvedge({ className, thin }: { className?: string; thin?: boolean }) {
  return <div aria-hidden className={cn(thin ? "selvedge-thin" : "selvedge", "w-full", className)} />;
}

/** Editorial section heading: tiny woven eyebrow, display title, optional action. */
export function SectionHeading({
  eyebrow,
  title,
  intro,
  action,
  className,
  align = "left",
  id,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  align?: "left" | "center";
  id?: string;
}) {
  return (
    <div className={cn("mb-6 md:mb-10 flex flex-col gap-3", align === "center" && "items-center text-center", className)}>
      {eyebrow && (
        <p className="flex items-center gap-2 text-[0.8rem] font-medium uppercase tracking-[0.18em] text-madder">
          <span aria-hidden className="inline-block size-1.5 rotate-45 bg-zari" />
          {eyebrow}
        </p>
      )}
      <div className={cn("flex w-full items-end justify-between gap-4", align === "center" && "justify-center")}>
        <h2 id={id} className="text-[1.85rem] md:text-[2.6rem] text-balance">
          {title}
        </h2>
        {action && <div className="hidden shrink-0 md:block">{action}</div>}
      </div>
      {intro && <p className="max-w-2xl text-muted-foreground text-pretty md:text-lg">{intro}</p>}
      {action && <div className="md:hidden">{action}</div>}
    </div>
  );
}
