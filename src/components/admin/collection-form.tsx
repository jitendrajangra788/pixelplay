"use client";

import { useActionState } from "react";
import { CheckField, FormStatus, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/image-field";
import { AdminFormAside, AdminFormCard, AdminFormMain, AdminFormStack } from "@/components/admin/list-ui";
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
    <form action={action}>
      {collection ? <input type="hidden" name="id" value={collection.id} /> : null}
      <FormStatus state={state} className="mb-4" />
      <AdminFormStack cols={2} layout="studio">
        <AdminFormMain>
          <AdminFormCard
            title="Collection"
            description="Name and cover appear on shop shelves and campaign pages."
            tone="accent"
          >
            <TextField label="Name" name="name" defaultValue={collection?.name} error={errors.name} required />
            <TextArea
              label="Description"
              name="description"
              rows={3}
              defaultValue={collection?.description}
              error={errors.description}
              required
            />
            <ImageField label="Cover image" current={collection?.coverImage} error={errors.image} />
          </AdminFormCard>

          <AdminFormCard title="Puzzles" description="Tick every puzzle that belongs in this collection.">
            <div className="grid max-h-72 gap-1.5 overflow-y-auto sm:grid-cols-2">
              {puzzles.map((puzzle) => (
                <label
                  key={puzzle.id}
                  className="flex items-center gap-2 rounded-lg border border-neutral-100 px-2.5 py-1.5 text-sm text-neutral-800 hover:border-neutral-200"
                >
                  <input
                    type="checkbox"
                    name="puzzleId"
                    value={puzzle.id}
                    defaultChecked={selected.has(puzzle.id)}
                    className="h-4 w-4 accent-[#c9a227]"
                  />
                  <span className="truncate">{puzzle.name}</span>
                </label>
              ))}
              {!puzzles.length ? <p className="text-sm text-neutral-500">No puzzles yet.</p> : null}
            </div>
          </AdminFormCard>

          <AdminFormCard title="SEO" description="Optional search metadata.">
            <TextField label="SEO title" name="seoTitle" defaultValue={collection?.seoTitle} error={errors.seoTitle} maxLength={70} />
            <TextArea
              label="SEO description"
              name="seoDescription"
              rows={2}
              defaultValue={collection?.seoDescription}
              error={errors.seoDescription}
              maxLength={160}
            />
          </AdminFormCard>
        </AdminFormMain>

        <AdminFormAside>
          <AdminFormCard title="Visibility">
            <div className="grid gap-2.5 [&_label]:w-full [&_label]:justify-between">
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Active" name="active" defaultChecked={collection?.active ?? true} />
              </div>
              <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5">
                <CheckField label="Featured" name="featured" defaultChecked={collection?.featured ?? false} />
              </div>
            </div>
          </AdminFormCard>
          <AdminFormCard title="Save">
            <SubmitButton>{collection ? "Save collection" : "Create collection"}</SubmitButton>
          </AdminFormCard>
        </AdminFormAside>
      </AdminFormStack>
    </form>
  );
}
