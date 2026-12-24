import { z } from "zod";

const required = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be ${max} characters or fewer.`);

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));

const httpUrl = z
  .string()
  .trim()
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "Enter a valid http or https URL.");

export const categorySchema = z.object({
  name: required("Name", 2, 80),
  description: required("Description", 10, 600),
  parentId: z.string().trim().optional(),
  seoTitle: optionalText(70),
  seoDescription: optionalText(160),
  focusKeyword: optionalText(80),
  featured: z.boolean(),
  showOnHome: z.boolean(),
  active: z.boolean(),
});

export const collectionSchema = z.object({
  name: required("Name", 2, 80),
  description: required("Description", 10, 600),
  seoTitle: optionalText(70),
  seoDescription: optionalText(160),
  featured: z.boolean(),
  active: z.boolean(),
  puzzleIds: z.array(z.string().trim().min(1)).default([]),
});

export const linkSchema = z.object({
  title: required("Link title", 2, 80),
  url: httpUrl,
});

export const videoSchema = z.object({
  title: required("Title", 2, 140),
  videoUrl: httpUrl,
  description: required("Description", 10, 2000),
  categoryId: z.string().trim().min(1, "Choose a category."),
  featured: z.boolean(),
  published: z.boolean(),
  seoTitle: optionalText(70),
  seoDescription: optionalText(160),
  focusKeyword: optionalText(80),
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

export const photoSchema = z.object({
  title: required("Title", 2, 140),
  description: optionalText(500),
  categoryId: z.string().trim().min(1, "Choose a category."),
  featured: z.boolean(),
  published: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

export const blogSchema = z.object({
  title: required("Title", 4, 160),
  excerpt: required("Short description", 10, 240),
  content: z
    .string()
    .trim()
    .min(20, "Write a little more in the article body.")
    .max(120000, "The article is too long."),
  categoryId: z.string().trim().min(1, "Choose a category."),
  seoTitle: optionalText(70),
  seoDescription: optionalText(160),
  focusKeyword: optionalText(80),
  featured: z.boolean(),
  published: z.boolean(),
  publishAt: z.string().trim().max(40).optional().or(z.literal("")),
});

export const faqSchema = z.object({
  question: required("Question", 5, 200),
  answer: required("Answer", 5, 2000),
  sortOrder: z.coerce.number().int().min(0).max(999),
  active: z.boolean(),
});

export const enquirySchema = z.object({
  name: required("Name", 2, 80),
  email: z.string().trim().email("Enter a valid email address.").max(160),
  phone: z
    .string()
    .trim()
    .max(30)
    .refine((value) => value === "" || /^[0-9+().\-\s]{7,30}$/.test(value), "Enter a valid phone number.")
    .optional()
    .or(z.literal("")),
  subject: required("Subject", 3, 140),
  message: required("Message", 10, 4000),
});

export const websiteSchema = z.object({
  siteName: required("Site name", 2, 60),
  tagline: required("Tagline", 2, 140),
  heroEyebrow: required("Eyebrow", 2, 40),
  heroTitle: required("Hero title", 2, 120),
  heroSubtitle: required("Hero subtitle", 10, 400),
  aboutTitle: required("About title", 2, 120),
  aboutBody: required("About text", 20, 4000),
  aboutValues: optionalText(2000),
  aboutReasons: optionalText(2000),
  aboutCtaTitle: optionalText(120),
  aboutCtaText: optionalText(300),
  contactTitle: optionalText(120),
  contactIntro: optionalText(600),
  contactResponse: optionalText(80),
  contactHours: optionalText(120),
  contactNotes: optionalText(1000),
  contactEmail: z.string().trim().email("Enter a valid contact email.").max(160),
  contactPhone: required("Phone", 7, 30),
  contactAddress: required("Address", 4, 320),
  facebook: optionalText(200),
  instagram: optionalText(200),
  youtube: optionalText(200),
  twitter: optionalText(200),
  discord: optionalText(200),
});

const moneyField = (label: string, allowZero = false) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,5}(\.\d{1,2})?$/, `Enter a ${label} like 2096.`)
    .refine((value) => {
      const amount = Number(value);
      if (allowZero) return amount >= 0 && amount <= 99999;
      return amount > 0 && amount <= 99999;
    }, allowZero ? `Enter a ${label} from 0 to 99999.` : `Enter a ${label} from 0.01 to 99999.`);

const optionalIntField = (message: string, max: number) =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || (Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= max), message);

export const puzzleSchema = z.object({
  name: required("Name", 2, 140),
  nameHi: optionalText(140),
  slug: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$|^$/, "Use lowercase letters, numbers, and hyphens only.")
    .optional()
    .or(z.literal("")),
  description: required("Description", 10, 8000),
  descriptionHi: optionalText(8000),
  shortDescription: optionalText(500),
  shortDescriptionHi: optionalText(500),
  brand: optionalText(80),
  sku: optionalText(64),
  barcode: optionalText(64),
  categoryId: z.string().trim().min(1, "Choose a category."),
  difficulty: z
    .string()
    .trim()
    .refine((value) => value === "" || (Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 10), "Difficulty must be from 1 to 10."),
  solveMinutes: z
    .string()
    .trim()
    .refine((value) => value === "" || (Number.isInteger(Number(value)) && Number(value) > 0 && Number(value) <= 600), "Enter the minutes as a whole number."),
  price: moneyField("price"),
  compareAt: moneyField("compare-at price", true),
  cost: moneyField("cost", true),
  taxPercent: z
    .string()
    .trim()
    .refine((value) => value === "" || (Number(value) >= 0 && Number(value) <= 100), "Tax must be from 0 to 100."),
  trackInventory: z.boolean(),
  stockQty: optionalIntField("Stock must be a whole number up to 1,000,000.", 1_000_000),
  lowStockAt: optionalIntField("Low-stock threshold must be a whole number up to 1,000,000.", 1_000_000),
  allowBackorder: z.boolean(),
  weightGrams: optionalIntField("Weight must be a whole number.", 1_000_000),
  lengthMm: optionalIntField("Length must be a whole number.", 100_000),
  widthMm: optionalIntField("Width must be a whole number.", 100_000),
  heightMm: optionalIntField("Height must be a whole number.", 100_000),
  productVideoUrl: z.string().trim().max(500).optional().or(z.literal("")),
  specsText: optionalText(4000),
  featuresText: optionalText(4000),
  benefitsText: optionalText(4000),
  instructionsText: optionalText(8000),
  instructionsTextHi: optionalText(8000),
  warrantyText: optionalText(2000),
  featured: z.boolean(),
  published: z.boolean(),
  seoTitle: optionalText(120),
  seoDescription: optionalText(320),
  focusKeyword: optionalText(160),
  videoUrl: z.string().trim().max(300).optional().or(z.literal("")),
  summary: optionalText(2000),
  steps: optionalText(8000),
  requireEmail: z.boolean(),
  solutionPublished: z.boolean(),
  variants: z.string().trim().max(8000).optional().or(z.literal("")),
});

export const inventoryAdjustSchema = z.object({
  id: z.string().trim().min(1),
  stockQty: z
    .string()
    .trim()
    .refine((value) => Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 1_000_000, "Enter a whole stock quantity."),
  lowStockAt: z
    .string()
    .trim()
    .refine((value) => Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 1_000_000, "Enter a whole low-stock threshold."),
  trackInventory: z.boolean(),
  allowBackorder: z.boolean(),
  price: z
    .string()
    .trim()
    .optional()
    .refine((value) => !value || (Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 10_000_000), "Enter a valid price."),
});

export const seoSchema = z.object({
  seoTitle: required("SEO title", 2, 70),
  seoDescription: required("SEO description", 10, 200),
  seoKeywords: optionalText(240),
});

export const commerceSchema = z.object({
  currency: z.enum(["INR", "USD", "EUR", "GBP"]),
  freeShipping: moneyField("free-shipping threshold", true),
  flatShipping: moneyField("flat shipping", true),
  defaultTaxPercent: z
    .string()
    .trim()
    .refine((value) => value === "" || (Number(value) >= 0 && Number(value) <= 100), "Tax must be from 0 to 100."),
  taxEnabled: z.boolean(),
  paymentGatewayName: required("Gateway name", 2, 60),
  enableUpi: z.boolean(),
  enableCard: z.boolean(),
  enableNetbanking: z.boolean(),
  enableWallet: z.boolean(),
  orderNotifyEmail: z
    .string()
    .trim()
    .max(160)
    .refine((value) => value === "" || z.string().email().safeParse(value).success, "Enter a valid notify email."),
  shippingPolicy: optionalText(8000),
  returnsPolicy: optionalText(8000),
  bundleMinQty: z
    .string()
    .trim()
    .refine((value) => value === "" || (Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 99), "Bundle quantity must be 0–99 (0 disables)."),
  bundleDiscountPercent: z
    .string()
    .trim()
    .refine((value) => value === "" || (Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 100), "Bundle discount must be 0–100%."),
});

export const integrationsSchema = z.object({
  razorpayKeyId: optionalText(120),
  stripePublishableKey: optionalText(200),
  whatsappNumber: optionalText(30),
  paymentGatewayName: required("Gateway name", 2, 60),
  enableUpi: z.boolean(),
  enableCard: z.boolean(),
  enableNetbanking: z.boolean(),
  enableWallet: z.boolean(),
  orderNotifyEmail: z
    .string()
    .trim()
    .max(160)
    .refine((value) => value === "" || z.string().email().safeParse(value).success, "Enter a valid notify email."),
});

export const accountSchema = z.object({
  name: required("Name", 2, 80),
  email: z.string().trim().email("Enter a valid email.").max(160),
  phone: z.string().trim().min(7, "Enter a phone number.").max(20, "Phone number is too long."),
  address: required("Address", 6, 240),
  password: z.string().min(8, "Password must be at least 8 characters.").max(200),
  confirm: z.string(),
}).refine((value) => value.password === value.confirm, { path: ["confirm"], message: "Passwords do not match." });

export const customerLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email.").max(160),
  password: z.string().min(8, "Password must be at least 8 characters.").max(200),
});

export const passwordChangeSchema = z
  .object({
    current: z.string().min(1, "Enter your current password."),
    password: z.string().min(8, "Password must be at least 8 characters.").max(200),
    confirm: z.string(),
  })
  .refine((value) => value.password === value.confirm, { path: ["confirm"], message: "Passwords do not match." })
  .refine((value) => value.password !== value.current, { path: ["password"], message: "Choose a password different from your current one." });

export const profileSchema = z.object({
  name: required("Name", 2, 80),
  phone: z.string().trim().min(7, "Enter a phone number.").max(20, "Phone number is too long."),
  address: required("Address", 6, 240),
});

export const orderStatusSchema = z.object({
  orderId: z.string().trim().min(1),
  status: z.enum(["pending", "paid", "packing", "shipped", "delivered", "cancelled"]),
  restock: z.boolean().optional(),
});

export const orderTrackingSchema = z.object({
  orderId: z.string().trim().min(1),
  trackingCode: optionalText(80),
  carrier: optionalText(80),
  trackingUrl: z.string().trim().max(300).optional().or(z.literal("")),
});

export const orderNoteSchema = z.object({
  orderId: z.string().trim().min(1),
  adminNote: optionalText(4000),
});

export const customerNoteSchema = z.object({
  id: z.string().trim().min(1),
  adminNote: optionalText(4000),
});

export const customerTagsSchema = z.object({
  id: z.string().trim().min(1),
  tags: optionalText(240),
});

export const customerDisabledSchema = z.object({
  id: z.string().trim().min(1),
  disabled: z.boolean(),
});

export const checkoutSchema = z.object({
  email: z.string().trim().email("Enter a valid email.").max(160),
  shippingName: required("Full name", 2, 80),
  phone: z.string().trim().min(7, "Enter a phone number.").max(20, "Phone number is too long."),
  address1: required("Address", 4, 120),
  address2: optionalText(120),
  city: required("City", 2, 80),
  region: required("State or region", 2, 80),
  postalCode: required("Postal code", 3, 12),
  country: z.enum(["US", "CA", "GB", "IN", "AU"]),
  promoCode: optionalText(40),
});

export const promoSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Enter a code.")
    .max(40, "Code is too long.")
    .regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, - or _ only."),
  label: optionalText(120),
  type: z.enum(["percent", "fixed", "free_shipping"]),
  percentOff: z
    .string()
    .trim()
    .refine((value) => value === "" || (Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 100), "Percent must be 1–100."),
  amount: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{1,5}(\.\d{1,2})?$/.test(value), "Enter an amount like 200."),
  minSubtotal: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{1,5}(\.\d{1,2})?$/.test(value), "Enter a minimum order amount."),
  usageLimit: z
    .string()
    .trim()
    .refine((value) => value === "" || (Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 1_000_000), "Usage limit must be a whole number."),
  oncePerEmail: z.boolean(),
  active: z.boolean(),
  startsAt: z.string().trim().max(40).optional().or(z.literal("")),
  endsAt: z.string().trim().max(40).optional().or(z.literal("")),
});

export const reviewSchema = z.object({
  puzzleId: z.string().trim().min(1),
  rating: z.string().trim().refine((value) => ["1", "2", "3", "4", "5"].includes(value), "Choose a rating from 1 to 5."),
  body: optionalText(1000),
});

export const addressSchema = z.object({
  label: optionalText(40),
  name: required("Full name", 2, 80),
  phone: z.string().trim().min(7, "Enter a phone number.").max(20, "Phone number is too long."),
  address1: required("Address", 4, 120),
  address2: optionalText(120),
  city: required("City", 2, 80),
  region: required("State or region", 2, 80),
  postalCode: required("Postal code", 3, 12),
  country: z.enum(["US", "CA", "GB", "IN", "AU"]),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter the admin email.").max(160),
  password: z.string().min(8, "Password must be at least 8 characters.").max(200),
});

export const staffCreateSchema = z.object({
  name: required("Name", 2, 80),
  email: z.string().trim().email("Enter a valid email.").max(160),
  password: z.string().min(8, "Password must be at least 8 characters.").max(200),
  role: z.enum(["owner", "manager", "editor", "support"]),
  active: z.boolean(),
});

export const staffUpdateSchema = z.object({
  id: z.string().trim().min(1),
  name: required("Name", 2, 80),
  email: z.string().trim().email("Enter a valid email.").max(160),
  password: optionalText(200),
  role: z.enum(["owner", "manager", "editor", "support"]),
  active: z.boolean(),
});

export function optionalSocial(value: string | undefined) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return "";
  const parsed = httpUrl.safeParse(trimmed);
  return parsed.success ? trimmed : null;
}
