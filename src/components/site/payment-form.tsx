"use client";

import { useState } from "react";
import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { confirmPayment } from "@/lib/actions/checkout";
import { storeButtonClass } from "@/lib/styles";

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

function luhn(number: string) {
  let sum = 0;
  let alt = false;
  for (let index = number.length - 1; index >= 0; index -= 1) {
    let digit = Number(number[index]);
    if (alt) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    alt = !alt;
  }
  return number.length >= 13 && number.length <= 19 && sum % 10 === 0;
}

function brandFor(number: string) {
  if (/^3[47]/.test(number)) return "American Express";
  if (/^4/.test(number)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(number)) return "Mastercard";
  return "Card";
}

function expiryValid(value: string) {
  const match = value.match(/^(\d{2})\/(\d{2})$/);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  const end = new Date(year, month, 0, 23, 59, 59);
  return end > new Date();
}

export function PaymentForm({ orderId, totalLabel }: { orderId: string; totalLabel: string }) {
  const [state, action] = useActionState(confirmPayment, initialState);
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [holder, setHolder] = useState("");
  const [error, setError] = useState("");

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    const card = digitsOnly(number);
    const code = digitsOnly(cvc);
    const amex = brandFor(card) === "American Express";
    if (holder.trim().length < 2 || !luhn(card) || !expiryValid(expiry) || code.length !== (amex ? 4 : 3)) {
      event.preventDefault();
      if (holder.trim().length < 2) setError("Enter the name on the card.");
      else if (!luhn(card)) setError("Enter a valid card number.");
      else if (!expiryValid(expiry)) setError("Enter a future expiry as MM/YY.");
      else setError(amex ? "Enter the 4-digit security code." : "Enter the 3-digit security code.");
      return;
    }
    const form = event.currentTarget;
    (form.elements.namedItem("brand") as HTMLInputElement).value = brandFor(card);
    (form.elements.namedItem("last4") as HTMLInputElement).value = card.slice(-4);
    setError("");
  }

  return (
    <form action={action} onSubmit={onSubmit} className="rounded-3xl border border-[#e7e9f2] bg-white p-5 sm:p-6">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="brand" defaultValue="" />
      <input type="hidden" name="last4" defaultValue="" />
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-semibold text-[#172044]">Pay with card</h2>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#5125D5]">Secure checkout</p>
      </div>
      <p className="mt-2 text-sm text-[#5d6b88]">Visa, Mastercard, and American Express. The full card number and security code stay in this browser and are not saved.</p>
      {error || state.message ? <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error || state.message}</p> : null}
      <div className="mt-5 grid gap-4">
        <label className="grid gap-1 text-sm font-medium text-[#172044]">
          Name on card
          <input value={holder} onChange={(event) => setHolder(event.target.value)} autoComplete="cc-name" className="w-full rounded-2xl border border-[#e4e7f2] px-4 py-3 text-sm outline-none focus:border-[#5125D5]" />
        </label>
        <label className="grid gap-1 text-sm font-medium text-[#172044]">
          Card number
          <input
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="1234 1234 1234 1234"
            value={number}
            onChange={(event) => {
              const next = digitsOnly(event.target.value).slice(0, 19);
              setNumber(next.replace(/(\d{4})(?=\d)/g, "$1 ").trim());
            }}
            className="w-full rounded-2xl border border-[#e4e7f2] px-4 py-3 text-sm tracking-wider outline-none focus:border-[#5125D5]"
          />
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="grid gap-1 text-sm font-medium text-[#172044]">
            Expiry
            <input
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM/YY"
              value={expiry}
              onChange={(event) => {
                const next = digitsOnly(event.target.value).slice(0, 4);
                setExpiry(next.length > 2 ? `${next.slice(0, 2)}/${next.slice(2)}` : next);
              }}
              className="w-full rounded-2xl border border-[#e4e7f2] px-4 py-3 text-sm outline-none focus:border-[#5125D5]"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-[#172044]">
            CVC
            <input
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder="123"
              value={cvc}
              onChange={(event) => setCvc(digitsOnly(event.target.value).slice(0, 4))}
              className="w-full rounded-2xl border border-[#e4e7f2] px-4 py-3 text-sm outline-none focus:border-[#5125D5]"
            />
          </label>
        </div>
      </div>
      <button className={`${storeButtonClass} mt-6 w-full`}>Pay {totalLabel}</button>
    </form>
  );
}
