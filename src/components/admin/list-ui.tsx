import Link from "next/link";
import {
  adminFilterChipActiveClass,
  adminFilterChipClass,
  fieldClass,
  ghostButtonClass,
} from "@/lib/styles";
import { cn, moneyParts, withQuery } from "@/lib/utils";

/** ₹ + amount with gap — Syne/display fonts overlap the rupee glyph when glued. */
export function AdminMoney({
  cents,
  className,
  size = "md",
}: {
  cents: number;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const { symbol, amount } = moneyParts(cents);
  const sizes = {
    sm: { row: "gap-0.5 text-[13px]", symbol: "text-[0.78em]", amount: "text-[13px]" },
    md: { row: "gap-1 text-2xl sm:text-3xl", symbol: "text-[0.7em]", amount: "text-[1em]" },
    lg: { row: "gap-1 text-lg", symbol: "text-[0.75em]", amount: "text-[1em]" },
  }[size];

  return (
    <span className={cn("inline-flex items-baseline font-sans font-bold tabular-nums tracking-tight text-neutral-950", sizes.row, className)}>
      <span className={cn("font-semibold leading-none", sizes.symbol)}>{symbol}</span>
      <span className={cn("leading-none", sizes.amount)}>{amount}</span>
    </span>
  );
}

export function AdminStat({
  label,
  value,
  hint,
  tone = "neutral",
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: "neutral" | "warn" | "danger" | "ok" | "accent" | "info";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]",
        tone === "danger"
          ? "border-rose-200 bg-rose-50/70"
          : tone === "warn"
            ? "border-amber-200 bg-amber-50/70"
            : tone === "ok"
              ? "border-emerald-200 bg-emerald-50/60"
              : tone === "accent"
                ? "border-[#e8d48a] bg-gradient-to-b from-[#fffbeb] to-white"
                : tone === "info"
                  ? "border-sky-200 bg-sky-50/60"
                  : "border-neutral-200 bg-white",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-x-0 top-0 h-1",
          tone === "danger"
            ? "bg-rose-400"
            : tone === "warn"
              ? "bg-amber-400"
              : tone === "ok"
                ? "bg-emerald-400"
                : tone === "accent"
                  ? "bg-[#c9a227]"
                  : tone === "info"
                    ? "bg-sky-400"
                    : "bg-neutral-200",
        )}
      />
      <p className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400">{label}</p>
      <p
        className={cn(
          "mt-1.5 truncate text-lg font-semibold tabular-nums sm:text-xl",
          tone === "danger"
            ? "text-rose-700"
            : tone === "warn"
              ? "text-amber-800"
              : tone === "ok"
                ? "text-emerald-700"
                : tone === "accent"
                  ? "text-[#8f7320]"
                  : tone === "info"
                    ? "text-sky-800"
                    : "text-neutral-950",
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-1 truncate text-[10px] text-neutral-500">{hint}</p> : null}
    </div>
  );
}

export function AdminStatGrid({ children, cols = 4 }: { children: React.ReactNode; cols?: 3 | 4 | 5 }) {
  return (
    <div
      className={cn(
        "-mx-4 mb-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden",
        "max-sm:[&>*]:min-w-[8.25rem] max-sm:[&>*]:shrink-0 max-sm:[&>*]:snap-start",
        cols === 3 ? "sm:grid-cols-3" : cols === 5 ? "sm:grid-cols-3 lg:grid-cols-5" : "sm:grid-cols-4",
      )}
    >
      {children}
    </div>
  );
}

export function AdminSearchBar({
  action,
  q,
  placeholder,
  hidden,
}: {
  action: string;
  q?: string;
  placeholder: string;
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <form
      method="get"
      action={action}
      className="mb-4 flex w-full items-center gap-2 rounded-2xl border border-neutral-200 bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-3"
    >
      {hidden
        ? Object.entries(hidden).map(([key, value]) =>
            value ? <input key={key} type="hidden" name={key} value={value} /> : null,
          )
        : null}
      <input name="q" defaultValue={q} placeholder={placeholder} className={cn(fieldClass, "min-w-0 flex-1 border-neutral-200 py-2.5 text-sm")} />
      <button className={`${ghostButtonClass} shrink-0 px-3.5 py-2.5 text-xs`}>Search</button>
    </form>
  );
}

