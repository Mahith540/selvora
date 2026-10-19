"use client";

import Link from "next/link";
import { useCatalog } from "@/components/store/catalog-provider";
import { shopTopCategories } from "@/lib/catalog/selectors";

/** Footer links for collections other than sarees — only those with products on sale. */
export function FooterShopExtras() {
  const catalog = useCatalog();
  return (
    <>
      {shopTopCategories(catalog)
        .filter((c) => c.slug !== "sarees")
        .map((c) => (
          <li key={c.id}>
            <Link href={`/shop/${c.slug}`} className="block py-1.5 hover:text-ivory hover:underline">
              {c.name}
            </Link>
          </li>
        ))}
    </>
  );
}
