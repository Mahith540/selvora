import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Listing } from "@/components/store/listing";
import { ListingSkeleton } from "@/components/store/listing-skeleton";
import { categoryBySlug } from "@/lib/catalog/selectors";
import { getCatalog } from "@/lib/catalog/server";

async function resolve(slug: string[]) {
  if (slug.length > 2) return null;
  const catalog = await getCatalog();
  const top = categoryBySlug(catalog, slug[0]);
  if (!top || top.parentId || !top.isActive) return null;
  const sub = slug[1] ? categoryBySlug(catalog, slug[1]) : undefined;
  if (slug[1] && (!sub || sub.parentId !== top.id || !sub.isActive)) return null;
  return { top, sub };
}

export async function generateMetadata({ params }: PageProps<"/shop/[...slug]">): Promise<Metadata> {
  const { slug } = await params;
  const r = await resolve(slug);
  if (!r) return {};
  const name = r.sub ? `${r.sub.name} ${r.top.name}` : r.top.name;
  return {
    title: name,
    description: (r.sub ?? r.top).description ?? undefined,
    alternates: { canonical: `/shop/${slug.join("/")}` },
    openGraph: { images: (r.sub ?? r.top).image ? [{ url: (r.sub ?? r.top).image! }] : undefined },
  };
}

export async function generateStaticParams() {
  const catalog = await getCatalog();
  const tops = catalog.categories.filter((c) => !c.parentId);
  return [
    ...tops.map((t) => ({ slug: [t.slug] })),
    ...catalog.categories.filter((c) => c.parentId).map((c) => ({ slug: [tops.find((t) => t.id === c.parentId)!.slug, c.slug] })),
  ];
}

export default async function CategoryPage({ params }: PageProps<"/shop/[...slug]">) {
  const { slug } = await params;
  const r = await resolve(slug);
  if (!r) notFound();
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <Listing categorySlug={r.top.slug} subSlug={r.sub?.slug} />
    </Suspense>
  );
}
