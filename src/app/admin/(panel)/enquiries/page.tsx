import type { Metadata } from "next";
import {
  AdminBadge,
  AdminEmpty,
  AdminFilterChips,
  AdminListCard,
  AdminPagination,
  AdminResultMeta,
  AdminSearchBar,
  AdminStat,
  AdminStatGrid,
} from "@/components/admin/list-ui";
import { DeleteButton } from "@/components/admin/fields";
import { AdminHeader } from "@/components/admin/shell";
import { deleteEnquiry, setEnquiryRead } from "@/lib/actions/enquiries";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { adminToolbarButtonClass } from "@/lib/styles";
import { firstParam, formatDate, pageCount, parsePage, withQuery } from "@/lib/utils";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "Enquiries" };

type FilterId = "all" | "unread";

function parseFilter(raw: string): FilterId {
  return raw === "unread" ? "unread" : "all";
}

export default async function EnquiriesPage({ searchParams }: SearchProps) {
  await requirePermission("content:write");
  const params = await searchParams;
  const filter = parseFilter(firstParam(params.filter) || "all");
  const q = firstParam(params.q);

  const [totalAll, unreadCount] = await Promise.all([
    prisma.enquiry.count(),
    prisma.enquiry.count({ where: { read: false } }),
  ]);

  const readFilter = filter === "unread" ? { read: false } : {};
  const searchWhere = q
  ? {
      OR: [
        { name: { contains: q, mode: "insensitive" as const } },
        { email: { contains: q, mode: "insensitive" as const } },
        { subject: { contains: q, mode: "insensitive" as const } },
        { message: { contains: q, mode: "insensitive" as const } },
      ],
    }
  : {};
  const where = { ...readFilter, ...searchWhere };

  const total = await prisma.enquiry.count({ where });
  const pages = pageCount(total, ADMIN_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const enquiries = await prisma.enquiry.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });

  return (
    <>
      <AdminHeader title="Enquiries" description="Contact form messages — mark read when handled." />

      <AdminStatGrid cols={3}>
        <AdminStat label="Enquiries" value={totalAll} />
        <AdminStat label="Unread" value={unreadCount} tone={unreadCount ? "accent" : "neutral"} />
        <AdminStat label="Read" value={totalAll - unreadCount} tone="ok" />
      </AdminStatGrid>

      <AdminSearchBar
        action="/admin/enquiries"
        q={q}
        placeholder="Search name, email, subject…"
        hidden={{ filter: filter === "unread" ? "unread" : "" }}
      />

      <AdminFilterChips
        pathname="/admin/enquiries"
        active={filter}
        q={q}
        param="filter"
        items={[
          { id: "all", label: "All", count: totalAll },
          { id: "unread", label: "Unread", count: unreadCount },
        ]}
      />

      <AdminResultMeta shown={enquiries.length} total={total} q={q} filter={filter} clearHref="/admin/enquiries" />

      <div className="space-y-3">
        {enquiries.map((item) => (
          <AdminListCard key={item.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-semibold text-neutral-950 sm:text-xl">{item.subject}</h2>
                  {!item.read ? <AdminBadge tone="accent">New</AdminBadge> : <AdminBadge tone="ok">Read</AdminBadge>}
                </div>
                <p className="mt-1 text-sm text-muted">
                  {item.name} · {item.email}
                  {item.phone ? ` · ${item.phone}` : ""} · {formatDate(item.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <form action={setEnquiryRead}>
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="read" value={item.read ? "false" : "true"} />
                  <button type="submit" className={adminToolbarButtonClass}>
                    {item.read ? "Mark unread" : "Mark read"}
                  </button>
                </form>
                <DeleteButton action={deleteEnquiry} id={item.id} />
              </div>
            </div>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-neutral-700">{item.message}</p>
          </AdminListCard>
        ))}
        {!enquiries.length ? <AdminEmpty>No enquiries in this view.</AdminEmpty> : null}
      </div>

      <AdminPagination
        page={page}
        pages={pages}
        total={total}
        label="enquiries"
        hrefFor={(next) =>
          withQuery("/admin/enquiries", { filter: filter === "unread" ? "unread" : undefined, q: q || undefined }, next)
        }
      />
    </>
  );
}