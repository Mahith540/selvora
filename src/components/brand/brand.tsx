import Link from "next/link";
import { cn } from "@/lib/utils";
import { MARK, MARK_VIEWBOX } from "./logo-paths";

/**
 * The Selvora mark: a mehrab arch in zari gold crowned by the Sudarshana chakra,
 * with an engraved lotus and an italic "S". `compact` (default) is tuned for
 * small sizes like the header; use `full` where the mark is shown large.
 */
export function Mark({ className, tone = "light", detail = "compact", title }: { className?: string; tone?: "light" | "dark"; detail?: "compact" | "full"; title?: string }) {
  const gold = tone === "dark" ? "#c9a45c" : "var(--zari)";
  const letter = tone === "dark" ? "var(--background)" : "var(--primary)";
  const v = MARK[detail];
  return (
    <svg viewBox={MARK_VIEWBOX} className={cn("shrink-0", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {v.strokes.map((s, i) => (
        <path key={i} d={s.d} fill="none" stroke={gold} strokeWidth={s.w} strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {v.fills.map((d, i) => (
        <path key={`f${i}`} d={d} fill={gold} />
      ))}
      <path d={v.letter} fill={letter} />
    </svg>
  );
}

/** Wordmark lockup: arch mark + spaced "SELVORA" in Fraunces caps. Scales with font-size. */
export function Logo({ className, tone = "ink", tagline, detail = "compact" }: { className?: string; tone?: "ink" | "ivory"; tagline?: boolean; detail?: "compact" | "full" }) {
  return (
    <Link
      href="/"
      aria-label="Selvora — home"
      className={cn("inline-flex items-center gap-[0.45em] text-[1.5rem] leading-none", tone === "ivory" ? "text-ivory" : "text-ink", className)}
    >
      <Mark tone={tone === "ivory" ? "dark" : "light"} detail={detail} className="h-[1.55em] w-auto" />
      <span className="flex flex-col">
        <span className="font-display text-[0.78em] font-[380] uppercase tracking-[0.32em]" style={{ fontVariationSettings: '"SOFT" 0, "opsz" 144' }}>
          Selvora
        </span>
        {tagline && (
          <span className={cn("mt-[0.35em] text-[0.3em] font-medium uppercase tracking-[0.34em]", tone === "ivory" ? "text-[#d9bf7f]" : "text-madder")}>
            Sarees · Hyderabad
          </span>
        )}
      </span>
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
