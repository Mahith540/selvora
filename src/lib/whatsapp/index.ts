import { sale, saleActiveAt } from "@/config/sale";
import { formatPrice, site } from "@/config/site";

export type EnquirySource = "card" | "product" | "bag" | "float" | "sticky" | "contact" | "size-help";

const digits = (n: string) => n.replace(/\D/g, "");

/** wa.me deep link — opens the WhatsApp app on phones and WhatsApp Web on desktop. */
export function waLink(message: string, number: string = site.whatsappNumber) {
  return `https://wa.me/${digits(number)}?text=${encodeURIComponent(message)}`;
}

export const absoluteUrl = (path: string) => new URL(path, site.url).toString();

export interface EnquiryLine {
  name: string;
  category: string;
  price: number;
  colour?: string | null;
  size?: string | null;
  qty?: number;
  url: string;
}

/** Tells the boutique the price already includes the running sale discount. */
const saleNote = () => (saleActiveAt(Date.now()) ? ` (${sale.name} price, ${sale.percent}% off)` : "");

const variantText = (l: Pick<EnquiryLine, "colour" | "size">) =>
  [l.size && `Size ${l.size}`, l.colour && `Colour ${l.colour}`].filter(Boolean).join(", ");

export function productMessage(l: EnquiryLine) {
  const variant = variantText(l);
  return [
    `Hi Selvora! I'm interested in *${l.name}* (${l.category}).`,
    `Price: ${formatPrice(l.price)}${saleNote()}`,
    variant ? `Size/Colour: ${variant}` : null,
    `Link: ${l.url}`,
    "",
    "Is it available?",
  ]
    .filter((x) => x !== null)
    .join("\n");
}

export function bagMessage(lines: EnquiryLine[]) {
  const total = lines.reduce((s, l) => s + l.price * (l.qty ?? 1), 0);
  const items = lines.map((l, i) => {
    const variant = variantText(l);
    const qty = (l.qty ?? 1) > 1 ? ` × ${l.qty}` : "";
    return `${i + 1}. *${l.name}* (${l.category})${qty} — ${formatPrice(l.price * (l.qty ?? 1))}${variant ? `\n   ${variant}` : ""}\n   ${l.url}`;
  });
  return [
    "Hi Selvora! I'd like to order these pieces:",
    "",
    ...items,
    "",
    `Total: ${formatPrice(total)}${saleNote()} (+ shipping)`,
    "",
    "Could you confirm availability and the shipping charge to my address?",
  ].join("\n");
}

export const generalMessage = (context?: string) =>
  context ? `Hi Selvora! ${context}` : "Hi Selvora! I'd love some help finding the right piece.";
