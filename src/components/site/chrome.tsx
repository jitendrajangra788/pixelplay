import Link from "next/link";
import { storeGhostClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6", className)}>{children}</div>;
}

export function PageShell({
  children,
  className = "",
  narrow = false,
}: {
  children: React.ReactNode;
  className?: string;
  narrow?: boolean;
}) {
  return (
    <div className={cn("page-shell mx-auto w-full px-5 py-9 sm:px-6 sm:py-12 lg:py-14", narrow ? "max-w-3xl" : "max-w-6xl", className)}>
      {children}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  text,
  actions,
  className = "",
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("page-header relative max-w-3xl", className)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-8 -top-10 h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.16)_0%,transparent_70%)]"
      />
      {eyebrow ? <p className="page-eyebrow relative">{eyebrow}</p> : null}
      <h1 className={cn("page-title relative", eyebrow ? "mt-2.5 sm:mt-3" : "")}>{title}</h1>
      <span
        aria-hidden="true"
        className="relative mt-3 block h-0.5 w-14 rounded-full bg-gradient-to-r from-[#c9a227] via-[#e8d48a]/80 to-transparent sm:mt-3.5 sm:w-16"
      />
      {text ? <p className="page-lead relative mt-3 sm:mt-3.5">{text}</p> : null}
      {actions ? <div className="relative mt-5 flex flex-wrap items-center gap-3 sm:mt-6">{actions}</div> : null}
    </header>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  text,
  href,
  action,
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div className="max-w-2xl">
        {eyebrow ? <p className="page-eyebrow">{eyebrow}</p> : null}
        <h2
          className={cn(
            "overflow-visible pb-[0.18em] font-[family-name:var(--font-syne)] text-xl font-bold leading-[1.35] tracking-tight text-[#f3eee4] sm:text-2xl sm:leading-[1.32] md:text-[1.75rem]",
            eyebrow ? "mt-2" : "",
          )}
        >
          {title}
        </h2>
        {text ? <p className="mt-2.5 text-sm leading-6 text-[#9a9080] sm:text-[0.95rem] sm:leading-7">{text}</p> : null}
      </div>
      {href && action ? (
        <Link href={href} className="text-sm font-medium text-[#c9a227] transition hover:text-[#e8d48a]">
          {action}
        </Link>
      ) : null}
    </div>
  );
}

/** Full-bleed atmospheric band for list / help page openings */
export function PageHero({
  eyebrow,
  title,
  text,
  actions,
  children,
}: {
  eyebrow?: string;
  title: string;
  text: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden border-b border-[#d4af37]/15 bg-[#080808]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,rgba(201,162,39,0.14)_0%,transparent_55%),radial-gradient(ellipse_at_90%_20%,rgba(232,212,138,0.08)_0%,transparent_45%)]"
      />
      <Container className="relative py-10 sm:py-12 md:py-16">
        <PageHeader eyebrow={eyebrow} title={title} text={text} actions={actions} />
        {children ? <div className="mt-7 sm:mt-8">{children}</div> : null}
      </Container>
    </section>
  );
}

export function StoreTrustStrip({ className = "" }: { className?: string }) {
  const items = [
    { label: "Online pay only", detail: "No cash / COD" },
    { label: "Exchange only", detail: "No returns / refunds" },
    { label: "Jaipur studio", detail: "Ships across India" },
  ] as const;
  return (
    <ul
      className={cn(
        "grid gap-2 rounded-2xl border border-[#d4af37]/20 bg-[#12100c]/80 p-2 sm:grid-cols-3 sm:gap-2.5 sm:p-2.5",
        className,
      )}
    >
      {items.map((item) => (
        <li
          key={item.label}
          className="rounded-xl border border-[#d4af37]/12 bg-[#0e0c0a]/70 px-3.5 py-3 text-center sm:text-left"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e8d48a]">{item.label}</p>
          <p className="mt-1 text-xs text-[#9a9080]">{item.detail}</p>
        </li>
      ))}
    </ul>
  );
}

/** Framed search / filter bar for listing pages */
export function SearchPanel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-3 shadow-[0_16px_40px_-32px_rgba(0,0,0,0.85)] sm:p-3.5",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function EmptyNote({
  children,
  href,
  action,
}: {
  children: React.ReactNode;
  href?: string;
  action?: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#d4af37]/30 bg-[#14110e] px-5 py-10 text-center sm:px-8 sm:py-12">
      <p className="mx-auto max-w-md text-sm leading-6 text-[#b7aea0] sm:text-[0.95rem] sm:leading-7">{children}</p>
      {href && action ? (
        <Link
          href={href}
          className="mt-5 inline-flex rounded-full bg-gradient-to-b from-[#e4c65a] to-[#b8962e] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#1a1408] transition hover:brightness-110"
        >
          {action}
        </Link>
      ) : null}
    </div>
  );
}

export function GhostLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={storeGhostClass}>
      {children}
    </Link>
  );
}

export function SurfaceCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#d4af37]/22 bg-[#12100c] p-4 shadow-[0_22px_48px_-34px_rgba(0,0,0,0.8)] ring-1 ring-[#d4af37]/08 sm:rounded-[1.35rem] sm:p-5",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Policy / help prose block with gold accent rail */
export function PolicyCard({
  title,
  children,
  className = "",
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <SurfaceCard className={cn("relative overflow-hidden p-5 sm:p-7", className)}>
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#e8d48a] to-[#c9a227]/40" />
      {title ? (
        <h2 className="pl-3 font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-[#f3eee4] sm:pl-4 sm:text-xl">
          {title}
        </h2>
      ) : null}
      <div className={cn("space-y-4 leading-7 text-[#b7aea0]", title ? "mt-3 pl-3 sm:pl-4" : "pl-3 sm:pl-4")}>{children}</div>
    </SurfaceCard>
  );
}
