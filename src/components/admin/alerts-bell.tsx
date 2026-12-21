"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { isNotifyAudioUnlocked, playNotifyChime, unlockNotifyAudio } from "@/lib/notify-sound";
import { useDismissible } from "@/lib/use-dismissible";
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
  newestPaidOrderId?: string | null;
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
  const lastOrderAlertId = useRef<string>("");
  const lastEnquiryCount = useRef(initialUnreadEnquiries);
  const primed = useRef(false);
  const titleFlash = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const announcing = useRef(false);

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
      if (announcing.current) return;
      announcing.current = true;
      try {
        await unlockNotifyAudio();
        await playNotifyChime(kind);
        if (kind === "order") {
          window.setTimeout(() => void playNotifyChime("order"), 700);
        }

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
      } finally {
        window.setTimeout(() => {
          announcing.current = false;
        }, 1500);
      }
    },
    [flashTitle],
  );

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/alerts", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as AlertsPayload;
      const newestOrder =
        data.items.find((row) => row.id === data.newestPaidOrderId) ||
        data.items.find((row) => row.type === "order.paid" && !row.readAt);
      const newestOrderId = data.newestPaidOrderId || newestOrder?.id || "";
      const nextEnquiries = data.unreadEnquiries ?? 0;

      if (primed.current) {
        if (newestOrderId && newestOrderId !== lastOrderAlertId.current) {
          await announce("order", newestOrder);
        } else if (nextEnquiries > lastEnquiryCount.current) {
          const newestEnquiry = data.items.find((row) => row.type === "enquiry.new" && !row.readAt);
          await announce("enquiry", newestEnquiry);
        }
      }

      lastOrderAlertId.current = newestOrderId || lastOrderAlertId.current;
      lastEnquiryCount.current = nextEnquiries;
      primed.current = true;
      setPayload(data);
      setSoundReady(isNotifyAudioUnlocked());
    } catch {
      /* ignore */
    }
  }, [announce]);

  useEffect(() => {
    void refresh();
    const tick = () => void refresh();
    // Faster while tab is visible so paid orders ping quickly.
    let timer = window.setInterval(tick, document.hidden ? 6000 : 2500);
    const onVisible = () => {
      window.clearInterval(timer);
      timer = window.setInterval(tick, document.hidden ? 6000 : 2500);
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
    // Restore unlock from this browser session, then arm on first gesture.
    if (isNotifyAudioUnlocked()) {
      void unlockNotifyAudio().then((ok) => setSoundReady(ok));
    }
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
    if (pathname.startsWith("/admin/enquiries")) {
      void fetch("/api/admin/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true, type: "enquiry.new" }),
      }).then(() => refresh());
    }
  }, [pathname, refresh]);

  const close = useCallback(() => setOpen(false), []);
  useDismissible(open, close, panelRef);

  const badge = payload.unreadTotal || 0;

  async function markAllRead() {
    await fetch("/api/admin/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    lastOrderAlertId.current = "";
    lastEnquiryCount.current = 0;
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
        title={soundReady ? "Notifications (sound on)" : "Notifications — enable sound for new orders"}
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
        <div className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+0.4rem)] sm:w-[22rem]">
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
                Browser blocks sound until you allow it once. Tap below — then new paid orders ring this tab.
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
                Test bell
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
