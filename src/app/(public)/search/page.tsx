import { permanentRedirect } from "next/navigation";
import type { SearchProps } from "@/lib/page-types";
import { firstParam } from "@/lib/utils";

/** One catalog search — Shop — like big stores (no separate dead-end search page). */
export default async function SearchRedirectPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const q = firstParam(params.q);
  permanentRedirect(q ? `/puzzles?q=${encodeURIComponent(q)}` : "/puzzles");
}
