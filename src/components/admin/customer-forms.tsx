"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { setCustomerDisabled, updateCustomerNote, updateCustomerTags } from "@/lib/actions/customers-admin";
import { FormError, SubmitButton, TextArea, TextField } from "@/components/admin/fields";
import { buttonClass } from "@/lib/styles";

export function CustomerNoteForm({ id, adminNote }: { id: string; adminNote: string }) {
  const [state, action] = useActionState(updateCustomerNote, initialState);
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="id" value={id} />
      <FormError message={state.ok ? undefined : state.message} />
      {state.ok && state.message ? <p className="text-sm text-emerald-300">{state.message}</p> : null}
      <TextArea label="Internal note" name="adminNote" rows={4} defaultValue={adminNote} error={state.fieldErrors?.adminNote} />
      <SubmitButton>Save note</SubmitButton>
    </form>
  );
}

export function CustomerTagsForm({ id, tags }: { id: string; tags: string }) {
  const [state, action] = useActionState(updateCustomerTags, initialState);
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="id" value={id} />
      <FormError message={state.ok ? undefined : state.message} />
      {state.ok && state.message ? <p className="text-sm text-emerald-300">{state.message}</p> : null}
      <TextField
        label="Tags"
        name="tags"
        defaultValue={tags}
        error={state.fieldErrors?.tags}
        placeholder="vip, wholesale, puzzle-club"
      />
      <p className="text-xs text-muted">Comma-separated. Stored lowercase.</p>
      <SubmitButton>Save tags</SubmitButton>
    </form>
  );
}

export function CustomerDisableForm({ id, disabled }: { id: string; disabled: boolean }) {
  const [state, action] = useActionState(setCustomerDisabled, initialState);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="disabled" value={disabled ? "false" : "true"} />
      <button type="submit" className={buttonClass}>
        {disabled ? "Enable account" : "Disable account"}
      </button>
      {state.message ? <span className={`text-xs ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</span> : null}
    </form>
  );
}
