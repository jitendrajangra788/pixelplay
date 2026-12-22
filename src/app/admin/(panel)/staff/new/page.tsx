import type { Metadata } from "next";
import { StaffForm } from "@/components/admin/staff-form";
import { AdminHeader } from "@/components/admin/shell";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Add staff" };

export default async function NewStaffPage() {
  await requirePermission("staff:manage");
  return (
    <>
      <AdminHeader
        title="Add staff"
        description="Create an admin login with a role. Only owners can manage staff."
      />
      <StaffForm />
    </>
  );
}
