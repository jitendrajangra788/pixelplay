import { NextResponse } from "next/server";
import { INDIA_STATES } from "@/lib/shipping";

type PostOffice = { Name: string; District: string; State: string; DeliveryStatus?: string };

const STATE_ALIASES: Record<string, string> = {
  "Delhi": "Delhi",
  "NCT of Delhi": "Delhi",
  "Pondicherry": "Puducherry",
  "Orissa": "Odisha",
  "Dadra and Nagar Haveli": "Dadra and Nagar Haveli and Daman and Diu",
  "Daman and Diu": "Dadra and Nagar Haveli and Daman and Diu",
  "Andaman & Nicobar Islands": "Andaman and Nicobar Islands",
  "Jammu & Kashmir": "Jammu and Kashmir",
};

function matchState(raw: string) {
  const name = STATE_ALIASES[raw] ?? raw.replace(/&/g, "and");
  return INDIA_STATES.find((item) => item.toLowerCase() === name.toLowerCase()) ?? "";
}

/** Indian PIN code → city, state and delivery areas (India Post data). */
export async function GET(request: Request) {
  const pin = new URL(request.url).searchParams.get("pin") ?? "";
  if (!/^[1-9]\d{5}$/.test(pin)) {
    return NextResponse.json({ ok: false, message: "Enter a valid 6-digit PIN code." }, { status: 400 });
  }

  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 60 * 60 * 24 * 30 },
    });
    const data = (await res.json()) as Array<{ Status: string; PostOffice: PostOffice[] | null }>;
    const offices = data?.[0]?.Status === "Success" ? data[0].PostOffice ?? [] : [];
    if (!offices.length) {
      return NextResponse.json({ ok: false, message: "PIN code not found. Please fill city and state manually." });
    }
    const first = offices[0];
    return NextResponse.json(
      {
        ok: true,
        city: first.District,
        state: matchState(first.State),
        areas: [...new Set(offices.map((item) => item.Name))].slice(0, 8),
      },
      { headers: { "Cache-Control": "public, max-age=86400" } },
    );
  } catch {
    return NextResponse.json({ ok: false, message: "Couldn't look up this PIN right now. Please fill city and state manually." });
  }
}
