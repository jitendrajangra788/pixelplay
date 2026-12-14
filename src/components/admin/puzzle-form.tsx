"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/action-state";
import { initialState } from "@/lib/action-state";
import { CheckField, FieldError, FormStatus, SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { PuzzleImageField } from "@/components/admin/puzzle-image-field";
import { centsToDollars } from "@/lib/utils";

type CategoryOption = { id: string; name: string };
type ImageItem = { id: string; imageUrl: string; alt: string };
type VariantItem = { name: string; sku: string; optionLabel: string; priceCents: number; stockQty: number };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 rounded-2xl border border-neutral-200 bg-white p-5">
      <h2 className="font-display text-xl font-semibold text-neutral-950">{title}</h2>
      {children}
    </section>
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

export function PuzzleForm({
  action,
  categories,
  puzzle,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  categories: CategoryOption[];
  puzzle?: {
    id: string;
    name: string;
    nameHi?: string;
    description: string;
    descriptionHi?: string;
    shortDescription: string;
    shortDescriptionHi?: string;
    brand: string;
    sku: string;
    barcode: string;
    categoryId: string;
    difficulty: number | null;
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
  const [state, formAction] = useActionState(action, initialState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="grid max-w-4xl gap-5">
      <FormStatus state={state} />
      {puzzle ? <input type="hidden" name="id" value={puzzle.id} /> : null}

      <Section title="Basics (English)">
        <TextField label="Name (English)" name="name" defaultValue={puzzle?.name} error={errors.name} required />
        <TextArea label="Short description (English)" name="shortDescription" rows={2} defaultValue={puzzle?.shortDescription} error={errors.shortDescription} />
        <TextArea label="Full description (English)" name="description" rows={5} defaultValue={puzzle?.description} error={errors.description} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Brand" name="brand" defaultValue={puzzle?.brand} error={errors.brand} />
          <SelectField label="Category" name="categoryId" defaultValue={puzzle?.categoryId} error={errors.categoryId}>
            <option value="">Choose a category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </SelectField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Difficulty" name="difficulty" defaultValue={puzzle?.difficulty ? String(puzzle.difficulty) : ""} error={errors.difficulty}>
            <option value="">Not set</option>
            {Array.from({ length: 10 }, (_, index) => index + 1).map((level) => (
              <option key={level} value={level}>{level}</option>
            ))}
          </SelectField>
          <TextField label="Solving time (minutes)" name="solveMinutes" type="number" min={1} max={600} defaultValue={puzzle?.solveMinutes ?? ""} error={errors.solveMinutes} />
        </div>
        <div className="flex flex-wrap gap-4">
          <CheckField label="Featured" name="featured" defaultChecked={puzzle?.featured} />
          <CheckField label="Published" name="published" defaultChecked={puzzle?.published ?? true} />
        </div>
      </Section>

      <Section title="Pricing">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Selling price (INR)" name="price" inputMode="decimal" defaultValue={puzzle ? moneyDefault(puzzle.priceCents) : ""} error={errors.price} required />
          <TextField label="Compare-at price (INR)" name="compareAt" inputMode="decimal" defaultValue={puzzle ? moneyDefault(puzzle.compareAtCents) : "0"} error={errors.compareAt} />
          <TextField label="Cost price (INR)" name="cost" inputMode="decimal" defaultValue={puzzle ? moneyDefault(puzzle.costCents) : "0"} error={errors.cost} />
          <TextField label="Tax %" name="taxPercent" inputMode="decimal" defaultValue={puzzle?.taxPercent ? String(puzzle.taxPercent) : ""} error={errors.taxPercent} />
        </div>
      </Section>

      <Section title="Inventory">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="SKU" name="sku" defaultValue={puzzle?.sku} error={errors.sku} />
          <TextField label="Barcode" name="barcode" defaultValue={puzzle?.barcode} error={errors.barcode} />
          <TextField label="Stock quantity" name="stockQty" type="number" min={0} defaultValue={puzzle?.stockQty ?? 0} error={errors.stockQty} />
          <TextField label="Low-stock threshold" name="lowStockAt" type="number" min={0} defaultValue={puzzle?.lowStockAt ?? 5} error={errors.lowStockAt} />
        </div>
        <div className="flex flex-wrap gap-4">
          <CheckField label="Track inventory" name="trackInventory" defaultChecked={puzzle?.trackInventory} />
          <CheckField label="Allow backorder when out of stock" name="allowBackorder" defaultChecked={puzzle?.allowBackorder} />
        </div>
      </Section>

      <Section title="Shipping dimensions">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Weight (grams)" name="weightGrams" type="number" min={0} defaultValue={puzzle?.weightGrams ?? ""} error={errors.weightGrams} />
          <TextField label="Length (mm)" name="lengthMm" type="number" min={0} defaultValue={puzzle?.lengthMm ?? ""} error={errors.lengthMm} />
          <TextField label="Width (mm)" name="widthMm" type="number" min={0} defaultValue={puzzle?.widthMm ?? ""} error={errors.widthMm} />
          <TextField label="Height (mm)" name="heightMm" type="number" min={0} defaultValue={puzzle?.heightMm ?? ""} error={errors.heightMm} />
        </div>
      </Section>

      <Section title="Media">
        <PuzzleImageField existing={puzzle?.images ?? []} error={errors.images} />
        <TextField label="Product video URL" name="productVideoUrl" defaultValue={puzzle?.productVideoUrl} error={errors.productVideoUrl} />
      </Section>

      <Section title="Hindi translation">
        <TextField label="Name (Hindi)" name="nameHi" defaultValue={puzzle?.nameHi} error={errors.nameHi} />
        <TextArea label="Short description (Hindi)" name="shortDescriptionHi" rows={2} defaultValue={puzzle?.shortDescriptionHi} error={errors.shortDescriptionHi} />
        <TextArea label="Full description (Hindi)" name="descriptionHi" rows={5} defaultValue={puzzle?.descriptionHi} error={errors.descriptionHi} />
        <TextArea label="Instructions / Puzzle target (Hindi)" name="instructionsTextHi" rows={4} defaultValue={puzzle?.instructionsTextHi} error={errors.instructionsTextHi} />
      </Section>

      <Section title="Product details">
        <TextArea label="Specifications" name="specsText" rows={3} defaultValue={puzzle?.specsText} error={errors.specsText} />
        <TextArea label="Features" name="featuresText" rows={3} defaultValue={puzzle?.featuresText} error={errors.featuresText} />
        <TextArea label="Benefits" name="benefitsText" rows={3} defaultValue={puzzle?.benefitsText} error={errors.benefitsText} />
        <TextArea label="Instructions / Puzzle target (English)" name="instructionsText" rows={4} defaultValue={puzzle?.instructionsText} error={errors.instructionsText} />
        <TextArea label="Warranty" name="warrantyText" rows={2} defaultValue={puzzle?.warrantyText} error={errors.warrantyText} />
      </Section>

      <Section title="Variants">
        <p className="text-sm text-slate-400">One per line: Name | SKU | Option label | Price | Stock</p>
        <TextArea label="Variants" name="variants" rows={5} defaultValue={variantsText(puzzle?.variants)} error={errors.variants} />
      </Section>

      <Section title="SEO">
        <TextField label="SEO title" name="seoTitle" defaultValue={puzzle?.seoTitle} error={errors.seoTitle} />
        <TextArea label="SEO description" name="seoDescription" rows={3} defaultValue={puzzle?.seoDescription} error={errors.seoDescription} />
        <TextField label="Focus keyword" name="focusKeyword" defaultValue={puzzle?.focusKeyword} error={errors.focusKeyword} />
      </Section>

      <Section title="Solution">
        <TextArea label="Summary" name="summary" rows={3} defaultValue={puzzle?.solution?.summary} error={errors.summary} />
        <TextArea label="Steps, one per line" name="steps" rows={6} defaultValue={puzzle?.solution?.steps.map((step) => step.body).join("\n")} error={errors.steps} />
        <TextField label="YouTube or video URL" name="videoUrl" defaultValue={puzzle?.solution?.videoUrl} error={errors.videoUrl} />
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-neutral-700">Solution PDF</span>
          <input
            name="pdf"
            type="file"
            accept="application/pdf,.pdf"
            aria-invalid={errors.pdf ? true : undefined}
            className="text-sm text-neutral-700"
          />
          {puzzle?.solution?.pdfUrl ? <span className="mt-1 block text-xs text-neutral-500">Current file: {puzzle.solution.pdfUrl}</span> : null}
          <FieldError message={errors.pdf} />
        </label>
        {puzzle?.solution?.pdfUrl ? <CheckField label="Remove the current PDF" name="removePdf" /> : null}
        <CheckField label="Ask for an email before the solution" name="requireEmail" defaultChecked={puzzle?.solution?.requireEmail ?? true} />
        <CheckField label="Publish the solution" name="solutionPublished" defaultChecked={puzzle?.solution?.published} />
      </Section>

      <SubmitButton>{puzzle ? "Save product" : "Create product"}</SubmitButton>
    </form>
  );
}
