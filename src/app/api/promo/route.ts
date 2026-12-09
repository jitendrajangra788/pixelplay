import { NextResponse } from "next/server";
import { evaluatePromo } from "@/lib/promos";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code") ?? "";
  const subtotalCents = Number(searchParams.get("subtotal") ?? "0");
  const email = searchParams.get("email") ?? "";
  if (!Number.isFinite(subtotalCents) || subtotalCents < 0) {
    return NextResponse.json({ ok: false, message: "Invalid subtotal." }, { status: 400 });
  }
  const result = await evaluatePromo({ code, subtotalCents, email: email || undefined });
  return NextResponse.json(result);
}
