import { saleActiveAt, salePrice } from "@/config/sale";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/store/product-detail";
import { site } from "@/config/site";
import { categoryPath, coverImage, productUrl } from "@/lib/catalog/selectors";
import { getCatalog } from "@/lib/catalog/server";
import { absoluteUrl } from "@/lib/whatsapp";

async function load(slug: string) {
  const catalog = await getCatalog();
  const product = catalog.products.find((p) => p.slug === slug && p.isPublished);
  return { catalog, product };
}

export async function generateStaticParams() {
  const catalog = await getCatalog();
  return catalog.products.filter((p) => p.isPublished).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { product, catalog } = await load(slug);
  if (!product) return { title: "Not found" };
  const img = coverImage(product);
  const cat = categoryPath(catalog, product.categoryId).map((c) => c.name).join(" · ");
  return {
    title: product.name,
    description: `${product.description} ${cat}. Order on WhatsApp from ${site.name}, ${site.city}.`.slice(0, 300),
    alternates: { canonical: productUrl(product) },
    openGraph: {
      type: "website",
      title: `${product.name} · ${site.name}`,
      description: product.description,
      images: img ? [{ url: img.url, alt: img.alt }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const { product, catalog } = await load(slug);
  if (!product) notFound();

  const path = categoryPath(catalog, product.categoryId);
  const availability = { in_stock: "InStock", low: "LimitedAvailability", sold_out: "OutOfStock" }[product.stockStatus];
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.description,
      image: product.images.map((i) => i.url),
      sku: product.id,
      category: path.map((c) => c.name).join(" > "),
      material: product.fabric ?? undefined,
      brand: { "@type": "Brand", name: site.name },
      offers: {
        "@type": "Offer",
        url: absoluteUrl(productUrl(product)),
        priceCurrency: "INR",
        price: saleActiveAt(new Date(catalog.generatedAt).getTime()) ? salePrice(product.price) : product.price,
        availability: `https://schema.org/${availability}`,
        itemCondition: "https://schema.org/NewCondition",
        seller: { "@type": "Organization", name: site.name },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
        ...path.map((c, i) => ({
          "@type": "ListItem",
          position: i + 2,
          name: c.name,
          item: absoluteUrl(`/shop/${path.slice(0, i + 1).map((x) => x.slug).join("/")}`),
        })),
        { "@type": "ListItem", position: path.length + 2, name: product.name },
      ],
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductDetail slug={slug} />
    </>
  );
}
