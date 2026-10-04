"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { WhatsAppButton } from "@/components/store/whatsapp";

export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="container-page flex flex-col items-center py-24 text-center">
      <h1 className="text-3xl">Something went wrong on our side.</h1>
      <p className="mt-3 max-w-md text-lg text-muted-foreground">Please try again — or message us and we&rsquo;ll help you directly.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button size="xl" onClick={reset}>Try again</Button>
        <WhatsAppButton source="contact" message="Hi Selvora! The website showed me an error — could you help?">Message us</WhatsAppButton>
      </div>
    </div>
  );
}
