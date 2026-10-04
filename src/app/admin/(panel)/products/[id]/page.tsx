"use client";

import Link from "next/link";
import { use } from "react";
import { ProductForm } from "@/components/admin/product-form";
import { useCatalog } from "@/components/store/catalog-provider";

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const catalog = useCatalog();
  const product = catalog.products.find((p) => p.id === id);
  if (!product) {
    return (
      <div className="rounded-2xl border border-dashed p-10 text-center">
        <p className="font-display text-2xl">Product not found</p>
        <Link href="/admin/products" className="mt-3 inline-block text-madder underline">Back to products</Link>
      </div>
    );
  }
  // key: remount the form if the product is replaced (e.g. after first save)
  return <ProductForm key={product.id} product={product} />;
}
