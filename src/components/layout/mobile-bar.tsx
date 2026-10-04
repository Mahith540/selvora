"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, LayoutGrid, ShoppingBag } from "lucide-react";
import { WhatsAppButton, WhatsAppIcon } from "@/components/store/whatsapp";
import { generalMessage, waLink } from "@/lib/whatsapp";
import { trackEnquiry } from "@/lib/whatsapp/track";
import { cn } from "@/lib/utils";
import { useHydrated, useShop } from "@/stores/shop";

/**
 * Mobile: a sticky bottom bar — 4 big labelled tabs + a WhatsApp button.
 * Labels under icons (no hidden gestures) for our 35–50 shoppers.
 * Product pages render their own sticky "Order" bar instead.
 * Desktop: a floating "Chat with us" pill.
 */
export function MobileBar() {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const wish = useShop((s) => s.wishlist.length);
  const bag = useShop((s) => s.bag.reduce((n, b) => n + b.qty, 0));
  if (pathname.startsWith("/product/")) return null;

  const tabs = [
    { href: "/", label: "Home", icon: Home, active: pathname === "/" },
    { href: "/shop", label: "Shop", icon: LayoutGrid, active: pathname.startsWith("/shop") },
    { href: "/wishlist", label: "Saved", icon: Heart, count: wish, active: pathname === "/wishlist" },
    { href: "/bag", label: "Bag", icon: ShoppingBag, count: bag, active: pathname === "/bag" },
  ];

  return (
    <nav aria-label="Quick links" className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur-md md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="selvedge-thin opacity-70" aria-hidden />
      <div className="flex items-stretch gap-1 px-2 py-1.5">
        {tabs.map(({ href, label, icon: Icon, count, active }) => (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn("relative flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg text-[0.72rem] font-medium", active ? "text-madder" : "text-muted-foreground")}
          >
            <Icon className="size-[1.35rem]" aria-hidden />
            {label}
            {hydrated && count ? (
              <span className="absolute right-[18%] top-0.5 grid min-w-[1.1rem] place-items-center rounded-full bg-madder px-1 text-[0.65rem] leading-[1.1rem] text-primary-foreground">
                {count}
                <span className="sr-only"> items</span>
              </span>
            ) : null}
          </Link>
        ))}
        <a
          href={waLink(generalMessage())}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEnquiry("sticky")}
          className="ml-1 flex min-h-12 flex-[1.4] items-center justify-center gap-1.5 rounded-xl bg-whatsapp px-3 text-[0.92rem] font-semibold text-white"
        >
          <WhatsAppIcon className="size-5" />
          Chat
          <span className="sr-only"> with us on WhatsApp (opens WhatsApp)</span>
        </a>
      </div>
    </nav>
  );
}

export function FloatingChat() {
  return (
    <div className="fixed bottom-6 right-6 z-40 hidden md:block">
      <WhatsAppButton source="float" message={generalMessage()} className="rounded-full pl-4 pr-5 shadow-lg shadow-ink/20">
        Chat with us
      </WhatsAppButton>
    </div>
  );
}
