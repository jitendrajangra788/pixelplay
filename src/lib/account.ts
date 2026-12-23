import "server-only";

import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { ACCOUNT_COOKIE, verifySessionToken } from "@/lib/session-token";

export async function getAccountSession() {
  const token = (await cookies()).get(ACCOUNT_COOKIE)?.value;
  if (!token) return null;
  const session = await verifySessionToken(token);
  if (!session) return null;
  return { id: session.sub, email: session.email, name: session.name };
}

export async function getAccount() {
  const session = await getAccountSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { id: true, email: true, name: true, phone: true, address: true, passwordHash: true, disabled: true, createdAt: true },
  });
  if (!user?.passwordHash || user.disabled) return null;
  return { id: user.id, email: user.email, name: user.name, phone: user.phone, address: user.address, createdAt: user.createdAt };
}

export function safeReturnPath(value: FormDataEntryValue | string | null, fallback = "/account") {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/admin")) return fallback;
  return value;
}
