"use client";

import { useActionState, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarClock,
  Check,
  Copy,
  Download,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Package,
  PackageCheck,
  Phone,
  Printer,
  Search,
  SlidersHorizontal,
  Truck,
} from "lucide-react";
import { StatusSelectForm } from "@/components/admin/order-status-form";
import { initialState } from "@/lib/action-state";
import { updateOrderStatus } from "@/lib/actions/orders-admin";
import { useDismissible } from "@/lib/use-dismissible";
import { cn } from "@/lib/utils";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-[#c9a227] focus-visible:ring-offset-2";

function ordersHref(params: Record<string, string | undefined>) {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value && !(key === "tab" && value === "all")) sp.set(key, value);
  const qs = sp.toString();
  return qs ? `/admin/orders?${qs}` : "/admin/orders";
}

function scrollToList() {
  document.getElementById("orders-list")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export type OrderStatCard = {
  tab: string;
  value: number;
  label: string;
  tone?: "warn" | "ok";
  caughtUp?: boolean;
  icon: keyof typeof STAT_ICONS;
};

const STAT_ICONS = {
  today: { node: <CalendarClock className="h-5 w-5" />, tint: "bg-violet-50 text-violet-600" },
  needs: { node: <AlertCircle className="h-5 w-5" />, tint: "bg-amber-50 text-amber-600" },
  progress: { node: <Truck className="h-5 w-5" />, tint: "bg-sky-50 text-sky-600" },
  done: { node: <PackageCheck className="h-5 w-5" />, tint: "bg-emerald-50 text-emerald-600" },
};

export function OrdersStatCards({
  cards,
  activeTab,
  params,
}: {
  cards: OrderStatCard[];
  activeTab: string;
  params: Record<string, string | undefined>;
}) {
  const router = useRouter();
  return (
    <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
      {cards.map((card) => {
        const pressed = activeTab === card.tab;
        return (
          <button
            key={card.label}
            type="button"
            aria-pressed={pressed}
            onClick={() => {
              router.push(ordersHref({ ...params, tab: card.tab, page: undefined }), { scroll: false });
              scrollToList();
            }}
            className={cn(
              "group/card relative flex items-center gap-3 overflow-hidden rounded-2xl border bg-white px-4 py-3.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-14px_rgba(15,23,42,0.35)]",
              pressed ? "border-[#c9a227] ring-2 ring-[#c9a227]/25" : "border-neutral-200 hover:border-neutral-300",
              focusRing,
            )}
          >
            {pressed ? <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-[#c9a227]" /> : null}
            <span
              aria-hidden="true"
              className={cn(
                "grid h-10 w-10 shrink-0 place-items-center rounded-xl transition group-hover/card:scale-105",
                card.caughtUp
                  ? "bg-emerald-50 text-emerald-600"
                  : card.tone === "warn"
                    ? "bg-amber-50 text-amber-600"
                    : card.tone === "ok"
                      ? "bg-emerald-50 text-emerald-600"
                      : STAT_ICONS[card.icon].tint,
              )}
            >
              {card.caughtUp ? <Check className="h-5 w-5" strokeWidth={2.5} /> : STAT_ICONS[card.icon].node}
            </span>
            <span className="min-w-0">
              <span
                className={cn(
                  "block text-2xl font-bold leading-tight tabular-nums",
                  card.tone === "warn" ? "text-amber-700" : card.tone === "ok" ? "text-emerald-700" : "text-neutral-950",
                )}
              >
                {card.value}
              </span>
              <span className="block text-[13px] leading-snug text-neutral-500">{card.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

const STATUS_FILTERS = [
  ["", "Any status"],
  ["fulfill", "To fulfill (paid + packing)"],
  ["open", "Open (not delivered)"],
  ["pending", "Unpaid"],
  ["paid", "Paid, not packed"],
  ["packing", "Packing"],
  ["shipped", "Shipped"],
  ["delivered", "Delivered"],
  ["cancelled", "Cancelled"],
] as const;

const PAYMENT_FILTERS = [
  ["", "Any payment"],
  ["paid", "Paid"],
  ["unpaid", "Unpaid"],
  ["refunded", "Refunded"],
] as const;

const fieldClass =
  "w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-sm text-neutral-900 outline-none focus:border-[#c9a227] focus:ring-4 focus:ring-[#c9a227]/15";

export function OrdersToolbar({
  q,
  tab,
  filters,
}: {
  q: string;
  tab: string;
  filters: { status: string; payment: string; from: string; to: string };
}) {
  const router = useRouter();
  const [value, setValue] = useState(q);
  const [syncedQ, setSyncedQ] = useState(q);
  if (q !== syncedQ) {
    setSyncedQ(q);
    setValue(q);
  }
  const [open, setOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismissible(open, close, popoverRef);

  const go = useCallback(
    (next: Record<string, string | undefined>) => {
      router.replace(ordersHref({ tab, q: value.trim(), ...filters, ...next, page: undefined }), { scroll: false });
    },
    [router, tab, value, filters],
  );

  useEffect(() => {
    if (value.trim() === q) return;
    const timer = setTimeout(() => go({ q: value.trim() }), 300);
    return () => clearTimeout(timer);
  }, [value, q, go]);

  const activeFilters = [filters.status, filters.payment, filters.from || filters.to].filter(Boolean).length;

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-neutral-100 px-3 py-2.5">
      <form
        role="search"
        className="min-w-0 flex-1 basis-full sm:basis-56"
        onSubmit={(event) => {
          event.preventDefault();
          go({ q: value.trim() });
        }}
      >
        <label className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-[#fafafa] px-2.5 focus-within:border-[#c9a227] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#c9a227]/15">
          <Search className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden="true" />
          <input
            type="search"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Order #, name, phone or tracking"
            aria-label="Search orders"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400"
          />
        </label>
      </form>

      <div ref={popoverRef} className="relative">
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen((v) => !v)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-[13px] font-medium text-neutral-800 transition hover:bg-neutral-50",
            focusRing,
          )}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Filters
          {activeFilters ? (
            <span className="rounded-full bg-neutral-900 px-1.5 text-[11px] font-semibold text-white">{activeFilters}</span>
          ) : null}
        </button>
        {open ? (
          <div
            role="dialog"
            aria-label="Filter orders"
            className="absolute right-0 top-full z-30 mt-1.5 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-neutral-200 bg-white p-3.5 shadow-[0_16px_40px_-16px_rgba(15,23,42,0.35)]"
          >
            <form
              className="grid gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                go({
                  status: String(data.get("status") || ""),
                  payment: String(data.get("payment") || ""),
                  from: String(data.get("from") || ""),
                  to: String(data.get("to") || ""),
                });
                setOpen(false);
              }}
            >
              <fieldset className="grid grid-cols-2 gap-2">
                <legend className="mb-1 text-xs font-medium text-neutral-600">Date range</legend>
                <label className="grid gap-1 text-[11px] text-neutral-500">
                  From
                  <input type="date" name="from" defaultValue={filters.from} className={fieldClass} />
                </label>
                <label className="grid gap-1 text-[11px] text-neutral-500">
                  To
                  <input type="date" name="to" defaultValue={filters.to} className={fieldClass} />
                </label>
              </fieldset>
              <label className="grid gap-1 text-xs font-medium text-neutral-600">
                Payment status
                <select name="payment" defaultValue={filters.payment} className={fieldClass}>
                  {PAYMENT_FILTERS.map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              {/* TODO(api): ShopOrder has no shipping-method field yet; add a "Shipping method" filter once it exists. */}
              <label className="grid gap-1 text-xs font-medium text-neutral-600">
                Status
                <select name="status" defaultValue={filters.status} className={fieldClass}>
                  {STATUS_FILTERS.map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    go({ status: "", payment: "", from: "", to: "" });
                    setOpen(false);
                  }}
                  className={cn("rounded-lg px-2 py-1.5 text-[13px] font-medium text-neutral-500 hover:text-neutral-900", focusRing)}
                >
                  Reset
                </button>
                <button type="submit" className={cn("rounded-lg bg-[#1c1f26] px-3.5 py-2 text-[13px] font-semibold text-white", focusRing)}>
                  Apply filters
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </div>

      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- CSV download route, not a page */}
      <a
        href="/api/admin/orders/export"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-[13px] font-medium text-neutral-800 transition hover:bg-neutral-50",
          focusRing,
        )}
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Export
      </a>
    </div>
  );
}

export function OrderNextStepButton({ orderId, status, label }: { orderId: string; status: "packing" | "shipped"; label: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(updateOrderStatus, initialState);
  useEffect(() => {
    if (state.ok && state.message) router.refresh();
  }, [state, router]);
  return (
    <form action={action} className="relative z-10">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="status" value={status} />
      <button
        type="submit"
        disabled={pending}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg bg-[#1c1f26] px-3.5 py-2 text-[13px] font-semibold text-white shadow-[0_6px_14px_-8px_rgba(28,31,38,0.8)] transition hover:-translate-y-px hover:bg-black disabled:opacity-60",
          focusRing,
        )}
      >
        {status === "packing" ? (
          <Package className="h-4 w-4 text-[#e4c65a]" aria-hidden="true" />
        ) : (
          <Truck className="h-4 w-4 text-[#e4c65a]" aria-hidden="true" />
        )}
        {pending ? "Saving…" : label}
      </button>
      {!state.ok && state.message ? (
        <p role="alert" className="mt-1 text-[11px] text-rose-700">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      title={copied ? "Copied" : label}
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className={cn("relative z-10 inline-grid h-6 w-6 place-items-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800", focusRing)}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
    </button>
  );
}

type ContactLinks = { whatsapp?: string; phone?: string; email: string; slip: string };

type ContactItem = { key: string; label: string; tip: string; href: string; icon: ReactNode; tint: string; external?: boolean };

function contactItems(links: ContactLinks) {
  const items: ContactItem[] = [];
  if (links.whatsapp) {
    items.push({
      key: "chat",
      label: "Chat on WhatsApp",
      tip: "WhatsApp",
      href: links.whatsapp,
      icon: <MessageCircle className="h-4 w-4" aria-hidden="true" />,
      tint: "text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700",
      external: true,
    });
  }
  if (links.phone) {
    items.push({
      key: "call",
      label: "Call customer",
      tip: "Call",
      href: `tel:${links.phone}`,
      icon: <Phone className="h-4 w-4" aria-hidden="true" />,
      tint: "text-sky-600 hover:bg-sky-50 hover:text-sky-700",
    });
  }
  items.push({
    key: "email",
    label: "Email customer",
    tip: "Email",
    href: `mailto:${links.email}`,
    icon: <Mail className="h-4 w-4" aria-hidden="true" />,
    tint: "text-violet-600 hover:bg-violet-50 hover:text-violet-700",
  });
  items.push({
    key: "print",
    label: "Print packing slip",
    tip: "Packing slip",
    href: links.slip,
    icon: <Printer className="h-4 w-4" aria-hidden="true" />,
    tint: "text-neutral-600 hover:bg-[#fffbeb] hover:text-[#8f7320]",
    external: true,
  });
  return items;
}

/** Hover/focus quick-contact icons plus a "⋯" menu that repeats them for touch and holds the status picker. */
export function OrderRowMenu({ orderId, status, links }: { orderId: string; status: string; links: ContactLinks }) {
  const router = useRouter();
  const [menu, setMenu] = useState<{ right: number; top?: number; bottom?: number } | null>(null);
  const open = menu !== null;
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setMenu(null), []);
  useDismissible(open, close, ref);
  const [state, action] = useActionState(updateOrderStatus, initialState);
  useEffect(() => {
    if (state.ok && state.message) router.refresh();
  }, [state, router]);
  useEffect(() => {
    if (!open) return;
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open, close]);
  const items = contactItems(links);

  // Fixed so the table's horizontal scroll container cannot clip it.
  function toggle(button: HTMLElement) {
    if (open) return close();
    const rect = button.getBoundingClientRect();
    const right = Math.max(8, window.innerWidth - rect.right);
    setMenu(rect.bottom + 380 > window.innerHeight ? { right, bottom: window.innerHeight - rect.top + 6 } : { right, top: rect.bottom + 6 });
  }

  return (
    <div ref={ref} className="relative z-10 flex items-center justify-end">
      <div
        className={cn(
          "absolute right-9 top-1/2 hidden -translate-y-1/2 translate-x-1 items-center opacity-0 transition duration-150 xl:flex",
          "invisible",
          "group-focus-within:visible group-focus-within:translate-x-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-x-0 group-hover:opacity-100",
        )}
      >
        <div className="flex items-center gap-0.5 rounded-full border border-neutral-200 bg-white p-0.5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.4)]">
          {items.map((item) => (
            <a
              key={item.key}
              href={item.href}
              aria-label={item.label}
              {...(item.external ? { target: "_blank", rel: "noreferrer" } : {})}
              className={cn("group/icon relative grid h-7 w-7 place-items-center rounded-full transition", item.tint, focusRing)}
            >
              {item.icon}
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md bg-[#1c1f26] px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow-lg transition group-hover/icon:translate-y-0 group-hover/icon:opacity-100 group-focus-visible/icon:translate-y-0 group-focus-visible/icon:opacity-100"
              >
                {item.tip}
                <span aria-hidden="true" className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-[#1c1f26]" />
              </span>
            </a>
          ))}
        </div>
      </div>
      <button
        type="button"
        aria-label="More actions"
        title="More actions"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => toggle(event.currentTarget)}
        className={cn(
          "grid h-8 w-8 place-items-center rounded-full border border-transparent text-neutral-500 transition hover:border-neutral-200 hover:bg-white hover:text-neutral-900 group-hover:border-neutral-200 group-hover:bg-white",
          open && "border-neutral-300 bg-white text-neutral-900",
          focusRing,
        )}
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </button>
      {menu ? (
        <div
          role="menu"
          style={menu}
          className="fixed z-50 w-64 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-[0_16px_40px_-16px_rgba(15,23,42,0.35)]"
        >
          {items.map((item) => (
            <a
              key={item.key}
              role="menuitem"
              href={item.href}
              {...(item.external ? { target: "_blank", rel: "noreferrer" } : {})}
              onClick={close}
              className={cn("flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950", focusRing)}
            >
              <span className={cn("grid h-7 w-7 place-items-center rounded-full bg-neutral-50", item.tint)}>{item.icon}</span>
              {item.label}
            </a>
          ))}
          <div className="mt-1 border-t border-neutral-100 px-2.5 pb-1 pt-2.5">
            <p className="mb-1.5 text-[11px] font-medium text-neutral-500">Change status</p>
            <StatusSelectForm
              orderId={orderId}
              status={status}
              showRestock
              action={(formData) => {
                close();
                action(formData);
              }}
            />
          </div>
        </div>
      ) : null}
      {!state.ok && state.message ? (
        <p role="alert" className="absolute right-0 top-full mt-1 w-48 text-right text-[11px] text-rose-700">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
