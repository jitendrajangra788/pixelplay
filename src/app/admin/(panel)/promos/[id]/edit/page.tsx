import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PromoForm } from "@/components/admin/promo-form";
import { AdminHeader } from "@/components/admin/shell";
import { updatePromo } from "@/lib/actions/promos";
import { prisma } from "@/lib/db";
import type { IdProps } from "@/lib/page-types";
import { ghostButtonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Edit promo" };

export default async function EditPromoPage({ params }: IdProps) {
  const { id } = await params;
  const promo = await prisma.promoCode.findUnique({ where: { id } });
  if (!promo) notFound();
  return (
    <>
      <AdminHeader
        title="Edit promo"
        description={promo.code}
        action={
          <Link href="/admin/promos" className={ghostButtonClass}>
            ← Promos
          </Link>
        }
      />
      <PromoForm action={updatePromo} promo={promo} />
    </>
  );
}
