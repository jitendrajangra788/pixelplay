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
        text="Puzzles you want later — list stays in this browser until you add them to cart."
      />
      <div className="mt-7 sm:mt-8">
        <SavedList mode="wishlist" />
      </div>
    </PageShell>
  );
}