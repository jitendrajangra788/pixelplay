import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { getAdminActor, safeNextPath } from "@/lib/auth";
import type { SearchProps } from "@/lib/page-types";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin sign in" };

export default async function LoginPage({ searchParams }: SearchProps) {
  const params = await searchParams;
  const nextPath = safeNextPath(firstParam(params.next) || "/admin");
  // DB-backed check only — JWT alone must not bounce login ↔ /admin.
  const actor = await getAdminActor();
  if (actor) redirect(nextPath);

  return (
    <div className="relative flex min-h-full flex-1 flex-col overflow-hidden bg-[#070b14]">
      {/* Atmosphere */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(228,198,90,0.18),transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_80%,rgba(184,150,46,0.12),transparent_40%)]" />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(228,198,90,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(228,198,90,0.06) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage: "radial-gradient(ellipse at center, black 20%, transparent 75%)",
          }}
        />
        <div className="admin-login-orb absolute -left-24 top-24 h-72 w-72 rounded-full bg-[#e4c65a]/10 blur-3xl" />
        <div className="admin-login-orb-delayed absolute -right-16 bottom-10 h-64 w-64 rounded-full bg-[#b8962e]/15 blur-3xl" />
      </div>

      <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <Image
            src="/brand/a3-iq-puzzles.webp"
            alt=""
            width={44}
            height={44}
            priority
            className="h-11 w-11 rounded-xl object-contain ring-1 ring-[#e4c65a]/35 transition group-hover:ring-[#e4c65a]/70"
          />
          <span className="font-[family-name:var(--font-syne)] text-sm font-bold uppercase tracking-[0.14em] text-[#f3eee4]">
            A3 IQ Puzzle
          </span>
        </Link>
        <Link
          href="/"
          className="group inline-flex items-center gap-1 text-xs font-medium text-[#9a9080] transition hover:text-[#e8d48a]"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-0.5" strokeWidth={2} aria-hidden="true" />
          Storefront
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 pb-16 pt-4 sm:px-8">
        <div className="admin-login-enter w-full max-w-[26rem]">
          <p className="mb-3 text-center font-[family-name:var(--font-syne)] text-[0.65rem] font-bold uppercase tracking-[0.22em] text-[#e4c65a]">
            Studio console
          </p>
          <h1 className="text-center font-[family-name:var(--font-syne)] text-[clamp(1.75rem,5vw,2.35rem)] font-bold tracking-tight text-[#f3eee4]">
            Admin sign in
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-center text-sm leading-6 text-[#9a9080]">
            Manage puzzles, orders, media, and enquiries from the studio desk.
          </p>

          <div className="mt-8">
            <LoginForm nextPath={nextPath} />
          </div>

          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-[#6e675c]">
            <li className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e4c65a]/80" aria-hidden />
              Secure session
            </li>
            <li className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e4c65a]/80" aria-hidden />
              Staff roles
            </li>
            <li className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e4c65a]/80" aria-hidden />
              Order alerts
            </li>
          </ul>
        </div>
      </main>
    </div>
  );
}
