import { Selvedge } from "@/components/brand/brand";

/** Shared layout for plain-language policy pages. */
export function PolicyPage({ eyebrow, title, intro, updated, children }: { eyebrow: string; title: string; intro: React.ReactNode; updated: string; children: React.ReactNode }) {
  return (
    <article className="container-page max-w-3xl pt-8 md:pt-14">
      <p className="mb-3 flex items-center gap-2 text-[0.82rem] font-medium uppercase tracking-[0.2em] text-madder">
        <span aria-hidden className="inline-block size-1.5 rotate-45 bg-zari" /> {eyebrow}
      </p>
      <h1 className="text-[2.4rem] leading-[1.08] text-balance md:text-[3.4rem]">{title}</h1>
      <p className="mt-4 text-lg text-muted-foreground text-pretty">{intro}</p>
      <Selvedge thin className="my-8" />
      <div className="space-y-8 text-[1.05rem] leading-relaxed [&_h2]:font-display [&_h2]:text-2xl [&_h2]:mb-2 [&_li]:ml-5 [&_li]:list-disc [&_li]:mb-1.5">{children}</div>
      <p className="mt-10 text-sm text-muted-foreground">Last updated {updated}</p>
    </article>
  );
}
