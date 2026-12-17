import type { Metadata } from "next";
import Link from "next/link";
import { StaffForm } from "@/components/admin/staff-form";
import { AdminHeader } from "@/components/admin/shell";
import { requirePermission } from "@/lib/auth";
import { ghostButtonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Add staff" };

export default async function NewStaffPage() {
  await requirePermission("staff:manage");
  return (
    <>
      <AdminHeader
        title="Add staff"
        description="Create an admin login with a role. Only owners can manage staff."
        action={
          <Link href="/admin/staff" className={ghostButtonClass}>
            ← Staff
          </Link>
        }
      />
      <StaffForm />
    </>
  );
}
