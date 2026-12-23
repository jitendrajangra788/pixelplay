import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderInvoice } from "@/components/site/order-invoice";
import { PrintButton } from "@/components/site/print-button";
import { prisma } from "@/lib/db";
import { orderCode } from "@/lib/order-tracking";
import type { IdProps } from "@/lib/page-types";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Invoice" };

export default async function AdminInvoicePage({ params }: IdProps) {
  await requirePermission("orders:manage");
  const { id } = await params;
  const [order, setting] = await Promise.all([
    prisma.shopOrder.findUnique({ where: { id }, include: { items: true } }),
    prisma.setting.findUnique({ where: { id: "site" }, select: { siteName: true } }),
  ]);
  if (!order) notFound();

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm font-semibold text-neutral-700">Invoice · Order #{orderCode(order.id)}</p>
        <PrintButton />
      </div>
      <OrderInvoice order={order} siteName={setting?.siteName || "A3 IQ Puzzle"} />
    </div>
  );
}
