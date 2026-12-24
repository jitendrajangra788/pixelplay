"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CornerDownLeft, FileText, LoaderCircle, Package, Receipt, Search, SearchX, User, Zap, type LucideIcon } from "lucide-react";
import { useDismissible } from "@/lib/use-dismissible";
import { cn } from "@/lib/utils";

type Hit = { href: string; label: string; detail: string; section: string };

const SECTION_ICONS: Record<string, { icon: LucideIcon; tint: string }> = {
  Order: { icon: Receipt, tint: "bg-amber-50 text-amber-700" },
  Product: { icon: Package, tint: "bg-sky-50 text-sky-700" },
  Customer: { icon: User, tint: "bg-violet-50 text-violet-700" },
  Action: { icon: Zap, tint: "bg-[#fffbeb] text-[#8f7320]" },
  Page: { icon: FileText, tint: "bg-neutral-100 text-neutral-600" },
};
type Remote = { query: string; hits: Hit[] };

const QUICK_ACTIONS: Hit[] = [
  { href: "/admin/puzzles/new", label: "Add product", detail: "Create", section: "Action" },
  { href: "/admin/orders?status=fulfill", label: "Fulfill orders", detail: "Paid + packing queue", section: "Action" },
  { href: "/admin/blogs/new", label: "New blog post", detail: "Create", section: "Action" },
  { href: "/admin/promos/new", label: "New promo code", detail: "Create", section: "Action" },
  { href: "/admin/customers/campaign", label: "Email a customer segment", detail: "Campaign", section: "Action" },
  { href: "/admin/inventory?status=low", label: "Low stock", detail: "Inventory", section: "Action" },
];

export function AdminCommandSearch({
  links,
  onOpen,
}: {
  links: { href: string; label: string; section: string }[];
  onOpen?: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [remote, setRemote] = useState<Remote>({ query: "", hits: [] });
  const [active, setActive] = useState(0);
  const [lastPath, setLastPath] = useState(pathname);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const close = useCallback(() => setQuery(""), []);
  useDismissible(Boolean(query.trim()), close, wrapRef);

  if (lastPath !== pathname) {
    setLastPath(pathname);
    setQuery("");
  }

  const q = query.trim().toLowerCase();

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((event.key === "k" && (event.ctrlKey || event.metaKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/admin/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (!response.ok) return;
        const data = (await response.json()) as { hits: Hit[] };
        setRemote({ query: q, hits: data.hits });
      } catch {
        /* aborted or offline */
      }
    }, 180);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [q]);

  const hits = useMemo(() => {
    if (!q) return [];
    const match = (text: string) => text.toLowerCase().includes(q);
    const pages = links
      .filter((item) => match(item.label) || item.href.includes(q))
      .slice(0, 4)
      .map((item) => ({ href: item.href, label: item.label, detail: item.section, section: "Page" }));
    const actions = QUICK_ACTIONS.filter((item) => match(item.label)).slice(0, 3);
    const server = remote.query === q ? remote.hits : [];
    return [...server, ...actions, ...pages].slice(0, 12);
  }, [links, q, remote]);

  const loading = q.length >= 2 && remote.query !== q;
  const safeActive = Math.min(active, Math.max(0, hits.length - 1));

  function go(hit: Hit) {
    setQuery("");
    inputRef.current?.blur();
    router.push(hit.href);
  }

  return (
    <div className="relative min-w-0 flex-1" ref={wrapRef}>
      <label className="sr-only" htmlFor="admin-global-search">
        Search admin
      </label>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400 sm:left-3.5"
        strokeWidth={2}
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        id="admin-global-search"
        value={query}
        autoComplete="off"
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          onOpen?.();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActive((safeActive + 1) % Math.max(1, hits.length));
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((safeActive - 1 + hits.length) % Math.max(1, hits.length));
          } else if (event.key === "Enter" && hits[safeActive]) {
            event.preventDefault();
            go(hits[safeActive]);
          } else if (event.key === "Escape") {
            setQuery("");
            inputRef.current?.blur();
          }
        }}
        placeholder="Search orders, products, customers…"
        className="h-10 w-full min-w-0 rounded-xl border border-neutral-200 bg-[#f8f8f9] py-2 pl-9 pr-14 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-400 focus:bg-white sm:py-2.5 sm:pl-10 sm:pr-16"
        aria-label="Search pages, products, orders"
      />
      <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-neutral-200 bg-white px-1.5 py-0.5 font-sans text-[10px] font-semibold text-neutral-400 sm:block">
        Ctrl K
      </kbd>
      {q ? (
        <div className="absolute left-0 right-0 top-[calc(100%+0.4rem)] z-30 max-h-[70vh] overflow-y-auto rounded-xl border border-neutral-200 bg-white shadow-lg sm:min-w-[26rem]">
          {hits.map((hit, index) => {
            const meta = SECTION_ICONS[hit.section] ?? SECTION_ICONS.Page;
            const Icon = meta.icon;
            const isActive = index === safeActive;
            return (
              <button
                key={`${hit.section}-${hit.href}`}
                type="button"
                onMouseEnter={() => setActive(index)}
                onClick={() => go(hit)}
                className={cn(
                  "flex w-full items-center gap-3 border-b border-neutral-100 px-3.5 py-2.5 text-left last:border-0",
                  isActive ? "bg-[#fffbeb]" : "hover:bg-neutral-50",
                )}
              >
                <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg", meta.tint)}>
                  <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-neutral-900">{hit.label}</span>
                  <span className="block truncate text-[11px] text-neutral-500">
                    {hit.section} · {hit.detail}
                  </span>
                </span>
                {isActive ? <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-neutral-400" strokeWidth={2} aria-hidden="true" /> : null}
              </button>
            );
          })}
          {!hits.length ? (
            <p className="flex items-center gap-2 px-4 py-3 text-sm text-neutral-500">
              {loading ? (
                <LoaderCircle className="h-4 w-4 animate-spin text-neutral-400" strokeWidth={2} aria-hidden="true" />
              ) : (
                <SearchX className="h-4 w-4 text-neutral-400" strokeWidth={2} aria-hidden="true" />
              )}
              {loading ? "Searching…" : "No matches."}
            </p>
          ) : null}
          <p className="hidden border-t border-neutral-100 bg-[#fafafa] px-3.5 py-1.5 text-[10px] text-neutral-400 sm:block">
            ↑ ↓ to move · Enter to open · Esc to close
          </p>
        </div>
      ) : null}
    </div>
  );
}
