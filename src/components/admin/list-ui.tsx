import Link from "next/link";
import {
  adminFilterChipActiveClass,
  adminFilterChipClass,
  fieldClass,
  ghostButtonClass,
} from "@/lib/styles";
import { cn, withQuery } from "@/lib/utils";

export function AdminStat({
  label,
  value,
  hint,
  tone = "neutral",
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "neutral" | "warn" | "danger" | "ok" | "accent" | "info";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border px-3 py-2.5",
        tone === "danger"
          ? "border-rose-200 bg-rose-50/70"
          : tone === "warn"
            ? "border-amber-200 bg-amber-50/70"
            : tone === "ok"
              ? "border-emerald-200 bg-emerald-50/60"
              : tone === "accent"
                ? "border-[#e8d48a] bg-[#fffbeb]/80"
                : tone === "info"
                  ? "border-sky-200 bg-sky-50/60"
                  : "border-neutral-200 bg-white",
        className,
      )}
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400">{label}</p>
      <p
        className={cn(
          "mt-0.5 text-lg font-semibold tabular-nums sm:text-xl",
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
      {hint ? <p className="mt-0.5 text-[10px] text-neutral-500">{hint}</p> : null}
    </div>
  );
}

export function AdminStatGrid({ children, cols = 4 }: { children: React.ReactNode; cols?: 3 | 4 | 5 }) {
  return (
    <div
      className={cn(
        "mb-3 grid grid-cols-2 gap-2",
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
    <form method="get" action={action} className="mb-3 flex flex-col gap-2 sm:max-w-xl sm:flex-row">
      {hidden
        ? Object.entries(hidden).map(([key, value]) =>
            value ? <input key={key} type="hidden" name={key} value={value} /> : null,
          )
        : null}
      <input name="q" defaultValue={q} placeholder={placeholder} className={cn(fieldClass, "py-2 text-sm")} />
      <button className={`${ghostButtonClass} px-3 py-2 text-xs sm:shrink-0`}>Search</button>
    </form>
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
    <div className="mb-3 flex flex-wrap gap-1.5">
      {items.map((item) => {
        const isActive = active === item.id || (!active && item.id === "all");
        return (
          <Link
            key={item.id}
            href={withQuery(pathname, { q, [param]: item.id === "all" ? "" : item.id })}
            className={cn(isActive ? adminFilterChipActiveClass : adminFilterChipClass)}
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
    <p className="rounded-xl border border-dashed border-neutral-300 bg-white px-4 py-8 text-center text-sm text-neutral-500">
      {children}
    </p>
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
        "rounded-xl border border-neutral-200 bg-white p-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-3.5",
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
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  tone?: "default" | "accent";
}) {
  return (
    <section
      className={cn(
        "rounded-xl border bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-4",
        tone === "accent" ? "border-[#e4c65a]/45 ring-1 ring-[#e4c65a]/15" : "border-neutral-200",
      )}
    >
      <div className="mb-2.5 border-b border-neutral-100 pb-2">
        <h2 className="font-[family-name:var(--font-syne)] text-sm font-bold text-neutral-950">{title}</h2>
        {description ? <p className="mt-0.5 text-[11px] leading-4 text-neutral-500">{description}</p> : null}
      </div>
      <div className="grid gap-2.5">{children}</div>
    </section>
  );
}

export function AdminFormStack({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto grid max-w-3xl gap-3">{children}</div>;
}
