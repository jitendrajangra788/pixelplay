import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HomeView } from "@/components/site/home-view";
import { getAdminActor } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseHomeDraft } from "@/lib/home-layout";
import { can } from "@/lib/permissions";
import { getHomePreview } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Homepage preview",
  robots: { index: false, follow: false },
};

export default async function HomepagePreviewPage() {
  const actor = await getAdminActor();
  if (!actor || !can(actor.role, "settings:manage")) notFound();
  const row = await prisma.setting.findUnique({ where: { id: "site" }, select: { homeDraft: true } });
  const draft = parseHomeDraft(row?.homeDraft ?? "");
  return <HomeView data={await getHomePreview(draft?.fields ?? {})} />;
}
