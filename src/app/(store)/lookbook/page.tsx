import { notFound } from "next/navigation";

// The lookbook is closed for now (no real customer photos yet). To reopen it, restore:
//   import { Lookbook } from "@/components/brand/pages";  →  return <Lookbook />;
// and add "/lookbook" back to the header, footer and sitemap.
export default function LookbookPage() {
  notFound();
}
