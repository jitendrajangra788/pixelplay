"use client";

import { useActionState, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Check, ChevronRight, FileText, ImageIcon, IndianRupee, ListChecks, Search, Tag, type LucideIcon } from "lucide-react";
import type { ActionState } from "@/lib/action-state";
import { initialState } from "@/lib/action-state";
import { CheckField, FieldError, FormStatus, SelectField, TextArea, TextField } from "@/components/admin/fields";
import { PuzzleImageField } from "@/components/admin/puzzle-image-field";
import { PuzzleVideoField } from "@/components/admin/puzzle-video-field";
import { RichTextEditor } from "@/components/admin/rich-text";
import { SpecEditor } from "@/components/admin/spec-editor";
import { dimensionsLabel, weightLabel } from "@/lib/specs";
import { accentButtonClass, ghostButtonClass } from "@/lib/styles";
import { slugify } from "@/lib/slug";
import { centsToDollars, cn } from "@/lib/utils";

type CategoryOption = { id: string; name: string; parentId?: string | null; depth?: number };
type ImageItem = { id: string; imageUrl: string; alt: string; sortOrder?: number };
type VariantItem = { name: string; sku: string; optionLabel: string; priceCents: number; stockQty: number };

const STUDIO_SECTIONS = [
  { id: "media", label: "Media" },
  { id: "basics", label: "Title" },
  { id: "pricing", label: "Pricing" },
  { id: "content", label: "Description" },
  { id: "specs", label: "Specifications" },
  { id: "solution", label: "Solution" },
  { id: "seo", label: "SEO" },
  { id: "more", label: "More" },
] as const;

function Section({
  title,
  description,
  children,
  id,
  icon: Icon,
  aside,
  tone = "default",
  compact = false,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  id?: string;
  icon?: LucideIcon;
  aside?: React.ReactNode;
  tone?: "default" | "accent";
  compact?: boolean;
}) {
  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-[9.5rem] rounded-2xl border bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:scroll-mt-[10rem]",
        compact ? "p-3.5 sm:p-4" : "p-4 sm:p-5",
        tone === "accent" ? "border-[#e4c65a]/45 ring-1 ring-[#e4c65a]/15" : "border-neutral-200/90",
      )}
    >
      <div className="mb-3 flex items-start gap-2.5 border-b border-neutral-100 pb-3">
        {Icon ? (
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#fff8e1] text-[#8f7320] ring-1 ring-[#e4c65a]/30">
            <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
          </span>
        ) : null}
        <div className="min-w-0 flex-1">
          <h2 className="font-[family-name:var(--font-syne)] text-[0.95rem] font-bold tracking-tight text-neutral-950 sm:text-base">
            {title}
          </h2>
          {description ? <p className="mt-0.5 max-w-2xl text-[11px] leading-4 text-neutral-500">{description}</p> : null}
        </div>
        {aside ? <div className="shrink-0">{aside}</div> : null}
      </div>
      <div className="grid gap-3">{children}</div>
    </section>
  );
}

function SideCard({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-neutral-200/90 bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-700">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

function MorePanel({ title, hint, children, defaultOpen = false }: { title: string; hint?: string; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <details
      open={defaultOpen || undefined}
      className="group rounded-xl border border-neutral-200 bg-white open:shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-semibold text-neutral-900 [&::-webkit-details-marker]:hidden">
        <span>
          {title}
          {hint ? <span className="ml-2 text-[11px] font-normal text-neutral-500">{hint}</span> : null}
        </span>
        <span className="text-neutral-400 transition group-open:rotate-45">+</span>
      </summary>
      <div className="grid gap-2.5 border-t border-neutral-100 px-3.5 py-3">{children}</div>
    </details>
  );
}

function moneyDefault(cents: number | undefined) {
  if (cents == null) return "";
  return centsToDollars(cents);
}

function variantsText(variants: VariantItem[] | undefined) {
  if (!variants?.length) return "";
  return variants
    .map((variant) =>
      [variant.name, variant.sku, variant.optionLabel, moneyDefault(variant.priceCents) || "0", String(variant.stockQty)].join(" | "),
    )
    .join("\n");
}

const DRAFT_KEY = "a3-puzzle-studio-draft";

const autoSeoTitle = (name: string) => name.trim().slice(0, 60);
const autoKeyword = (name: string) => name.trim().split(/\s+/).slice(0, 3).join(" ").toLowerCase();
const autoShortLine = (name: string) => `Premium wooden IQ puzzle — ${name.trim()}.`.slice(0, 500);
function autoSeoDescription(name: string, short: string) {
  const base = short.trim() || (name.trim() ? `Buy ${name.trim()} — wooden IQ puzzle with clear photos and easy checkout.` : "");
  return base.slice(0, 155);
}

function subscribeStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}
function readDraft() {
  try {
    return localStorage.getItem(DRAFT_KEY);
  } catch {
    return null;
  }
}

function AutoBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-1 rounded bg-[#fffbeb] px-1.5 py-px text-[9px] font-bold uppercase tracking-wide text-[#8f7320]">
      Auto
    </span>
  );
}

function PendingLabel({ idle, busy, active }: { idle: string; busy: string; active?: boolean }) {
  const { pending } = useFormStatus();
  return <>{pending && active ? busy : idle}</>;
}

