"use client";

import { useActionState } from "react";
import { createFaq, updateFaq } from "@/lib/actions/faqs";
import { initialState } from "@/lib/action-state";
import { CheckField, FormStatus, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { AdminFormAside, AdminFormCard, AdminFormMain, AdminFormStack } from "@/components/admin/list-ui";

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
    <form action={action}>
      {faq ? <input type="hidden" name="id" value={faq.id} /> : null}
      <FormStatus state={state} className="mb-4" />
      <AdminFormStack cols={2} layout="studio">
        <AdminFormMain>
          <AdminFormCard
            title="Question & answer"
            description="Active FAQs appear on the public /faq page."
            tone="accent"
          >
            <TextField
              label="Question"
              name="question"
              defaultValue={faq?.question}
              error={errors.question}
              required
              maxLength={200}
            />
            <TextArea
              label="Answer"
              name="answer"
              rows={6}
              defaultValue={faq?.answer}
              error={errors.answer}
              required
              maxLength={2000}
            />
          </AdminFormCard>
        </AdminFormMain>
        <AdminFormAside>
          <AdminFormCard title="Display">
            <TextField
              label="Sort order"
              name="sortOrder"
              type="number"
              min={0}
              defaultValue={faq?.sortOrder ?? nextSortOrder}
              error={errors.sortOrder}
              hint="Lower numbers appear first"
            />
            <div className="rounded-xl border border-neutral-100 bg-[#fafafa] px-3 py-2.5 [&_label]:w-full [&_label]:justify-between">
              <CheckField label="Active on /faq" name="active" defaultChecked={faq?.active ?? true} />
            </div>
            <SubmitButton>{faq ? "Save question" : "Add question"}</SubmitButton>
          </AdminFormCard>
        </AdminFormAside>
      </AdminFormStack>
    </form>
  );
}
