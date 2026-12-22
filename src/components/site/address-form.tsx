"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { addAddress } from "@/lib/actions/account";
import { COUNTRIES, INDIA_STATES } from "@/lib/shipping";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";

export function AddressForm() {
  const [state, action] = useActionState(addAddress, initialState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} className="grid gap-4 rounded-2xl border border-[#d4af37]/20 bg-[#12100c] p-5 sm:p-6">
      {state.message ? (
        <p
          className={`rounded-2xl px-4 py-3 text-sm ${state.ok ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border border-rose-500/30 bg-rose-500/10 text-rose-300"}`}
          role="status"
        >
          {state.message}
        </p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Label" name="label" placeholder="Home / Office" error={errors.label} />
        <Field label="Full name" name="name" autoComplete="name" error={errors.name} />
        <Field label="Phone" name="phone" type="tel" autoComplete="tel" error={errors.phone} />
        <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
          Country
          <select name="country" defaultValue="IN" className={storeFieldClass}>
            {COUNTRIES.map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="sm:col-span-2">
          <Field label="Address" name="address1" autoComplete="address-line1" error={errors.address1} />
        </div>
        <div className="sm:col-span-2">
          <Field label="Apartment, suite (optional)" name="address2" autoComplete="address-line2" error={errors.address2} />
        </div>
        <Field label="City" name="city" autoComplete="address-level2" error={errors.city} />
        <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
          State / region
          <select name="region" defaultValue="" required className={storeFieldClass} aria-invalid={errors.region ? true : undefined}>
            <option value="" disabled>
              Select state
            </option>
            {INDIA_STATES.map((stateName) => (
              <option key={stateName} value={stateName}>
                {stateName}
              </option>
            ))}
          </select>
          {errors.region ? <span className="text-sm text-rose-400">{errors.region}</span> : null}
        </label>
        <Field label="Postal code" name="postalCode" autoComplete="postal-code" error={errors.postalCode} />
        <label className="flex cursor-pointer items-center gap-2.5 self-end pb-1 text-sm font-medium text-[#f3eee4]">
          <input type="checkbox" name="isDefault" value="1" className="h-4 w-4 rounded accent-[#c9a227]" />
          Use as my default checkout address
        </label>
      </div>
      <button className={`${storeButtonClass} w-fit`}>Save address</button>
    </form>
  );
}

function Field({ label, name, error, ...props }: { label: string; name: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
      {label}
      <input name={name} required={name !== "address2" && name !== "label"} className={storeFieldClass} aria-invalid={error ? true : undefined} {...props} />
      {error ? <span className="text-sm text-rose-400">{error}</span> : null}
    </label>
  );
}
