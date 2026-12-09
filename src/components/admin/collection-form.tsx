"use client";

import { useActionState } from "react";
import { CheckField, FormError, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/image-field";
import { createCollection, updateCollection } from "@/lib/actions/collections";
import { initialState } from "@/lib/action-state";

type PuzzleOption = { id: string; name: string };

export function CollectionForm({
  collection,
  puzzles,
}: {
  collection?: {
    id: string;
    name: string;
    description: string;
    coverImage: string;
    seoTitle: string;
    seoDescription: string;
    featured: boolean;
    active: boolean;
    puzzles: { puzzleId: string }[];
  };
  puzzles: PuzzleOption[];
}) {
  const [state, action] = useActionState(collection ? updateCollection : createCollection, initialState);
  const errors = state.fieldErrors ?? {};
  const selected = new Set(collection?.puzzles.map((row) => row.puzzleId) ?? []);

  return (
    <form action={action} className="max-w-3xl space-y-5">
      {collection ? <input type="hidden" name="id" value={collection.id} /> : null}
      <FormError message={state.ok ? undefined : state.message} />
      <TextField label="Name" name="name" defaultValue={collection?.name} error={errors.name} required />
      <TextArea label="Description" name="description" rows={4} defaultValue={collection?.description} error={errors.description} required />
      <ImageField label="Cover image" current={collection?.coverImage} error={errors.image} />
      <TextField label="SEO title" name="seoTitle" defaultValue={collection?.seoTitle} error={errors.seoTitle} maxLength={70} />
      <TextArea label="SEO description" name="seoDescription" rows={3} defaultValue={collection?.seoDescription} error={errors.seoDescription} maxLength={160} />
      <div className="flex flex-wrap gap-5">
        <CheckField label="Featured" name="featured" defaultChecked={collection?.featured ?? false} />
        <CheckField label="Active" name="active" defaultChecked={collection?.active ?? true} />
      </div>
      <fieldset className="rounded-2xl border border-neutral-200 bg-white p-4">
        <legend className="px-1 text-sm font-medium text-neutral-800">Puzzles in this collection</legend>
        <div className="mt-3 grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2">
          {puzzles.map((puzzle) => (
            <label key={puzzle.id} className="flex items-center gap-2 rounded-xl border border-neutral-100 px-3 py-2 text-sm text-neutral-800">
              <input type="checkbox" name="puzzleId" value={puzzle.id} defaultChecked={selected.has(puzzle.id)} className="h-4 w-4 accent-[#c9a227]" />
              <span className="truncate">{puzzle.name}</span>
            </label>
          ))}
          {!puzzles.length ? <p className="text-sm text-neutral-500">No puzzles published yet.</p> : null}
        </div>
      </fieldset>
      <SubmitButton>{collection ? "Save collection" : "Create collection"}</SubmitButton>
    </form>
  );
}
