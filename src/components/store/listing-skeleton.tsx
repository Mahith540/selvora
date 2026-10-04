import { ProductCardSkeleton } from "./product-card";

export function ListingSkeleton() {
  return (
    <div className="container-page pt-6 md:pt-10" aria-busy="true" aria-label="Loading products">
      <div className="mb-4 h-4 w-40 rounded skeleton-shimmer" />
      <div className="mb-3 h-12 w-2/3 max-w-md rounded skeleton-shimmer" />
      <div className="mb-10 h-5 w-full max-w-xl rounded skeleton-shimmer" />
      <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 lg:grid-cols-4 md:gap-x-6">
        {Array.from({ length: 8 }, (_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
