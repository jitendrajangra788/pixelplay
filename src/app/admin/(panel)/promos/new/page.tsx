import type { Metadata } from "next";
import { PromoForm } from "@/components/admin/promo-form";
import { AdminHeader } from "@/components/admin/shell";
import { createPromo } from "@/lib/actions/promos";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "New promo" };

export default async function NewPromoPage() {
  await requirePermission("promos:manage");
  return (
    <>
      <AdminHeader
        title="New promo"
        description="Codes are stored uppercase and matched case-insensitively at checkout."
      />
      <PromoForm action={createPromo} />
    </>
  );
}
