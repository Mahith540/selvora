import type { Metadata } from "next";
import { Lookbook } from "@/components/brand/pages";

export const metadata: Metadata = {
  title: "Lookbook & portfolio",
  description: "Real weddings, festivals and moments in Selvora sarees and dresses — plus our designer, our weavers and how every piece is made.",
  alternates: { canonical: "/lookbook" },
};

export default function LookbookPage() {
  return <Lookbook />;
}
