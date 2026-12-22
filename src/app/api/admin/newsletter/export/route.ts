import { NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { can } from "@/lib/permissions";

export const runtime = "nodejs";

function csvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

export async function GET() {
  const actor = await getAdminActor();
  if (!actor || !can(actor.role, "customers:manage")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [subscribers, restock] = await Promise.all([
    prisma.newsletterSubscriber.findMany({ where: { active: true }, orderBy: { createdAt: "asc" } }),
    prisma.restockRequest.findMany({
      where: { notifiedAt: null },
      orderBy: { createdAt: "asc" },
      include: { puzzle: { select: { name: true } } },
    }),
  ]);

  const lines = ["section,email,detail,subscribedAt,waitingSince"];
  for (const subscriber of subscribers) {
    lines.push(["newsletter", subscriber.email, "", subscriber.createdAt.toISOString(), ""].map(csvCell).join(","));
  }
  for (const request of restock) {
    lines.push(["restock", request.email, request.puzzle.name, "", request.createdAt.toISOString()].map(csvCell).join(","));
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="a3iq-subscribers.csv"',
    },
  });
}
