import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderInvoice } from "@/components/site/order-invoice";
import { PrintButton } from "@/components/site/print-button";
import { prisma } from "@/lib/db";
import { orderCode } from "@/lib/order-tracking";

export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false } };

type Props = { params: Promise<{ token: string }> };

export default async function ConfirmationInvoicePage({ params }: Props) {
  const { token } = await params;
  const [order, setting] = await Promise.all([
    prisma.shopOrder.findUnique({ where: { accessToken: token }, include: { items: true } }),
    prisma.setting.findUnique({ where: { id: "site" }, select: { siteName: true } }),
  ]);
  if (!order || order.status === "pending" || order.status === "cancelled") notFound();

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/checkout/confirmation/${order.accessToken}`} className="text-sm font-medium text-[#9a9080] transition hover:text-[#e8d48a]">
          ← Back to confirmation
        </Link>
        <PrintButton />
      </div>
      <OrderInvoice order={order} siteName={setting?.siteName || "A3 IQ Puzzle"} />
      <p className="mt-4 text-center text-xs text-[#7d766a] print:hidden">
        Invoice for order {orderCode(order.id)} · Use the button above to save as PDF.
      </p>
    </div>
  );
}
