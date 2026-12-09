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

export function permissionsFor(role: AdminRole): Permission[] {
  return ROLE_PERMISSIONS[role];
}

export function can(role: AdminRole, permission: Permission) {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function navPermissionFor(href: string): Permission | null {
  if (href === "/admin") return null;
  if (href.startsWith("/admin/reports")) return "reports:view";
  if (href.startsWith("/admin/inventory")) return "inventory:write";
  if (href.startsWith("/admin/puzzles") || href.startsWith("/admin/categories") || href.startsWith("/admin/collections") || href.startsWith("/admin/photos") || href.startsWith("/admin/videos")) {
    return "catalog:write";
  }
  if (href.startsWith("/admin/orders")) return "orders:manage";
  if (href.startsWith("/admin/promos")) return "promos:manage";
  if (href.startsWith("/admin/customers") || href.startsWith("/admin/subscribers") || href.startsWith("/admin/downloads")) {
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
