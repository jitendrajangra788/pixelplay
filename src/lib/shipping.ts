export const FREE_SHIPPING_CENTS = 420000;
export const FLAT_SHIPPING_CENTS = 49900;

export const COUNTRIES = [
  ["IN", "India"],
  ["US", "United States"],
  ["CA", "Canada"],
  ["GB", "United Kingdom"],
  ["AU", "Australia"],
] as const;

export function shippingFor(subtotalCents: number) {
  return subtotalCents >= FREE_SHIPPING_CENTS ? 0 : FLAT_SHIPPING_CENTS;
}
