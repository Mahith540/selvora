import type { Metadata } from "next";
import { Logo } from "@/components/brand/brand";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { next } = await searchParams;
  return (
    <main className="grid min-h-dvh place-items-center bg-sand/60 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo tagline detail="full" className="text-[2rem]" />
        </div>
        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="selvedge" aria-hidden />
          <div className="p-6">
            <h1 className="text-2xl">Studio sign in</h1>
            {isSupabaseConfigured ? (
              <LoginForm next={typeof next === "string" ? next : undefined} />
            ) : (
              <div className="mt-4 space-y-3 text-[0.95rem] text-muted-foreground">
                <p>Supabase isn&rsquo;t connected yet, so there&rsquo;s nothing to sign in to.</p>
                <p>
                  Add <code className="rounded bg-muted px-1">NEXT_PUBLIC_SUPABASE_URL</code>, <code className="rounded bg-muted px-1">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> and{" "}
                  <code className="rounded bg-muted px-1">SUPABASE_SERVICE_ROLE_KEY</code> to <code className="rounded bg-muted px-1">.env.local</code>, run the SQL migration, then{" "}
                  <code className="rounded bg-muted px-1">npm run seed:admin</code>. See the README.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
