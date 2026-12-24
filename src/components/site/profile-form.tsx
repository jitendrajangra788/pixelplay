"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { initialState } from "@/lib/action-state";
import { updateProfile } from "@/lib/actions/account";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";

export function ProfileForm({
  defaults,
}: {
  defaults: { name: string; email: string; phone: string; address: string };
}) {
  const router = useRouter();
  const [state, action] = useActionState(updateProfile, initialState);

  useEffect(() => {
    if (state !== initialState && state.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={action} className="grid max-w-xl gap-4 rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-5">
      {state.message ? (
        <p
          className={`rounded-xl border px-4 py-3 text-sm ${
            state.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-rose-500/30 bg-rose-500/10 text-rose-300"
          }`}
        >
          {state.message}
        </p>
      ) : null}
      <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
        Email
        <input value={defaults.email} disabled className={`${storeFieldClass} bg-[#14110e] text-[#9a9080]`} />
      </label>
      <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
        Name
        <input name="name" defaultValue={defaults.name} required className={storeFieldClass} />
        {state.fieldErrors?.name ? <span className="text-rose-600">{state.fieldErrors.name}</span> : null}
      </label>
      <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
        Phone
        <input name="phone" type="tel" defaultValue={defaults.phone} required className={storeFieldClass} />
        {state.fieldErrors?.phone ? <span className="text-rose-600">{state.fieldErrors.phone}</span> : null}
      </label>
      <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
        Address
        <textarea name="address" rows={3} defaultValue={defaults.address} required className={storeFieldClass} />
        {state.fieldErrors?.address ? <span className="text-rose-600">{state.fieldErrors.address}</span> : null}
      </label>
      <button className={storeButtonClass}>Save profile</button>
    </form>
  );
}
