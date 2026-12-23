import Link from "next/link";
import { adminFilterChipActiveClass, adminFilterChipClass } from "@/lib/styles";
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
        "admin-stat relative h-full overflow-hidden rounded-2xl border border-neutral-200 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition",
        className,
      )}
    >
      <p className="flex items-center gap-1.5 truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
        {tone !== "neutral" ? (
          <span
            aria-hidden="true"
            className={cn(
              "h-1.5 w-1.5 shrink-0 rounded-full",
              tone === "danger"
                ? "bg-rose-500"
                : tone === "warn"
                  ? "bg-amber-500"
                  : tone === "ok"
                    ? "bg-emerald-500"
                    : tone === "accent"
                      ? "bg-[#c9a227]"
                      : "bg-sky-500",
            )}
          />
        ) : null}
        {label}
      </p>
      <p
        className={cn(
          "mt-1.5 truncate text-xl font-bold tabular-nums sm:text-2xl",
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
      {hint ? <p className="mt-0.5 truncate text-[11px] text-neutral-500">{hint}</p> : null}
    </div>
  );
}

/** Stat cards scroll as a row on phones and join into one divided strip from sm up. */
export function AdminStatGrid({ children, cols = 4 }: { children: React.ReactNode; cols?: 3 | 4 | 5 }) {
  return (
    <div
      className={cn(
        "mb-4 flex snap-x gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        "max-sm:[&>*]:min-w-[9.5rem] max-sm:[&>*]:shrink-0 max-sm:[&>*]:snap-start",
        "sm:grid sm:gap-px sm:overflow-hidden sm:rounded-2xl sm:border sm:border-neutral-200 sm:bg-neutral-200 sm:pb-0 sm:shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
        "sm:[&_.admin-stat]:rounded-none sm:[&_.admin-stat]:border-0 sm:[&_.admin-stat]:shadow-none",
        "[&>a:hover_.admin-stat]:bg-[#fffdf6]",
        cols === 3
          ? "sm:grid-cols-3"
          : cols === 5
            ? "sm:grid-cols-3 lg:grid-cols-5 sm:max-lg:[&>*:last-child]:col-span-2"
            : "sm:grid-cols-2 lg:grid-cols-4",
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
  const clearHref = withQuery(action, hidden ?? {});
  return (
    <form
      method="get"
      action={action}
      className={cn(
        "admin-searchbar mb-4 flex w-full items-center gap-2 rounded-2xl border border-neutral-200 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
        "[&:has(+.admin-tabs)]:mb-0 [&:has(+.admin-tabs)]:rounded-b-none [&:has(+.admin-tabs)]:border-b-0 [&:has(+.admin-tabs)]:shadow-none",
      )}
    >
      {hidden
        ? Object.entries(hidden).map(([key, value]) =>
            value ? <input key={key} type="hidden" name={key} value={value} /> : null,
          )
        : null}
      <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-neutral-200 bg-[#fafafa] px-2.5 transition focus-within:border-[#c9a227] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#c9a227]/15">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0 text-neutral-400">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          name="q"
          defaultValue={q}
          placeholder={placeholder}
          aria-label={placeholder}
          className="min-w-0 flex-1 bg-transparent py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400"
        />
      </label>
      <button className="shrink-0 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-50">
        Search
      </button>
      {q ? (
        <Link href={clearHref} className="shrink-0 text-xs font-medium text-neutral-500 hover:text-neutral-900 hover:underline">
          Clear
        </Link>
      ) : null}
    </form>
  );
}

export function AdminSettingsTabs({ active }: { active: "website" | "commerce" | "seo" | "integrations" }) {
  const tabs = [
    { id: "website" as const, href: "/admin/settings", label: "Website & Branding", hint: "Brand · About · Contact" },
    { id: "commerce" as const, href: "/admin/settings/commerce", label: "Payments & Shipping", hint: "Shipping · Tax · Pay" },
    { id: "seo" as const, href: "/admin/seo", label: "SEO", hint: "Titles · Meta" },
    { id: "integrations" as const, href: "/admin/integrations", label: "Integrations", hint: "Keys · Gateways" },
  ];
  return (
    <div className="mb-5 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 bg-[#fafafa] px-3.5 py-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Store configuration</p>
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
  extra,
}: {
  pathname: string;
  active: string;
  items: Array<{ id: string; label: string; count?: number }>;
  q?: string;
  param?: string;
  /** Other query params to keep when switching tabs. */
  extra?: Record<string, string | undefined>;
}) {
  return (
    <nav
      aria-label="Filters"
      className={cn(
        "admin-tabs mb-4 flex gap-1 overflow-x-auto rounded-2xl border border-neutral-200 bg-white px-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        "[.admin-searchbar+&]:rounded-t-none",
      )}
    >
      {items.map((item) => {
        const isActive = active === item.id || (!active && item.id === "all");
        return (
          <Link
            key={item.id}
            href={withQuery(pathname, { ...extra, q, [param]: item.id === "all" ? "" : item.id })}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "relative inline-flex shrink-0 items-center gap-1.5 px-2.5 py-3 text-[13px] font-medium transition",
              isActive ? "text-neutral-950" : "text-neutral-500 hover:text-neutral-900",
            )}
          >
            {item.label}
            {item.count != null ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-px text-[10px] font-semibold tabular-nums",
                  isActive ? "bg-[#1c1f26] text-[#e4c65a]" : "bg-neutral-100 text-neutral-500",
                )}
              >
                {item.count}
              </span>
            ) : null}
            {isActive ? <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[#c9a227]" /> : null}
          </Link>
        );
      })}
    </nav>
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
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-neutral-300 bg-white px-4 py-12 text-center text-sm text-neutral-500">
      <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-full bg-[#fffbeb] text-[#c9a227] ring-1 ring-[#e8d48a]">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <path d="M4 7h16M4 12h10M4 17h7" strokeLinecap="round" />
        </svg>
      </span>
      <div className="max-w-sm leading-6">{children}</div>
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
        "admin-row rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-[#fcfbf7] sm:px-4 sm:py-3.5",
        "[.admin-row+&]:!mt-0 [.admin-row+&]:rounded-t-none [.admin-row+&]:border-t-neutral-100",
        "[&:has(+.admin-row)]:!mb-0 [&:has(+.admin-row)]:rounded-b-none [&:has(+.admin-row)]:border-b-0 [&:has(+.admin-row)]:shadow-none",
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
