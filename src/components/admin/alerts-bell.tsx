"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { isNotifyAudioUnlocked, playNotifyChime, unlockNotifyAudio } from "@/lib/notify-sound";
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

const BASE_TITLE = "Admin";

export function AdminAlertsBell({
  initialUnreadEnquiries = 0,
  initialUnreadOrders = 0,
}: {
  initialUnreadEnquiries?: number;
  initialUnreadOrders?: number;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [soundReady, setSoundReady] = useState(false);
  const [payload, setPayload] = useState<AlertsPayload>({
    unreadOrders: initialUnreadOrders,
    unreadEnquiries: initialUnreadEnquiries,
    unreadTotal: initialUnreadOrders + initialUnreadEnquiries,
    items: [],
  });
  const lastTotal = useRef(initialUnreadOrders + initialUnreadEnquiries);
  const lastOrders = useRef(initialUnreadOrders);
  const primed = useRef(false);
  const titleFlash = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const flashTitle = useCallback((title: string) => {
    if (typeof document === "undefined") return;
    if (titleFlash.current) window.clearInterval(titleFlash.current);
    let on = true;
    const original = document.title.includes("·") ? document.title.split(" · ").slice(1).join(" · ") || document.title : document.title;
    document.title = `🔔 ${title}`;
    titleFlash.current = window.setInterval(() => {
      document.title = on ? `🔔 ${title}` : original || BASE_TITLE;
      on = !on;
    }, 1200);
    window.setTimeout(() => {
      if (titleFlash.current) window.clearInterval(titleFlash.current);
      titleFlash.current = null;
      if (!document.hidden) document.title = original || BASE_TITLE;
    }, 20000);
  }, []);

  const announce = useCallback(
    async (kind: "order" | "enquiry", item?: AlertItem) => {
      await playNotifyChime(kind);
      // Second ping after a beat so it is hard to miss.
      window.setTimeout(() => void playNotifyChime(kind), kind === "order" ? 700 : 900);

      flashTitle(kind === "order" ? "New order" : "New enquiry");

      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        try {
          new Notification(item?.title || (kind === "order" ? "New paid order" : "New enquiry"), {
            body: item?.body || "Open admin notifications",
            tag: `admin-${kind}-${item?.id || Date.now()}`,
          });
        } catch {
          /* ignore */
        }
      }
    },
    [flashTitle],
  );

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/alerts", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as AlertsPayload;
      const nextTotal = data.unreadTotal ?? 0;
      const nextOrders = data.unreadOrders ?? 0;

      if (primed.current) {
        const ordersUp = nextOrders > lastOrders.current;
        const totalUp = nextTotal > lastTotal.current;
        if (ordersUp || totalUp) {
          const newest = data.items.find((row) => !row.readAt);
          await announce(ordersUp ? "order" : "enquiry", newest);
        }
      }

      lastTotal.current = nextTotal;
      lastOrders.current = nextOrders;
      primed.current = true;
      setPayload(data);
      setSoundReady(isNotifyAudioUnlocked());
    } catch {
      /* ignore */
    }
  }, [announce]);

  useEffect(() => {
    void refresh();
    // Keep polling in background tabs too (browser may throttle). Desktop notification covers muted tabs.
    const timer = window.setInterval(() => void refresh(), 4000);
    const onVisible = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      if (titleFlash.current) window.clearInterval(titleFlash.current);
    };
  }, [refresh]);

  useEffect(() => {
    // Browsers block sound until a real user gesture — unlock on first admin click/key.
    const arm = () => {
      void unlockNotifyAudio().then((ok) => {
        if (ok) setSoundReady(true);
      });
    };
    window.addEventListener("pointerdown", arm, { once: true, capture: true });
    window.addEventListener("keydown", arm, { once: true, capture: true });
    return () => {
      window.removeEventListener("pointerdown", arm, true);
      window.removeEventListener("keydown", arm, true);
    };
  }, []);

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

  async function enableSound() {
    const ok = await unlockNotifyAudio();
    setSoundReady(ok);
    if (ok) await playNotifyChime("order");
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch {
        /* ignore */
      }
    }
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => {
          void unlockNotifyAudio().then((ok) => setSoundReady(ok));
          setOpen((value) => !value);
          if (!open) void refresh();
        }}
        className="relative grid h-10 w-10 place-items-center rounded-xl border border-neutral-200 text-neutral-700 transition hover:border-neutral-400"
        aria-label={badge ? `${badge} unread alerts` : "Notifications"}
        aria-expanded={open}
        title={soundReady ? "Notifications (sound on)" : "Notifications — click Enable sound inside"}
      >
        <BellIcon />
        {badge > 0 ? (
          <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">
            {badge > 9 ? "9+" : badge}
          </span>
        ) : null}
        {!soundReady ? (
          <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white" title="Sound off" />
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

          {!soundReady ? (
            <div className="border-b border-amber-100 bg-amber-50 px-3 py-2.5">
              <p className="text-xs leading-5 text-amber-950">
                Browser blocks alert sound until you allow it. Tap once so paid orders ping this tab.
              </p>
              <button
                type="button"
                onClick={() => void enableSound()}
                className="mt-2 inline-flex rounded-full bg-[#1c1f26] px-3 py-1.5 text-[11px] font-semibold text-[#e8d48a]"
              >
                Enable alert sound
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between border-b border-neutral-100 bg-emerald-50/70 px-3 py-2">
              <p className="text-[11px] font-medium text-emerald-800">Alert sound on · checks every few seconds</p>
              <button
                type="button"
                className="text-[11px] font-medium text-[#8f7320] hover:underline"
                onClick={() => void playNotifyChime("order")}
              >
                Test
              </button>
            </div>
          )}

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
