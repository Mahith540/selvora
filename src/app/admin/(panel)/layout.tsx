import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/shell";
import { CatalogProvider } from "@/components/store/catalog-provider";
import { requireAdmin } from "@/lib/admin/auth";
import { fetchCatalog } from "@/lib/catalog/fetch";

export const metadata: Metadata = {
  title: { default: "Studio", template: "%s · Selvora Studio" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const { supabase, user } = await requireAdmin();
  // Admin's RLS view: includes unpublished products and hidden categories.
  const catalog = await fetchCatalog(supabase);
  return (
    <CatalogProvider initial={catalog}>
      <AdminShell email={user.email ?? ""}>{children}</AdminShell>
    </CatalogProvider>
  );
}
