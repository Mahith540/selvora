import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { FloatingChat, MobileBar } from "@/components/layout/mobile-bar";
import { CatalogProvider } from "@/components/store/catalog-provider";
import { getCatalog } from "@/lib/catalog/server";

export const revalidate = 300;

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const catalog = await getCatalog();
  return (
    <CatalogProvider initial={catalog}>
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      <MobileBar />
      <FloatingChat />
    </CatalogProvider>
  );
}
