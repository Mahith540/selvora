"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Heart, Menu, Search, ShoppingBag } from "lucide-react";
import { Logo } from "@/components/brand/brand";
import { useCatalog, useSaleActive } from "@/components/store/catalog-provider";
import { sale } from "@/config/sale";
import { SearchDialog } from "@/components/store/search-dialog";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { WhatsAppButton } from "@/components/store/whatsapp";
import { shopChildCategories as childCategories, shopTopCategories as topCategories } from "@/lib/catalog/selectors";
import { generalMessage } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { useHydrated, useShop } from "@/stores/shop";

const NAV = [
  { href: "/shop?occasion=wedding", label: "Wedding" },
  { href: "/about", label: "Our story" },
];

export function Header() {
  const catalog = useCatalog();
  const onSale = useSaleActive();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const wishCount = useShop((s) => s.wishlist.length);
  const bagCount = useShop((s) => s.bag.reduce((n, b) => n + b.qty, 0));
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const tops = topCategories(catalog);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // "/" opens search, like most shops
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !/input|textarea|select/i.test(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href: string) => pathname === href.split("?")[0] && !href.includes("?");

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-ivory">
        Skip to content
      </a>
      <div className="bg-madder-deep text-ivory">
        {onSale ? (
          <p className="container-page py-1.5 text-center text-[0.82rem] tracking-wide">
            <span aria-hidden>🪔 </span>
            <strong className="font-semibold">{sale.name} is live</strong> — {sale.percent}% off everything, till {sale.endsLabel} ·{" "}
            <Link href="/shop" className="whitespace-nowrap font-semibold underline underline-offset-2">Shop now</Link>
          </p>
        ) : (
          <p className="container-page py-1.5 text-center text-[0.82rem] tracking-wide">
            We&rsquo;re new — our first customers get our best offers ·{" "}
            <Link href="/about#early-title" className="whitespace-nowrap font-semibold underline underline-offset-2">See perks</Link>
          </p>
        )}
      </div>
      <header
        className={cn(
          "sticky top-0 z-40 bg-background/92 backdrop-blur-md transition-shadow",
          scrolled && "shadow-[0_1px_0_var(--border),0_8px_24px_-16px_rgb(34_27_23/0.25)]",
        )}
      >
        <div className="container-page flex h-16 items-center gap-2 md:h-[4.5rem]">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              render={
                <button type="button" className="-ml-2 grid size-11 place-items-center rounded-full hover:bg-muted lg:hidden" aria-label="Open menu" />
              }
            >
              <Menu className="size-6" />
            </SheetTrigger>
            <SheetContent side="left" className="w-[88%] max-w-sm gap-0 bg-background p-0">
              <div className="flex h-16 items-center px-5">
                <SheetTitle render={<div />}>
                  <Logo />
                </SheetTitle>
              </div>
              <div className="selvedge" aria-hidden />
              <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 py-4" onClick={(e) => (e.target as HTMLElement).closest("a") && setMenuOpen(false)}>
                {tops.map((top) => (
                  <div key={top.id} className="mb-6">
                    <Link href={`/shop/${top.slug}`} className="block py-2 font-display text-2xl">
                      {top.name}
                    </Link>
                    <ul className="mt-1 grid grid-cols-2 gap-x-4">
                      {childCategories(catalog, top.id).map((c) => (
                        <li key={c.id}>
                          <Link href={`/shop/${top.slug}/${c.slug}`} className="block py-2.5 text-[1.02rem] text-muted-foreground hover:text-ink">
                            {c.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <p className="mb-2 text-[0.8rem] uppercase tracking-[0.16em] text-madder">Shop by occasion</p>
                <ul className="mb-6 flex flex-wrap gap-2">
                  {catalog.occasions.filter((o) => o.kind === "occasion").map((o) => (
                    <li key={o.id}>
                      <Link href={`/shop?occasion=${o.slug}`} className="inline-flex h-11 items-center rounded-full border px-4 text-[0.95rem] hover:border-ink">
                        {o.name}
                      </Link>
                    </li>
                  ))}
                </ul>
                <ul className="border-t pt-3">
                  {[...NAV.slice(1), { href: "/wishlist", label: "Wishlist" }, { href: "/bag", label: "Your bag" }].map((n) => (
                    <li key={n.href}>
                      <Link href={n.href} className="block py-3 text-lg">
                        {n.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="border-t p-5">
                <WhatsAppButton className="w-full" source="float" message={generalMessage()}>
                  Chat with us
                </WhatsAppButton>
              </div>
            </SheetContent>
          </Sheet>

          <Logo className="mr-auto lg:mr-10" />

          <nav aria-label="Main" className="mr-auto hidden items-center gap-1 lg:flex">
            {tops.map((top) => (
              <div key={top.id} className="group relative">
                <Link
                  href={`/shop/${top.slug}`}
                  className={cn("inline-flex h-11 items-center rounded-full px-4 text-[0.98rem] hover:bg-muted", pathname.startsWith(`/shop/${top.slug}`) && "text-madder")}
                >
                  {top.name}
                </Link>
                <div className="invisible absolute left-0 top-full z-50 w-[30rem] translate-y-1 rounded-xl border bg-popover p-5 opacity-0 shadow-xl transition group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                  <div className="grid grid-cols-2 gap-1">
                    {childCategories(catalog, top.id).map((c) => (
                      <Link key={c.id} href={`/shop/${top.slug}/${c.slug}`} className="rounded-lg p-3 hover:bg-muted">
                        <span className="block font-display text-lg">{c.name}</span>
                        <span className="line-clamp-2 text-sm text-muted-foreground">{c.description}</span>
                      </Link>
                    ))}
                  </div>
                  <Link href={`/shop/${top.slug}`} className="mt-3 block border-t px-3 pt-3 text-sm font-medium text-madder hover:underline">
                    View all {top.name.toLowerCase()} →
                  </Link>
                </div>
              </div>
            ))}
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isActive(n.href) ? "page" : undefined}
                className="inline-flex h-11 items-center rounded-full px-4 text-[0.98rem] hover:bg-muted aria-[current=page]:text-madder"
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="grid size-11 place-items-center rounded-full hover:bg-muted md:w-auto md:grid-flow-col md:gap-2 md:border md:px-4"
              aria-label="Search (press /)"
            >
              <Search className="size-5" />
              <span className="hidden text-[0.95rem] text-muted-foreground md:inline">Search sarees, dresses…</span>
            </button>
            <IconLink href="/wishlist" label="Wishlist" count={hydrated ? wishCount : 0} className="hidden sm:grid">
              <Heart className="size-5" />
            </IconLink>
            <IconLink href="/bag" label="Bag" count={hydrated ? bagCount : 0} className="hidden sm:grid">
              <ShoppingBag className="size-5" />
            </IconLink>
          </div>
        </div>
        <div className="selvedge-thin opacity-70" aria-hidden />
      </header>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}

function IconLink({ href, label, count, children, className }: { href: string; label: string; count: number; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("relative size-11 place-items-center rounded-full hover:bg-muted", className)} aria-label={`${label}${count ? `, ${count} item${count > 1 ? "s" : ""}` : ""}`}>
      {children}
      {count > 0 && (
        <span aria-hidden className="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full bg-madder px-1 text-[0.7rem] font-semibold leading-5 text-primary-foreground">
          {count}
        </span>
      )}
    </Link>
  );
}
