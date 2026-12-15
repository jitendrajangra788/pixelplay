"use client";

import { useActionState } from "react";
import { createFaq, updateFaq } from "@/lib/actions/faqs";
import { initialState } from "@/lib/action-state";
import { CheckField, FormStatus, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { AdminFormCard, AdminFormStack } from "@/components/admin/list-ui";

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
      <AdminFormStack>
        <FormStatus state={state} />
        <AdminFormCard title="Question & answer" description="Active FAQs public /faq pe dikhti hain.">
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
            rows={5}
            defaultValue={faq?.answer}
            error={errors.answer}
            required
            maxLength={2000}
          />
          <div className="grid gap-2.5 sm:grid-cols-[8rem_1fr] sm:items-end">
            <TextField
              label="Sort order"
              name="sortOrder"
              type="number"
              min={0}
              defaultValue={faq?.sortOrder ?? nextSortOrder}
              error={errors.sortOrder}
              hint="Chhota number pehle"
            />
            <CheckField label="Active (show on /faq)" name="active" defaultChecked={faq?.active ?? true} />
          </div>
          <SubmitButton>{faq ? "Save question" : "Add question"}</SubmitButton>
        </AdminFormCard>
      </AdminFormStack>
    </form>
  );
}
