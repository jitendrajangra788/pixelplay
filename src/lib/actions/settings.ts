"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { logAudit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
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
