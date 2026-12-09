import { Prisma } from "@prisma/client";

/** Blog is live when published and schedule is empty or already due. */
export function blogLiveWhere(now = new Date()): Prisma.BlogWhereInput {
  return {
    published: true,
    OR: [{ publishAt: null }, { publishAt: { lte: now } }],
  };
}

export function isBlogLive(post: { published: boolean; publishAt: Date | null }, now = new Date()) {
  if (!post.published) return false;
  if (!post.publishAt) return true;
  return post.publishAt.getTime() <= now.getTime();
}

export function blogStatusLabel(post: { published: boolean; publishAt: Date | null }, now = new Date()) {
  if (!post.published) return "Draft";
  if (post.publishAt && post.publishAt.getTime() > now.getTime()) return "Scheduled";
  return "Published";
}

export function parsePublishAt(raw: string) {
  const value = raw.trim();
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function toDatetimeLocalValue(value: Date | null | undefined) {
  if (!value) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(value.getMinutes())}`;
}
