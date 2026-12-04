"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { updateProfile } from "@/lib/actions/account";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";

export function ProfileForm({
  defaults,
}: {
  defaults: { name: string; email: string; phone: string; address: string };
}) {
  const [state, action] = useActionState(updateProfile, initialState);

  return (
    <form action={action} className="grid max-w-xl gap-4 rounded-2xl border border-neutral-200 bg-white p-5">
      {state.message ? (
        <p
          className={`rounded-xl border px-4 py-3 text-sm ${
            state.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {state.message}
        </p>
      ) : null}
      <label className="grid gap-1 text-sm font-medium text-black">
        Email
        <input value={defaults.email} disabled className={`${storeFieldClass} bg-neutral-50 text-neutral-500`} />
      </label>
      <label className="grid gap-1 text-sm font-medium text-black">
        Name
        <input name="name" defaultValue={defaults.name} required className={storeFieldClass} />
        {state.fieldErrors?.name ? <span className="text-rose-600">{state.fieldErrors.name}</span> : null}
      </label>
      <label className="grid gap-1 text-sm font-medium text-black">
        Phone
        <input name="phone" type="tel" defaultValue={defaults.phone} required className={storeFieldClass} />
        {state.fieldErrors?.phone ? <span className="text-rose-600">{state.fieldErrors.phone}</span> : null}
      </label>
      <label className="grid gap-1 text-sm font-medium text-black">
        Address
        <textarea name="address" rows={3} defaultValue={defaults.address} required className={storeFieldClass} />
        {state.fieldErrors?.address ? <span className="text-rose-600">{state.fieldErrors.address}</span> : null}
      </label>
      <button className={storeButtonClass}>Save profile</button>
    </form>
  );
}
