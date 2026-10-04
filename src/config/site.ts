/**
 * Brand copy + contact details. Edit here; everything on the site reads from this.
 * Secrets never live here — only public, non-sensitive values.
 */
export const site = {
  name: "Selvora",
  tagline: "Woven stories, worn by you.",
  description:
    "Selvora is a Hyderabad boutique for handwoven sarees and thoughtfully made dresses — sourced from weaver families, styled for real life, and ordered with a simple WhatsApp message.",
  story: [
    "Selvora began with a trunk of my grandmother's sarees and a question: why does the most beautiful craft in the country feel so hard to buy honestly?",
    "Today we work directly with weavers and karigars from Pochampally and Venkatagiri to Varanasi and Kashmir, and pick our dresses in small batches here in Hyderabad. No warehouses, no middlemen — just pieces we'd wear ourselves.",
    "Message us like you'd message a friend. We'll send real photos in daylight, help with fit and draping, and pack every order by hand.",
  ],
  designer: {
    name: "Your name here",
    role: "Founder & designer",
    quote: "A saree should feel like it already knows you.",
  },
  city: "Hyderabad",
  region: "Telangana, India",
  instagram: "selvora.boutique",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "919542130703",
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
