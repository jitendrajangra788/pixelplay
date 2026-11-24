export const FREE_SHIPPING_CENTS = 5000;
export const FLAT_SHIPPING_CENTS = 695;

export const COUNTRIES = [
  ["US", "United States"],
  ["CA", "Canada"],
  ["GB", "United Kingdom"],
  ["IN", "India"],
  ["AU", "Australia"],
] as const;

export function shippingFor(subtotalCents: number) {
  return subtotalCents >= FREE_SHIPPING_CENTS ? 0 : FLAT_SHIPPING_CENTS;
}
