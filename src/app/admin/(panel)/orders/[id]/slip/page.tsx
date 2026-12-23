import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSlipSetting, PackingSlip } from "@/components/admin/packing-slip";
import { prisma } from "@/lib/db";
import type { IdProps } from "@/lib/page-types";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Packing slip" };

export default async function PackingSlipPage({ params }: IdProps) {
  await requirePermission("orders:manage");
  const { id } = await params;
  const [order, setting] = await Promise.all([
    prisma.shopOrder.findUnique({ where: { id }, include: { items: true } }),
    getSlipSetting(),
  ]);
  if (!order) notFound();

  return (
    <div className="min-h-screen bg-neutral-100 px-3 py-6 print:min-h-0 print:bg-white print:p-0 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
      <PackingSlip order={order} setting={setting} />
    </div>
  );
}
