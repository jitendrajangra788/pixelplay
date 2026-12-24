import { AdminShell } from "@/components/admin/shell";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [unread, unreadOrders] = await Promise.all([
    prisma.enquiry.count({ where: { read: false } }),
    prisma.adminNotification.count({ where: { type: "order.paid", readAt: null } }),
  ]);
  return (
    <AdminShell
      name={admin.name}
      email={admin.email}
      role={admin.role}
      permissions={admin.permissions}
      unread={unread}
      unreadOrders={unreadOrders}
    >
      {children}
    </AdminShell>
  );
}