export function PuzzleForm({
  action,
  categories,
  puzzle,
  siteOrigin = "",
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  categories: CategoryOption[];
  siteOrigin?: string;
  puzzle?: {
    id: string;
    name: string;
    nameHi?: string;
    slug?: string;
    description: string;
    descriptionHi?: string;
    shortDescription: string;
    shortDescriptionHi?: string;
    brand: string;
    sku: string;
    barcode: string;
    categoryId: string;
    solveMinutes: number | null;
    priceCents: number;
    compareAtCents: number;
    costCents: number;
    taxPercent: number;
    trackInventory: boolean;
    stockQty: number;
    lowStockAt: number;
    allowBackorder: boolean;
    weightGrams: number | null;
    lengthMm: number | null;
    widthMm: number | null;
    heightMm: number | null;
    productVideoUrl: string;
    specsText: string;
    featuresText: string;
    benefitsText: string;
    instructionsText: string;
    instructionsTextHi?: string;
    warrantyText: string;
    featured: boolean;
    published: boolean;
    seoTitle: string;
    seoDescription: string;
    focusKeyword: string;
    images: ImageItem[];
    variants: VariantItem[];
    solution: {
      summary: string;
      videoUrl: string;
      pdfUrl: string;
      requireEmail: boolean;
      published: boolean;
      steps: { body: string }[];
    } | null;
  };
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const publishedInputRef = useRef<HTMLInputElement>(null);
  const featuredInputRef = useRef<HTMLInputElement>(null);
  const [state, formAction] = useActionState(action, initialState);
  const errors = state.fieldErrors ?? {};

  const roots = useMemo(
    () => categories.filter((item) => !item.parentId),
    [categories],
  );
  const initialParent = useMemo(() => {
    const current = categories.find((item) => item.id === puzzle?.categoryId);
    if (!current) return "";
    if (!current.parentId) return current.id;
    return current.parentId;
  }, [categories, puzzle?.categoryId]);

  const initialName = puzzle?.name ?? "";
  const hasInitialName = Boolean(initialName.trim());
  const initialShort = puzzle?.shortDescription?.trim() ? puzzle.shortDescription : hasInitialName ? autoShortLine(initialName) : (puzzle?.shortDescription ?? "");
  const firstParent = puzzle ? initialParent : (initialParent || roots[0]?.id || "");
  const firstChildren = categories.filter((item) => item.parentId === firstParent);

  const [name, setName] = useState(initialName);
  const [slug, setSlug] = useState(puzzle?.slug || slugify(initialName));
  const [slugTouched, setSlugTouched] = useState(Boolean(puzzle?.slug));
  const [shortDescription, setShortDescription] = useState(initialShort);
  const [shortTouched, setShortTouched] = useState(Boolean(puzzle?.shortDescription?.trim()));
  const [brand, setBrand] = useState(puzzle?.brand?.trim() ? puzzle.brand : hasInitialName ? "A3 IQ Puzzle" : (puzzle?.brand ?? ""));
  const [brandTouched, setBrandTouched] = useState(Boolean(puzzle?.brand?.trim()));
  const [parentCategoryId, setParentCategoryId] = useState(firstParent);
  const [categoryId, setCategoryId] = useState(() => {
    const current = puzzle?.categoryId ?? "";
    if (!firstParent) return current;
    if (firstChildren.length === 0) return firstParent;
    return firstChildren.some((item) => item.id === current) || current === firstParent ? current : (firstChildren[0]?.id ?? firstParent);
  });
  const [seoTitle, setSeoTitle] = useState(puzzle?.seoTitle?.trim() ? puzzle.seoTitle : hasInitialName ? autoSeoTitle(initialName) : (puzzle?.seoTitle ?? ""));
  const [seoDescription, setSeoDescription] = useState(
    puzzle?.seoDescription?.trim() ? puzzle.seoDescription : autoSeoDescription(initialName, initialShort) || (puzzle?.seoDescription ?? ""),
  );
  const [focusKeyword, setFocusKeyword] = useState(
    puzzle?.focusKeyword?.trim() ? puzzle.focusKeyword : hasInitialName ? autoKeyword(initialName) : (puzzle?.focusKeyword ?? ""),
  );
  const [seoTitleTouched, setSeoTitleTouched] = useState(Boolean(puzzle?.seoTitle?.trim()));
  const [seoDescTouched, setSeoDescTouched] = useState(Boolean(puzzle?.seoDescription?.trim()));
  const [keywordTouched, setKeywordTouched] = useState(Boolean(puzzle?.focusKeyword?.trim()));
  const [size, setSize] = useState({
    weightGrams: puzzle?.weightGrams ? String(puzzle.weightGrams) : "",
    lengthMm: puzzle?.lengthMm ? String(puzzle.lengthMm) : "",
    widthMm: puzzle?.widthMm ? String(puzzle.widthMm) : "",
    heightMm: puzzle?.heightMm ? String(puzzle.heightMm) : "",
  });
  const [dirty, setDirty] = useState(false);
  const discardingRef = useRef(false);
  const [activeSection, setActiveSection] = useState<string>(STUDIO_SECTIONS[0].id);
  const [specCount, setSpecCount] = useState(0);
  const [published, setPublished] = useState(puzzle?.published ?? false);
  const [featured, setFeatured] = useState(puzzle?.featured ?? false);
  const [priceInput, setPriceInput] = useState(puzzle ? moneyDefault(puzzle.priceCents) : "");
  const [mrpInput, setMrpInput] = useState(puzzle ? moneyDefault(puzzle.compareAtCents) : "0");
  const [discountInput, setDiscountInput] = useState(() => {
    if (!puzzle || puzzle.compareAtCents <= puzzle.priceCents || puzzle.compareAtCents <= 0) return "";
    return String(Math.round(((puzzle.compareAtCents - puzzle.priceCents) / puzzle.compareAtCents) * 100));
  });

  function applyDiscountPercent(pctRaw: string, baseMrpRaw = mrpInput) {
    setDiscountInput(pctRaw);
    const pct = Number(pctRaw);
    const mrp = Number(baseMrpRaw);
    if (!Number.isFinite(pct) || pct <= 0) {
      if (mrp > 0 && pctRaw === "") setPriceInput(String(mrp));
      return;
    }
    const clamped = Math.min(95, Math.max(0, pct));
    // If MRP isn't set yet, use current price as MRP so 10% off works in one tap.
    const effectiveMrp = Number.isFinite(mrp) && mrp > 0 ? mrp : Number(priceInput);
    if (!Number.isFinite(effectiveMrp) || effectiveMrp <= 0) return;
    if (!(Number.isFinite(mrp) && mrp > 0)) {
      setMrpInput(String(effectiveMrp));
    }
    setPriceInput(String(Math.round(effectiveMrp * (1 - clamped / 100))));
  }

  function handleMrpChange(nextMrp: string) {
    setMrpInput(nextMrp);
    const mrp = Number(nextMrp);
    const pct = Number(discountInput);
    if (Number.isFinite(mrp) && mrp > 0 && Number.isFinite(pct) && pct > 0 && pct < 100) {
      setPriceInput(String(Math.round(mrp * (1 - pct / 100))));
    } else if (Number.isFinite(mrp) && mrp > 0) {
      const price = Number(priceInput);
      if (Number.isFinite(price) && price > 0 && mrp > price) {
        setDiscountInput(String(Math.round(((mrp - price) / mrp) * 100)));
      } else {
        setDiscountInput("");
      }
    } else {
      setDiscountInput("");
    }
  }

  function handlePriceChange(nextPrice: string) {
    setPriceInput(nextPrice);
    const price = Number(nextPrice);
    const mrp = Number(mrpInput);
    if (Number.isFinite(mrp) && mrp > 0 && Number.isFinite(price) && price > 0 && mrp > price) {
      setDiscountInput(String(Math.round(((mrp - price) / mrp) * 100)));
    } else {
      setDiscountInput("");
    }
  }

  const liveOfferSummary = useMemo(() => {
    const price = Number(priceInput);
    const mrp = Number(mrpInput);
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(mrp) || mrp <= price) return null;
    const saved = Math.round((mrp - price) * 100) / 100;
    const pct = Math.round(((mrp - price) / mrp) * 100);
    return { price, mrp, saved, pct };
  }, [priceInput, mrpInput]);
  const [previewUrls, setPreviewUrls] = useState<string[]>(puzzle?.images.map((image) => image.imageUrl) ?? []);
  const [draftNote, setDraftNote] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  useScrollLock(showPreview);
  const [submitIntent, setSubmitIntent] = useState<"draft" | "publish" | null>(null);
  const autoNote = name.trim() ? "Auto: slug · SEO · brand · short line (edit anytime)" : "";
  const storedDraft = useSyncExternalStore(subscribeStorage, readDraft, () => null);
  const [draftDecided, setDraftDecided] = useState(false);
  const showDraftBanner = !puzzle && Boolean(storedDraft) && !draftDecided && !dirty;
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    if (state.ok) {
      setDirty(false);
      setSubmitIntent(null);
      setDraftDecided(true);
    } else if (state.message) {
      setSubmitIntent(null);
      setPublished(puzzle?.published ?? false);
    }
  }

  function changeName(value: string) {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
    let nextShort = shortDescription;
    if (value.trim()) {
      if (!seoTitleTouched) setSeoTitle(autoSeoTitle(value));
      if (!keywordTouched) setFocusKeyword(autoKeyword(value));
      if (!brandTouched) setBrand("A3 IQ Puzzle");
      if (!shortTouched) {
        nextShort = autoShortLine(value);
        setShortDescription(nextShort);
      }
    }
    if (!seoDescTouched) {
      const meta = autoSeoDescription(value, nextShort);
      if (meta) setSeoDescription(meta);
    }
  }

  function changeShortDescription(value: string) {
    setShortTouched(true);
    setShortDescription(value);
    if (!seoDescTouched) {
      const meta = autoSeoDescription(name, value);
      if (meta) setSeoDescription(meta);
    }
  }

  function changeParentCategory(id: string) {
    setParentCategoryId(id);
    if (!id) return;
    const kids = categories.filter((item) => item.parentId === id);
    setCategoryId(kids[0]?.id ?? id);
  }

  function restoreDraft() {
    setDraftDecided(true);
    if (!storedDraft) return;
    try {
      const data = JSON.parse(storedDraft) as Record<string, string | boolean>;
      if (typeof data.name === "string" && data.name) setName(data.name);
      if (typeof data.slug === "string" && data.slug) {
        setSlug(data.slug);
        setSlugTouched(true);
      }
      if (typeof data.shortDescription === "string") setShortDescription(data.shortDescription);
      if (typeof data.brand === "string") setBrand(data.brand);
      if (typeof data.parentCategoryId === "string") setParentCategoryId(data.parentCategoryId);
      if (typeof data.categoryId === "string") setCategoryId(data.categoryId);
      if (typeof data.seoTitle === "string") setSeoTitle(data.seoTitle);
      if (typeof data.seoDescription === "string") setSeoDescription(data.seoDescription);
      if (typeof data.focusKeyword === "string") setFocusKeyword(data.focusKeyword);
      if (typeof data.published === "boolean") setPublished(data.published);
      if (typeof data.featured === "boolean") setFeatured(data.featured);
      setDirty(true);
    } catch {
      /* ignore */
    }
  }

  function discardDraft() {
    setDraftDecided(true);
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
  }

  const children = useMemo(
    () => categories.filter((item) => item.parentId === parentCategoryId),
    [categories, parentCategoryId],
  );

  const categoryLabel = useMemo(() => {
    const hit = categories.find((item) => item.id === categoryId);
    return hit?.name.replace(/^—\s*/, "") ?? "Category";
  }, [categories, categoryId]);

  const coverUrl = previewUrls[0] || "";
  const liveSlug = slug || slugify(name);
  const canonical = siteOrigin ? `${siteOrigin}/puzzles/${liveSlug || "puzzle-slug"}` : `/puzzles/${liveSlug || "puzzle-slug"}`;
  const rawSearchTitle = seoTitle || name || "Puzzle title";
  const searchTitle = (/a3 iq puzzle/i.test(rawSearchTitle) ? rawSearchTitle : `${rawSearchTitle} · A3 IQ Puzzle`).slice(0, 70);
  const searchDescription = (seoDescription || shortDescription || "Meta description appears here.").slice(0, 155);

  const photoCount = previewUrls.length || puzzle?.images.length || 0;
  const checklist = [
    { id: "title", href: "#basics", label: "Product name", done: name.trim().length >= 2 },
    { id: "image", href: "#media", label: "3+ photos", done: photoCount >= 3 },
    { id: "short", href: "#basics", label: "Short line", done: shortDescription.trim().length >= 10 },
    { id: "price", href: "#pricing", label: "Price", done: Number(priceInput) > 0 },
    { id: "category", href: "#organization", label: "Category", done: Boolean(categoryId) },
    { id: "specs", href: "#specs", label: "3+ specifications", done: specCount >= 3 },
    { id: "size", href: "#specs", label: "Size & weight", done: Boolean(size.lengthMm && size.weightGrams) },
    { id: "seo", href: "#seo", label: "Meta description", done: seoDescription.trim().length >= 50 },
  ];
  const healthScore = Math.round((checklist.filter((item) => item.done).length / checklist.length) * 100);

  // Local draft autosave for new puzzles only, once the client has typed something
  useEffect(() => {
    if (puzzle || !dirty) return;
    const timer = window.setTimeout(() => {
      const payload = {
        name,
        slug,
        shortDescription,
        brand,
        parentCategoryId,
        categoryId,
        seoTitle,
        seoDescription,
        focusKeyword,
        published,
        featured,
      };
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
        setDraftNote("Draft autosaved locally");
      } catch {
        setDraftNote("");
      }
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [
    puzzle,
    dirty,
    name,
    slug,
    shortDescription,
    brand,
    parentCategoryId,
    categoryId,
    seoTitle,
    seoDescription,
    focusKeyword,
    published,
    featured,
  ]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActiveSection(visible.target.id);
      },
      { rootMargin: "-170px 0px -55% 0px" },
    );
    for (const section of STUDIO_SECTIONS) {
      const element = document.getElementById(section.id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!dirty || submitIntent) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (!discardingRef.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, submitIntent]);

  useEffect(() => {
    if (state === initialState || !state.ok) return;
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
  }, [state]);

  const onPreviewUrlsChange = useCallback((urls: string[]) => {
    setPreviewUrls((prev) => {
      if (prev.length === urls.length && prev.every((url, index) => url === urls[index])) return prev;
      return urls;
    });
  }, []);

  function fillSeo() {
    if (name.trim()) {
      setSeoTitle(name.trim().slice(0, 60));
      setSeoTitleTouched(false);
      setFocusKeyword(name.trim().split(/\s+/).slice(0, 3).join(" ").toLowerCase());
      setKeywordTouched(false);
    }
    const meta = shortDescription.trim() || (name.trim() ? `Buy ${name.trim()} — wooden IQ puzzle with clear photos and easy checkout.` : "");
    if (meta) {
      setSeoDescription(meta.slice(0, 155));
      setSeoDescTouched(false);
    }
  }

  function submitAs(intent: "draft" | "publish") {
    if (submitIntent) return;
    const nextPublished = intent === "publish";
    setSubmitIntent(intent);
    setPublished(nextPublished);
    if (publishedInputRef.current) publishedInputRef.current.value = nextPublished ? "true" : "false";
    if (featuredInputRef.current) featuredInputRef.current.value = featured ? "true" : "false";
    formRef.current?.requestSubmit();
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onInput={() => setDirty(true)}
      onChange={() => setDirty(true)}
      className="relative scroll-smooth"
    >
      {puzzle ? <input type="hidden" name="id" value={puzzle.id} /> : null}
      <input ref={publishedInputRef} type="hidden" name="published" value={published ? "true" : "false"} />
      <input ref={featuredInputRef} type="hidden" name="featured" value={featured ? "true" : "false"} />
      <input type="hidden" name="categoryId" value={categoryId} />

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-neutral-200 bg-white/95 px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-20px_rgba(15,23,42,0.35)] backdrop-blur sm:hidden">
        <button type="button" className={cn(ghostButtonClass, "px-3")} onClick={() => setShowPreview(true)}>
          Preview
        </button>
        {published ? null : (
          <button type="button" className={cn(ghostButtonClass, "flex-1")} disabled={Boolean(submitIntent)} onClick={() => submitAs("draft")}>
            <PendingLabel idle="Save draft" busy="Saving…" active={submitIntent === "draft"} />
          </button>
        )}
        <button type="button" className={cn(accentButtonClass, "flex-1")} disabled={Boolean(submitIntent)} onClick={() => submitAs("publish")}>
          <PendingLabel idle={published ? "Save" : "Publish"} busy={published ? "Saving…" : "Publishing…"} active={submitIntent === "publish"} />
        </button>
      </div>

      <div className="sticky top-[3.8rem] z-10 -mx-4 mb-3 border-b border-neutral-200/80 bg-[#f3f4f6]/95 px-4 pb-2 pt-1 backdrop-blur-md sm:-mx-6 sm:px-6 sm:pb-2.5 lg:-mx-8 lg:top-16 lg:px-8">
        <div className="rounded-2xl border border-neutral-200 bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.06)] sm:px-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              {coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverUrl} alt="" className="h-11 w-11 shrink-0 rounded-xl border border-neutral-200 object-cover max-sm:hidden" />
              ) : null}
              <div className="min-w-0">
                <div className="flex min-w-0 items-center gap-2">
                  <h1 className="truncate font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight text-neutral-950 sm:text-xl">
                    {puzzle ? name || "Edit product" : name || "Add product"}
                  </h1>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1",
                      published ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-neutral-100 text-neutral-600 ring-neutral-200",
                    )}
                  >
                    <span className={cn("h-1.5 w-1.5 rounded-full", published ? "bg-emerald-500" : "bg-neutral-400")} />
                    {published ? "Active" : "Draft"}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px]">
                  {dirty ? (
                    <span className="font-semibold text-amber-700">● Unsaved changes</span>
                  ) : autoNote || draftNote ? (
                    <span className="text-[#8f7320]">{autoNote || draftNote}</span>
                  ) : (
                    <span className="text-neutral-500">{puzzle ? "All changes saved" : "New product"}</span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5 max-sm:hidden">
              {puzzle?.slug ? (
                <Link
                  href={`/puzzles/${puzzle.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 px-2 text-xs font-semibold text-neutral-600 underline-offset-4 hover:text-[#8f7320] hover:underline"
                >
                  View on store
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </Link>
              ) : null}
              {dirty && puzzle ? (
                <button
                  type="button"
                  className={ghostButtonClass}
                  disabled={Boolean(submitIntent)}
                  onClick={() => {
                    if (window.confirm("Discard all unsaved changes?")) {
                      discardingRef.current = true;
                      window.location.reload();
                    }
                  }}
                >
                  Discard
                </button>
              ) : null}
              <button type="button" className={ghostButtonClass} onClick={() => setShowPreview(true)}>
                Preview
              </button>
              {published ? null : (
                <button type="button" className={ghostButtonClass} disabled={Boolean(submitIntent)} onClick={() => submitAs("draft")}>
                  <PendingLabel idle="Save draft" busy="Saving…" active={submitIntent === "draft"} />
                </button>
              )}
              <button type="button" className={accentButtonClass} disabled={Boolean(submitIntent)} onClick={() => submitAs("publish")}>
                <PendingLabel idle={published ? "Save" : "Publish"} busy={published ? "Saving…" : "Publishing…"} active={submitIntent === "publish"} />
              </button>
            </div>
          </div>
          <div className="-mx-0.5 mt-2 flex gap-1 overflow-x-auto px-0.5 [scrollbar-width:none]">
            {STUDIO_SECTIONS.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                aria-current={activeSection === section.id ? "true" : undefined}
                className={cn(
                  "inline-flex min-h-8 shrink-0 items-center rounded-full border px-3 py-0.5 text-[11px] font-semibold transition sm:min-h-7 sm:px-2.5",
                  activeSection === section.id
                    ? "border-[#1c1f26] bg-[#1c1f26] text-[#e4c65a]"
                    : "border-neutral-200 bg-[#faf9f6] text-neutral-600 hover:border-[#c9a227]/50 hover:bg-[#fffbeb] hover:text-[#8f7320]",
                )}
              >
                {section.label}
              </a>
            ))}
          </div>
        </div>
      </div>

      <FormStatus state={state} className="mb-3" />

      {showDraftBanner ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#c9a227]/40 bg-[#fffbeb] px-4 py-3 text-sm text-[#5c4a12]">
          <p>
            <span className="font-semibold">Unsaved draft found.</span> Pick up where you left off?
          </p>
          <div className="flex gap-2">
            <button type="button" className={ghostButtonClass} onClick={discardDraft}>
              Discard
            </button>
            <button type="button" className={accentButtonClass} onClick={restoreDraft}>
              Restore draft
            </button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start xl:gap-5">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 pb-24 sm:pb-10">
          <Section
            id="media"
            icon={ImageIcon}
            compact
            title="Media"
            description="First photo is the cover and the share image. Add 3+ sharp photos; a video is optional."
          >
            <PuzzleImageField
              existing={puzzle?.images}
              error={errors.images}
              defaultAlt={name.trim() || "Puzzle photo"}
              onPreviewUrlsChange={onPreviewUrlsChange}
            />
            <PuzzleVideoField defaultUrl={puzzle?.productVideoUrl ?? ""} error={errors.productVideoUrl} />
          </Section>

          <Section id="basics" icon={Tag} compact title="Title" description="The name and one-line pitch customers see on the shop and product cards.">
            <TextField
              label="Product name"
              name="name"
              value={name}
              onChange={(event) => changeName(event.target.value)}
              error={errors.name}
              required
              maxLength={140}
            />
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-neutral-700">
                  Short line (product cards)
                  <AutoBadge show={!shortTouched && Boolean(shortDescription)} />
                </p>
                <span className="text-[10px] tabular-nums text-neutral-400">{shortDescription.length}/500</span>
              </div>
              <TextArea
                label=""
                name="shortDescription"
                rows={2}
                value={shortDescription}
                onChange={(event) => changeShortDescription(event.target.value)}
                error={errors.shortDescription}
                maxLength={500}
              />
            </div>
            <div>
              <p className="mb-1 text-xs font-medium text-neutral-700">
                URL handle
                <AutoBadge show={!slugTouched && Boolean(name.trim())} />
              </p>
              <div className="flex items-stretch overflow-hidden rounded-lg border border-neutral-300 focus-within:border-[#c9a227] focus-within:ring-4 focus-within:ring-[#c9a227]/15">
                <span className="flex items-center border-r border-neutral-200 bg-[#faf9f6] px-2.5 text-xs text-neutral-500">/puzzles/</span>
                <input
                  name="slug"
                  value={slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(slugify(event.target.value));
                  }}
                  aria-label="URL handle"
                  className="min-w-0 flex-1 bg-white px-2.5 py-2 text-sm text-neutral-900 outline-none"
                />
              </div>
              <FieldError message={errors.slug} />
            </div>
      </Section>

          <Section
            id="pricing"
            icon={IndianRupee}
            compact
            title="Pricing & inventory"
            description="Enter MRP + Discount % to auto-calculate the offer price, or type the offer price directly."
          >
            <div className="grid gap-2.5 sm:grid-cols-3">
              <TextField
                label="MRP / regular price (₹)"
                name="compareAt"
                inputMode="decimal"
                value={mrpInput}
                onChange={(event) => handleMrpChange(event.target.value)}
                error={errors.compareAt}
                hint="Original price before discount"
              />
              <TextField
                label="Discount (%)"
                name="discountPercentPreview"
                type="number"
                min={0}
                max={95}
                step="1"
                value={discountInput}
                onChange={(event) => applyDiscountPercent(event.target.value)}
                placeholder="e.g. 10"
                hint="Auto-calculates offer price"
              />
              <TextField
                label="Offer / selling price (₹)"
                name="price"
                inputMode="decimal"
                value={priceInput}
                onChange={(event) => handlePriceChange(event.target.value)}
                error={errors.price}
                required
                hint="Final price shown on shop"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-neutral-500">Quick offer:</span>
              {[5, 10, 15, 20, 25, 30].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => applyDiscountPercent(String(pct))}
                  className={cn(
                    "inline-flex min-h-9 items-center rounded-full border px-3 py-0.5 text-xs font-semibold transition sm:min-h-0 sm:px-2.5 sm:text-[11px]",
                    discountInput === String(pct)
                      ? "border-[#c9a227] bg-[#1c1f26] text-[#e4c65a]"
                      : "border-neutral-200 bg-white text-neutral-700 hover:border-[#c9a227]",
                  )}
                >
                  {pct}% off
                </button>
              ))}
              {discountInput ? (
                <button
                  type="button"
                  onClick={() => {
                    setDiscountInput("");
                    setMrpInput("0");
                  }}
                  className="rounded-full border border-neutral-200 px-2.5 py-0.5 text-[11px] font-medium text-neutral-500 hover:border-rose-300 hover:text-rose-600"
                >
                  Remove offer
                </button>
              ) : null}
            </div>

            {liveOfferSummary ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-950">
                <span>
                  Offer live: <strong className="font-bold">₹{liveOfferSummary.price}</strong>{" "}
                  <span className="text-neutral-500 line-through">₹{liveOfferSummary.mrp}</span>
                </span>
                <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                  {liveOfferSummary.pct}% OFF · Save ₹{liveOfferSummary.saved}
                </span>
        </div>
            ) : null}

            <div className="grid gap-2.5 sm:grid-cols-2">
              <TextField
                label="Your cost (₹)"
                name="cost"
                inputMode="decimal"
                defaultValue={puzzle ? moneyDefault(puzzle.costCents) : "0"}
                error={errors.cost}
                hint="Internal only — not shown to customers"
              />
              <TextField
                label="GST %"
                name="taxPercent"
                inputMode="decimal"
                defaultValue={puzzle?.taxPercent ? String(puzzle.taxPercent) : ""}
                error={errors.taxPercent}
              />
              <TextField label="Stock qty" name="stockQty" type="number" min={0} defaultValue={puzzle?.stockQty ?? 0} error={errors.stockQty} />
              <TextField label="Low-stock alert" name="lowStockAt" type="number" min={0} defaultValue={puzzle?.lowStockAt ?? 5} error={errors.lowStockAt} />
          <TextField label="SKU" name="sku" defaultValue={puzzle?.sku} error={errors.sku} />
          <TextField label="Barcode" name="barcode" defaultValue={puzzle?.barcode} error={errors.barcode} />
        </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-lg border border-neutral-100 bg-[#faf9f6] px-3 py-2">
              <CheckField label="Track stock" name="trackInventory" defaultChecked={puzzle?.trackInventory} />
              <CheckField label="Allow backorder" name="allowBackorder" defaultChecked={puzzle?.allowBackorder} />
        </div>
      </Section>

          <Section id="content" icon={FileText} compact title="Description" description="Full description, how to play, features and benefits on the product page.">
            <RichTextEditor
              name="description"
              label="Full description"
              defaultValue={puzzle?.description || "<p></p>"}
              error={errors.description}
              minHeightClass="min-h-[10rem]"
            />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <TextArea label="How to play" name="instructionsText" rows={3} defaultValue={puzzle?.instructionsText} error={errors.instructionsText} />
              <TextArea label="Features" name="featuresText" rows={3} defaultValue={puzzle?.featuresText} error={errors.featuresText} />
        </div>
            <TextArea label="Benefits" name="benefitsText" rows={2} defaultValue={puzzle?.benefitsText} error={errors.benefitsText} />
      </Section>

          <Section
            id="specs"
            icon={ListChecks}
            compact
            title="Specifications"
            description="Shown as the specifications table on the product page and sent to Google. Brand and category are added automatically."
          >
            <SpecEditor defaultValue={puzzle?.specsText} isNew={!puzzle} error={errors.specsText} onCountChange={setSpecCount} />
            <div className="rounded-lg border border-neutral-100 bg-[#faf9f6] p-2.5">
              <p className="mb-2 text-[11px] font-semibold text-neutral-700">Size & weight (packed product)</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    ["lengthMm", "Length (mm)"],
                    ["widthMm", "Width (mm)"],
                    ["heightMm", "Height (mm)"],
                    ["weightGrams", "Weight (g)"],
                  ] as const
                ).map(([field, label]) => (
                  <TextField
                    key={field}
                    label={label}
                    name={field}
                    type="number"
                    min={0}
                    value={size[field]}
                    onChange={(event) => setSize((current) => ({ ...current, [field]: event.target.value }))}
                    error={errors[field]}
                  />
                ))}
              </div>
              {dimensionsLabel(Number(size.lengthMm) || null, Number(size.widthMm) || null, Number(size.heightMm) || null) || size.weightGrams ? (
                <p className="mt-2 text-[11px] text-neutral-600">
                  Shows as:{" "}
                  <strong className="font-semibold text-neutral-900">
                    {[
                      dimensionsLabel(Number(size.lengthMm) || null, Number(size.widthMm) || null, Number(size.heightMm) || null),
                      weightLabel(Number(size.weightGrams) || null),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </strong>
                </p>
              ) : null}
            </div>
          </Section>

          <Section id="solution" icon={BookOpen} compact title="Solution guide" description="Steps, video and PDF shown on the Solutions page. Leave empty if there is no guide yet.">
            <TextArea label="Summary" name="summary" rows={2} defaultValue={puzzle?.solution?.summary} error={errors.summary} />
            <TextArea label="Steps (one per line)" name="steps" rows={4} defaultValue={puzzle?.solution?.steps.map((step) => step.body).join("\n")} error={errors.steps} />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <TextField label="Solution video URL" name="videoUrl" defaultValue={puzzle?.solution?.videoUrl} error={errors.videoUrl} />
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-neutral-700">Solution PDF</span>
                <input
                  name="pdf"
                  type="file"
                  accept="application/pdf,.pdf"
                  className="block w-full text-xs text-neutral-700 file:mr-2 file:rounded-full file:border-0 file:bg-[#1c1f26] file:px-2.5 file:py-1 file:text-[10px] file:font-semibold file:text-[#e4c65a]"
                />
                {puzzle?.solution?.pdfUrl ? <span className="mt-1 block truncate text-[11px] text-neutral-500">Current: {puzzle.solution.pdfUrl}</span> : null}
                <FieldError message={errors.pdf} />
              </label>
            </div>
            {puzzle?.solution?.pdfUrl ? <CheckField label="Remove PDF" name="removePdf" /> : null}
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <CheckField label="Ask email before solution" name="requireEmail" defaultChecked={puzzle?.solution?.requireEmail ?? true} />
              <CheckField label="Publish solution" name="solutionPublished" defaultChecked={puzzle?.solution?.published} />
            </div>
          </Section>

          <Section
            id="seo"
            icon={Search}
            compact
            title="Search engine listing"
            description="Title, description and keyword used in Google results, WhatsApp and social shares. The first photo is the share image."
          >
            <div className="rounded-lg border border-neutral-200 bg-white p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400">Google preview</p>
              <p className="mt-1.5 truncate text-xs text-neutral-600">{canonical}</p>
              <p className="mt-0.5 truncate text-[1.05rem] leading-6 text-[#1a0dab]">{searchTitle}</p>
              <p className="line-clamp-2 text-[13px] leading-5 text-neutral-600">{searchDescription}</p>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-neutral-700">
                  SEO title
                  <AutoBadge show={!seoTitleTouched && Boolean(seoTitle)} />
                </p>
                <span className={cn("text-[10px] tabular-nums", seoTitle.length > 60 ? "font-semibold text-rose-600" : "text-neutral-400")}>
                  {seoTitle.length}/60
                </span>
              </div>
              <TextField
                label=""
                name="seoTitle"
                value={seoTitle}
                onChange={(event) => {
                  setSeoTitleTouched(true);
                  setSeoTitle(event.target.value);
                }}
                error={errors.seoTitle}
                maxLength={120}
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-neutral-700">
                  Meta description
                  <AutoBadge show={!seoDescTouched && Boolean(seoDescription)} />
                </p>
                <span className={cn("text-[10px] tabular-nums", seoDescription.length > 160 ? "font-semibold text-rose-600" : "text-neutral-400")}>
                  {seoDescription.length}/160
                </span>
              </div>
              <TextArea
                label=""
                name="seoDescription"
                rows={2}
                value={seoDescription}
                onChange={(event) => {
                  setSeoDescTouched(true);
                  setSeoDescription(event.target.value);
                }}
                error={errors.seoDescription}
                maxLength={320}
              />
            </div>
            <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <div>
                <p className="mb-1 text-xs font-medium text-neutral-700">
                  Focus keywords
                  <AutoBadge show={!keywordTouched && Boolean(focusKeyword)} />
                </p>
                <TextField
                  label=""
                  name="focusKeyword"
                  value={focusKeyword}
                  onChange={(event) => {
                    setKeywordTouched(true);
                    setFocusKeyword(event.target.value);
                  }}
                  error={errors.focusKeyword}
                  maxLength={160}
                  hint="Comma separated, e.g. maze puzzle, wooden brain teaser"
                />
              </div>
              <button type="button" className={cn(ghostButtonClass, "sm:mb-5")} onClick={fillSeo}>
                Re-fill from name
              </button>
            </div>
          </Section>

          <div id="more" className="scroll-mt-[9.5rem] grid gap-2">
            <p className="px-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-400">More (optional)</p>
            <MorePanel title="Warranty" hint="optional">
              <TextArea label="Warranty" name="warrantyText" rows={2} defaultValue={puzzle?.warrantyText} error={errors.warrantyText} />
            </MorePanel>
            <MorePanel title="Hindi copy" hint="optional">
        <TextField label="Name (Hindi)" name="nameHi" defaultValue={puzzle?.nameHi} error={errors.nameHi} />
              <TextArea label="Short (Hindi)" name="shortDescriptionHi" rows={2} defaultValue={puzzle?.shortDescriptionHi} error={errors.shortDescriptionHi} />
              <TextArea label="Full (Hindi)" name="descriptionHi" rows={3} defaultValue={puzzle?.descriptionHi} error={errors.descriptionHi} />
              <TextArea label="Instructions (Hindi)" name="instructionsTextHi" rows={2} defaultValue={puzzle?.instructionsTextHi} error={errors.instructionsTextHi} />
            </MorePanel>
            <MorePanel title="Variants" hint="Name | SKU | Option | Price | Stock">
              <TextArea label="Variants" name="variants" rows={3} defaultValue={variantsText(puzzle?.variants)} error={errors.variants} />
            </MorePanel>
          </div>
        </div>

        <aside className="grid gap-3 xl:sticky xl:top-[9.75rem] xl:max-h-[calc(100dvh-10.5rem)] xl:overflow-y-auto xl:overscroll-contain xl:pb-3 xl:pr-0.5 [scrollbar-width:thin]">
          <div className="order-last overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-3.5 py-2.5">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-700">Shop card preview</h2>
              <span className="text-[10px] font-semibold text-[#8f7320]">{previewUrls.length} photos</span>
            </div>
            <div className="admin-dark bg-[#0c0a08]">
              {coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverUrl} alt="" className="aspect-[5/3] w-full object-cover" />
              ) : (
                <div className="flex aspect-[5/3] items-center justify-center px-3 text-center text-[11px] text-[#9a9080]">
                  Cover photo goes here
                </div>
              )}
              {previewUrls.length > 1 ? (
                <div className="grid grid-cols-4 gap-0.5 p-1.5">
                  {previewUrls.slice(0, 8).map((url, index) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`${url}-${index}`}
                      src={url}
                      alt=""
                      className={cn("aspect-square rounded object-cover", index === 0 ? "ring-1 ring-[#e4c65a]" : "opacity-90")}
                    />
                  ))}
                </div>
              ) : null}
              <div className="space-y-0.5 border-t border-white/10 px-2.5 py-2">
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#e4c65a]">{categoryLabel}</p>
                <p className="font-[family-name:var(--font-syne)] text-sm font-bold leading-snug text-[#f3eee4]">{name || "Product name"}</p>
              </div>
            </div>
          </div>

          <SideCard title="Status">
            <select
              aria-label="Product status"
              className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-2 text-sm font-medium text-neutral-900 outline-none focus:border-[#c9a227] focus:ring-4 focus:ring-[#c9a227]/15"
              value={published ? "published" : "draft"}
              onChange={(event) => {
                const next = event.target.value === "published";
                setPublished(next);
                if (publishedInputRef.current) publishedInputRef.current.value = next ? "true" : "false";
              }}
            >
              <option value="published">Active — visible on the shop</option>
              <option value="draft">Draft — hidden from the shop</option>
            </select>
            <div className="mt-2.5 flex flex-col gap-1.5">
              <button
                type="button"
                className={`${ghostButtonClass} w-full`}
                disabled={Boolean(submitIntent)}
                onClick={() => {
                  if (published && !window.confirm("Move this product to draft? It will disappear from the shop until you publish it again.")) return;
                  submitAs("draft");
                }}
              >
                <PendingLabel idle={published ? "Move to draft" : "Save draft"} busy="Saving…" active={submitIntent === "draft"} />
              </button>
              <button type="button" className={`${accentButtonClass} w-full`} disabled={Boolean(submitIntent)} onClick={() => submitAs("publish")}>
                <PendingLabel idle={published ? "Save" : "Publish"} busy={published ? "Saving…" : "Publishing…"} active={submitIntent === "publish"} />
              </button>
            </div>
          </SideCard>

          <div id="organization" className="scroll-mt-[10rem]">
            <SideCard title="Organization">
              <div className="grid gap-2.5">
                <SelectField
                  label="Category"
                  name="parentCategory"
                  value={parentCategoryId}
                  onChange={(event) => changeParentCategory(event.target.value)}
                >
                  <option value="">Choose…</option>
                  {(roots.length ? roots : categories.filter((c) => !c.parentId)).map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name.replace(/^—\s*/, "")}
                    </option>
                  ))}
                </SelectField>
                {children.length ? (
                  <SelectField
                    label="Subcategory"
                    name="subcategory"
                    value={children.some((c) => c.id === categoryId) ? categoryId : ""}
                    onChange={(event) => setCategoryId(event.target.value || parentCategoryId)}
                    error={errors.categoryId}
                  >
                    <option value="">Optional</option>
                    {children.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name.replace(/^—\s*/, "")}
                      </option>
                    ))}
                  </SelectField>
                ) : (
                  <FieldError message={errors.categoryId} />
                )}
                <div>
                  <p className="mb-1 text-xs font-medium text-neutral-700">
                    Brand
                    <AutoBadge show={!brandTouched && Boolean(brand)} />
                  </p>
                  <TextField
                    label=""
                    name="brand"
                    value={brand}
                    onChange={(event) => {
                      setBrandTouched(true);
                      setBrand(event.target.value);
                    }}
                    error={errors.brand}
                  />
                </div>
                <label className="flex items-center justify-between gap-2 rounded-lg border border-neutral-100 bg-[#faf9f6] px-2.5 py-2 text-xs font-medium text-neutral-800">
                  Show on homepage (featured)
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(event) => {
                      setFeatured(event.target.checked);
                      if (featuredInputRef.current) featuredInputRef.current.value = event.target.checked ? "true" : "false";
                    }}
                    className="h-4 w-4 accent-[#c9a227]"
                  />
                </label>
              </div>
            </SideCard>
          </div>

          <SideCard
            title="Product health"
            action={
              <span className={cn("text-xs font-bold tabular-nums", healthScore >= 80 ? "text-emerald-600" : healthScore >= 50 ? "text-amber-600" : "text-rose-600")}>
                {healthScore}%
              </span>
            }
          >
            <div className="h-1.5 overflow-hidden rounded-full bg-neutral-100">
              <div
                className={cn("h-full rounded-full transition-all", healthScore >= 80 ? "bg-emerald-500" : healthScore >= 50 ? "bg-amber-500" : "bg-rose-500")}
                style={{ width: `${healthScore}%` }}
              />
            </div>
            <ul className="mt-2.5 grid gap-0.5">
              {checklist.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.href}
                    className="flex items-center gap-2 rounded-md px-1.5 py-1 text-[12px] text-neutral-700 transition hover:bg-[#faf9f6]"
                  >
                    <span
                      className={cn(
                        "grid h-4 w-4 shrink-0 place-items-center rounded-full",
                        item.done ? "bg-emerald-500 text-white" : "border border-neutral-300 text-transparent",
                      )}
                      aria-hidden="true"
                    >
                      <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                    </span>
                    <span className={cn("flex-1", item.done && "text-neutral-500")}>{item.label}</span>
                    {item.done ? null : (
                      <span className="inline-flex items-center text-[10px] font-semibold text-[#8f7320]">
                        Fix
                        <ChevronRight className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                      </span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          </SideCard>

          {puzzle?.slug ? (
            <Link href={`/puzzles/${puzzle.slug}`} target="_blank" className={`${ghostButtonClass} order-last inline-flex w-full items-center justify-center gap-1.5 text-xs`}>
              View on store
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            </Link>
          ) : null}
        </aside>
      </div>

      {showPreview ? (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <button type="button" className="absolute inset-0" aria-label="Close preview" onClick={() => setShowPreview(false)} />
          <div className="relative max-h-[90dvh] w-full max-w-lg overflow-auto rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-xl sm:rounded-2xl sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-[family-name:var(--font-syne)] text-lg font-bold text-neutral-950">Preview</h2>
              <button type="button" className={ghostButtonClass} onClick={() => setShowPreview(false)}>
                Close
              </button>
            </div>
            <div className="mt-4 overflow-hidden rounded-xl border border-neutral-200 bg-[#0c0a08]">
              {coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverUrl} alt="" className="aspect-[4/3] w-full object-contain" />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center text-xs text-[#9a9080]">No image</div>
              )}
              <div className="p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#e4c65a]">{categoryLabel}</p>
                <p className="mt-1 font-[family-name:var(--font-syne)] text-xl font-bold text-[#f3eee4]">{name || "Puzzle name"}</p>
                <p className="mt-2 text-sm text-[#9a9080]">{shortDescription || "Short description"}</p>
                <p className="mt-3 text-xs text-[#6e675c]">
                  {published ? "Will publish on save" : "Draft — not on the public shop until published"}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </form>
  );
}
