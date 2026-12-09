"use server";

import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { prisma } from "@/lib/db";
import { newsletterSchema } from "@/lib/validators";

export async function subscribeNewsletter(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (String(formData.get("company") ?? "").trim()) return { ok: true, message: "You are on the list." };

  const parsed = newsletterSchema.safeParse({
    email: formData.get("email"),
    name: formData.get("name") ?? "",
  });
  if (!parsed.success) return fail("Enter a valid email.", fieldErrors(parsed.error.issues));

  const email = parsed.data.email.toLowerCase();
  const name = parsed.data.name?.trim() || "Subscriber";

  await prisma.subscriber.upsert({
    where: { email },
    create: { email, name },
    update: name === "Subscriber" ? {} : { name },
  });

  await prisma.enquiry.create({
    data: {
      name,
      email,
      subject: "Newsletter",
      message: "Please email new puzzles and brain challenges.",
      read: true,
    },
  });

  return { ok: true, message: "You are on the list. New puzzles will arrive by email." };
}
