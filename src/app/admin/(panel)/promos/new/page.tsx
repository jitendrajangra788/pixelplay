import type { Metadata } from "next";
import { PromoForm } from "@/components/admin/promo-form";
import { AdminHeader } from "@/components/admin/shell";
import { createPromo } from "@/lib/actions/promos";

export const metadata: Metadata = { title: "New promo" };

export default function NewPromoPage() {
  return (
    <>
      <AdminHeader title="New promo" description="Codes stored uppercase — case-insensitive at checkout." />
      <PromoForm action={createPromo} />
    </>
  );
}
