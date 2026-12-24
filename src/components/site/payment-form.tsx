"use client";

import { useActionState, useState } from "react";
import { initialState } from "@/lib/action-state";
import { confirmPayment } from "@/lib/actions/checkout";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";

type PayMethod = "upi" | "card" | "netbanking" | "wallet";

type RazorpaySuccess = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayInstance = {
  open: () => void;
  on: (event: string, callback: (response: { error?: { description?: string } }) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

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
  if (/^6/.test(number)) return "RuPay";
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

const methods: { id: PayMethod; label: string; hint: string }[] = [
  { id: "upi", label: "UPI", hint: "GPay · PhonePe · Paytm" },
  { id: "card", label: "Card", hint: "Visa · Mastercard · RuPay" },
  { id: "netbanking", label: "Netbanking", hint: "All major banks" },
  { id: "wallet", label: "Wallet", hint: "Demo wallet balance" },
];

const banks = ["HDFC Bank", "ICICI Bank", "SBI", "Axis Bank", "Kotak", "Yes Bank"];

export function PaymentForm({
  orderId,
  totalLabel,
  gatewayName = "A3 Pay",
  enabledMethods = ["upi", "card", "netbanking", "wallet"],
  razorpay = null,
}: {
  orderId: string;
  totalLabel: string;
  gatewayName?: string;
  enabledMethods?: PayMethod[];
  razorpay?: { customerName: string; email: string; phone: string } | null;
}) {
  const available = methods.filter((item) => enabledMethods.includes(item.id));
  const [state, action] = useActionState(confirmPayment, initialState);
  const [method, setMethod] = useState<PayMethod>(available[0]?.id ?? "card");
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [holder, setHolder] = useState("");
  const [upi, setUpi] = useState("");
  const [bank, setBank] = useState(banks[0]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [payError, setPayError] = useState("");
  const [payBusy, setPayBusy] = useState(false);

  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    if (!state.ok && state.message) setBusy(false);
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    (form.elements.namedItem("method") as HTMLInputElement).value = method;

    if (method === "upi") {
      if (!/^[\w.-]{2,}@[\w.-]{2,}$/.test(upi.trim())) {
        event.preventDefault();
        setError("Enter a valid UPI ID like name@oksbi.");
        return;
      }
      (form.elements.namedItem("brand") as HTMLInputElement).value = "UPI";
      const upiToken = upi.trim().replace(/[^A-Za-z0-9]/g, "");
      (form.elements.namedItem("last4") as HTMLInputElement).value = (upiToken.slice(-4) || "UPIX").padStart(4, "X").slice(-4);
    } else if (method === "card") {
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
      (form.elements.namedItem("brand") as HTMLInputElement).value = brandFor(card);
      (form.elements.namedItem("last4") as HTMLInputElement).value = card.slice(-4);
    } else if (method === "netbanking") {
      (form.elements.namedItem("brand") as HTMLInputElement).value = bank;
      (form.elements.namedItem("last4") as HTMLInputElement).value = "NB01";
    } else {
      (form.elements.namedItem("brand") as HTMLInputElement).value = "Demo Wallet";
      (form.elements.namedItem("last4") as HTMLInputElement).value = "WALL";
    }

    setError("");
    setBusy(true);
  }

  async function payWithRazorpay() {
    if (!razorpay || payBusy) return;
    setPayBusy(true);
    setPayError("");
    try {
      const created = await fetch("/api/payments/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      }).then((response) => response.json()) as {
        ok: boolean;
        message?: string;
        keyId?: string;
        razorpayOrderId?: string;
        amount?: number;
        currency?: string;
        orderCode?: string;
      };
      if (!created.ok || !created.keyId || !created.razorpayOrderId) {
        setPayError(created.message || "Could not start payment. Please try again.");
        setPayBusy(false);
        return;
      }
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setPayError("Payment window could not load. Check your connection and try again.");
        setPayBusy(false);
        return;
      }
      const rzp = new window.Razorpay({
        key: created.keyId,
        amount: created.amount,
        currency: created.currency || "INR",
        order_id: created.razorpayOrderId,
        name: "A3 IQ Puzzle",
        description: created.orderCode ? `Order ${created.orderCode}` : "Puzzle order",
        prefill: {
          name: razorpay.customerName,
          email: razorpay.email,
          contact: razorpay.phone,
        },
        theme: { color: "#b8962e" },
        modal: { ondismiss: () => setPayBusy(false) },
        handler: async (response: RazorpaySuccess) => {
          setPayError("Verifying your payment…");
          try {
            const verified = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            }).then((res) => res.json()) as { ok: boolean; message?: string; redirect?: string };
            if (verified.ok && verified.redirect) {
              window.location.href = verified.redirect;
              return;
            }
            setPayError(verified.message || "Payment verification failed. If money was deducted, your order will be confirmed automatically.");
          } catch {
            setPayError("Could not verify payment right now. Your order will be confirmed automatically if payment succeeded.");
          }
          setPayBusy(false);
        },
      });
      rzp.on("payment.failed", (response) => {
        setPayError(response.error?.description || "Payment failed. Please try another method.");
        setPayBusy(false);
      });
      rzp.open();
    } catch {
      setPayError("Could not start payment. Please try again.");
      setPayBusy(false);
    }
  }

  if (razorpay) {
    return (
      <div className="overflow-hidden rounded-[1.5rem] border border-[#d4af37]/20 bg-[#12100c] shadow-[0_24px_60px_-40px_rgba(201,162,39,0.12)]">
        <div className="flex flex-col gap-2 border-b border-[#d4af37]/20 bg-[#080808] px-4 py-4 text-[#fff] sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Razorpay secure payment</p>
            <p className="mt-1 text-sm text-white/80">UPI · Cards · Netbanking · Wallets</p>
          </div>
          <p className="shrink-0 text-lg font-semibold">{totalLabel}</p>
        </div>
        <div className="p-5 sm:p-6">
          {payError ? (
            <p className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300" role="alert">
              {payError}
            </p>
          ) : null}
          <button type="button" onClick={payWithRazorpay} disabled={payBusy} className={`${storeButtonClass} w-full`}>
            {payBusy ? "Opening secure payment…" : `Pay ${totalLabel} with Razorpay`}
          </button>
          <p className="mt-3 text-center text-xs text-neutral-500">
            256-bit encryption · You will be redirected to Razorpay to complete payment.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form action={action} onSubmit={onSubmit} className="overflow-hidden rounded-[1.5rem] border border-[#d4af37]/20 bg-[#12100c] shadow-[0_24px_60px_-40px_rgba(201,162,39,0.12)]">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="method" defaultValue={method} />
      <input type="hidden" name="brand" defaultValue="" />
      <input type="hidden" name="last4" defaultValue="" />

      <div className="flex flex-col gap-2 border-b border-[#d4af37]/20 bg-[#080808] px-4 py-4 text-[#fff] sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">{gatewayName}</p>
          <p className="mt-1 text-sm text-white/80">Secure payment gateway</p>
        </div>
        <p className="shrink-0 text-lg font-semibold">{totalLabel}</p>
      </div>

      <div className={`grid gap-2 border-b border-[#d4af37]/15 p-3 ${available.length > 2 ? "sm:grid-cols-4" : "sm:grid-cols-2"}`}>
        {available.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setMethod(item.id);
              setError("");
            }}
            className={`rounded-xl px-3 py-3 text-left transition ${
              method === item.id
                ? "bg-gradient-to-b from-[#e4c65a] to-[#b8962e] text-[#1a1408]"
                : "border border-[#d4af37]/15 bg-[#14110e] text-[#d7cfc2] hover:border-[#d4af37]/35 hover:bg-[#1a1612]"
            }`}
          >
            <span className="block text-sm font-semibold">{item.label}</span>
            <span className={`mt-0.5 block text-[11px] ${method === item.id ? "text-[#1a1408]/70" : "text-[#9a9080]"}`}>{item.hint}</span>
          </button>
        ))}
      </div>

      <div className="p-5 sm:p-6">
        {error || (state.message && !state.ok) ? (
          <p className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300" role="alert">
            {error || state.message}
          </p>
        ) : null}

        {method === "upi" ? (
          <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
            UPI ID
            <input
              value={upi}
              onChange={(event) => setUpi(event.target.value)}
              placeholder="yourname@oksbi"
              className={storeFieldClass}
              autoComplete="off"
            />
            <span className="text-xs font-normal text-neutral-500">Demo gateway — no real money is charged.</span>
          </label>
        ) : null}

        {method === "card" ? (
          <div className="grid gap-4">
            <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
              Name on card
              <input value={holder} onChange={(event) => setHolder(event.target.value)} autoComplete="cc-name" className={storeFieldClass} />
            </label>
            <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
              Card number
              <input
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="4111 1111 1111 1111"
                value={number}
                onChange={(event) => {
                  const next = digitsOnly(event.target.value).slice(0, 19);
                  setNumber(next.replace(/(\d{4})(?=\d)/g, "$1 ").trim());
                }}
                className={`${storeFieldClass} tracking-wider`}
              />
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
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
                  className={storeFieldClass}
                />
              </label>
              <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
                CVC
                <input
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  placeholder="123"
                  value={cvc}
                  onChange={(event) => setCvc(digitsOnly(event.target.value).slice(0, 4))}
                  className={storeFieldClass}
                />
              </label>
            </div>
            <p className="text-xs text-neutral-500">Card details stay in this browser and are never stored on the server.</p>
          </div>
        ) : null}

        {method === "netbanking" ? (
          <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
            Choose bank
            <select value={bank} onChange={(event) => setBank(event.target.value)} className={storeFieldClass}>
              {banks.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {method === "wallet" ? (
          <div className="rounded-2xl border border-[#d4af37]/20 bg-[#14110e] p-4">
            <p className="text-sm font-semibold text-[#f3eee4]">Demo Wallet</p>
            <p className="mt-1 text-sm text-[#b7aea0]">Available balance covers this order. Confirm to finish payment instantly.</p>
          </div>
        ) : null}

        <button className={`${storeButtonClass} mt-6 w-full`} disabled={busy}>
          {busy ? "Processing…" : `Pay ${totalLabel}`}
        </button>
        <p className="mt-3 text-center text-xs text-neutral-500">256-bit encryption · Demo gateway for this storefront</p>
      </div>
    </form>
  );
}
