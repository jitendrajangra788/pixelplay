"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { logAudit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { cleanHomeHref, homeSectionOrder, parseHomeDraft, splitList, type HomeFields } from "@/lib/home-layout";
import { removeUpload, saveImage } from "@/lib/uploads";
import { dollarsToCents, checked } from "@/lib/utils";
import { commerceSchema, integrationsSchema, optionalSocial, seoSchema, websiteSchema } from "@/lib/validators";

const socialFields = ["facebook", "instagram", "youtube", "twitter", "discord"] as const;
const pageContentFields = [
  "aboutValues",
  "aboutReasons",
  "aboutCtaTitle",
  "aboutCtaText",
  "contactTitle",
  "contactIntro",
  "contactResponse",
  "contactHours",
  "contactNotes",
] as const;

export async function updateWebsite(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("settings:manage");
  const parsed = websiteSchema.safeParse({
    siteName: formData.get("siteName"),
    tagline: formData.get("tagline"),
    heroEyebrow: formData.get("heroEyebrow"),
    heroTitle: formData.get("heroTitle"),
    heroSubtitle: formData.get("heroSubtitle"),
    aboutTitle: formData.get("aboutTitle"),
    aboutBody: formData.get("aboutBody"),
    ...Object.fromEntries(pageContentFields.map((field) => [field, formData.get(field) ?? ""])),
    contactEmail: formData.get("contactEmail"),
    contactPhone: formData.get("contactPhone"),
    contactAddress: formData.get("contactAddress"),
    facebook: formData.get("facebook") ?? "",
    instagram: formData.get("instagram") ?? "",
    youtube: formData.get("youtube") ?? "",
    twitter: formData.get("twitter") ?? "",
    discord: formData.get("discord") ?? "",
  });
  if (!parsed.success) return fail("Check the highlighted fields.", fieldErrors(parsed.error.issues));

  const socialErrors: Record<string, string> = {};
  const socials: Record<string, string> = {};
  for (const field of socialFields) {
    const value = optionalSocial(parsed.data[field]);
    if (value === null) socialErrors[field] = "Enter a full http or https URL, or leave this blank.";
    else socials[field] = value;
  }
  if (Object.keys(socialErrors).length) return fail("Check the social links.", socialErrors);

  const current = await prisma.setting.findUnique({ where: { id: "site" } });
  if (!current) return fail("Site settings are missing.");

  let heroImage = current.heroImage;
  let aboutImage = current.aboutImage;
  try {
    const nextHero = await saveImage(formData.get("heroImage") as File);
    const nextAbout = await saveImage(formData.get("aboutImage") as File);
    if (nextHero) {
      await removeUpload(current.heroImage);
      heroImage = nextHero;
    }
    if (nextAbout) {
      await removeUpload(current.aboutImage);
      aboutImage = nextAbout;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "An image could not be saved.";
    return fail(message, { heroImage: message, aboutImage: message });
  }

  await prisma.setting.update({
    where: { id: "site" },
    data: {
      siteName: parsed.data.siteName,
      tagline: parsed.data.tagline,
      heroEyebrow: parsed.data.heroEyebrow,
      heroTitle: parsed.data.heroTitle,
      heroSubtitle: parsed.data.heroSubtitle,
      aboutTitle: parsed.data.aboutTitle,
      aboutBody: parsed.data.aboutBody,
      ...Object.fromEntries(pageContentFields.map((field) => [field, parsed.data[field] ?? ""])),
      contactEmail: parsed.data.contactEmail.toLowerCase(),
      contactPhone: parsed.data.contactPhone,
      contactAddress: parsed.data.contactAddress,
      ...socials,
      heroImage,
      aboutImage,
    },
  });

  await logAudit({ actor, action: "settings.website", entityType: "Setting", entityId: "site" });
  updateTag("settings");
  updateTag("home");
  revalidatePath("/", "layout");
  redirect("/admin/settings?saved=1");
}

export async function updateHomepage(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("settings:manage");
  const text = (name: string, max: number) => String(formData.get(name) ?? "").trim().slice(0, max);

  const homeTitle = text("homeTitle", 80);
  const ctaHref = cleanHomeHref(text("homeCtaHref", 300));
  const errors: Record<string, string> = {};
  if (!homeTitle) errors.homeTitle = "Add a banner heading.";
  if (ctaHref === null) errors.homeCtaHref = "Use a page path like /puzzles or a full https:// link.";
  if (Object.keys(errors).length) return fail("Check the highlighted fields.", errors);

  const order = homeSectionOrder(text("homeSections", 300));
  const hiddenSet = new Set(splitList(text("homeHiddenSections", 300)));
  const hidden = order.filter((id) => hiddenSet.has(id));

  const requestedIds = [...new Set(splitList(text("homeFeaturedIds", 2000)))].slice(0, 8);
  const existing = requestedIds.length
    ? await prisma.puzzle.findMany({ where: { id: { in: requestedIds } }, select: { id: true } })
    : [];
  const known = new Set(existing.map((row) => row.id));
  const featuredIds = requestedIds.filter((id) => known.has(id));

  const publish = formData.get("intent") !== "draft";
  const current = await prisma.setting.findUnique({ where: { id: "site" }, select: { homeBannerImage: true, homeDraft: true } });
  if (!current) return fail("Site settings are missing.");
  const liveImage = current.homeBannerImage;
  const draftImage = parseHomeDraft(current.homeDraft)?.fields.homeBannerImage ?? liveImage;
  let homeBannerImage = draftImage;
  try {
    const next = await saveImage(formData.get("homeBannerImage") as File);
    if (next) homeBannerImage = next;
    else if (checked(formData, "removeBannerImage")) homeBannerImage = "";
  } catch (error) {
    const message = error instanceof Error ? error.message : "The banner image could not be saved.";
    return fail(message, { homeBannerImage: message });
  }

  const fields: HomeFields = {
    homeEyebrow: text("homeEyebrow", 60),
    homeTitle,
    homeTitleAccent: text("homeTitleAccent", 40),
    homeSubtitle: text("homeSubtitle", 120),
    homeCtaLabel: text("homeCtaLabel", 30),
    homeCtaHref: ctaHref ?? "/puzzles",
    homeBannerImage,
    homeFeaturedIds: featuredIds.join(","),
    homeSections: order.join(","),
    homeHiddenSections: hidden.join(","),
  };

  // Drop uploads nothing points at any more; a draft must never delete the live image.
  const orphans = new Set(publish ? [liveImage, draftImage] : [draftImage !== liveImage ? draftImage : ""]);
  orphans.delete(homeBannerImage);
  for (const url of orphans) if (url) await removeUpload(url);

  await prisma.setting.update({
    where: { id: "site" },
    data: publish ? { ...fields, homeDraft: "" } : { homeDraft: JSON.stringify({ ...fields, savedAt: new Date().toISOString() }) },
  });

  await logAudit({
    actor,
    action: publish ? "settings.homepage" : "settings.homepage.draft",
    entityType: "Setting",
    entityId: "site",
    meta: { featured: featuredIds.length, hidden: hidden.join(",") },
  });
  if (publish) {
    updateTag("settings");
    updateTag("home");
    revalidatePath("/");
  }
  redirect(`/admin/settings/homepage?saved=${publish ? "1" : "draft"}`);
}

export async function discardHomepageDraft(): Promise<void> {
  const actor = await requirePermission("settings:manage");
  const current = await prisma.setting.findUnique({ where: { id: "site" }, select: { homeBannerImage: true, homeDraft: true } });
  const draftImage = current ? parseHomeDraft(current.homeDraft)?.fields.homeBannerImage : undefined;
  if (draftImage && draftImage !== current?.homeBannerImage) await removeUpload(draftImage);
  await prisma.setting.update({ where: { id: "site" }, data: { homeDraft: "" } });
  await logAudit({ actor, action: "settings.homepage.discard", entityType: "Setting", entityId: "site" });
  redirect("/admin/settings/homepage?discarded=1");
}

export async function updateSeo(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("settings:manage");
  const parsed = seoSchema.safeParse({
    seoTitle: formData.get("seoTitle"),
    seoDescription: formData.get("seoDescription"),
    seoKeywords: formData.get("seoKeywords") ?? "",
  });
  if (!parsed.success) return fail("Check the highlighted fields.", fieldErrors(parsed.error.issues));

  await prisma.setting.update({
    where: { id: "site" },
    data: {
      seoTitle: parsed.data.seoTitle,
      seoDescription: parsed.data.seoDescription,
      seoKeywords: parsed.data.seoKeywords ?? "",
    },
  });
  await logAudit({ actor, action: "settings.seo", entityType: "Setting", entityId: "site" });
  updateTag("settings");
  updateTag("home");
  revalidatePath("/", "layout");
  redirect("/admin/seo?saved=1");
}

export async function updateCommerce(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("settings:manage");
  const parsed = commerceSchema.safeParse({
    currency: formData.get("currency") ?? "INR",
    freeShipping: String(formData.get("freeShipping") ?? "0"),
    flatShipping: String(formData.get("flatShipping") ?? "0"),
    defaultTaxPercent: String(formData.get("defaultTaxPercent") ?? ""),
    taxEnabled: checked(formData, "taxEnabled"),
    paymentGatewayName: formData.get("paymentGatewayName"),
    enableUpi: checked(formData, "enableUpi"),
    enableCard: checked(formData, "enableCard"),
    enableNetbanking: checked(formData, "enableNetbanking"),
    enableWallet: checked(formData, "enableWallet"),
    orderNotifyEmail: formData.get("orderNotifyEmail") ?? "",
    shippingPolicy: formData.get("shippingPolicy") ?? "",
    returnsPolicy: formData.get("returnsPolicy") ?? "",
    bundleMinQty: String(formData.get("bundleMinQty") ?? "0"),
    bundleDiscountPercent: String(formData.get("bundleDiscountPercent") ?? "0"),
  });
  if (!parsed.success) return fail("Check the commerce fields.", fieldErrors(parsed.error.issues));
  if (!parsed.data.enableUpi && !parsed.data.enableCard && !parsed.data.enableNetbanking && !parsed.data.enableWallet) {
    return fail("Enable at least one payment method.", {
      enableUpi: "Turn on UPI, Card, Netbanking, or Wallet.",
    });
  }

  await prisma.setting.update({
    where: { id: "site" },
    data: {
      currency: parsed.data.currency,
      freeShippingCents: dollarsToCents(parsed.data.freeShipping),
      flatShippingCents: dollarsToCents(parsed.data.flatShipping),
      defaultTaxPercent: parsed.data.defaultTaxPercent ? Number(parsed.data.defaultTaxPercent) : 0,
      taxEnabled: parsed.data.taxEnabled,
      paymentGatewayName: parsed.data.paymentGatewayName,
      enableUpi: parsed.data.enableUpi,
      enableCard: parsed.data.enableCard,
      enableNetbanking: parsed.data.enableNetbanking,
      enableWallet: parsed.data.enableWallet,
      orderNotifyEmail: (parsed.data.orderNotifyEmail ?? "").toLowerCase(),
      shippingPolicy: parsed.data.shippingPolicy ?? "",
      returnsPolicy: parsed.data.returnsPolicy ?? "",
      bundleMinQty: parsed.data.bundleMinQty ? Number(parsed.data.bundleMinQty) : 0,
      bundleDiscountPercent: parsed.data.bundleDiscountPercent ? Number(parsed.data.bundleDiscountPercent) : 0,
    },
  });

  await logAudit({
    actor,
    action: "settings.commerce",
    entityType: "Setting",
    entityId: "site",
    meta: { currency: parsed.data.currency, taxEnabled: parsed.data.taxEnabled },
  });
  updateTag("settings");
  revalidatePath("/", "layout");
  redirect("/admin/settings/commerce?saved=1");
}

export async function updateIntegrations(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("integrations:manage");
  const parsed = integrationsSchema.safeParse({
    razorpayKeyId: formData.get("razorpayKeyId") ?? "",
    stripePublishableKey: formData.get("stripePublishableKey") ?? "",
    whatsappNumber: formData.get("whatsappNumber") ?? "",
    paymentGatewayName: formData.get("paymentGatewayName"),
    enableUpi: checked(formData, "enableUpi"),
    enableCard: checked(formData, "enableCard"),
    enableNetbanking: checked(formData, "enableNetbanking"),
    enableWallet: checked(formData, "enableWallet"),
    orderNotifyEmail: formData.get("orderNotifyEmail") ?? "",
  });
  if (!parsed.success) return fail("Check the integration fields.", fieldErrors(parsed.error.issues));
  if (!parsed.data.enableUpi && !parsed.data.enableCard && !parsed.data.enableNetbanking && !parsed.data.enableWallet) {
    return fail("Enable at least one payment method.", {
      enableUpi: "Turn on UPI, Card, Netbanking, or Wallet.",
    });
  }

  await prisma.setting.update({
    where: { id: "site" },
    data: {
      razorpayKeyId: parsed.data.razorpayKeyId ?? "",
      stripePublishableKey: parsed.data.stripePublishableKey ?? "",
      whatsappNumber: (parsed.data.whatsappNumber ?? "").replace(/[^\d+]/g, "").slice(0, 20),
      paymentGatewayName: parsed.data.paymentGatewayName,
      enableUpi: parsed.data.enableUpi,
      enableCard: parsed.data.enableCard,
      enableNetbanking: parsed.data.enableNetbanking,
      enableWallet: parsed.data.enableWallet,
      orderNotifyEmail: (parsed.data.orderNotifyEmail ?? "").toLowerCase(),
    },
  });

  await logAudit({
    actor,
    action: "settings.integrations",
    entityType: "Setting",
    entityId: "site",
    meta: { gateway: parsed.data.paymentGatewayName },
  });
  updateTag("settings");
  revalidatePath("/admin/integrations");
  redirect("/admin/integrations?saved=1");
}
