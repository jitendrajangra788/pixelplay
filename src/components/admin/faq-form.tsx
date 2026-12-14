"use client";

import { useActionState } from "react";
import { createFaq, updateFaq } from "@/lib/actions/faqs";
import { initialState } from "@/lib/action-state";
import { CheckField, FormStatus, SubmitButton, TextArea, TextField } from "@/components/admin/fields";

export function FaqForm({
  faq,
  nextSortOrder = 0,
}: {
  faq?: { id: string; question: string; answer: string; sortOrder: number; active: boolean };
  nextSortOrder?: number;
}) {
  const [state, action] = useActionState(faq ? updateFaq : createFaq, initialState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} className="max-w-3xl space-y-5">
      {faq ? <input type="hidden" name="id" value={faq.id} /> : null}
      <FormStatus state={state} />

      <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5">
        <div>
          <h2 className="text-sm font-semibold text-neutral-950">Question & answer</h2>
          <p className="mt-1 text-xs text-neutral-500">
            Active questions appear in the public accordion at <strong>/faq</strong>. Inactive stay admin-only.
          </p>
        </div>
        <TextField
          label="Question"
          name="question"
          defaultValue={faq?.question}
          error={errors.question}
          required
          maxLength={200}
          hint="Shown as the accordion heading on the public FAQ page."
        />
        <TextArea
          label="Answer"
          name="answer"
          rows={6}
          defaultValue={faq?.answer}
          error={errors.answer}
          required
          maxLength={2000}
          hint="Plain text is fine. Line breaks are kept on the public page."
        />
      </section>

      <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-neutral-950">Display</h2>
        <TextField
          label="Sort order"
          name="sortOrder"
          type="number"
          min={0}
          defaultValue={faq?.sortOrder ?? nextSortOrder}
          error={errors.sortOrder}
          hint="Lower numbers appear first. Use 10, 20, 30… so you can insert items later."
        />
        <CheckField label="Active (show on public /faq)" name="active" defaultChecked={faq?.active ?? true} />
        <SubmitButton>{faq ? "Save question" : "Add question"}</SubmitButton>
      </section>
    </form>
  );
}
