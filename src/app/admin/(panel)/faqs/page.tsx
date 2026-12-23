import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/fields";
import { FaqActiveToggle } from "@/components/admin/faq-active-toggle";
import {
  AdminAttention,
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
import { AdminHeader } from "@/components/admin/shell";
import { deleteFaq } from "@/lib/actions/faqs";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import type { SearchProps } from "@/lib/page-types";
import { buttonClass, compactGhostButtonClass, ghostButtonClass } from "@/lib/styles";
import { firstParam, pageCount, parsePage, withQuery } from "@/lib/utils";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "FAQ" };

type FilterId = "all" | "active" | "hidden";

export default async function AdminFaqsPage({ searchParams }: SearchProps) {
  await requirePermission("content:write");
  const params = await searchParams;
  const q = firstParam(params.q);
  const status = (firstParam(params.status) || "all") as FilterId;

  const searchWhere = q
        ? {
            OR: [
          { question: { contains: q, mode: "insensitive" as const } },
          { answer: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const where = {
    ...searchWhere,
    ...(status === "active" ? { active: true } : {}),
    ...(status === "hidden" ? { active: false } : {}),
  };

  const [totalAll, activeCount, hiddenCount, total] = await Promise.all([
    prisma.faq.count(),
    prisma.faq.count({ where: { active: true } }),
    prisma.faq.count({ where: { active: false } }),
    prisma.faq.count({ where }),
  ]);

  const pages = pageCount(total, ADMIN_PAGE_SIZE);
  const page = Math.min(parsePage(params.page), pages);
  const faqs = await prisma.faq.findMany({
    where,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });

  const attention =
    !q && status === "all"
      ? await prisma.faq.findMany({
          where: { active: false },
          select: { id: true, question: true },
          orderBy: { sortOrder: "asc" },
          take: 6,
        })
      : [];

  return (
    <>
      <AdminHeader
        title="FAQ"
        description="Everything on the public /faq page comes from here — add, edit, hide, or delete questions."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/faq" target="_blank" className={ghostButtonClass}>
              View public FAQ
            </Link>
          <Link href="/admin/faqs/new" className={buttonClass}>
            New question
          </Link>
          </div>
        }
      />

      <AdminStatGrid cols={3}>
        <AdminStat label="Questions" value={totalAll} />
        <AdminStat label="Live on site" value={activeCount} tone="ok" />
        <AdminStat label="Hidden" value={hiddenCount} tone={hiddenCount ? "warn" : "neutral"} />
      </AdminStatGrid>

      <AdminSearchBar
        action="/admin/faqs"
        q={q}
        placeholder="Search question or answer"
        hidden={{ status: status === "all" ? "" : status }}
      />

      <AdminFilterChips
        pathname="/admin/faqs"
        active={status}
        q={q}
        items={[
          { id: "all", label: "All", count: totalAll },
          { id: "active", label: "Live", count: activeCount },
          { id: "hidden", label: "Hidden", count: hiddenCount },
        ]}
      />

      <AdminResultMeta shown={faqs.length} total={total} q={q} filter={status} clearHref="/admin/faqs" />

      {attention.length ? (
        <AdminAttention
          description="Hidden questions do not appear on /faq until you show them again."
          action={
            <Link href="/admin/faqs?status=hidden" className="text-xs font-semibold text-[#8f7320] hover:underline">
              View hidden
            </Link>
          }
        >
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {attention.map((faq) => (
              <li key={faq.id}>
          <Link
                  href={`/admin/faqs/${faq.id}/edit`}
                  className="block rounded-xl border border-amber-100 bg-white/90 px-3 py-2.5 transition hover:border-amber-300"
                >
                  <p className="line-clamp-2 text-sm font-medium text-neutral-900">{faq.question}</p>
                  <p className="mt-0.5 text-xs text-neutral-500">Hidden · Edit</p>
          </Link>
              </li>
            ))}
          </ul>
        </AdminAttention>
      ) : null}

      <div className="space-y-3">
        {faqs.map((faq) => (
          <AdminListCard key={faq.id}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium tabular-nums text-neutral-400">#{faq.sortOrder}</span>
                  <AdminBadge tone={faq.active ? "ok" : "neutral"}>{faq.active ? "Live" : "Hidden"}</AdminBadge>
                </div>
                <h3 className="mt-1 text-base font-semibold text-neutral-950">{faq.question}</h3>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-neutral-500">{faq.answer}</p>
      </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <Link href={`/admin/faqs/${faq.id}/edit`} className={compactGhostButtonClass}>
                      Edit
                    </Link>
                <FaqActiveToggle id={faq.id} active={faq.active} />
                    <DeleteButton action={deleteFaq} id={faq.id} />
                  </div>
            </div>
          </AdminListCard>
            ))}
            {!faqs.length ? (
          <AdminEmpty>
            {totalAll === 0 ? (
              <>
                No FAQ questions yet.{" "}
                <Link href="/admin/faqs/new" className="font-semibold text-[#9a7b1f] hover:underline">
                  Add the first question
                </Link>
              </>
            ) : (
              "No questions match these filters."
            )}
          </AdminEmpty>
            ) : null}
      </div>

      <AdminPagination
        page={page}
        pages={pages}
        total={total}
        label="questions"
        hrefFor={(next) => withQuery("/admin/faqs", { q, status: status === "all" ? "" : status }, next)}
      />
    </>
  );
}
