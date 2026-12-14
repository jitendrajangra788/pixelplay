import type { Metadata } from "next";
import { PageHeader, PageShell } from "@/components/site/chrome";
import { SavedList } from "@/components/site/saved-list";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Puzzles you saved for later.",
};

export default function WishlistPage() {
  return (
    <PageShell narrow>
      <PageHeader
        eyebrow="Saved"
        title="Wishlist"
        text="Keep track of puzzles you want to buy or try later. Your list stays in this browser."
      />
      <div className="mt-8 sm:mt-10">
        <SavedList mode="wishlist" />
      </div>
    </PageShell>
  );
}