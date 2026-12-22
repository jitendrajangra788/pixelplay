import "server-only";

import nodemailer from "nodemailer";
import { prisma } from "@/lib/db";
import { orderCode } from "@/lib/order-tracking";
import { formatMoney, siteUrl } from "@/lib/utils";

/**
 * Transactional email via SMTP env (SMTP_HOST, SMTP_PORT, SMTP_USER,
 * SMTP_PASS, MAIL_FROM). When SMTP is not configured, messages are logged
 * and skipped — the store keeps working exactly as before.
 */
function smtpConfigured() {
  return Boolean(process.env.SMTP_HOST);
}

export function mailConfigured() {
  return smtpConfigured();
}

function fromAddress() {
  return process.env.MAIL_FROM || process.env.SMTP_FROM || "A3 IQ Puzzle <no-reply@a3iqpuzzle.com>";
}

async function transporter() {
  const port = Number(process.env.SMTP_PORT || "587");
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number.isFinite(port) ? port : 587,
    secure: port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || "" }
      : undefined,
  });
}

export async function sendMail(input: {
  to: string;
  subject: string;
  text: string;
}): Promise<boolean> {
  if (!input.to) return false;
  if (!smtpConfigured()) {
    console.info(`[mail:skipped-no-smtp] to=${input.to} subject="${input.subject}"`);
    return false;
  }
  try {
    await transporter().then((mail) =>
      mail.sendMail({ from: fromAddress(), to: input.to, subject: input.subject, text: input.text }),
    );
    return true;
  } catch (error) {
    console.error("[mail:failed]", error);
    return false;
  }
}

type MailOrder = {
  id: string;
  email: string;
  shippingName: string;
  totalCents: number;
  trackingCode?: string;
  carrier?: string;
  trackingUrl?: string;
  items?: { title: string; quantity: number; priceCents: number }[];
};

export async function sendOrderConfirmationEmail(order: MailOrder) {
  const lines = (order.items ?? []).map(
    (item) => `- ${item.quantity} × ${item.title} — ${formatMoney(item.priceCents * item.quantity)}`,
  );
  const text = [
    `Hi ${order.shippingName || "there"},`,
    ``,
    `Your payment is confirmed. Order ${orderCode(order.id)} is being prepared.`,
    ...lines,
    `Total paid: ${formatMoney(order.totalCents)}`,
    ``,
    `Track your order anytime in your account: ${siteUrl()}/account/orders`,
    `Questions? Just reply to this email or reach us from ${siteUrl()}/contact.`,
    ``,
    `Thanks for shopping with A3 IQ Puzzle.`,
  ].join("\n");
  return sendMail({ to: order.email, subject: `Order ${orderCode(order.id)} confirmed — A3 IQ Puzzle`, text });
}

export async function sendOrderShippedEmail(order: MailOrder) {
  const trackingLines = [
    order.carrier ? `Carrier: ${order.carrier}` : "",
    order.trackingCode ? `Tracking ID: ${order.trackingCode}` : "",
    order.trackingUrl ? `Track here: ${order.trackingUrl}` : "",
  ].filter(Boolean);
  const text = [
    `Hi ${order.shippingName || "there"},`,
    ``,
    `Good news — order ${orderCode(order.id)} has shipped!`,
    ...trackingLines,
    ``,
    `You can also follow progress in your account: ${siteUrl()}/account/orders`,
  ].join("\n");
  return sendMail({ to: order.email, subject: `Order ${orderCode(order.id)} shipped — A3 IQ Puzzle`, text });
}

export async function sendOrderPackingEmail(order: MailOrder) {
  const text = [
    `Hi ${order.shippingName || "there"},`,
    ``,
    `Order ${orderCode(order.id)} is being packed right now. We'll email tracking details as soon as it ships.`,
    ``,
    `Follow progress in your account: ${siteUrl()}/account/orders`,
  ].join("\n");
  return sendMail({ to: order.email, subject: `Order ${orderCode(order.id)} is being packed — A3 IQ Puzzle`, text });
}

export async function sendOrderDeliveredEmail(order: MailOrder) {
  const text = [
    `Hi ${order.shippingName || "there"},`,
    ``,
    `Order ${orderCode(order.id)} has been delivered. We hope you enjoy the puzzle!`,
    ``,
    `Loved it? A quick review helps other puzzlers: ${siteUrl()}/account/orders`,
    `Anything wrong with the package? Reply to this email and we'll sort it out.`,
  ].join("\n");
  return sendMail({ to: order.email, subject: `Order ${orderCode(order.id)} delivered — A3 IQ Puzzle`, text });
}

export async function sendOrderCancelledEmail(order: MailOrder) {
  const text = [
    `Hi ${order.shippingName || "there"},`,
    ``,
    `Order ${orderCode(order.id)} has been cancelled.`,
    `If you already paid, any refund is processed back to your original payment method.`,
    ``,
    `Questions? Reach us from ${siteUrl()}/contact.`,
  ].join("\n");
  return sendMail({ to: order.email, subject: `Order ${orderCode(order.id)} cancelled — A3 IQ Puzzle`, text });
}

export async function sendRefundEmail(order: MailOrder & { refundCents: number }) {
  const text = [
    `Hi ${order.shippingName || "there"},`,
    ``,
    `We've issued a refund of ${formatMoney(order.refundCents)} for order ${orderCode(order.id)}.`,
    `It usually reaches your original payment method within 5–7 working days.`,
    ``,
    `Questions? Reach us from ${siteUrl()}/contact.`,
  ].join("\n");
  return sendMail({ to: order.email, subject: `Refund for order ${orderCode(order.id)} — A3 IQ Puzzle`, text });
}

export async function sendRestockEmail(email: string, puzzleName: string, slug: string) {
  const text = [
    `Good news! The puzzle you asked about is back in stock.`,
    ``,
    `${puzzleName} is available again: ${siteUrl()}/puzzles/${slug}`,
    ``,
    `Stock moves fast — order soon if you want one.`,
  ].join("\n");
  return sendMail({ to: email, subject: `${puzzleName} is back in stock — A3 IQ Puzzle`, text });
}

export async function sendLowStockAlert(puzzle: { name: string; stockQty: number; lowStockAt: number }) {
  const setting = await prisma.setting.findUnique({
    where: { id: "site" },
    select: { orderNotifyEmail: true },
  });
  const to = setting?.orderNotifyEmail || process.env.ORDER_NOTIFY_EMAIL || "";
  if (!to) return false;
  const text = [
    `Low stock alert from your A3 IQ Puzzle store.`,
    ``,
    `${puzzle.name}: ${puzzle.stockQty} left (alert threshold ${puzzle.lowStockAt}).`,
    `Restock from Inventory: ${siteUrl()}/admin/inventory`,
  ].join("\n");
  return sendMail({ to, subject: `Low stock: ${puzzle.name} (${puzzle.stockQty} left)`, text });
}
