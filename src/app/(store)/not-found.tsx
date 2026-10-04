import Link from "next/link";
import { Selvedge } from "@/components/brand/brand";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container-page flex flex-col items-center py-20 text-center md:py-28">
      <p className="font-display text-7xl italic text-madder">404</p>
      <Selvedge className="my-6 max-w-xs" />
      <h1 className="text-3xl md:text-4xl">This thread came loose.</h1>
      <p className="mt-3 max-w-md text-lg text-muted-foreground">The page you&rsquo;re looking for has moved or sold out. Let&rsquo;s find you something lovely instead.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/shop" className={buttonVariants({ size: "xl" })}>Browse the shop</Link>
        <Link href="/" className={buttonVariants({ size: "xl", variant: "outline" })}>Go home</Link>
      </div>
    </div>
  );
}
