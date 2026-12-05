import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { ShopProvider } from "@/components/site/shop-provider";
import { getAccountSession } from "@/lib/account";
import { getSettings } from "@/lib/queries";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [settings, account] = await Promise.all([getSettings(), getAccountSession()]);

  return (
    <ShopProvider loggedIn={Boolean(account)}>
      <div className="storefront flex min-h-screen flex-1 flex-col">
        <Header siteName={settings.siteName} accountName={account?.name || ""} />
        <main className="flex-1">{children}</main>
        <Footer settings={settings} />
      </div>
    </ShopProvider>
  );
}
