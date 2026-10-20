import type { Metadata } from "next";
import { PolicyPage } from "@/components/brand/policy";
import { WhatsAppButton } from "@/components/store/whatsapp";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Shipping & returns",
  description: `${site.name} delivers anywhere in India. Shipping is charged separately; orders, returns and exchanges are arranged personally on WhatsApp.`,
  alternates: { canonical: "/shipping-returns" },
};

export default function ShippingReturnsPage() {
  return (
    <PolicyPage
      eyebrow="Shipping & returns"
      title="Simple, and always on WhatsApp"
      intro={`Every order is arranged personally with a real person from our team — no forms, no surprises.`}
      updated="October 2026"
    >
      <section>
        <h2>Where we deliver</h2>
        <p>We deliver <strong>anywhere in India</strong>.</p>
      </section>
      <section>
        <h2>How ordering works</h2>
        <ul>
          <li>Tap <strong>Order on WhatsApp</strong> on any piece (or send your whole bag in one message).</li>
          <li>We confirm availability, the final price, the shipping charge and the delivery date for your address.</li>
          <li>Once you&rsquo;re happy, we pack your order by hand and deliver it to you.</li>
        </ul>
      </section>
      <section>
        <h2>Shipping charges &amp; timelines</h2>
        <p><strong>Shipping is charged separately</strong> — it isn&rsquo;t included in the prices on this website. The charge depends on your location; we&rsquo;ll share the exact amount and delivery date on WhatsApp before you confirm, so you always know the full cost before you pay.</p>
      </section>
      <section>
        <h2>Returns &amp; exchanges</h2>
        <p>Want to return or exchange a piece? Message us on WhatsApp with your order details and we&rsquo;ll work it out with you personally.</p>
      </section>
      <section>
        <h2>Something not right?</h2>
        <p>If anything arrives damaged or isn&rsquo;t what you ordered, message us on WhatsApp as soon as you can — photos or a short unboxing video help us sort it out quickly.</p>
      </section>
      <WhatsAppButton source="contact" message="Hi Selvora! I have a question about delivery / returns:">Message us on WhatsApp</WhatsAppButton>
    </PolicyPage>
  );
}
