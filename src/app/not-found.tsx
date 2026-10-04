import Link from "next/link";

export default function RootNotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <p className="font-display text-6xl italic text-madder">404</p>
        <h1 className="mt-4 text-3xl">Page not found</h1>
        <Link href="/" className="mt-6 inline-block text-lg text-madder underline">Back to Selvora</Link>
      </div>
    </main>
  );
}
