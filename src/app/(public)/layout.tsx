import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { ShopProvider } from "@/components/site/shop-provider";
import { getAccount } from "@/lib/account";
import { getActiveCategories, getSettings } from "@/lib/queries";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [settings, categories, account] = await Promise.all([getSettings(), getActiveCategories(), getAccount()]);
  const socials = (
    [
      ["youtube", "YouTube"],
      ["instagram", "Instagram"],
      ["facebook", "Facebook"],
      ["twitter", "X"],
    ] as const
  )
    .filter(([key]) => settings[key])
    .map(([key, label]) => ({ href: settings[key], label }));

  return (
    <ShopProvider>
      <div className="storefront flex min-h-screen flex-1 flex-col">
        <Header
          siteName={settings.siteName}
          categories={categories.map((category) => ({ name: category.name, slug: category.slug }))}
          socials={socials}
          accountName={account?.name || ""}
        />
        <main className="flex-1">{children}</main>
        <Footer settings={settings} />
      </div>
    </ShopProvider>
  );
}
