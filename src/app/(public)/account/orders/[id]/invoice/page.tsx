import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { OrderInvoice } from "@/components/site/order-invoice";
import { PrintButton } from "@/components/site/print-button";
import { getAccount } from "@/lib/account";
import { getAccountOrder } from "@/lib/account-orders";
import { prisma } from "@/lib/db";
import { orderCode } from "@/lib/order-tracking";

export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }> };

export default async function AccountInvoicePage({ params }: Props) {
  const { id } = await params;
  const account = await getAccount();
  if (!account) redirect(`/account/login?next=${encodeURIComponent(`/account/orders/${id}/invoice`)}`);

  const [order, setting] = await Promise.all([
    getAccountOrder(account.id, account.email, id),
    prisma.setting.findUnique({ where: { id: "site" }, select: { siteName: true } }),
  ]);
  if (!order) notFound();

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/account/orders/${order.id}`} className="text-sm font-medium text-[#9a9080] transition hover:text-[#e8d48a]">
          ← Back to order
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
