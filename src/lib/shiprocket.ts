import "server-only";

/**
 * Shiprocket courier API (apiv2.shiprocket.in).
 * Env: SHIPROCKET_EMAIL, SHIPROCKET_PASSWORD (an API user from Shiprocket → Settings → API),
 * SHIPROCKET_PICKUP (pickup location nickname, default "Primary").
 */
const BASE = "https://apiv2.shiprocket.in/v1/external";

let cachedToken: { token: string; expiresAt: number } | null = null;

export function shiprocketConfigured() {
  return Boolean(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);
}

async function token() {
  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.token;
  const response = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: process.env.SHIPROCKET_EMAIL, password: process.env.SHIPROCKET_PASSWORD }),
    cache: "no-store",
  });
  const data = (await response.json().catch(() => null)) as { token?: string; message?: string } | null;
  if (!response.ok || !data?.token) throw new Error(data?.message || "Shiprocket login failed — check the API user.");
  cachedToken = { token: data.token, expiresAt: Date.now() + 8 * 24 * 60 * 60 * 1000 };
  return data.token;
}

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    method: init?.method ?? (init?.body ? "POST" : "GET"),
    headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const data = (await response.json().catch(() => null)) as (T & { message?: string }) | null;
  if (response.status === 401) cachedToken = null;
  if (!response.ok || !data) {
    throw new Error(data?.message || `Shiprocket request failed (${response.status}).`);
  }
  return data;
}

export type ShiprocketOrderInput = {
  id: string;
  code: string;
  createdAt: Date;
  name: string;
  email: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  subTotalCents: number;
  weightGrams: number;
  items: { name: string; sku: string; units: number; priceCents: number }[];
};

function istStamp(date: Date) {
  const ist = new Date(date.getTime() + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 16).replace("T", " ");
}

export async function createShiprocketOrder(order: ShiprocketOrderInput) {
  const [first, ...rest] = order.name.trim().split(/\s+/);
  const data = await call<{ order_id?: number; shipment_id?: number; status?: string }>("/orders/create/adhoc", {
    body: {
      order_id: order.code,
      order_date: istStamp(order.createdAt),
      pickup_location: process.env.SHIPROCKET_PICKUP || "Primary",
      billing_customer_name: first || "Customer",
      billing_last_name: rest.join(" "),
      billing_address: order.address1,
      billing_address_2: order.address2,
      billing_city: order.city,
      billing_pincode: order.postalCode,
      billing_state: order.region,
      billing_country: order.country === "IN" || !order.country ? "India" : order.country,
      billing_email: order.email,
      billing_phone: order.phone.replace(/\D/g, "").slice(-10),
      shipping_is_billing: true,
      order_items: order.items.map((item) => ({
        name: item.name.slice(0, 100),
        sku: item.sku.slice(0, 50),
        units: item.units,
        selling_price: (item.priceCents / 100).toFixed(2),
      })),
      payment_method: "Prepaid",
      sub_total: (order.subTotalCents / 100).toFixed(2),
      length: Number(process.env.SHIPROCKET_LENGTH_CM || 20),
      breadth: Number(process.env.SHIPROCKET_BREADTH_CM || 15),
      height: Number(process.env.SHIPROCKET_HEIGHT_CM || 8),
      weight: Math.max(0.1, order.weightGrams / 1000),
    },
  });
  if (!data.shipment_id) throw new Error("Shiprocket did not return a shipment. Check the pickup location and address.");
  return { orderId: String(data.order_id ?? ""), shipmentId: String(data.shipment_id) };
}

export async function assignShiprocketAwb(shipmentId: string) {
  const data = await call<{
    awb_assign_status?: number;
    message?: string;
    response?: { data?: { awb_code?: string; courier_name?: string } };
  }>("/courier/assign/awb", { body: { shipment_id: shipmentId } });
  const awb = data.response?.data?.awb_code;
  if (!awb) throw new Error(data.message || "No courier could be assigned yet. Try again shortly.");
  return { awb, courier: data.response?.data?.courier_name || "Shiprocket" };
}

export async function generateShiprocketLabel(shipmentId: string) {
  const data = await call<{ label_url?: string }>("/courier/generate/label", { body: { shipment_id: [shipmentId] } });
  return data.label_url || "";
}

export async function requestShiprocketPickup(shipmentId: string) {
  await call("/courier/generate/pickup", { body: { shipment_id: [shipmentId] } });
}

export async function trackShiprocketAwb(awb: string) {
  const data = await call<{
    tracking_data?: {
      shipment_status?: number;
      track_url?: string;
      shipment_track?: { current_status?: string }[];
    };
  }>(`/courier/track/awb/${encodeURIComponent(awb)}`);
  const current = data.tracking_data?.shipment_track?.[0]?.current_status || "In transit";
  return {
    status: current,
    delivered: data.tracking_data?.shipment_status === 7 || /^delivered/i.test(current.trim()),
    trackUrl: data.tracking_data?.track_url || "",
  };
}

export function shiprocketTrackingUrl(awb: string) {
  return `https://shiprocket.co/tracking/${encodeURIComponent(awb)}`;
}
