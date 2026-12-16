import { permanentRedirect } from "next/navigation";
import type { SlugProps } from "@/lib/page-types";

/** Old category URLs auto-open Shop with that filter selected. */
export default async function CategoryRedirectPage({ params }: SlugProps) {
  const { slug } = await params;
  permanentRedirect(`/puzzles?category=${encodeURIComponent(slug)}`);
}
