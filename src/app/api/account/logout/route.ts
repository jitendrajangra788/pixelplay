import { NextResponse } from "next/server";
import { ACCOUNT_COOKIE } from "@/lib/session-token";

// Relative Location: behind nginx, request.url reports the internal localhost:3000 origin.
function clearAccount() {
  const response = new NextResponse(null, { status: 303, headers: { Location: "/" } });
  response.cookies.set({
    name: ACCOUNT_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function GET() {
  return clearAccount();
}

export async function POST() {
  return clearAccount();
}
