"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { playNotifyChime } from "@/lib/notify-sound";
import { cn } from "@/lib/utils";

type AlertItem = {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string;
  readAt: string | null;
  createdAt: string;
};

type AlertsPayload = {
  unreadOrders: number;
  unreadEnquiries: number;
  unreadTotal: number;
  items: AlertItem[];
};

export function AdminAlertsBell({
  initialUnreadEnquiries = 0,
  initialUnreadOrders = 0,
}: {
  initialUnreadEnquiries?: number;
  initialUnreadOrders?: number;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [payload, setPayload] = useState<AlertsPayload>({
    unreadOrders: initialUnreadOrders,
    unreadEnquiries: initialUnreadEnquiries,
    unreadTotal: initialUnreadOrders + initialUnreadEnquiries,
    items: [],
  });
  const lastTotal = useRef(initialUnreadOrders + initialUnreadEnquiries);
  const lastOrders = useRef(initialUnreadOrders);
  const armed = useRef(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/alerts", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as AlertsPayload;
      const nextTotal = data.unreadTotal ?? 0;
      if (armed.current && nextTotal > lastTotal.current) {
        playNotifyChime((data.unreadOrders ?? 0) > lastOrders.current ? "order" : "enquiry");
      }
      lastTotal.current = nextTotal;
      lastOrders.current = data.unreadOrders ?? 0;
      setPayload(data);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    armed.current = true;
    void refresh();
    const timer = window.setInterval(() => void refresh(), 10000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    // Opening an order detail marks that alert read (server-side).
    // Visiting the orders list must not clear the whole inbox.
    if (pathname.startsWith("/admin/enquiries")) {
      void fetch("/api/admin/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true, type: "enquiry.new" }),
      }).then(() => refresh());
    }
  }, [pathname, refresh]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!panelRef.current?.contains(event.target as Node)) setOpen(false);
    }
    window.addEventListener("mousedown", onPointer);
    return () => window.removeEventListener("mousedown", onPointer);
  }, [open]);

  const badge = payload.unreadTotal || 0;

  async function markAllRead() {
    await fetch("/api/admin/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    lastTotal.current = 0;
    lastOrders.current = 0;
    await refresh();
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          if (!open) void refresh();
        }}
        className="relative grid h-10 w-10 place-items-center rounded-xl border border-neutral-200 text-neutral-700 transition hover:border-neutral-400"
        aria-label={badge ? `${badge} unread alerts` : "Notifications"}
        aria-expanded={open}
        title="Notifications"
      >
        <BellIcon />
        {badge > 0 ? (
          <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">
            {badge > 9 ? "9+" : badge}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-[calc(100%+0.4rem)] z-40 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-neutral-100 px-3 py-2.5">
            <p className="text-sm font-semibold text-neutral-900">Notifications</p>
            {(payload.unreadTotal || 0) > 0 ? (
              <button type="button" onClick={() => void markAllRead()} className="text-xs font-medium text-[#8f7320] hover:underline">
                Mark all read
              </button>
            ) : null}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {payload.items.length === 0 && payload.unreadEnquiries === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-neutral-500">No alerts yet.</p>
            ) : (
              <>
                {payload.items.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => {
                      setOpen(false);
                      if (!item.readAt) {
                        void fetch("/api/admin/alerts", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ ids: [item.id] }),
                        }).then(() => refresh());
                      }
                    }}
                    className={cn(
                      "block border-b border-neutral-100 px-3 py-2.5 transition last:border-0 hover:bg-neutral-50",
                      !item.readAt && "bg-[#c9a227]/08",
                    )}
                  >
                    <p className="text-sm font-medium text-neutral-900">{item.title}</p>
                    {item.body ? <p className="mt-0.5 truncate text-xs text-neutral-500">{item.body}</p> : null}
                    <p className="mt-1 text-[10px] uppercase tracking-wide text-neutral-400">
                      {item.type === "order.paid" ? "Order" : "Enquiry"} · {formatRelative(item.createdAt)}
                    </p>
                  </Link>
                ))}
                {payload.unreadEnquiries > 0 ? (
                  <Link
                    href="/admin/enquiries"
                    onClick={() => setOpen(false)}
                    className="block border-b border-neutral-100 bg-rose-50/60 px-3 py-2.5 hover:bg-rose-50"
                  >
                    <p className="text-sm font-medium text-neutral-900">
                      {payload.unreadEnquiries} unread {payload.unreadEnquiries === 1 ? "enquiry" : "enquiries"}
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-500">Open the inbox to reply</p>
                  </Link>
                ) : null}
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-px border-t border-neutral-100 bg-neutral-100">
            <Link
              href="/admin/orders"
              onClick={() => setOpen(false)}
              className="bg-white px-3 py-2.5 text-center text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
            >
              Orders{payload.unreadOrders ? ` (${payload.unreadOrders})` : ""}
            </Link>
            <Link
              href="/admin/enquiries"
              onClick={() => setOpen(false)}
              className="bg-white px-3 py-2.5 text-center text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
            >
              Enquiries{payload.unreadEnquiries ? ` (${payload.unreadEnquiries})` : ""}
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function formatRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.round(diff / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function BellIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M10 2.5a4.5 4.5 0 0 1 4.5 4.5v1.2c0 .9.3 1.7.8 2.4l.7 1H4l.7-1c.5-.7.8-1.5.8-2.4V7A4.5 4.5 0 0 1 10 2.5Z" strokeLinejoin="round" />
      <path d="M8 15.5a2 2 0 0 0 4 0" strokeLinecap="round" />
    </svg>
  );
}
