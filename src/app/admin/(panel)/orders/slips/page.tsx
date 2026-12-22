import type { Metadata } from "next";
import { getSlipSetting, PackingSlip } from "@/components/admin/packing-slip";
import { PrintButton } from "@/components/admin/print-button";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = { title: "Packing slips" };

export default async function BulkPackingSlipsPage({ searchParams }: SearchProps) {
  await requirePermission("orders:manage");
  const params = await searchParams;
  const ids = (firstParam(params.ids) ?? "").split(",").map((id) => id.trim()).filter(Boolean).slice(0, 100);
  const [orders, setting] = await Promise.all([
    ids.length ? prisma.shopOrder.findMany({ where: { id: { in: ids } }, include: { items: true } }) : Promise.resolve([]),
    getSlipSetting(),
  ]);
  const ordered = ids.map((id) => orders.find((order) => order.id === id)).filter((order) => order != null);

  return (
    <div className="min-h-screen bg-neutral-100 px-3 py-6 print:min-h-0 print:bg-white print:p-0 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
      <div className="mx-auto mb-4 flex max-w-[800px] items-center justify-between gap-3 print:hidden">
        <p className="text-sm font-semibold text-neutral-800">
          {ordered.length} packing slip{ordered.length === 1 ? "" : "s"}
        </p>
        <PrintButton />
      </div>
      {ordered.length ? (
        <div className="grid gap-6 print:block">
          {ordered.map((order) => (
            <PackingSlip key={order.id} order={order} setting={setting} showPrint={false} className="print:break-after-page" />
          ))}
        </div>
      ) : (
        <p className="text-center text-sm text-neutral-500">No orders selected.</p>
      )}
    </div>
  );
}
