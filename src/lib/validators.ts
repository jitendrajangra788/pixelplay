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
  seoTitle: optionalText(70),
  seoDescription: optionalText(160),
  active: z.boolean(),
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
});

export const photoSchema = z.object({
  title: required("Title", 2, 140),
  description: optionalText(500),
  categoryId: z.string().trim().min(1, "Choose a category."),
});

export const blogSchema = z.object({
  title: required("Title", 4, 160),
  excerpt: required("Short description", 10, 240),
  content: z
    .string()
    .trim()
    .min(20, "Write a little more in the article body.")
    .max(50000, "The article is too long."),
  categoryId: z.string().trim().min(1, "Choose a category."),
  seoTitle: optionalText(70),
  seoDescription: optionalText(160),
  published: z.boolean(),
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
  contactEmail: z.string().trim().email("Enter a valid contact email.").max(160),
  contactPhone: required("Phone", 7, 30),
  contactAddress: required("Address", 4, 200),
  facebook: optionalText(200),
  instagram: optionalText(200),
  youtube: optionalText(200),
  twitter: optionalText(200),
  discord: optionalText(200),
});

export const puzzleSchema = z.object({
  name: required("Name", 2, 140),
  description: required("Description", 10, 4000),
  categoryId: z.string().trim().min(1, "Choose a category."),
  difficulty: z
    .string()
    .trim()
    .refine((value) => value === "" || (Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 10), "Difficulty must be from 1 to 10."),
  solveMinutes: z
    .string()
    .trim()
    .refine((value) => value === "" || (Number.isInteger(Number(value)) && Number(value) > 0 && Number(value) <= 600), "Enter the minutes as a whole number."),
  price: z
    .string()
    .trim()
    .regex(/^\d{1,5}(\.\d{1,2})?$/, "Enter a price like 2096.")
    .refine((value) => Number(value) > 0 && Number(value) <= 99999, "Enter a price from 0.01 to 99999."),
  featured: z.boolean(),
  published: z.boolean(),
  seoTitle: optionalText(70),
  seoDescription: optionalText(160),
  videoUrl: z.string().trim().max(300).optional().or(z.literal("")),
  summary: optionalText(2000),
  steps: optionalText(8000),
  requireEmail: z.boolean(),
  solutionPublished: z.boolean(),
});

export const seoSchema = z.object({
  seoTitle: required("SEO title", 2, 70),
  seoDescription: required("SEO description", 10, 200),
  seoKeywords: optionalText(240),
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

export const profileSchema = z.object({
  name: required("Name", 2, 80),
  phone: z.string().trim().min(7, "Enter a phone number.").max(20, "Phone number is too long."),
  address: required("Address", 6, 240),
});

export const orderStatusSchema = z.object({
  orderId: z.string().trim().min(1),
  status: z.enum(["pending", "paid", "packing", "shipped", "delivered", "cancelled"]),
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
});

export const reviewSchema = z.object({
  puzzleId: z.string().trim().min(1),
  rating: z.string().trim().refine((value) => ["1", "2", "3", "4", "5"].includes(value), "Choose a rating from 1 to 5."),
  body: optionalText(1000),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter the admin email.").max(160),
  password: z.string().min(8, "Password must be at least 8 characters.").max(200),
});

export function optionalSocial(value: string | undefined) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return "";
  const parsed = httpUrl.safeParse(trimmed);
  return parsed.success ? trimmed : null;
}
