import type { Metadata } from "next";
import { PolicyPage } from "@/components/brand/policy";
import { WhatsAppButton } from "@/components/store/whatsapp";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: `How ${site.name} handles your information: no accounts, wishlist and bag stay on your device, orders happen on WhatsApp.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <PolicyPage eyebrow="Privacy" title="Your privacy, in plain words" intro="We keep this simple: we collect as little as possible." updated="October 2026">
      <section>
        <h2>No accounts, no sign-up</h2>
        <p>You can browse and shop without creating an account. We don&rsquo;t ask for your name, email or phone number on this website.</p>
      </section>
      <section>
        <h2>Your wishlist and bag stay on your device</h2>
        <p>Pieces you save or add to your bag are stored only in your own browser. We can&rsquo;t see them, and clearing your browser data removes them.</p>
      </section>
      <section>
        <h2>Orders happen on WhatsApp</h2>
        <p>When you tap a WhatsApp button, WhatsApp opens with a ready-made message. Nothing is sent until you press send. Your chat with us then happens on WhatsApp, where WhatsApp&rsquo;s own privacy policy applies. We use what you share in the chat only to help you with your order.</p>
      </section>
      <section>
        <h2>What we count</h2>
        <p>To understand which pieces people like, we count — anonymously — how often each product page is viewed and how often WhatsApp buttons are tapped. These counts don&rsquo;t include your name, phone number or IP address.</p>
      </section>
      <section>
        <h2>Services we use</h2>
        <ul>
          <li><strong>Cloudflare</strong> hosts the website and, like any web host, processes standard technical data (such as your IP address) to deliver pages securely.</li>
          <li><strong>Supabase</strong> stores our product catalogue and the anonymous counts above.</li>
          <li><strong>Google Maps</strong> shows our location on the About page.</li>
        </ul>
        <p>We don&rsquo;t sell or share your information, and we don&rsquo;t use advertising trackers.</p>
      </section>
      <section>
        <h2>Questions</h2>
        <p>Want us to delete your chat or order details? Just ask us on WhatsApp.</p>
      </section>
      <WhatsAppButton source="contact" message="Hi Selvora! I have a privacy question:">Message us on WhatsApp</WhatsAppButton>
    </PolicyPage>
  );
}
