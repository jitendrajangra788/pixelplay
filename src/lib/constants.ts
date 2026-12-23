export const PUBLIC_PAGE_SIZE = 9;
export const ADMIN_PAGE_SIZE = 10;

export const primaryNav = [
  { href: "/", label: "Home" },
  { href: "/puzzles", label: "Shop" },
  { href: "/solutions", label: "Solutions" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
] as const;

export const adminNav = [
  {
    title: "Dashboard",
    items: [
      { href: "/admin", label: "Dashboard" },
      { href: "/admin/reports", label: "Reports" },
    ],
  },
  {
    title: "Product Catalog",
    items: [
      { href: "/admin/puzzles", label: "Products" },
      { href: "/admin/inventory", label: "Inventory" },
      { href: "/admin/categories", label: "Categories" },
      { href: "/admin/collections", label: "Collections" },
      { href: "/admin/photos", label: "Photos" },
      { href: "/admin/videos", label: "Videos" },
    ],
  },
  {
    title: "Sales & Commerce",
    items: [
      { href: "/admin/orders", label: "Orders", badge: "orders" as const },
      { href: "/admin/promos", label: "Promotions" },
      { href: "/admin/customers", label: "Customers" },
      { href: "/admin/newsletter", label: "Newsletter" },
      { href: "/admin/downloads", label: "Solution downloads" },
    ],
  },
  {
    title: "Content Studio",
    items: [
      { href: "/admin/blogs", label: "Blog posts" },
      { href: "/admin/faqs", label: "FAQ" },
      { href: "/admin/enquiries", label: "Enquiries", badge: "enquiries" as const },
    ],
  },
  {
    title: "Store Configuration",
    items: [
      { href: "/admin/settings/homepage", label: "Homepage" },
      { href: "/admin/settings", label: "Website & branding" },
      { href: "/admin/settings/commerce", label: "Payments & shipping" },
      { href: "/admin/seo", label: "SEO" },
      { href: "/admin/integrations", label: "Integrations" },
    ],
  },
  {
    title: "Team & Security",
    items: [
      { href: "/admin/staff", label: "Staff & roles" },
      { href: "/admin/audit", label: "Activity log" },
    ],
  },
] as const;
