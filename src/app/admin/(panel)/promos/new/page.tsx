import type { Metadata } from "next";
import Link from "next/link";
import { PromoForm } from "@/components/admin/promo-form";
import { AdminHeader } from "@/components/admin/shell";
import { createPromo } from "@/lib/actions/promos";
import { ghostButtonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "New promo" };

export default function NewPromoPage() {
  return (
    <>
      <AdminHeader
        title="New promo"
        description="Codes are stored uppercase and matched case-insensitively at checkout."
        action={
          <Link href="/admin/promos" className={ghostButtonClass}>
            ← Promos
          </Link>
        }
      />
      <PromoForm action={createPromo} />
    </>
  );
}
