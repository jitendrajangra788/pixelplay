"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fail, fieldErrors, type ActionState } from "@/lib/action-state";
import { getAccount, safeReturnPath } from "@/lib/account";
import { prisma } from "@/lib/db";
import { ACCOUNT_COOKIE, signSession } from "@/lib/session-token";
import { accountSchema, customerLoginSchema, profileSchema, reviewSchema } from "@/lib/validators";

async function establishSession(user: { id: string; email: string; name: string }) {
  const token = await signSession({ sub: user.id, email: user.email, name: user.name });
  const cookieStore = await cookies();
  cookieStore.set({
    name: ACCOUNT_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

async function claimOrders(userId: string, email: string) {
  await prisma.shopOrder.updateMany({
    where: { email: email.toLowerCase(), userId: null },
    data: { userId },
  });
}

function isModal(formData: FormData) {
  return String(formData.get("modal") ?? "") === "1";
}

export async function registerAccount(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = accountSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    address: formData.get("address"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return fail("Check the highlighted fields.", fieldErrors(parsed.error.issues));

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing?.passwordHash) return fail("An account with that email already exists.", { email: "Log in instead." });

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const profile = {
    name: parsed.data.name,
    phone: parsed.data.phone,
    address: parsed.data.address,
    passwordHash,
  };
  const user = existing
    ? await prisma.user.update({ where: { id: existing.id }, data: profile })
    : await prisma.user.create({ data: { email, ...profile } });

  await establishSession(user);
  await claimOrders(user.id, email);
  if (isModal(formData)) {
    revalidatePath("/", "layout");
    revalidatePath("/account");
    return { ok: true, message: "Account created. You can keep shopping." };
  }
  redirect(safeReturnPath(formData.get("next")));
}
export async function loginAccount(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const parsed = customerLoginSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });
    if (!parsed.success) return fail("Check the highlighted fields.", fieldErrors(parsed.error.issues));

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    const valid = user?.passwordHash ? await bcrypt.compare(parsed.data.password, user.passwordHash) : false;
    if (!user || !valid) return fail("Those details do not match an account. Try demo@a3iq.gg / Demo@12345.");

    await establishSession(user);
    await claimOrders(user.id, user.email);
    if (isModal(formData)) {
      revalidatePath("/", "layout");
      revalidatePath("/account");
      return { ok: true, message: "Welcome back." };
    }
    redirect(safeReturnPath(formData.get("next")));
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    console.error("loginAccount failed", error);
    return fail("Login failed on the server. Please try again in a moment.");
  }
}

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const account = await getAccount();
  if (!account) return fail("Log in to update your profile.");

  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    address: formData.get("address"),
  });
  if (!parsed.success) return fail("Check the highlighted fields.", fieldErrors(parsed.error.issues));

  await prisma.user.update({
    where: { id: account.id },
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone,
      address: parsed.data.address,
    },
  });

  await establishSession({ id: account.id, email: account.email, name: parsed.data.name });
  revalidatePath("/account");
  revalidatePath("/account/profile");
  revalidatePath("/", "layout");
  return { ok: true, message: "Profile saved." };
}

export async function logoutAccount() {
  const cookieStore = await cookies();
  cookieStore.delete(ACCOUNT_COOKIE);
  redirect("/");
}

export async function submitReview(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const account = await getAccount();
  if (!account) return fail("Log in before rating a puzzle.");
  const parsed = reviewSchema.safeParse({
    puzzleId: formData.get("puzzleId"),
    rating: String(formData.get("rating") ?? ""),
    body: formData.get("body") ?? "",
  });
  if (!parsed.success) return fail("Check the rating and try again.", fieldErrors(parsed.error.issues));

  const puzzle = await prisma.puzzle.findUnique({
    where: { id: parsed.data.puzzleId },
    select: { id: true, slug: true, published: true },
  });
  if (!puzzle?.published) return fail("That puzzle is not available.");

  await prisma.review.upsert({
    where: { puzzleId_userId: { puzzleId: puzzle.id, userId: account.id } },
    update: { rating: Number(parsed.data.rating), body: parsed.data.body ?? "" },
    create: { puzzleId: puzzle.id, userId: account.id, rating: Number(parsed.data.rating), body: parsed.data.body ?? "" },
  });
  revalidatePath(`/puzzles/${puzzle.slug}`);
  revalidatePath("/puzzles");
  revalidatePath("/");
  return { ok: true, message: "Your rating is saved." };
}
