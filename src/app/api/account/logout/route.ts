import { NextResponse } from "next/server";
import { ACCOUNT_COOKIE } from "@/lib/session-token";

function clearAccount(request: Request) {
  const response = NextResponse.redirect(new URL("/", request.url), 303);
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

export async function GET(request: Request) {
  return clearAccount(request);
}

export async function POST(request: Request) {
  return clearAccount(request);
}
