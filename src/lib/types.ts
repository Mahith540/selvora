export type StockStatus = "in_stock" | "low" | "sold_out";

export interface Category {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  sort: number;
  isActive: boolean;
}

export interface Occasion {
  id: string;
  name: string;
  slug: string;
  kind: "occasion" | "mood";
  blurb: string | null;
  image: string | null;
  sort: number;
}

export interface ProductImage {
  id: string;
  url: string; // large
  urlMd: string | null;
  urlSm: string | null;
  alt: string;
  sort: number;
  isCover: boolean;
  storagePath?: string | null; // admin only: base path in the media bucket
  /** Photo uses an AI-generated model — the store shows a "may vary slightly" notice. */
  isAi?: boolean;
}

export interface ProductVariant {
  id: string;
  colour: string | null;
  colourHex: string | null;
  size: string | null;
  stockStatus: StockStatus;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  categoryId: string; // sub-category (or top-level when no sub)
  price: number; // INR
  compareAtPrice: number | null;
  description: string;
  fabric: string | null;
  fabricStory: string | null;
  care: string | null;
  stylingTips: string | null;
  drapingGuide: string | null;
  stockStatus: StockStatus;
  isFeatured: boolean;
  isPublished: boolean;
  tags: string[];
  occasionIds: string[];
  images: ProductImage[];
  variants: ProductVariant[];
  createdAt: string;
  updatedAt: string;
}

export interface Testimonial {
  id: string;
  name: string;
  location: string | null;
  quote: string;
  photo: string | null;
  productId: string | null;
  isPublished: boolean;
  /** Customer's purchase confirmed — shows a "Verified purchase" badge. */
  isVerified?: boolean;
  sort: number;
}

export type MediaSlot = "hero" | "banner" | "lookbook" | "gallery" | "process" | "designer";

export interface SiteMedia {
  id: string;
  slot: MediaSlot;
  url: string;
  alt: string;
  caption: string | null;
  link: string | null;
  sort: number;
  storagePath?: string | null;
}

export interface Catalog {
  /** ISO time this snapshot was read — lets the browser refresh stale cached HTML. */
  generatedAt: string;
  categories: Category[];
  occasions: Occasion[];
  products: Product[];
  testimonials: Testimonial[];
  media: SiteMedia[];
}
