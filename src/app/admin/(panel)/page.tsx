"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Eye, MessageCircle, Package, Plus, Radio } from "lucide-react";
import { PageTitle } from "@/components/admin/shell";
import { useCatalog } from "@/components/store/catalog-provider";
import { buttonVariants } from "@/components/ui/button";
import { coverImage } from "@/lib/catalog/selectors";
import { getBrowserSupabase } from "@/lib/supabase/client";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Enquiry {
  id: number;
  product_id: string | null;
  source: string;
  item_count: number;
  created_at: string;
}
interface ViewRow {
  product_id: string;
  day: string;
  views: number;
}

const SOURCE_LABEL: Record<string, string> = {
  card: "Product card",
  product: "Product page",
  bag: "Bag enquiry",
  float: "Chat button",
  sticky: "Mobile chat bar",
  contact: "Contact page",
  "size-help": "Fit advice",
};

const istDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);

function ago(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

export default function Dashboard() {
  const catalog = useCatalog();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [views, setViews] = useState<ViewRow[]>([]);
  const [live, setLive] = useState(false);
  const [flash, setFlash] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const sb = getBrowserSupabase();
    if (!sb) return;
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const sinceDay = istDay(new Date(Date.now() - 7 * 86_400_000));

    void sb
      .from("enquiry_events")
      .select("id, product_id, source, item_count, created_at")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(2000)
      .then(({ data }) => data && setEnquiries(data));
    void sb
      .from("product_views")
      .select("product_id, day, views")
      .gte("day", sinceDay)
      .then(({ data }) => data && setViews(data));

    // Enquiries are admin-only (RLS), so the realtime socket must carry the
    // admin's token *before* subscribing — otherwise it joins as anonymous.
    let channel: ReturnType<typeof sb.channel> | null = null;
    let cancelled = false;
    void sb.auth.getSession().then(async ({ data }) => {
      if (cancelled) return;
      if (data.session) await sb.realtime.setAuth(data.session.access_token);
      channel = sb
        .channel("admin-enquiries")
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "enquiry_events" }, (payload) => {
          setEnquiries((e) => [payload.new as Enquiry, ...e]);
          setFlash(true);
          setTimeout(() => setFlash(false), 1600);
        })
        .subscribe((status) => setLive(status === "SUBSCRIBED"));
    });

    const tick = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      cancelled = true;
      clearInterval(tick);
      if (channel) void sb.removeChannel(channel);
    };
  }, []);

  const stats = useMemo(() => {
    const today = istDay(new Date(now));
    const weekAgo = now - 7 * 86_400_000;
    const todayCount = enquiries.filter((e) => istDay(new Date(e.created_at)) === today).length;
    const weekCount = enquiries.filter((e) => new Date(e.created_at).getTime() >= weekAgo).length;
    const byProduct = new Map<string, number>();
    enquiries.forEach((e) => {
      if (e.product_id && new Date(e.created_at).getTime() >= weekAgo) byProduct.set(e.product_id, (byProduct.get(e.product_id) ?? 0) + 1);
    });
    const viewsByProduct = new Map<string, number>();
    views.forEach((v) => viewsByProduct.set(v.product_id, (viewsByProduct.get(v.product_id) ?? 0) + v.views));
    return {
      todayCount,
      weekCount,
      monthCount: enquiries.length,
      topEnquired: [...byProduct.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
      topViewed: [...viewsByProduct.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
      totalViews: [...viewsByProduct.values()].reduce((a, b) => a + b, 0),
    };
  }, [enquiries, views, now]);

  const productById = (id: string) => catalog.products.find((p) => p.id === id);
  const lowStock = catalog.products.filter((p) => p.stockStatus === "low" && p.isPublished);
  const soldOut = catalog.products.filter((p) => p.stockStatus === "sold_out" && p.isPublished);

  return (
    <>
      <PageTitle
        title="Good to see you"
        description="Here's what's happening on Selvora."
        action={
          <Link href="/admin/products/new" className={buttonVariants({ size: "xl" })}>
            <Plus aria-hidden /> Add product
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={<MessageCircle />}
          label="WhatsApp enquiries today"
          value={stats.todayCount}
          extra={
            <span className={cn("inline-flex items-center gap-1.5 text-sm", live ? "text-success" : "text-muted-foreground")}>
              <Radio className={cn("size-4", live && "motion-safe:animate-pulse")} aria-hidden /> {live ? "Live" : "Connecting…"}
            </span>
          }
          highlight={flash}
        />
        <Stat icon={<MessageCircle />} label="Enquiries · last 7 days" value={stats.weekCount} />
        <Stat icon={<Eye />} label="Product views · last 7 days" value={stats.totalViews} />
        <Stat icon={<Package />} label="Products live" value={catalog.products.filter((p) => p.isPublished).length} extra={<span className="text-sm text-muted-foreground">{soldOut.length} sold out</span>} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Recent enquiries" live={live}>
          {enquiries.length === 0 ? (
            <Empty>No taps yet. When a customer taps a WhatsApp button, it shows up here instantly.</Empty>
          ) : (
            <ul className="divide-y" aria-live="polite">
              {enquiries.slice(0, 10).map((e) => {
                const p = e.product_id ? productById(e.product_id) : undefined;
                return (
                  <li key={e.id} className="flex items-center gap-3 py-2.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-whatsapp/10 text-whatsapp"><MessageCircle className="size-4" aria-hidden /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{p ? p.name : e.item_count > 1 ? `${e.item_count} items from bag` : "General chat"}</span>
                      <span className="block text-sm text-muted-foreground">{SOURCE_LABEL[e.source] ?? e.source}</span>
                    </span>
                    <time dateTime={e.created_at} className="shrink-0 text-sm text-muted-foreground">{ago(e.created_at, now)}</time>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Most viewed · 7 days">
          <ProductList entries={stats.topViewed} productById={productById} unit="views" empty="Views will appear as customers browse." />
        </Panel>

        <Panel title="Most enquired · 7 days">
          <ProductList entries={stats.topEnquired} productById={productById} unit="enquiries" empty="Products customers ask about will appear here." />
        </Panel>
      </div>

      {(lowStock.length > 0 || soldOut.length > 0) && (
        <Panel title="Needs attention" className="mt-6">
          <ul className="grid gap-2 md:grid-cols-2">
            {[...lowStock, ...soldOut].map((p) => (
              <li key={p.id}>
                <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-muted">
                  <AlertTriangle className={cn("size-5 shrink-0", p.stockStatus === "low" ? "text-warning" : "text-ink")} aria-hidden />
                  <span className="flex-1 truncate">{p.name}</span>
                  <span className="text-sm text-muted-foreground">{p.stockStatus === "low" ? "Low stock" : "Sold out"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}

function Stat({ icon, label, value, extra, highlight }: { icon: React.ReactNode; label: string; value: number; extra?: React.ReactNode; highlight?: boolean }) {
  return (
    <div className={cn("rounded-2xl border bg-card p-5 transition-colors duration-700", highlight && "border-whatsapp bg-whatsapp/10")}>
      <div className="flex items-center justify-between text-muted-foreground [&_svg]:size-5">
        {icon}
        {extra}
      </div>
      <p className="mt-3 font-display text-4xl tabular-nums">{value.toLocaleString("en-IN")}</p>
      <p className="mt-1 text-[0.95rem] text-muted-foreground">{label}</p>
    </div>
  );
}

function Panel({ title, live, className, children }: { title: string; live?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5", className)}>
      <h2 className="mb-3 flex items-center gap-2 font-display text-xl">
        {title}
        {live && <span className="size-2 rounded-full bg-success motion-safe:animate-pulse" aria-hidden />}
      </h2>
      {children}
    </section>
  );
}

function ProductList({ entries, productById, unit, empty }: { entries: [string, number][]; productById: (id: string) => Product | undefined; unit: string; empty: string }) {
  if (!entries.length) return <Empty>{empty}</Empty>;
  return (
    <ol className="flex flex-col gap-2">
      {entries.map(([id, n], i) => {
        const p = productById(id);
        if (!p) return null;
        const img = coverImage(p);
        return (
          <li key={id}>
            <Link href={`/admin/products/${id}`} className="flex items-center gap-3 rounded-lg p-1.5 hover:bg-muted">
              <span className="w-5 text-center font-display text-lg text-muted-foreground">{i + 1}</span>
              <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded bg-sand">{img && <Image src={img.urlSm ?? img.url} alt="" fill sizes="40px" className="object-cover" />}</span>
              <span className="min-w-0 flex-1 truncate">{p.name}</span>
              <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{n} {unit}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg bg-muted p-4 text-[0.95rem] text-muted-foreground">{children}</p>;
}
