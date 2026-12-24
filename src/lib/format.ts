const DEFAULT_TIME_ZONE = "Asia/Kolkata";

function dayKey(date: Date, timeZone: string) {
  return date.toLocaleDateString("en-CA", { timeZone });
}

function yearOf(date: Date, timeZone: string) {
  return date.toLocaleDateString("en-US", { year: "numeric", timeZone });
}

/** "9:14 AM" — never seconds. */
export function formatClockTime(date: Date, timeZone = DEFAULT_TIME_ZONE) {
  return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone });
}

/** "22 Dec", or "22 Dec 2025" outside the current year. */
export function formatShortDate(date: Date, now = new Date(), timeZone = DEFAULT_TIME_ZONE) {
  const sameYear = yearOf(date, timeZone) === yearOf(now, timeZone);
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
    timeZone,
  });
}

/** "Today, 9:14 AM" · "Yesterday, 4:40 PM" · "4 Dec, 11:02 AM". */
export function formatRelativeDateTime(date: Date, now = new Date(), timeZone = DEFAULT_TIME_ZONE) {
  const time = formatClockTime(date, timeZone);
  const key = dayKey(date, timeZone);
  if (key === dayKey(now, timeZone)) return `Today, ${time}`;
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  if (key === dayKey(yesterday, timeZone)) return `Yesterday, ${time}`;
  return `${formatShortDate(date, now, timeZone)}, ${time}`;
}

/** Title-cases free text ("bhadra, rajasthan" → "Bhadra, Rajasthan") but keeps two-letter codes like "RJ". */
export function titleCase(value: string) {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[^\s,/-]+/g, (word) => {
      if (/^[A-Z]{2}$/.test(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    });
}

/** pluralize(1, "order") → "1 order"; pluralize(3, "item") → "3 items". */
export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}
