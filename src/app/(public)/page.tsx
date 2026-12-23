import type { Metadata } from "next";
import { HomeView } from "@/components/site/home-view";
import { getHomePage } from "@/lib/queries";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  return <HomeView data={await getHomePage()} />;
}
