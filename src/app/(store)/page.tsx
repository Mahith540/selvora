import { BrandStory, CategoryTiles, FeaturedEdit, Gallery, Hero, NewArrivals, ShopByOccasion, Testimonials, WeaverBanner } from "@/components/home/sections";

export default function HomePage() {
  return (
    <>
      <Hero />
      <ShopByOccasion />
      <FeaturedEdit />
      <CategoryTiles />
      <WeaverBanner />
      <NewArrivals />
      <BrandStory />
      <Testimonials />
      <Gallery />
    </>
  );
}
