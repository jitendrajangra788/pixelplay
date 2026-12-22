export type ContentItem = { title: string; text: string };

export const pageDefaults = {
  aboutValues: [
    "Thoughtful design | Every mechanism is tested until it is hard enough to challenge you and fair enough to be solved.",
    "Premium build | Solid materials and precise fits, made to be handled, turned and enjoyed for years.",
    "Solution guides | Step-by-step guides and videos, so stuck never means stuck forever.",
    "Real people, real help | Questions about a puzzle or an order? Talk to the studio directly on WhatsApp, phone or email.",
  ].join("\n"),
  aboutReasons: [
    "Sharpens logic | Pattern spotting, sequencing and spatial thinking — trained the fun way.",
    "Screen-free focus | A calm, hands-on challenge that pulls you away from the phone.",
    "A gift that lasts | For curious kids, puzzle-loving adults and every desk in between.",
  ].join("\n"),
  aboutCtaTitle: "Ready to test your mind?",
  aboutCtaText: "Pick a puzzle, take your time, and enjoy the moment it finally clicks.",
  contactTitle: "We're here to help",
  contactIntro:
    "Questions about a puzzle, an order, or bulk gifting? Reach the studio the way you like — we usually reply within one business day.",
  contactResponse: "Typically replies within 24 hours",
  contactHours: "",
  contactNotes: [
    "Online payment only — no cash / COD",
    "Exchange only for damaged or wrong items",
    "Ships across India from Jaipur",
  ].join("\n"),
} as const;

export type PageContentKey = keyof typeof pageDefaults;

/** Saved value, or the built-in default when the admin left it blank. */
export function contentOf(settings: Partial<Record<PageContentKey, string | null>>, key: PageContentKey): string {
  return settings[key]?.trim() || pageDefaults[key];
}

/** One item per line, written as "Title | Description". */
export function parseItems(value: string): ContentItem[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [title, ...rest] = line.split("|");
      return { title: title.trim(), text: rest.join("|").trim() };
    })
    .filter((item) => item.title);
}

export function parseLines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}
