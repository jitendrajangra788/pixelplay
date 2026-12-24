"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import type { Setting } from "@prisma/client";
import { ArrowUpRight } from "lucide-react";
import { FormStatus, MobileSaveBar, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/image-field";
import { AdminBadge, AdminFormCard, AdminFormStack } from "@/components/admin/list-ui";
import { initialState } from "@/lib/action-state";
import { updateWebsite } from "@/lib/actions/settings";
import { contentOf } from "@/lib/page-content";

function LiveLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 text-xs font-semibold text-[#8f7320] hover:underline"
    >
      {label}
      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
    </Link>
  );
}

function ConnectionTile({
  title,
  detail,
  ok,
  href,
  hrefLabel,
}: {
  title: string;
  detail: string;
  ok: boolean;
  href: string;
  hrefLabel: string;
}) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400">Live</p>
          <p className="mt-0.5 text-sm font-semibold text-neutral-950">{title}</p>
        </div>
        <AdminBadge tone={ok ? "ok" : "warn"}>{ok ? "On" : "Missing"}</AdminBadge>
      </div>
      <p className="mt-1 line-clamp-1 text-xs text-neutral-500">{detail}</p>
      <div className="mt-1.5">
        <LiveLink href={href} label={hrefLabel} />
      </div>
    </div>
  );
}

