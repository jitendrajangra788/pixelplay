export const ADMIN_ROLES = ["owner", "manager", "editor", "support"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const PERMISSIONS = [
  "staff:manage",
  "settings:manage",
  "integrations:manage",
  "catalog:write",
  "inventory:write",
  "orders:manage",
  "customers:manage",
  "promos:manage",
  "content:write",
  "reports:view",
  "audit:view",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ALL: Permission[] = [...PERMISSIONS];

const ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
  owner: ALL,
  manager: ALL.filter((perm) => perm !== "staff:manage"),
  editor: ["catalog:write", "content:write", "reports:view"],
  support: ["orders:manage", "customers:manage", "reports:view"],
};

export function isAdminRole(value: string): value is AdminRole {
  return (ADMIN_ROLES as readonly string[]).includes(value);
}

export function normalizeRole(value: string | null | undefined): AdminRole {
  return value && isAdminRole(value) ? value : "owner";
}

export function roleLabel(role: AdminRole) {
  switch (role) {
    case "owner":
      return "Owner";
    case "manager":
      return "Manager";
    case "editor":
      return "Editor";
    case "support":
      return "Support";
  }
}

/** A bare role uses its preset; an object with `permissions` uses that custom list (owners always get everything). */
export type AccessSubject = AdminRole | { role: AdminRole; permissions?: readonly Permission[] | null };

export function isPermission(value: string): value is Permission {
  return (PERMISSIONS as readonly string[]).includes(value);
}

/** Valid, de-duplicated, in canonical order. */
export function parsePermissions(values: readonly unknown[]): Permission[] {
  const wanted = new Set(values.filter((value): value is string => typeof value === "string"));
  return PERMISSIONS.filter((perm) => wanted.has(perm));
}

export function rolePermissions(role: AdminRole): Permission[] {
  return ROLE_PERMISSIONS[role];
}

export function permissionsFor(subject: AccessSubject): Permission[] {
  if (typeof subject === "string") return ROLE_PERMISSIONS[subject];
  if (subject.role === "owner") return ALL;
  return subject.permissions ? [...subject.permissions] : ROLE_PERMISSIONS[subject.role];
}

export function can(subject: AccessSubject, permission: Permission) {
  return permissionsFor(subject).includes(permission);
}

export function samePermissions(a: readonly Permission[], b: readonly Permission[]) {
  return a.length === b.length && a.every((perm) => b.includes(perm));
}

export type AccessGroup = {
  title: string;
  items: Array<{ permission: Permission; label: string; pages: string }>;
};

/** Staff-form checklist, laid out like the sidebar groups. */
export const ACCESS_GROUPS: AccessGroup[] = [
  {
    title: "Sales & Commerce",
    items: [
      { permission: "orders:manage", label: "Orders", pages: "Orders, packing slips, invoices, export" },
      { permission: "customers:manage", label: "Customers", pages: "Customers, download activity, newsletter" },
      { permission: "promos:manage", label: "Promotions", pages: "Promo codes" },
    ],
  },
  {
    title: "Product Catalog",
    items: [
      { permission: "catalog:write", label: "Products & media", pages: "Products, categories, collections, photos, videos" },
      { permission: "inventory:write", label: "Inventory", pages: "Stock levels" },
    ],
  },
  {
    title: "Content Studio",
    items: [{ permission: "content:write", label: "Content & enquiries", pages: "Blog posts, FAQ, enquiries inbox" }],
  },
  {
    title: "Store Configuration",
    items: [
      { permission: "settings:manage", label: "Store settings", pages: "Homepage, website & branding, payments & shipping, SEO" },
      { permission: "integrations:manage", label: "Integrations", pages: "Payment, email and courier keys" },
    ],
  },
  {
    title: "Insights & Team",
    items: [
      { permission: "reports:view", label: "Reports", pages: "Sales reports and exports" },
      { permission: "audit:view", label: "Activity log", pages: "Who changed what" },
      { permission: "staff:manage", label: "Staff & roles", pages: "Add staff and change their access" },
    ],
  },
];

export function navPermissionFor(href: string): Permission | null {
  if (href === "/admin") return null;
  if (href.startsWith("/admin/reports")) return "reports:view";
  if (href.startsWith("/admin/inventory")) return "inventory:write";
  if (href.startsWith("/admin/puzzles") || href.startsWith("/admin/categories") || href.startsWith("/admin/collections") || href.startsWith("/admin/photos") || href.startsWith("/admin/videos")) {
    return "catalog:write";
  }
  if (href.startsWith("/admin/orders")) return "orders:manage";
  if (href.startsWith("/admin/promos")) return "promos:manage";
  if (href.startsWith("/admin/customers") || href.startsWith("/admin/downloads") || href.startsWith("/admin/newsletter")) {
    return "customers:manage";
  }
  if (href.startsWith("/admin/blogs") || href.startsWith("/admin/faqs") || href.startsWith("/admin/enquiries")) {
    return "content:write";
  }
  if (href.startsWith("/admin/integrations")) return "integrations:manage";
  if (href.startsWith("/admin/settings") || href.startsWith("/admin/seo")) return "settings:manage";
  if (href.startsWith("/admin/staff")) return "staff:manage";
  if (href.startsWith("/admin/audit")) return "audit:view";
  return null;
}
