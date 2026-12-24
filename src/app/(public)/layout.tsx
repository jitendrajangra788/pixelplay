import { Suspense } from "react";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { NavigationProgress } from "@/components/site/navigation-progress";
import { ShopProvider } from "@/components/site/shop-provider";
import { SoftReload } from "@/components/site/soft-reload";
import { WhatsAppFloat } from "@/components/site/whatsapp-float";
import { getAccountSession } from "@/lib/account";
import { getSettings } from "@/lib/queries";
import { jsonLdHtml, siteGraph } from "@/lib/seo";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  // JWT only — avoid a DB round-trip on every storefront page just for the header.
  const [settings, account] = await Promise.all([getSettings(), getAccountSession()]);

  return (
    <ShopProvider loggedIn={Boolean(account)}>
      <div className="storefront flex min-h-screen flex-1 flex-col">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(siteGraph(settings)) }} />
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        <SoftReload />
        <Header siteName={settings.siteName} accountName={account?.name || ""} accountEmail={account?.email || ""} />
        <main className="flex-1">{children}</main>
        <Footer settings={settings} />
        <WhatsAppFloat number={settings.whatsappNumber ?? ""} />
      </div>
    </ShopProvider>
  );
}
