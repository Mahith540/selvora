"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ExternalLink, FolderTree, Images, LayoutDashboard, LogOut, Menu, MessageSquareQuote, Package } from "lucide-react";
import { Logo } from "@/components/brand/brand";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { logout } from "@/app/admin/(auth)/login/actions";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories & occasions", icon: FolderTree },
  { href: "/admin/media", label: "Homepage & lookbook", icon: Images },
  { href: "/admin/testimonials", label: "Testimonials", icon: MessageSquareQuote },
];

export function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));

  const nav = (
    <nav aria-label="Studio" className="flex flex-1 flex-col gap-1 p-3">
      {NAV.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={() => setOpen(false)}
          aria-current={active(href) ? "page" : undefined}
          className={cn("flex min-h-11 items-center gap-3 rounded-lg px-3 text-[0.98rem] transition hover:bg-muted", active(href) && "bg-ink text-ivory hover:bg-ink")}
        >
          <Icon className="size-5" aria-hidden />
          {label}
        </Link>
      ))}
      <div className="mt-auto border-t pt-3">
        <a href="/" target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 rounded-lg px-3 hover:bg-muted">
          <ExternalLink className="size-5" aria-hidden /> View storefront
        </a>
        <p className="truncate px-3 pt-2 text-sm text-muted-foreground" title={email}>{email}</p>
        <form action={logout}>
          <button type="submit" className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 hover:bg-muted">
            <LogOut className="size-5" aria-hidden /> Sign out
          </button>
        </form>
      </div>
    </nav>
  );

  return (
    <div className="min-h-dvh bg-sand/40 lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r bg-card lg:flex">
        <div className="flex h-16 items-center gap-2 px-5">
          <Logo className="text-2xl" />
          <span className="rounded bg-muted px-1.5 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">Studio</span>
        </div>
        <div className="selvedge-thin" aria-hidden />
        {nav}
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-card px-3 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="grid size-11 place-items-center rounded-lg hover:bg-muted" aria-label="Open studio menu">
          <Menu className="size-6" />
        </button>
        <Logo className="text-xl" />
        <span className="rounded bg-muted px-1.5 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">Studio</span>
      </header>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 gap-0 p-0">
          <SheetTitle className="flex h-14 items-center px-5 font-display text-xl">Selvora Studio</SheetTitle>
          {nav}
        </SheetContent>
      </Sheet>

      <main id="main" className="min-w-0 px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}

export function PageTitle({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl md:text-4xl">{title}</h1>
        {description && <p className="mt-1 text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
