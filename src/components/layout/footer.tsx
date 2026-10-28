import Link from "next/link";
import { MapPin, Clock } from "lucide-react";
import { InstagramIcon } from "@/components/brand/icons";
import { FooterShopExtras } from "@/components/layout/footer-shop";
import { Logo } from "@/components/brand/brand";
import { site } from "@/config/site";
import { waLink } from "@/lib/whatsapp";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-20 bg-ink text-ivory/85 md:mt-28">
      <div className="pallu h-6" aria-hidden />
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
        <div>
          <Logo tone="ivory" tagline detail="full" className="text-[2rem]" />
          <p className="mt-4 max-w-xs font-display text-xl italic text-ivory">{site.tagline}</p>
          <p className="mt-3 max-w-sm text-[0.95rem] text-ivory/70">
            Authentic, hard-to-find sarees, dresses and jewellery, chosen by us for you. Based in {site.city}, delivering {site.delivery}.
          </p>
        </div>
        <FooterCol title="Shop">
          <FooterLink href="/shop/sarees">Sarees</FooterLink>
          <FooterShopExtras />
          <FooterLink href="/shop?occasion=wedding">Wedding edit</FooterLink>
          <FooterLink href="/shop?occasion=gifting">Gifting</FooterLink>
          <FooterLink href="/shop?sort=newest">New arrivals</FooterLink>
        </FooterCol>
        <FooterCol title="Selvora">
          <FooterLink href="/about">Our story</FooterLink>
          <FooterLink href="/shipping-returns">Shipping & returns</FooterLink>
          <FooterLink href="/about#care">Fabric care</FooterLink>
          <FooterLink href="/about#size-guide">Size guide</FooterLink>
          <FooterLink href="/wishlist">Wishlist</FooterLink>
          <FooterLink href="/privacy">Privacy</FooterLink>
        </FooterCol>
        <div>
          <h2 className="mb-3 font-sans text-[0.8rem] font-medium uppercase tracking-[0.16em] text-zari">Talk to us</h2>
          <a href={waLink("Hi Selvora!")} target="_blank" rel="noopener noreferrer" className="block py-1.5 text-lg text-ivory hover:underline">
            WhatsApp +91 {site.whatsappNumber.slice(-10, -5)} {site.whatsappNumber.slice(-5)}
          </a>
          {site.instagram && (
            <a href={`https://instagram.com/${site.instagram}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 py-1.5 hover:underline">
              <InstagramIcon className="size-4" /> @{site.instagram}
            </a>
          )}
          <p className="flex items-center gap-2 py-1.5">
            <MapPin className="size-4" aria-hidden /> {site.city}, {site.region}
          </p>
          <p className="flex items-center gap-2 py-1.5">
            <Clock className="size-4" aria-hidden /> {site.hours}
          </p>
        </div>
      </div>
      <div className="border-t border-ivory/10">
        <div className="container-page flex flex-col gap-2 py-6 pb-28 text-sm text-ivory/60 md:flex-row md:justify-between md:pb-6">
          <p>© {year} Selvora. Made with care in Hyderabad.</p>
          <p>Prices in INR, inclusive of taxes. Shipping charged separately · orders confirmed over WhatsApp.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-3 font-sans text-[0.8rem] font-medium uppercase tracking-[0.16em] text-zari">{title}</h2>
      <ul>{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="block py-1.5 hover:text-ivory hover:underline">
        {children}
      </Link>
    </li>
  );
}
