"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, Eye } from "lucide-react";
import { FormStatus, MobileSaveBar, SubmitButton, TextField } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/image-field";
import { AdminFormCard } from "@/components/admin/list-ui";
import { initialState } from "@/lib/action-state";
import { discardHomepageDraft, updateHomepage } from "@/lib/actions/settings";
import { HOME_SECTIONS, homeSectionOrder, splitList, type HomeFields, type HomeSectionId } from "@/lib/home-layout";
import { ghostButtonClass } from "@/lib/styles";
import { cn, formatMoney } from "@/lib/utils";

const MAX_FEATURED = 8;

type Notice = "published" | "draft" | "discarded" | null;

type Product = { id: string; name: string; category: string; priceCents: number; image: string; featured: boolean };

function move<T>(list: T[], index: number, delta: number) {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function HomepageForm({
  settings,
  liveImage,
  draftSavedAt,
  draftLabel,
  products,
  notice,
}: {
  settings: HomeFields;
  liveImage: string;
  draftSavedAt: string | null;
  draftLabel: string;
  products: Product[];
  notice: Notice;
}) {
  const [state, action] = useActionState(updateHomepage, initialState);
  const errors = state.fieldErrors ?? {};

  const [eyebrow, setEyebrow] = useState(settings.homeEyebrow);
  const [title, setTitle] = useState(settings.homeTitle);
  const [accent, setAccent] = useState(settings.homeTitleAccent);
  const [subtitle, setSubtitle] = useState(settings.homeSubtitle);
  const [ctaLabel, setCtaLabel] = useState(settings.homeCtaLabel);

  const productById = new Map(products.map((product) => [product.id, product]));
  const [featured, setFeatured] = useState<string[]>(() =>
    splitList(settings.homeFeaturedIds).filter((id) => productById.has(id)).slice(0, MAX_FEATURED),
  );
  const [adding, setAdding] = useState("");
  const available = products.filter((product) => !featured.includes(product.id));
  const autoPreview = products.filter((product) => product.featured).slice(0, MAX_FEATURED);

  const [sections, setSections] = useState<HomeSectionId[]>(() => homeSectionOrder(settings.homeSections));
  const [hidden, setHidden] = useState<string[]>(() => splitList(settings.homeHiddenSections));

  return (
    <div className="space-y-3">
      {notice === "published" ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800" role="status">
          Published — the homepage is live now.{" "}
          <Link href="/" target="_blank" className="inline-flex items-center gap-0.5 font-semibold underline underline-offset-2">
            View homepage
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          </Link>
        </p>
      ) : notice === "discarded" ? (
        <p className="rounded-xl border border-neutral-200 bg-[#fafafa] px-3.5 py-2.5 text-sm font-medium text-neutral-700" role="status">
          Draft discarded — showing the live homepage again.
        </p>
      ) : null}
      {draftSavedAt ? (
        <form
          action={discardHomepageDraft}
          onSubmit={(event) => {
            if (!window.confirm("Discard this draft? The live homepage stays as it is.")) event.preventDefault();
          }}
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#c9a227]/40 bg-[#fffbeb] px-3.5 py-2.5"
          role="status"
        >
          <p className="text-sm text-neutral-800">
            <span className="font-semibold text-neutral-950">{notice === "draft" ? "Draft saved." : "Unpublished draft."}</span> Not live yet · saved{" "}
            {draftLabel}
          </p>
          <button type="submit" className="text-xs font-semibold text-neutral-600 underline underline-offset-2 hover:text-rose-700">
            Discard draft
          </button>
        </form>
      ) : null}
      <FormStatus state={state} />

      <HomePreview version={draftSavedAt ?? "live"} hasDraft={Boolean(draftSavedAt)} />

    <form action={action} className="space-y-3">
      <input type="hidden" name="homeFeaturedIds" value={featured.join(",")} />
      <input type="hidden" name="homeSections" value={sections.join(",")} />
      <input type="hidden" name="homeHiddenSections" value={hidden.join(",")} />

      <AdminFormCard title="Banner" description="The big hero at the top of the homepage." tone="accent">
        <div className="admin-dark relative overflow-hidden rounded-xl border border-neutral-200 bg-[#08090B] px-4 py-7 text-center text-[#F5F3EB]">
          {settings.homeBannerImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.homeBannerImage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />
          ) : null}
          <div className="relative">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">{eyebrow || " "}</p>
            <p className="mt-2 font-[family-name:var(--font-syne)] text-xl font-bold leading-tight sm:text-2xl">
              {title || "Banner heading"}
              {accent ? <span className="text-[#D4AF37]"> {accent}</span> : null}
            </p>
            {subtitle ? <p className="mt-2 text-[10px] uppercase tracking-[0.2em] text-[#d8d3c6]">{subtitle}</p> : null}
            {ctaLabel ? (
              <span className="mt-4 inline-flex rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-bold text-[#14110a]">{ctaLabel} →</span>
            ) : null}
          </div>
        </div>

        <div className="grid gap-2.5 md:grid-cols-2">
          <TextField
            label="Small line above heading"
            name="homeEyebrow"
            value={eyebrow}
            onChange={(event) => setEyebrow(event.target.value)}
            maxLength={60}
            hint="Leave blank to hide."
          />
          <TextField
            label="Line below heading"
            name="homeSubtitle"
            value={subtitle}
            onChange={(event) => setSubtitle(event.target.value)}
            maxLength={120}
            hint="Use · between words for gold dots. Blank hides it."
          />
          <TextField
            label="Heading"
            name="homeTitle"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            error={errors.homeTitle}
            maxLength={80}
            required
          />
          <TextField
            label="Gold word(s) after heading"
            name="homeTitleAccent"
            value={accent}
            onChange={(event) => setAccent(event.target.value)}
            maxLength={40}
          />
          <TextField
            label="Button text"
            name="homeCtaLabel"
            value={ctaLabel}
            onChange={(event) => setCtaLabel(event.target.value)}
            maxLength={30}
            hint="Leave blank to hide the button."
          />
          <TextField
            label="Button link"
            name="homeCtaHref"
            defaultValue={settings.homeCtaHref}
            error={errors.homeCtaHref}
            maxLength={300}
            placeholder="/puzzles"
            hint="A page like /puzzles or /puzzles?category=iq-puzzles"
          />
        </div>

        <ImageField label="Background image (optional)" name="homeBannerImage" current={settings.homeBannerImage} error={errors.homeBannerImage} />
        {settings.homeBannerImage ? (
          <label className="flex items-center gap-2 text-sm text-neutral-700">
            <input type="checkbox" name="removeBannerImage" className="h-4 w-4 accent-[#c9a227]" />
            Remove this image and use the built-in puzzle background
            {settings.homeBannerImage !== liveImage ? <span className="text-xs text-[#8f7320]">(draft image)</span> : null}
          </label>
        ) : (
          <p className="text-xs text-neutral-500">No custom image — the built-in puzzle background is used. A wide photo (at least 1920px) looks best.</p>
        )}
      </AdminFormCard>

      <AdminFormCard
        title="Featured puzzles"
        description={`Pick up to ${MAX_FEATURED} products and set their order. Leave empty to show products marked “Featured” automatically.`}
      >
        {featured.length ? (
          <ol className="space-y-2">
            {featured.map((id, index) => {
              const product = productById.get(id);
              if (!product) return null;
              return (
                <li key={id} className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white px-2.5 py-2">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#1c1f26] text-[11px] font-bold text-[#e8d48a]">{index + 1}</span>
                  {product.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.image} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-neutral-200" />
                  ) : (
                    <span className="h-10 w-10 shrink-0 rounded-lg bg-neutral-100" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-neutral-900">{product.name}</span>
                    <span className="block truncate text-xs text-neutral-500">
                      {product.category} · {formatMoney(product.priceCents)}
                    </span>
                  </span>
                  <OrderButtons
                    label={product.name}
                    first={index === 0}
                    last={index === featured.length - 1}
                    onUp={() => setFeatured((list) => move(list, index, -1))}
                    onDown={() => setFeatured((list) => move(list, index, 1))}
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${product.name}`}
                    onClick={() => setFeatured((list) => list.filter((item) => item !== id))}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-neutral-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-[#fafafa] px-3.5 py-3 text-sm text-neutral-600">
            <p className="font-medium text-neutral-800">Automatic — showing products marked “Featured”.</p>
            {autoPreview.length ? (
              <p className="mt-1 text-xs text-neutral-500">{autoPreview.map((product) => product.name).join(" · ")}</p>
            ) : null}
          </div>
        )}

        {featured.length < MAX_FEATURED && available.length ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={adding}
              onChange={(event) => setAdding(event.target.value)}
              aria-label="Choose a product to feature"
              className="h-10 min-w-0 flex-1 rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-800 outline-none focus:border-[#c9a227]"
            >
              <option value="">Choose a product…</option>
              {available.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} — {formatMoney(product.priceCents)}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!adding}
              onClick={() => {
                if (!adding) return;
                setFeatured((list) => [...list, adding].slice(0, MAX_FEATURED));
                setAdding("");
              }}
              className="h-10 shrink-0 rounded-xl bg-[#1c1f26] px-4 text-sm font-semibold text-[#e8d48a] transition hover:bg-black disabled:opacity-40"
            >
              Add to homepage
            </button>
          </div>
        ) : null}
        {featured.length ? (
          <button type="button" onClick={() => setFeatured([])} className="text-xs font-medium text-neutral-500 hover:text-[#8f7320]">
            Clear and go back to automatic
          </button>
        ) : null}
      </AdminFormCard>

      <AdminFormCard title="Section order" description="Move sections up or down, or hide the ones you don’t need. The banner always stays on top.">
        <ol className="space-y-2">
          {sections.map((id, index) => {
            const meta = HOME_SECTIONS.find((section) => section.id === id);
            const isHidden = hidden.includes(id);
            return (
              <li
                key={id}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-3 py-2.5 transition",
                  isHidden ? "border-dashed border-neutral-200 bg-[#fafafa]" : "border-neutral-200 bg-white",
                )}
              >
                <span
                  className={cn(
                    "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                    isHidden ? "bg-neutral-200 text-neutral-500" : "bg-[#1c1f26] text-[#e8d48a]",
                  )}
                >
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-sm font-semibold", isHidden ? "text-neutral-400 line-through" : "text-neutral-900")}>
                    {meta?.label ?? id}
                  </span>
                  <span className="block truncate text-xs text-neutral-500">{meta?.hint}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setHidden((list) => (isHidden ? list.filter((item) => item !== id) : [...list, id]))}
                  className={cn(
                    "shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition",
                    isHidden ? "bg-neutral-100 text-neutral-600 hover:bg-neutral-200" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
                  )}
                >
                  {isHidden ? "Hidden" : "Shown"}
                </button>
                <OrderButtons
                  label={meta?.label ?? id}
                  first={index === 0}
                  last={index === sections.length - 1}
                  onUp={() => setSections((list) => move(list, index, -1))}
                  onDown={() => setSections((list) => move(list, index, 1))}
                />
              </li>
            );
          })}
        </ol>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-3 max-sm:hidden">
          <p className="text-xs text-neutral-500">Save draft to preview privately. Publish makes it live for everyone.</p>
          <div className="flex gap-2">
            <SubmitButton name="intent" value="draft" className={cn(ghostButtonClass, "sm:w-auto sm:px-5")}>
              Save draft
            </SubmitButton>
            <SubmitButton name="intent" value="publish" className="sm:w-auto sm:px-6">
              Publish
            </SubmitButton>
          </div>
        </div>
      </AdminFormCard>
      <MobileSaveBar
        extra={
          <SubmitButton name="intent" value="draft" className={cn(ghostButtonClass, "py-2.5")}>
            Save draft
          </SubmitButton>
        }
      >
        Publish
      </MobileSaveBar>
    </form>
    </div>
  );
}

const PREVIEW_SIZES = { desktop: { width: 1280, height: 800 }, mobile: { width: 390, height: 780 } } as const;

/** Live render of /preview/homepage (draft if one is saved), scaled to fit the card. */
function HomePreview({ version, hasDraft }: { version: string; hasDraft: boolean }) {
  const [device, setDevice] = useState<keyof typeof PREVIEW_SIZES>("desktop");
  const [loaded, setLoaded] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const frameBox = useRef<HTMLDivElement>(null);
  const size = PREVIEW_SIZES[device];
  const scale = width ? Math.min(1, width / size.width) : 0;
  const src = `/preview/homepage?v=${encodeURIComponent(version)}`;

  useEffect(() => {
    const node = frameBox.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <AdminFormCard
      title="Preview"
      description={hasDraft ? "Showing your saved draft — visitors still see the live homepage." : "Showing the live homepage. Save a draft to preview changes first."}
      action={
        <div className="flex rounded-full border border-neutral-200 bg-[#fafafa] p-0.5 text-xs font-semibold" role="group" aria-label="Preview size">
          {(["desktop", "mobile"] as const).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={device === id}
              onClick={() => setDevice(id)}
              className={cn("rounded-full px-3 py-1.5 capitalize transition", device === id ? "bg-[#1c1f26] text-[#e8d48a]" : "text-neutral-600 hover:text-neutral-950")}
            >
              {id}
            </button>
          ))}
        </div>
      }
    >
      <div ref={frameBox} className="w-full">
        <div
          className="relative mx-auto overflow-hidden rounded-xl border border-neutral-200 bg-[#08090B]"
          style={{ width: size.width * scale || "100%", height: size.height * scale || 320 }}
        >
          {loaded !== `${device}:${src}` ? (
            <div className="absolute inset-0 grid place-items-center text-xs text-neutral-400">Loading preview…</div>
          ) : null}
          {scale ? (
            <iframe
              key={`${device}:${src}`}
              title={`Homepage ${device} preview`}
              src={src}
              onLoad={() => setLoaded(`${device}:${src}`)}
              className="absolute left-0 top-0 origin-top-left border-0"
              style={{ width: size.width, height: size.height, transform: `scale(${scale})` }}
            />
          ) : null}
        </div>
      </div>
      <div className="flex justify-end">
        <Link href="/preview/homepage" target="_blank" className={cn(ghostButtonClass, "inline-flex items-center gap-1.5 text-xs")}>
          <Eye className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          View full preview
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </AdminFormCard>
  );
}

function OrderButtons({
  label,
  first,
  last,
  onUp,
  onDown,
}: {
  label: string;
  first: boolean;
  last: boolean;
  onUp: () => void;
  onDown: () => void;
}) {
  const base =
    "grid h-8 w-8 place-items-center rounded-lg border border-neutral-200 text-neutral-600 transition hover:border-[#c9a227] hover:text-[#8f7320] disabled:opacity-30 disabled:hover:border-neutral-200 disabled:hover:text-neutral-600";
  return (
    <span className="flex shrink-0 gap-1">
      <button type="button" aria-label={`Move ${label} up`} disabled={first} onClick={onUp} className={base}>
        <ArrowUp className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      </button>
      <button type="button" aria-label={`Move ${label} down`} disabled={last} onClick={onDown} className={base}>
        <ArrowDown className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      </button>
    </span>
  );
}
