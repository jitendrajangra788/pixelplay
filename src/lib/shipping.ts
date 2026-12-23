import { formatMoney } from "@/lib/utils";

export const FREE_SHIPPING_CENTS = 420000;
/** Default off — set a flat rate in Admin → Commerce when you want to charge shipping. */
export const FLAT_SHIPPING_CENTS = 0;

export const COUNTRIES = [
  ["IN", "India"],
  ["US", "United States"],
  ["CA", "Canada"],
  ["GB", "United Kingdom"],
  ["AU", "Australia"],
] as const;

/** Indian states & union territories for checkout */
export const INDIA_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;

export type ShippingRates = {
  freeShippingCents: number;
  flatShippingCents: number;
};

export function defaultShippingRates(): ShippingRates {
  return {
    freeShippingCents: FREE_SHIPPING_CENTS,
    flatShippingCents: FLAT_SHIPPING_CENTS,
  };
}

export function shippingFor(subtotalCents: number, rates: ShippingRates = defaultShippingRates()) {
  return subtotalCents >= rates.freeShippingCents ? 0 : rates.flatShippingCents;
}

export function shipsFreeAlways(rates: ShippingRates) {
  return rates.flatShippingCents <= 0;
}

/** Short qualifier such as "over ₹4,200" or "on every order"; every storefront shipping message builds on this. */
export function freeShippingQualifier(rates: ShippingRates) {
  return shipsFreeAlways(rates) ? "on every order" : `over ${formatMoney(rates.freeShippingCents)}`;
}

export function freeShippingNote(rates: ShippingRates) {
  return `Free shipping ${freeShippingQualifier(rates)}`;
}

export function shippingPolicySummary(rates: ShippingRates) {
  return shipsFreeAlways(rates)
    ? "Shipping is free on every order."
    : `Shipping is free on orders of ${formatMoney(rates.freeShippingCents)} or more. Smaller orders include a flat ${formatMoney(rates.flatShippingCents)} fee, shown before you pay.`;
}
