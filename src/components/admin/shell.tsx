"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Boxes,
  ChartColumn,
  ChevronDown,
  ChevronRight,
  CircleQuestionMark,
  Clapperboard,
  CreditCard,
  Download,
  ExternalLink,
  FolderTree,
  History,
  House,
  Images,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessagesSquare,
  Newspaper,
  Package,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PanelsTopLeft,
  PenSquare,
  Plug,
  Receipt,
  SearchCheck,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  TicketPercent,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import { AdminAlertsBell } from "@/components/admin/alerts-bell";
import { AdminCommandSearch } from "@/components/admin/command-search";
import { logout } from "@/lib/actions/auth";
import { adminNav } from "@/lib/constants";
import { can, navPermissionFor, roleLabel, type AdminRole, type Permission } from "@/lib/permissions";
import { ghostButtonClass } from "@/lib/styles";
import { useDismissible } from "@/lib/use-dismissible";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { cn } from "@/lib/utils";

const groupIcons: Record<string, LucideIcon> = {
  Dashboard: LayoutDashboard,
  "Product Catalog": Package,
  "Sales & Commerce": ShoppingBag,
  "Content Studio": PenSquare,
  "Store Configuration": Store,
  "Team & Security": ShieldCheck,
};

const itemIcons: Record<string, LucideIcon> = {
  "/admin": House,
  "/admin/reports": ChartColumn,
  "/admin/puzzles": Package,
  "/admin/inventory": Boxes,
  "/admin/categories": FolderTree,
  "/admin/collections": Layers,
  "/admin/photos": Images,
  "/admin/videos": Clapperboard,
  "/admin/orders": Receipt,
  "/admin/promos": TicketPercent,
  "/admin/customers": Users,
  "/admin/enquiries": MessagesSquare,
  "/admin/downloads": Download,
  "/admin/settings/homepage": PanelsTopLeft,
  "/admin/blogs": Newspaper,
  "/admin/faqs": CircleQuestionMark,
  "/admin/newsletter": Mail,
  "/admin/settings": Palette,
  "/admin/settings/commerce": CreditCard,
  "/admin/seo": SearchCheck,
  "/admin/integrations": Plug,
  "/admin/staff": UserCog,
  "/admin/audit": History,
};

