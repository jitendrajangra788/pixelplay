import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StaffForm } from "@/components/admin/staff-form";
import { AdminHeader } from "@/components/admin/shell";
import { getStaff } from "@/lib/admin-staff";
import { requirePermission } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Edit staff" };

export default async function EditStaffPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("staff:manage");
  const { id } = await params;
  const staff = await getStaff(id);
  if (!staff) notFound();

  return (
    <>
      <AdminHeader
        title={staff.name}
        description={`${staff.email} · created ${formatDate(staff.createdAt)}${staff.lastLoginAt ? ` · last login ${formatDate(staff.lastLoginAt)}` : ""}`}
        action={
          <Link href="/admin/staff" className="text-sm text-accent-soft">
            Back to staff
          </Link>
        }
      />
      <StaffForm staff={staff} />
    </>
  );
}
