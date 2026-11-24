import { redirect } from "next/navigation";
import type { SearchProps } from "@/lib/page-types";

export default async function SolutionsPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first) search.set(key, first);
  }
  search.set("solution", "yes");
  redirect(`/puzzles?${search.toString()}`);
}