export function WebsiteForm({ settings, saved }: { settings: Setting; saved?: boolean }) {
  const [state, action] = useActionState(updateWebsite, initialState);
  const errors = state.fieldErrors ?? {};
  const [siteName, setSiteName] = useState(settings.siteName);
  const [tagline, setTagline] = useState(settings.tagline);

  const socialCount = useMemo(
    () => [settings.instagram, settings.youtube, settings.facebook, settings.twitter, settings.discord].filter((v) => v?.trim()).length,
    [settings],
  );

  const brandOk = Boolean(settings.siteName?.trim() && settings.tagline?.trim());
  const aboutOk = Boolean(settings.aboutTitle?.trim() && settings.aboutBody?.trim());
  const contactOk = Boolean(settings.contactEmail?.trim() && settings.contactPhone?.trim() && settings.contactAddress?.trim());

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="heroEyebrow" value={settings.heroEyebrow} />
      <input type="hidden" name="heroTitle" value={settings.heroTitle} />
      <input type="hidden" name="heroSubtitle" value={settings.heroSubtitle} />

      {saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800" role="status">
          Website settings saved — header, footer, About, and Contact update on next load.
        </p>
      ) : null}
      <FormStatus state={state} />

      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <ConnectionTile
          title="Brand"
          detail={`${settings.siteName || "—"} · ${settings.tagline || "No tagline"}`}
          ok={brandOk}
          href="/"
          hrefLabel="Header & footer"
        />
        <ConnectionTile
          title="About"
          detail={settings.aboutTitle || "About title missing"}
          ok={aboutOk}
          href="/about"
          hrefLabel="View /about"
        />
        <ConnectionTile
          title="Contact"
          detail={settings.contactEmail || "Email missing"}
          ok={contactOk}
          href="/contact"
          hrefLabel="View /contact"
        />
        <ConnectionTile
          title="Social"
          detail={socialCount ? `${socialCount} link${socialCount === 1 ? "" : "s"}` : "No social links yet"}
          ok={socialCount > 0}
          href="/contact"
          hrefLabel="View socials"
        />
      </div>

      <AdminFormStack cols={2}>
        <AdminFormCard
          title="Brand identity"
          description="Header, footer, and browser tab."
          tone="accent"
        >
          <div className="admin-dark rounded-xl border border-neutral-200 bg-[#0b0c0f] px-3.5 py-3 text-[#f3eee4]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#e8d48a]/80">Preview</p>
            <p className="mt-1.5 font-[family-name:var(--font-syne)] text-lg font-bold tracking-tight">
              {siteName.trim() || "Your brand"}
            </p>
            <p className="mt-0.5 text-sm text-[#9a9080]">{tagline.trim() || "Tagline"}</p>
          </div>
          <TextField
            label="Site name"
            name="siteName"
            value={siteName}
            onChange={(event) => setSiteName(event.target.value)}
            error={errors.siteName}
            required
          />
          <TextField
            label="Tagline"
            name="tagline"
            value={tagline}
            onChange={(event) => setTagline(event.target.value)}
            error={errors.tagline}
            required
          />
        </AdminFormCard>

        <AdminFormCard title="About studio" description="Public /about page.">
          <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
            <span>Connected to storefront</span>
            <LiveLink href="/about" label="Preview" />
          </div>
          <TextField label="About title" name="aboutTitle" defaultValue={settings.aboutTitle} error={errors.aboutTitle} required />
          <TextArea
            label="About text"
            name="aboutBody"
            rows={5}
            defaultValue={settings.aboutBody}
            error={errors.aboutBody}
            hint="First paragraph shows in the hero. Leave a blank line between paragraphs — the rest becomes “Our story”."
            required
          />
          <ImageField label="About image" name="aboutImage" current={settings.aboutImage} error={errors.aboutImage} />
        </AdminFormCard>
      </AdminFormStack>

      <AdminFormCard title="About page sections" description="Cards and banner on /about. One item per line as “Title | Description”.">
        <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
          <span>Clear a box to bring back the built-in text</span>
          <LiveLink href="/about" label="Preview" />
        </div>
        <div className="grid gap-2.5 lg:grid-cols-2">
          <TextArea
            label="What we stand for (cards)"
            name="aboutValues"
            rows={6}
            defaultValue={contentOf(settings, "aboutValues")}
            error={errors.aboutValues}
            hint="Up to 4 look best. Example: Premium build | Solid materials and precise fits."
          />
          <TextArea
            label="Why puzzles? (points)"
            name="aboutReasons"
            rows={6}
            defaultValue={contentOf(settings, "aboutReasons")}
            error={errors.aboutReasons}
            hint="Up to 3 look best."
          />
        </div>
        <div className="grid gap-2.5 md:grid-cols-2">
          <TextField
            label="Bottom banner title"
            name="aboutCtaTitle"
            defaultValue={contentOf(settings, "aboutCtaTitle")}
            error={errors.aboutCtaTitle}
          />
          <TextField
            label="Bottom banner text"
            name="aboutCtaText"
            defaultValue={contentOf(settings, "aboutCtaText")}
            error={errors.aboutCtaText}
          />
        </div>
      </AdminFormCard>

      <AdminFormCard title="Contact desk" description="Contact page + footer. Email, phone, address, and social.">
        <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
          <span>Live on /contact and footer</span>
          <div className="flex gap-3">
            <LiveLink href="/contact" label="Contact" />
            <LiveLink href="/" label="Footer" />
          </div>
        </div>

        <div className="grid gap-2.5 md:grid-cols-2">
          <TextField
            label="Email"
            name="contactEmail"
            type="email"
            defaultValue={settings.contactEmail}
            error={errors.contactEmail}
            required
          />
          <TextField
            label="Phone"
            name="contactPhone"
            defaultValue={settings.contactPhone}
            error={errors.contactPhone}
            required
            hint="Builds WhatsApp if no wa.me link"
          />
        </div>

        <TextField
          label="Pickup / studio address"
          name="contactAddress"
          defaultValue={settings.contactAddress}
          error={errors.contactAddress}
          required
          hint="Also used for the Google Map on /contact."
        />

        <div className="grid gap-2.5 md:grid-cols-2">
          <TextField
            label="Contact page heading"
            name="contactTitle"
            defaultValue={contentOf(settings, "contactTitle")}
            error={errors.contactTitle}
            hint="The last word is highlighted in gold."
          />
          <TextField
            label="Reply-time badge"
            name="contactResponse"
            defaultValue={contentOf(settings, "contactResponse")}
            error={errors.contactResponse}
          />
        </div>
        <TextArea
          label="Contact page intro"
          name="contactIntro"
          rows={3}
          defaultValue={contentOf(settings, "contactIntro")}
          error={errors.contactIntro}
        />
        <div className="grid gap-2.5 md:grid-cols-2">
          <TextField
            label="Business hours"
            name="contactHours"
            defaultValue={contentOf(settings, "contactHours")}
            error={errors.contactHours}
            placeholder="Mon – Sat · 10:00 am – 7:00 pm"
            hint="Leave blank to hide."
          />
          <TextArea
            label="Good to know (one per line)"
            name="contactNotes"
            rows={3}
            defaultValue={contentOf(settings, "contactNotes")}
            error={errors.contactNotes}
          />
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <TextField label="Instagram" name="instagram" defaultValue={settings.instagram} error={errors.instagram} placeholder="https://instagram.com/…" />
          <TextField label="YouTube" name="youtube" defaultValue={settings.youtube} error={errors.youtube} placeholder="https://youtube.com/…" />
          <TextField label="Facebook" name="facebook" defaultValue={settings.facebook} error={errors.facebook} placeholder="https://facebook.com/…" />
          <TextField label="X" name="twitter" defaultValue={settings.twitter} error={errors.twitter} placeholder="https://x.com/…" />
          <div className="sm:col-span-2 lg:col-span-2">
            <TextField
              label="WhatsApp"
              name="discord"
              defaultValue={settings.discord}
              error={errors.discord}
              placeholder="https://wa.me/91…"
              hint="https://wa.me/916367964540"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-3">
          <p className="text-xs text-neutral-500">
            Homepage banner is edited under{" "}
            <Link href="/admin/settings/homepage" className="font-semibold text-[#8f7320] hover:underline">
              Homepage
            </Link>
            . Other fields go live on save.
          </p>
          <SubmitButton>Save website settings</SubmitButton>
        </div>
      </AdminFormCard>
      <MobileSaveBar>Save website settings</MobileSaveBar>
    </form>
  );
}
