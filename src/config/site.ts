/**
 * Brand copy + contact details. Edit here; everything on the site reads from this.
 * Secrets never live here — only public, non-sensitive values.
 */
export const site = {
  name: "Selvora",
  tagline: "Woven stories, worn by you.",
  description:
    "Selvora is a Hyderabad boutique for authentic, hard-to-find sarees, dresses and jewellery — sourced from weaving towns, small workshops and hidden markets, and ordered with a simple WhatsApp message.",
  /** About page headline */
  aboutTitle: "Pieces worth searching for.",
  story: [
    "Selvora started with a simple frustration: so many outfits look the same. The same designs on every shelf, the same pieces on every feed, and no way to know what's truly authentic.",
    "So we went looking. We research, travel, and dig through weaving towns, small workshops, and hidden markets to find sarees and dresses that are genuinely special. If a piece doesn't pass our eye for quality, craftsmanship, and authenticity, it doesn't make it to Selvora.",
  ],
  promises: [
    { title: "Authentic, always.", body: "Every piece is checked before it reaches you. What we call pure is pure." },
    { title: "Rare by design.", body: "We pick unique pieces, so you won't see yours on everyone else." },
    { title: "Honest value.", body: "We won't promise the cheapest price. Quality like this isn't cheap, but we promise it's worth every rupee." },
  ],
  designer: {
    name: "Bandaru Sangeetha Naidu",
    role: "Founder & designer",
    quote: "Wear something no one else has.",
  },
  city: "Hyderabad",
  region: "Telangana, India",
  /** Instagram handle without @ — leave empty to hide Instagram links everywhere. */
  instagram: "",
  /** Delivery coverage + shipping note — shown in the footer, product pages, bag and Shipping & Returns. */
  delivery: "across India",
  shippingNote: "Shipping is charged separately",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "919030638139",
  hours: "Mon – Sat, 10am – 8pm IST",
  mapQuery: "Hyderabad, Telangana",
} as const;

export const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatPrice(n: number) {
  return currency.format(n);
}
