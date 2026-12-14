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
        "rounded-2xl border px-3 py-3 sm:px-4",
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
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">{label}</p>
      <p
        className={cn(
          "mt-1 text-xl font-semibold sm:text-2xl",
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
      {hint ? <p className="mt-1 text-[11px] text-neutral-500">{hint}</p> : null}
    </div>
  );
}

export function AdminStatGrid({ children, cols = 4 }: { children: React.ReactNode; cols?: 3 | 4 | 5 }) {
  return (
    <div
      className={cn(
        "mb-4 grid grid-cols-2 gap-2 sm:gap-3",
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
    <form method="get" action={action} className="mb-4 flex flex-col gap-2 sm:max-w-xl sm:flex-row">
      {hidden
        ? Object.entries(hidden).map(([key, value]) =>
            value ? <input key={key} type="hidden" name={key} value={value} /> : null,
          )
        : null}
      <input name="q" defaultValue={q} placeholder={placeholder} className={fieldClass} />
      <button className={`${ghostButtonClass} sm:shrink-0`}>Search</button>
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
    <div className="mb-4 flex flex-wrap gap-2">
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
    <p className="mb-3 text-xs text-neutral-500">
      Showing {shown} of {total}
      {q ? ` for “${q}”` : ""}
      {filter && filter !== "all" ? ` · filter ${filter}` : ""}
      {" · "}
      <Link href={clearHref} className="font-medium text-[#9a7b1f] hover:underline">
        Clear
      </Link>
    </p>
  );
}

export function AdminEmpty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-neutral-300 bg-white px-5 py-10 text-center text-sm text-neutral-500">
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
    <section className="mb-5 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-[#fffbeb] to-white p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-amber-950">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-amber-800/80">{description}</p> : null}
        </div>
        {action}
      </div>
      <div className="mt-3">{children}</div>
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
    <article className={cn("rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-5", className)}>
      {children}
    </article>
  );
}
