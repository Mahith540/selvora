import type { Metadata } from "next";
import { Suspense } from "react";
import { Listing } from "@/components/store/listing";
import { ListingSkeleton } from "@/components/store/listing-skeleton";

export const metadata: Metadata = {
  title: "Shop sarees & dresses",
  description: "Browse handwoven sarees and small-batch dresses by occasion, mood, fabric, colour and price. Order on WhatsApp.",
  alternates: { canonical: "/shop" },
};

export default function ShopPage() {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <Listing />
    </Suspense>
  );
}
