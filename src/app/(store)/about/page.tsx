import type { Metadata } from "next";
import { About } from "@/components/brand/pages";
import { site } from "@/config/site";
import { absoluteUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Our story & contact",
  description: `The story behind ${site.name}, how we work with weavers, fabric care, size guide and how to reach us in ${site.city}.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: site.name,
    description: site.description,
    url: absoluteUrl("/"),
    telephone: `+${site.whatsappNumber}`,
    address: { "@type": "PostalAddress", addressLocality: site.city, addressRegion: "Telangana", addressCountry: "IN" },
    sameAs: [`https://instagram.com/${site.instagram}`],
    openingHours: "Mo-Sa 10:00-20:00",
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <About />
    </>
  );
}
