import { BrandStory, CategoryTiles, FeaturedEdit, Hero, NewArrivals, ShopByOccasion, Testimonials, WeaverBanner } from "@/components/home/sections";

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
      {/* Shows only when published testimonials exist (Studio → Testimonials) */}
      <Testimonials />
    </>
  );
}
