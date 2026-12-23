import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PromoForm } from "@/components/admin/promo-form";
import { AdminHeader } from "@/components/admin/shell";
import { updatePromo } from "@/lib/actions/promos";
import { prisma } from "@/lib/db";
import type { IdProps } from "@/lib/page-types";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Edit promo" };

export default async function EditPromoPage({ params }: IdProps) {
  await requirePermission("promos:manage");
  const { id } = await params;
  const promo = await prisma.promoCode.findUnique({ where: { id } });
  if (!promo) notFound();
  return (
    <>
      <AdminHeader
        title="Edit promo"
        description={promo.code}
      />
      <PromoForm action={updatePromo} promo={promo} />
    </>
  );
}
