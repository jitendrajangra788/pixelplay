"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { FormStatus, SelectField, TextArea, TextField } from "@/components/admin/fields";
import { initialState } from "@/lib/action-state";
import { sendSegmentCampaign } from "@/lib/actions/customers-admin";
import { buttonClass, ghostButtonClass } from "@/lib/styles";

export function CampaignForm({
  audiences,
  defaultAudience,
  mailReady,
}: {
  audiences: { id: string; label: string; count: number }[];
  defaultAudience: string;
  mailReady: boolean;
}) {
  const [state, action] = useActionState(sendSegmentCampaign, initialState);
  const [audience, setAudience] = useState(defaultAudience);
  const count = audiences.find((item) => item.id === audience)?.count ?? 0;
  const errors = state.fieldErrors ?? {};

  return (
    <form
      action={action}
      className="grid gap-3.5"
      onSubmit={(event) => {
        const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        if (submitter?.value === "send" && !window.confirm(`Send this email to ${count} people now?`)) event.preventDefault();
      }}
    >
      <FormStatus state={state} />
      {!mailReady ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Email isn&apos;t connected yet. Add <code>SMTP_HOST</code>, <code>SMTP_USER</code>, <code>SMTP_PASS</code> and{" "}
          <code>MAIL_FROM</code> to the server <code>.env</code> to send campaigns.
        </p>
      ) : null}
      <SelectField label="Send to" name="audience" value={audience} onChange={(event) => setAudience(event.target.value)}>
        {audiences.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label} ({item.count})
          </option>
        ))}
      </SelectField>
      <TextField label="Subject" name="subject" placeholder="New puzzles just landed 🧩" error={errors.subject} maxLength={150} />
      <TextArea
        label="Message"
        name="message"
        rows={9}
        error={errors.message}
        hint="Plain text. {name} becomes the customer's first name. An unsubscribe line is added automatically."
        placeholder={"Hi {name},\n\nWe just added three new expert-level puzzles…"}
      />
      <div className="flex flex-wrap items-center gap-2">
        <SendButton value="test" className={ghostButtonClass} label="Send test to me" />
        <SendButton value="send" className={buttonClass} label={`Send to ${count}`} disabled={!count} />
      </div>
    </form>
  );
}

function SendButton({ value, label, className, disabled }: { value: string; label: string; className: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name="mode" value={value} className={className} disabled={pending || disabled}>
      {pending ? "Sending…" : label}
    </button>
  );
}
