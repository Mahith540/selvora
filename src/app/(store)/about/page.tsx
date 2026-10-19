import type { Metadata } from "next";
import { About } from "@/components/brand/pages";
import { site } from "@/config/site";
import { absoluteUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "About Selvora — pieces worth searching for",
  description: `Why ${site.name} exists, what you can count on, personal styling sessions on WhatsApp, and first-customer perks. Based in ${site.city}.`,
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
    ...(site.instagram ? { sameAs: [`https://instagram.com/${site.instagram}`] } : {}),
    areaServed: site.deliveryAreas,
    openingHours: "Mo-Sa 10:00-20:00",
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <About />
    </>
  );
}
