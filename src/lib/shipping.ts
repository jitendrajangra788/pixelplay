export const FREE_SHIPPING_CENTS = 420000;
export const FLAT_SHIPPING_CENTS = 49900;

export const COUNTRIES = [
  ["IN", "India"],
  ["US", "United States"],
  ["CA", "Canada"],
  ["GB", "United Kingdom"],
  ["AU", "Australia"],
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