export function AdminShell({
  name,
  email,
  role,
  permissions = null,
  unread,
  unreadOrders = 0,
  children,
}: {
  name: string;
  email: string;
  role: AdminRole;
  permissions?: Permission[] | null;
  unread: number;
  unreadOrders?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const closeProfile = useCallback(() => setProfileOpen(false), []);

  useDismissible(profileOpen, closeProfile, profileRef);

  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setProfileOpen(false);
    setOpen(false);
  }

  useScrollLock(open);

  const visibleNav = useMemo(
    () =>
      adminNav
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => {
            const perm = navPermissionFor(item.href);
            return !perm || can({ role, permissions }, perm);
          }),
        }))
        .filter((group) => group.items.length > 0),
    [role, permissions],
  );

  const navHrefs = useMemo(
    () => visibleNav.flatMap((group) => group.items.map((item) => item.href)),
    [visibleNav],
  );

  /** Longest matching href wins — so /admin/settings is not active on /admin/settings/commerce */
  function active(href: string) {
    if (href === "/admin") return pathname === "/admin";
    const matches = navHrefs.filter(
      (candidate) => pathname === candidate || (candidate !== "/admin" && pathname.startsWith(`${candidate}/`)),
    );
    if (!matches.length) return pathname === href;
    const best = matches.reduce((a, b) => (a.length >= b.length ? a : b));
    return best === href;
  }

  const activeGroupTitle = visibleNav.find((group) => group.items.some((item) => active(item.href)))?.title ?? visibleNav[0]?.title ?? "";

  const [openGroup, setOpenGroup] = useState<string | null>(activeGroupTitle || null);
  const [syncedGroupTitle, setSyncedGroupTitle] = useState(activeGroupTitle);

  if (syncedGroupTitle !== activeGroupTitle) {
    setSyncedGroupTitle(activeGroupTitle);
    if (activeGroupTitle) setOpenGroup(activeGroupTitle);
  }

  const currentOpen = openGroup;

  function toggleGroup(title: string) {
    setOpenGroup((current) => (current === title ? null : title));
  }

  const flatLinks = useMemo(
    () => visibleNav.flatMap((group) => group.items.map((item) => ({ ...item, section: group.title }))),
    [visibleNav],
  );

  return (
    <div className={cn("admin-app min-h-screen scroll-smooth bg-[#f3f4f6] text-neutral-900 lg:grid", collapsed ? "lg:grid-cols-[76px_1fr]" : "lg:grid-cols-[248px_1fr]")}>
      {open ? (
        <button type="button" className="fixed inset-0 z-30 bg-black/50 lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)} />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex h-dvh w-[248px] flex-col overflow-hidden border-r border-white/[0.07] bg-[#16181e] text-[#e8e6e1] transition-[width] print:hidden lg:sticky lg:top-0 lg:h-dvh lg:w-auto",
          open ? "flex" : "hidden lg:flex",
          collapsed && "lg:items-center",
        )}
      >
        <div className={cn("flex shrink-0 items-center gap-2 border-b border-white/[0.07] px-3 py-3", collapsed ? "lg:justify-center lg:px-2" : "justify-between")}>
          <Link href="/admin" className="flex min-w-0 items-center gap-2.5" onClick={() => setOpen(false)}>
            <Image src="/brand/a3-iq-puzzles.webp" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-xl object-contain ring-1 ring-white/10" />
            {!collapsed ? (
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[13px] font-semibold tracking-tight text-white">A3 IQ Puzzle</span>
                <span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.16em] text-[#c9a227]">Think · Solve · Grow</span>
              </span>
            ) : null}
          </Link>
          {!collapsed ? (
            <button
              type="button"
              className="hidden h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 text-white/45 transition hover:bg-white/5 hover:text-white lg:grid"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse"
            >
              <CollapseIcon />
            </button>
          ) : null}
        </div>

        {collapsed ? (
          <button
            type="button"
            className="mx-auto mt-2 hidden h-8 w-8 place-items-center rounded-lg border border-white/10 text-white/45 transition hover:bg-white/5 hover:text-white lg:grid"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand"
          >
            <ExpandIcon />
          </button>
        ) : null}

        <nav className="min-h-0 flex-1 [scrollbar-color:transparent_transparent] [scrollbar-width:thin] hover:[scrollbar-color:rgb(255_255_255/0.16)_transparent] overflow-y-auto overscroll-contain px-2.5 py-3" aria-label="Admin">
          <div className="flex flex-col gap-1">
            {visibleNav.map((group) => {
              const isOpen = currentOpen === group.title;
              const groupActive = group.items.some((item) => active(item.href));
              const groupUnread =
                (group.items.some((item) => "badge" in item && item.badge === "enquiries") && unread > 0) ||
                (group.items.some((item) => "badge" in item && item.badge === "orders") && unreadOrders > 0);
              const groupBadgeCount =
                (group.items.some((item) => "badge" in item && item.badge === "enquiries") ? unread : 0) +
                (group.items.some((item) => "badge" in item && item.badge === "orders") ? unreadOrders : 0);
              const Icon = groupIcons[group.title] ?? LayoutDashboard;

              if (collapsed) {
                return (
                  <div key={group.title} className="hidden flex-col gap-1 lg:flex">
                    <button
                      type="button"
                      title={group.title}
                      onClick={() => {
                        setCollapsed(false);
                        setOpenGroup(group.title);
                      }}
                      className={cn(
                        "relative mx-auto grid h-10 w-10 place-items-center rounded-xl transition",
                        groupActive ? "bg-[#c9a227]/20 text-[#e6cf8a] ring-1 ring-[#c9a227]/30" : "bg-white/[0.04] text-white/65 hover:bg-white/[0.08] hover:text-white",
                      )}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      {groupUnread ? <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#c9a227]" /> : null}
                    </button>
                  </div>
                );
              }

              return (
                <div key={group.title} className="rounded-xl">
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.title)}
                    aria-expanded={isOpen}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left text-[13px] transition",
                      groupActive || isOpen ? "bg-white/[0.07] text-white" : "text-white/70 hover:bg-white/[0.04] hover:text-white",
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-8 w-8 shrink-0 place-items-center rounded-lg transition",
                        groupActive || isOpen ? "bg-[#c9a227]/20 text-[#e6cf8a]" : "bg-white/[0.05] text-white/55",
                      )}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium tracking-tight">{group.title}</span>
                    {groupUnread ? (
                      <span className="rounded-full bg-[#c9a227]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#e4c65a]">{groupBadgeCount}</span>
                    ) : null}
                    <ChevronIcon open={isOpen} />
                  </button>

                  <div
                    className={cn(
                      "grid transition-[grid-template-rows] duration-200 ease-out",
                      isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                    )}
                  >
                    <div className="overflow-hidden">
                      <div className="relative ml-[1.15rem] mt-1 space-y-0.5 border-l border-white/10 pb-1.5 pl-2">
                        {group.items.map((item) => {
                          const isActive = active(item.href);
                          const enquiryBadge = "badge" in item && item.badge === "enquiries" && unread > 0;
                          const orderBadge = "badge" in item && item.badge === "orders" && unreadOrders > 0;
                          const badgeCount = enquiryBadge ? unread : orderBadge ? unreadOrders : 0;
                          const ItemIcon = itemIcons[item.href] ?? LayoutDashboard;
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              title={item.label}
                              aria-current={isActive ? "page" : undefined}
                              onClick={() => setOpen(false)}
                              className={cn(
                                "group/item relative flex items-center gap-2.5 rounded-lg px-2 py-[0.4rem] text-[12.5px] leading-snug transition",
                                isActive ? "bg-[#c9a227]/[0.14] font-semibold text-[#ecd9a0] ring-1 ring-inset ring-[#c9a227]/25" : "text-white/60 hover:bg-white/[0.05] hover:text-white",
                              )}
                            >
                              {isActive ? (
                                <span aria-hidden="true" className="absolute -left-[0.55rem] top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-[#d9bf72]" />
                              ) : null}
                              <ItemIcon
                                className={cn(
                                  "h-[15px] w-[15px] shrink-0 transition",
                                  isActive ? "text-[#e6cf8a]" : "text-white/40 group-hover/item:text-white/80",
                                )}
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              <span className="truncate">{item.label}</span>
                              {badgeCount ? (
                                <span
                                  className={cn(
                                    "ml-auto rounded-full px-1.5 py-0.5 text-[9px] font-semibold",
                                    isActive ? "bg-[#c9a227]/25 text-[#ecd9a0]" : "bg-[#c9a227]/20 text-[#e4c65a]",
                                  )}
                                >
                                  {badgeCount}
                                </span>
                              ) : null}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </nav>

        <div className={cn("shrink-0 border-t border-white/[0.07] p-2.5", collapsed && "lg:px-1.5")}>
          {!collapsed ? (
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#c9a227]/15 text-xs font-semibold text-[#e4c65a] ring-1 ring-[#c9a227]/25">
                  {name.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1 overflow-visible">
                  <p className="truncate text-[12px] font-semibold leading-5 text-white">{name}</p>
                  <p className="truncate pb-0.5 text-[10px] leading-4 text-white/45">{email}</p>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
                <span className="rounded-md bg-[#c9a227]/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#c9a227]">
                  {roleLabel(role)}
                </span>
                <form action={logout}>
                  <button type="submit" className="inline-flex items-center gap-1 text-[11px] font-medium text-white/45 transition hover:text-rose-300">
                    <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    Log out
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <form action={logout} className="hidden lg:flex lg:justify-center">
              <button
                type="submit"
                title="Log out"
                aria-label="Log out"
                className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.04] text-white/55 hover:bg-rose-500/15 hover:text-rose-300"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </form>
          )}
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 backdrop-blur print:hidden">
          <div className="flex items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
            <button
              type="button"
              aria-label="Open menu"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-neutral-200 text-neutral-700 transition hover:border-neutral-400 lg:hidden"
              onClick={() => setOpen(true)}
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </button>

            <AdminCommandSearch links={flatLinks} onOpen={closeProfile} />

            <Link href="/" target="_blank" className={cn(ghostButtonClass, "inline-flex items-center gap-1.5 px-3 py-2 max-sm:hidden")}>
              <Store className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              View site
              <ExternalLink className="h-3.5 w-3.5 text-neutral-400" strokeWidth={1.75} aria-hidden="true" />
            </Link>

            <AdminAlertsBell initialUnreadEnquiries={unread} initialUnreadOrders={unreadOrders} />

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                onClick={() => setProfileOpen((value) => !value)}
                className="flex shrink-0 items-center gap-2 rounded-xl border border-neutral-200 p-1 text-left transition hover:border-neutral-400 sm:px-2.5 sm:py-1.5"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[#1c1f26] text-xs font-semibold text-[#c9a227]">
                  {name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden overflow-visible sm:block">
                  <span className="block text-sm font-medium leading-5 text-neutral-900">{roleLabel(role)}</span>
                  <span className="block max-w-[9rem] truncate pb-0.5 text-[11px] leading-4 text-neutral-500">{email}</span>
                </span>
              </button>
              {profileOpen ? (
                <div className="absolute right-0 top-[calc(100%+0.4rem)] z-30 min-w-[12rem] overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-lg">
                  <div className="border-b border-neutral-100 px-3 py-2">
                    <p className="text-sm font-medium text-neutral-900">{name}</p>
                    <p className="truncate text-xs text-neutral-500">{email}</p>
                    <p className="mt-0.5 text-[11px] text-neutral-400">{roleLabel(role)}</p>
                  </div>
                  <Link href="/" target="_blank" onClick={() => setProfileOpen(false)} className={cn(profileItemClass, "sm:hidden")}>
                    <Store className={profileIconClass} strokeWidth={1.75} aria-hidden="true" />
                    View site
                  </Link>
                  {can({ role, permissions }, "settings:manage") ? (
                    <Link href="/admin/settings" onClick={() => setProfileOpen(false)} className={profileItemClass}>
                      <Settings className={profileIconClass} strokeWidth={1.75} aria-hidden="true" />
                      Store settings
                    </Link>
                  ) : null}
                  {can({ role, permissions }, "staff:manage") ? (
                    <Link href="/admin/staff" onClick={() => setProfileOpen(false)} className={profileItemClass}>
                      <UserCog className={profileIconClass} strokeWidth={1.75} aria-hidden="true" />
                      Staff
                    </Link>
                  ) : null}
                  <Link href="/admin/password" onClick={() => setProfileOpen(false)} className={profileItemClass}>
                    <KeyRound className={profileIconClass} strokeWidth={1.75} aria-hidden="true" />
                    Security & 2-step login
                  </Link>
                  <form action={logout} className="border-t border-neutral-100">
                    <button type="submit" className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50">
                      <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      Log out
                    </button>
                  </form>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <div className="admin-workspace w-full min-w-0 px-4 py-4 sm:px-6 sm:py-5 lg:px-7 lg:py-6 xl:px-8">
          <AdminBackBar pathname={pathname} />
          {children}
        </div>
      </div>
    </div>
  );
}

export function AdminHeader({
  title,
  description,
  action,
  eyebrow = "A3 IQ Puzzle · Admin",
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  eyebrow?: string;
}) {
  return (
    <section className="admin-dark relative mb-5 overflow-hidden rounded-2xl border border-[#1c1f26] bg-[#1c1f26] text-[#f3eee4] shadow-[0_18px_44px_-34px_rgba(15,23,42,0.85)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.26)_0%,transparent_68%)]"
      />
      <div className="relative flex flex-col gap-3.5 p-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:p-5">
        <div className="min-w-0 max-w-2xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#e8d48a] sm:text-[11px]">{eyebrow}</p>
          <h1 className="mt-1 font-[family-name:var(--font-syne)] text-[1.4rem] font-bold leading-tight tracking-tight text-[#f8fafc] sm:mt-1.5 sm:text-[1.75rem]">
            {title}
          </h1>
          {description ? <p className="mt-1.5 text-[13px] leading-5 text-[#c4bfb6] max-sm:line-clamp-2 sm:text-sm sm:leading-6">{description}</p> : null}
        </div>
        {action ? (
          <div
            className={cn(
              "flex w-full flex-wrap gap-2 sm:w-auto sm:justify-end",
              "[&_:is(a,button)]:whitespace-nowrap",
              "[&_:is(a,button):not(.border)]:bg-[linear-gradient(180deg,#e8d48a_0%,#c9a227_100%)] [&_:is(a,button):not(.border)]:text-[#1c1f26] [&_:is(a,button):not(.border):hover]:brightness-105",
              "max-sm:[&>div]:w-full max-sm:[&>div]:flex-row max-sm:[&>div]:flex-wrap max-sm:[&>:is(a,button)]:flex-1 max-sm:[&>div>:is(a,button)]:flex-1",
            )}
          >
            {action}
          </div>
        ) : null}
      </div>
    </section>
  );
}

const allNavLinks: { href: string; label: string }[] = adminNav.flatMap((group) => group.items.map(({ href, label }) => ({ href, label })));
/** Settings pages are siblings even though /admin/settings/commerce sits under /admin/settings. */
const siblingRoots = new Set(["/admin/settings"]);
const extraPages: Record<string, string> = {
  "/admin/password": "Account security",
  "/admin/customers/campaign": "Email campaign",
  "/admin/orders/slips": "Packing slips",
};
const recordLabels: Record<string, string> = {
  "/admin/orders": "Order",
  "/admin/customers": "Customer",
  "/admin/staff": "Staff member",
};
const actionLabels: Record<string, string> = { new: "New", edit: "Edit", invoice: "Invoice", slip: "Packing slip" };

type Crumb = { href?: string; label: string };

function adminTrail(pathname: string): { crumbs: Crumb[]; back: { href: string; label: string } } | null {
  const path = pathname.replace(/\/+$/, "") || "/admin";
  if (path === "/admin" || !path.startsWith("/admin/")) return null;
  const dashboard = { href: "/admin", label: "Dashboard" };
  const ancestors = allNavLinks
    .filter(
      (link) => link.href !== "/admin" && (path === link.href || (path.startsWith(`${link.href}/`) && !siblingRoots.has(link.href))),
    )
    .sort((a, b) => a.href.length - b.href.length);
  const section = ancestors[ancestors.length - 1];

  if (!section) {
    return { crumbs: [dashboard, { label: extraPages[path] ?? "Page" }], back: dashboard };
  }

  const sectionParent = ancestors.length > 1 ? ancestors[ancestors.length - 2] : dashboard;
  if (path === section.href) {
    const crumbs: Crumb[] = [dashboard, ...ancestors.slice(0, -1), { label: section.label }];
    return { crumbs, back: sectionParent };
  }

  const tail = path.slice(section.href.length + 1).split("/");
  const crumbs: Crumb[] = [dashboard, ...ancestors];
  if (tail[0] === "new") {
    crumbs.push({ label: "New" });
    return { crumbs, back: section };
  }
  const recordHref = `${section.href}/${tail[0]}`;
  const recordLabel = recordLabels[section.href] ?? "Details";
  const action = tail[1];
  if (!action) {
    crumbs.push({ label: recordLabel });
    return { crumbs, back: section };
  }
  if (action === "edit") {
    crumbs.push({ label: "Edit" });
    return { crumbs, back: section };
  }
  crumbs.push({ href: recordHref, label: recordLabel }, { label: actionLabels[action] ?? action });
  return { crumbs, back: { href: recordHref, label: recordLabel } };
}

function AdminBackBar({ pathname }: { pathname: string }) {
  const trail = adminTrail(pathname);
  if (!trail) return null;
  return (
    <nav aria-label="Breadcrumb" className="mb-3 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 print:hidden">
      <Link
        href={trail.back.href}
        className="group inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-neutral-200 bg-white pl-2.5 pr-3.5 text-sm font-medium text-neutral-800 shadow-sm transition hover:border-[#c9a227] hover:text-[#8f7320]"
      >
        <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-0.5" strokeWidth={1.9} aria-hidden="true" />
        <span className="truncate">Back to {trail.back.label}</span>
      </Link>
      <ol className="flex min-w-0 flex-wrap items-center gap-1 text-xs text-neutral-500 max-sm:hidden">
        {trail.crumbs.map((crumb, index) => {
          const last = index === trail.crumbs.length - 1;
          return (
            <li key={`${crumb.label}-${index}`} className="flex min-w-0 items-center gap-1">
              {index > 0 ? (
                <ChevronRight className="h-3 w-3 shrink-0 text-neutral-300" strokeWidth={2} aria-hidden="true" />
              ) : null}
              {crumb.href && !last ? (
                <Link href={crumb.href} className="truncate rounded px-1 py-0.5 transition hover:bg-neutral-200/60 hover:text-neutral-900">
                  {crumb.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className={cn("truncate px-1 py-0.5", last && "font-semibold text-neutral-800")}>
                  {crumb.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const profileItemClass = "flex items-center gap-2.5 px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50";
const profileIconClass = "h-4 w-4 shrink-0 text-neutral-400";

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <ChevronDown
      className={cn("h-3.5 w-3.5 shrink-0 text-white/35 transition-transform duration-200", open && "rotate-180")}
      strokeWidth={1.8}
      aria-hidden="true"
    />
  );
}

function CollapseIcon() {
  return <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />;
}

function ExpandIcon() {
  return <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />;
}