export function AdminSettingsTabs({ active }: { active: "homepage" | "website" | "commerce" | "seo" | "integrations" }) {
  const tabs = [
    { id: "homepage" as const, href: "/admin/settings/homepage", label: "Homepage", hint: "Banner · Featured · Sections" },
    { id: "website" as const, href: "/admin/settings", label: "Website & branding", hint: "Brand · About · Contact" },
    { id: "commerce" as const, href: "/admin/settings/commerce", label: "Payments & shipping", hint: "Shipping · Tax · Pay" },
    { id: "seo" as const, href: "/admin/seo", label: "SEO", hint: "Titles · Meta" },
    { id: "integrations" as const, href: "/admin/integrations", label: "Integrations", hint: "Keys · Gateways" },
  ];
  return (
    <div className="mb-5 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 bg-[#fafafa] px-3.5 py-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Store settings</p>
        <p className="text-[11px] text-neutral-400">Changes sync to the live storefront</p>
      </div>
      <div className="-mx-px flex gap-1.5 overflow-x-auto p-1.5 [scrollbar-width:none] sm:flex-wrap [&::-webkit-scrollbar]:hidden">
        {tabs.map((tab) => (
          <Link
            key={tab.id}
            href={tab.href}
            className={cn(
              "min-w-[8.5rem] shrink-0 rounded-xl px-3.5 py-2.5 transition sm:min-w-0 sm:flex-1 sm:shrink",
              active === tab.id
                ? "bg-[#1c1f26] text-[#e8d48a]"
                : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950",
            )}
          >
            <span className="block text-sm font-semibold">{tab.label}</span>
            <span className={cn("mt-0.5 block text-[10px]", active === tab.id ? "text-[#e8d48a]/70" : "text-neutral-400")}>
              {tab.hint}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function AdminFilterChips({
  pathname,
  active,
  items,
  q,
  param = "status",
}: {
  pathname: string;
  active: string;
  items: Array<{ id: string; label: string; count?: number }>;
  q?: string;
  param?: string;
}) {
  return (
    <div className="-mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
      {items.map((item) => {
        const isActive = active === item.id || (!active && item.id === "all");
        return (
          <Link
            key={item.id}
            href={withQuery(pathname, { q, [param]: item.id === "all" ? "" : item.id })}
            className={cn("shrink-0", isActive ? adminFilterChipActiveClass : adminFilterChipClass)}
          >
            {item.label}
            {item.count != null ? ` · ${item.count}` : ""}
          </Link>
        );
      })}
    </div>
  );
}

export function AdminResultMeta({
  shown,
  total,
  q,
  filter,
  clearHref,
}: {
  shown: number;
  total: number;
  q?: string;
  filter?: string;
  clearHref: string;
}) {
  if (!q && (!filter || filter === "all")) return null;
  return (
    <p className="mb-2.5 text-[11px] text-neutral-500">
      Showing {shown} of {total}
      {q ? ` for “${q}”` : ""}
      {filter && filter !== "all" ? ` · ${filter}` : ""}
      {" · "}
      <Link href={clearHref} className="font-medium text-[#9a7b1f] hover:underline">
        Clear
      </Link>
    </p>
  );
}

export function AdminEmpty({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-neutral-200 bg-gradient-to-b from-[#fafafa] to-white px-4 py-10 text-center text-sm text-neutral-500">
      {children}
    </div>
  );
}

export function AdminAttention({
  title = "Needs attention",
  description,
  action,
  children,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-3 rounded-xl border border-amber-200/80 bg-gradient-to-br from-[#fffbeb] to-white p-3 sm:p-3.5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-amber-950">{title}</h2>
          {description ? <p className="mt-0.5 text-[11px] text-amber-800/80">{description}</p> : null}
        </div>
        {action}
      </div>
      <div className="mt-2.5">{children}</div>
    </section>
  );
}

export function AdminBadge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "ok" | "warn" | "danger" | "accent" | "info";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        tone === "ok"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : tone === "warn"
            ? "border-orange-200 bg-orange-50 text-orange-800"
            : tone === "danger"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : tone === "accent"
                ? "border-[#e8d48a] bg-[#fffbeb] text-[#8f7320]"
                : tone === "info"
                  ? "border-sky-200 bg-sky-50 text-sky-800"
                  : "border-neutral-200 bg-neutral-50 text-neutral-600",
      )}
    >
      {children}
    </span>
  );
}

export function AdminListCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <article
      className={cn(
        "rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-neutral-300 hover:shadow-[0_14px_32px_-28px_rgba(15,23,42,0.35)] sm:p-4",
        className,
      )}
    >
      {children}
    </article>
  );
}

/** Compact form section used across admin create/edit pages */
export function AdminFormCard({
  title,
  description,
  children,
  tone = "default",
  className,
  action,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  tone?: "default" | "accent";
  className?: string;
  action?: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-2xl border bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5",
        tone === "accent" ? "border-[#e4c65a]/55" : "border-neutral-200",
        className,
      )}
    >
      {tone === "accent" ? <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[#c9a227]" /> : null}
      <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2 border-b border-neutral-100 pb-3">
        <div className="min-w-0">
          <h2 className="font-[family-name:var(--font-syne)] text-base font-bold tracking-tight text-neutral-950">{title}</h2>
          {description ? <p className="mt-1 text-xs leading-5 text-neutral-500">{description}</p> : null}
        </div>
        {action}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3.5">{children}</div>
    </section>
  );
}

/** Full-width admin forms — use cols={2} for equal cards, layout="studio" for main + sticky rail */
export function AdminFormStack({
  children,
  cols = 1,
  layout = "equal",
}: {
  children: React.ReactNode;
  cols?: 1 | 2;
  layout?: "equal" | "studio";
}) {
  return (
    <div
      className={cn(
        "grid w-full grid-cols-[minmax(0,1fr)] gap-4",
        cols === 2 && layout === "equal" ? "xl:grid-cols-2 xl:items-start xl:gap-5" : "",
        cols === 2 && layout === "studio"
          ? "xl:grid-cols-[minmax(0,1.35fr)_minmax(17rem,0.85fr)] xl:items-start xl:gap-5"
          : "",
      )}
    >
      {children}
    </div>
  );
}

/** Sticky side rail for create/edit studio forms */
export function AdminFormAside({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <aside className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 xl:sticky xl:top-[4.75rem] xl:max-h-[calc(100dvh-6rem)] xl:self-start xl:overflow-y-auto xl:overscroll-contain", className)}>
      {children}
    </aside>
  );
}

/** Main column stack inside a 2-col studio form */
export function AdminFormMain({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4", className)}>{children}</div>;
}

/** Shared admin list pagination (Previous · page numbers · Next) */
export function AdminPagination({
  page,
  pages,
  hrefFor,
  total,
  label = "items",
}: {
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
  total?: number;
  label?: string;
}) {
  if (total === 0 || (total == null && pages <= 1)) return null;

  const safePages = Math.max(1, pages);
  const start = Math.max(1, Math.min(page - 2, safePages - 4));
  const end = Math.min(safePages, start + 4);
  const numbers = Array.from({ length: Math.max(1, end - start + 1) }, (_, index) => start + index);

  return (
    <nav className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between" aria-label="Pagination">
      {total != null ? (
        <p className="text-sm text-neutral-500">
          Page {page} of {safePages} · {total} {label}
        </p>
      ) : (
        <span className="hidden sm:block" />
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} className={adminFilterChipClass}>
            Previous
          </Link>
        ) : (
          <span className={cn(adminFilterChipClass, "pointer-events-none opacity-40")}>Previous</span>
        )}
        {numbers.map((number) =>
          safePages > 1 ? (
            <Link
              key={number}
              href={hrefFor(number)}
              aria-current={number === page ? "page" : undefined}
              className={cn(
                "grid h-8 min-w-8 place-items-center px-2.5 text-[11px]",
                number === page ? adminFilterChipActiveClass : adminFilterChipClass,
              )}
            >
              {number}
            </Link>
          ) : (
            <span
              key={number}
              aria-current="page"
              className={cn("grid h-8 min-w-8 place-items-center px-2.5 text-[11px]", adminFilterChipActiveClass)}
            >
              {number}
            </span>
          ),
        )}
        {page < safePages ? (
          <Link href={hrefFor(page + 1)} className={adminFilterChipClass}>
            Next
          </Link>
        ) : (
          <span className={cn(adminFilterChipClass, "pointer-events-none opacity-40")}>Next</span>
        )}
      </div>
    </nav>
  );
}
