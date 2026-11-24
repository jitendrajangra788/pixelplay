"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { fail, type ActionState } from "@/lib/action-state";
import { prisma } from "@/lib/db";
import { SOLUTION_COOKIE } from "@/lib/solution-access";

export async function unlockSolution(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const slug = String(formData.get("slug") ?? "");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address.", { email: "Enter a valid email address." });

  const puzzle = await prisma.puzzle.findUnique({
    where: { slug },
    include: { solution: true, category: true },
  });
  if (!puzzle || !puzzle.published || !puzzle.category.active || !puzzle.solution?.published) {
    return fail("That solution is not available.");
  }

  await prisma.user.upsert({
    where: { email },
    update: name ? { name } : {},
    create: { email, name },
  });
  await prisma.subscriber.upsert({
    where: { email },
    update: name ? { name } : {},
    create: { email, name },
  });

  const jar = await cookies();
  jar.set(SOLUTION_COOKIE, email, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect(`/puzzles/${slug}/solution`);
}
