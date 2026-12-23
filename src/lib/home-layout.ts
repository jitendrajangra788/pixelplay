export const HOME_SECTIONS = [
  { id: "benefits", label: "Highlights strip", hint: "Precision Engineering · Builds IQ · Premium Materials · Every Generation" },
  { id: "featured", label: "Featured puzzles", hint: "Product cards you pick above" },
  { id: "categories", label: "Browse by category", hint: "Categories marked “Show on home”" },
  { id: "steps", label: "How it works", hint: "Choose · Order · Challenge" },
  { id: "guide", label: "Need help solving?", hint: "Solution guides banner" },
] as const;

export type HomeSectionId = (typeof HOME_SECTIONS)[number]["id"];

const sectionIds = HOME_SECTIONS.map((section) => section.id) as readonly string[];

function isSectionId(value: string): value is HomeSectionId {
  return sectionIds.includes(value);
}

export function splitList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Saved order first, then any section added later, so new sections never disappear. */
export function homeSectionOrder(saved: string): HomeSectionId[] {
  const ordered = [...new Set(splitList(saved).filter(isSectionId))];
  for (const id of sectionIds) if (!ordered.includes(id as HomeSectionId)) ordered.push(id as HomeSectionId);
  return ordered;
}

export function homeVisibleSections(order: string, hidden: string): HomeSectionId[] {
  const hiddenSet = new Set(splitList(hidden));
  return homeSectionOrder(order).filter((id) => !hiddenSet.has(id));
}

export const HOME_FIELD_KEYS = [
  "homeEyebrow",
  "homeTitle",
  "homeTitleAccent",
  "homeSubtitle",
  "homeCtaLabel",
  "homeCtaHref",
  "homeBannerImage",
  "homeFeaturedIds",
  "homeSections",
  "homeHiddenSections",
] as const;

export type HomeFields = Record<(typeof HOME_FIELD_KEYS)[number], string>;

/** Saved draft JSON → only known string fields; anything else is ignored. */
export function parseHomeDraft(raw: string): { fields: Partial<HomeFields>; savedAt: string } | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    const fields: Partial<HomeFields> = {};
    for (const key of HOME_FIELD_KEYS) if (typeof value[key] === "string") fields[key] = value[key];
    return { fields, savedAt: typeof value.savedAt === "string" ? value.savedAt : "" };
  } catch {
    return null;
  }
}

export function cleanHomeHref(value: string) {
  const href = value.trim();
  if (!href) return "/puzzles";
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (/^https?:\/\//i.test(href)) return href;
  return null;
}
