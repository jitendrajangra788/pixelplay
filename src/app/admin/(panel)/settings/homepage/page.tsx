import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HomepageForm } from "@/components/admin/homepage-form";
import { AdminSettingsTabs } from "@/components/admin/list-ui";
import { AdminHeader } from "@/components/admin/shell";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HOME_FIELD_KEYS, parseHomeDraft, type HomeFields } from "@/lib/home-layout";
import type { SearchProps } from "@/lib/page-types";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = { title: "Homepage" };

export default async function HomepageSettingsPage({ searchParams }: SearchProps) {
  await requirePermission("settings:manage");
  const [row, params, puzzles] = await Promise.all([
    prisma.setting.findUnique({ where: { id: "site" } }),
    searchParams,
    prisma.puzzle.findMany({
      where: { published: true },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        featured: true,
        priceCents: true,
        category: { select: { name: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } },
      },
    }),
  ]);
  if (!row) notFound();

  const live = Object.fromEntries(HOME_FIELD_KEYS.map((key) => [key, row[key]])) as HomeFields;
  const draft = parseHomeDraft(row.homeDraft);
  const saved = firstParam(params.saved);

  return (
    <>
      <AdminHeader title="Homepage" description="Banner, featured products and section order. Save a draft, preview it on desktop and mobile, then publish." />
      <AdminSettingsTabs active="homepage" />
      <HomepageForm
        key={draft?.savedAt ?? "live"}
        settings={{ ...live, ...draft?.fields }}
        liveImage={live.homeBannerImage}
        draftSavedAt={draft?.savedAt || null}
        draftLabel={
          draft?.savedAt
            ? new Date(draft.savedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })
            : ""
        }
        products={puzzles.map((puzzle) => ({
          id: puzzle.id,
          name: puzzle.name,
          category: puzzle.category.name,
          priceCents: puzzle.priceCents,
          image: puzzle.images[0]?.imageUrl ?? "",
          featured: puzzle.featured,
        }))}
        notice={saved === "1" ? "published" : saved === "draft" ? "draft" : firstParam(params.discarded) === "1" ? "discarded" : null}
      />
    </>
  );
}
