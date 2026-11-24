import { NextResponse } from "next/server";
import type { CatalogRef } from "@/lib/catalog";
import { getCatalogCards } from "@/lib/queries";

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("items") ?? "";
  const refs = raw
    .split(",")
    .map((part) => {
      const [kind, id] = part.split(":");
      if ((kind !== "photo" && kind !== "video" && kind !== "puzzle") || !id) return null;
      return { kind, id } satisfies CatalogRef;
    })
    .filter((item): item is CatalogRef => item !== null)
    .slice(0, 40);

  const cards = await getCatalogCards(refs);
  return NextResponse.json(cards);
}
