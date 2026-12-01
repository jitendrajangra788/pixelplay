"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/action-state";
import { initialState } from "@/lib/action-state";
import { CheckField, FieldError, FormError, SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/fields";

type CategoryOption = { id: string; name: string };
type ImageItem = { id: string; imageUrl: string; alt: string };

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
    description: string;
    categoryId: string;
    difficulty: number | null;
    solveMinutes: number | null;
    priceCents: number;
    featured: boolean;
    published: boolean;
    seoTitle: string;
    seoDescription: string;
    images: ImageItem[];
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
    <form action={formAction} className="grid max-w-3xl gap-4">
      <FormError message={state.message} />
      {puzzle ? <input type="hidden" name="id" value={puzzle.id} /> : null}
      <TextField label="Name" name="name" defaultValue={puzzle?.name} error={errors.name} required />
      <TextArea label="Description" name="description" rows={5} defaultValue={puzzle?.description} error={errors.description} required />
      <SelectField label="Category" name="categoryId" defaultValue={puzzle?.categoryId} error={errors.categoryId}>
        <option value="">Choose a category</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>{category.name}</option>
        ))}
      </SelectField>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Difficulty" name="difficulty" defaultValue={puzzle?.difficulty ? String(puzzle.difficulty) : ""} error={errors.difficulty}>
          <option value="">Not set</option>
          {Array.from({ length: 10 }, (_, index) => index + 1).map((level) => (
            <option key={level} value={level}>{level}</option>
          ))}
        </SelectField>
        <TextField label="Solving time (minutes)" name="solveMinutes" type="number" min={1} max={600} defaultValue={puzzle?.solveMinutes ?? ""} error={errors.solveMinutes} />
        <TextField label="Price (INR)" name="price" inputMode="decimal" defaultValue={puzzle ? (puzzle.priceCents / 100).toFixed(2) : ""} error={errors.price} required />
      </div>
      <TextField label="SEO title" name="seoTitle" defaultValue={puzzle?.seoTitle} error={errors.seoTitle} />
      <TextArea label="SEO description" name="seoDescription" rows={3} defaultValue={puzzle?.seoDescription} error={errors.seoDescription} />
      <CheckField label="Featured" name="featured" defaultChecked={puzzle?.featured} />
      <CheckField label="Published" name="published" defaultChecked={puzzle?.published ?? true} />
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-slate-200">Images</span>
        <input name="images" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif,.heic,.heif" multiple className="text-sm text-slate-200" />
        <FieldError message={errors.images} />
      </label>
      {puzzle?.images.length ? (
        <div className="grid grid-cols-3 gap-3">
          {puzzle.images.map((image) => (
            <label key={image.id} className="text-xs text-slate-300">
              <img src={image.imageUrl} alt={image.alt} className="aspect-square w-full rounded-xl object-cover" />
              <span className="mt-1 flex items-center gap-2">
                <input type="checkbox" name="removeImage" value={image.id} />
                Remove
              </span>
            </label>
          ))}
        </div>
      ) : null}
      <h2 className="mt-4 font-display text-2xl text-white">Solution</h2>
      <TextArea label="Summary" name="summary" rows={3} defaultValue={puzzle?.solution?.summary} error={errors.summary} />
      <TextArea label="Steps, one per line" name="steps" rows={6} defaultValue={puzzle?.solution?.steps.map((step) => step.body).join("\n")} error={errors.steps} />
      <TextField label="YouTube or video URL" name="videoUrl" defaultValue={puzzle?.solution?.videoUrl} error={errors.videoUrl} />
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-slate-200">Solution PDF</span>
        <input name="pdf" type="file" accept="application/pdf,.pdf" className="text-sm text-slate-200" />
        {puzzle?.solution?.pdfUrl ? <span className="mt-1 block text-xs text-slate-400">Current file: {puzzle.solution.pdfUrl}</span> : null}
      </label>
      {puzzle?.solution?.pdfUrl ? <CheckField label="Remove the current PDF" name="removePdf" /> : null}
      <CheckField label="Ask for an email before the solution" name="requireEmail" defaultChecked={puzzle?.solution?.requireEmail ?? true} />
      <CheckField label="Publish the solution" name="solutionPublished" defaultChecked={puzzle?.solution?.published} />
      <SubmitButton>{puzzle ? "Save puzzle" : "Create puzzle"}</SubmitButton>
    </form>
  );
}
