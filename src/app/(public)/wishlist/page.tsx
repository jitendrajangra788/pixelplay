import type { Metadata } from "next";
import { SavedList } from "@/components/site/saved-list";

export const metadata: Metadata = { title: "Wishlist" };

export default function WishlistPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-4xl font-semibold text-[#172044]">Wishlist</h1>
      <p className="mt-2 text-sm text-[#5d6b88]">Puzzles you saved to look at later.</p>
      <div className="mt-8">
        <SavedList mode="wishlist" />
      </div>
    </div>
  );
}
