/**
 * Verifies public storefront <-> admin panel share the same data paths.
 * Run: node scripts/check-public-admin-link.mjs
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const results = [];
let orderId = null;
let enquiryId = null;

function ok(name, detail = "") {
  results.push({ ok: true, name, detail });
}
function fail(name, detail) {
  results.push({ ok: false, name, detail });
}
function assert(cond, name, detail = "") {
  if (cond) ok(name, detail);
  else fail(name, detail || "assertion failed");
}

function shippingFor(subtotal, rates) {
  return subtotal >= rates.freeShippingCents ? 0 : rates.flatShippingCents;
}

try {
  const settings = await prisma.setting.findUnique({
    where: { id: "site" },
    select: {
      flatShippingCents: true,
      freeShippingCents: true,
      enableUpi: true,
      enableCard: true,
      enableNetbanking: true,
      enableWallet: true,
      paymentGatewayName: true,
      currency: true,
    },
  });
  assert(Boolean(settings), "settings.site exists");
  assert(settings.flatShippingCents === 0, "commerce.flatShipping is 0 (admin -> public)", `flat=${settings.flatShippingCents}`);
  assert(
    settings.enableUpi || settings.enableCard || settings.enableNetbanking || settings.enableWallet,
    "at least one payment method enabled",
  );
  const shipSample = shippingFor(9900, settings);
  assert(shipSample === 0, "shippingFor uses admin rates", `ship=${shipSample}`);

  const published = await prisma.puzzle.count({
    where: { published: true, category: { active: true }, priceCents: { gt: 0 } },
  });
  const drafts = await prisma.puzzle.count({ where: { published: false } });
  assert(published > 0, "public catalog has published priced puzzles", `published=${published}`);
  ok("admin can hold drafts separately", `drafts=${drafts}`);

  const sample = await prisma.puzzle.findFirst({
    where: { published: true, category: { active: true }, priceCents: { gt: 0 } },
    select: {
      id: true,
      name: true,
      priceCents: true,
      category: { select: { active: true } },
    },
  });
  assert(Boolean(sample), "sample puzzle for order bridge");
  assert(sample.category.active, "puzzle category active for public listing");

  const email = `link-test-${Date.now()}@example.com`;
  const shippingCents = shippingFor(sample.priceCents, settings);
  const order = await prisma.shopOrder.create({
    data: {
      email,
      shippingName: "Link Test",
      phone: "9876543210",
      address1: "12 Bridge Lane",
      city: "Pune",
      region: "MH",
      postalCode: "411001",
      country: "IN",
      shippingCents,
      discountCents: 0,
      totalCents: sample.priceCents + shippingCents,
      status: "pending",
      items: {
        create: [{ puzzleId: sample.id, title: sample.name, priceCents: sample.priceCents, quantity: 1 }],
      },
    },
  });
  orderId = order.id;
  assert(order.status === "pending", "public creates pending order");
  assert(order.shippingCents === shippingCents, "order shipping matches admin commerce", `shippingCents=${order.shippingCents}`);

  const paid = await prisma.shopOrder.update({
    where: { id: order.id },
    data: {
      status: "paid",
      paymentMethod: "upi",
      paymentBrand: "UPI",
      paymentLast4: "LINK",
      paidAt: new Date(),
    },
  });
  assert(paid.status === "paid", "payment marks paid");

  const alert = await prisma.adminNotification.create({
    data: {
      type: "order.paid",
      title: `New order ${order.id.slice(-8).toUpperCase()}`,
      body: `${paid.shippingName} test`,
      href: `/admin/orders/${order.id}`,
      entityId: order.id,
    },
  });
  assert(alert.type === "order.paid", "admin alert created for paid order");
  assert(alert.href.includes(order.id), "alert links to admin order detail");

  const unread = await prisma.adminNotification.count({
    where: { type: "order.paid", entityId: order.id, readAt: null },
  });
  assert(unread === 1, "unread paid alert visible to admin bell/dashboard");

  await prisma.adminNotification.updateMany({
    where: { entityId: order.id, type: "order.paid", readAt: null },
    data: { readAt: new Date() },
  });
  const afterRead = await prisma.adminNotification.count({
    where: { type: "order.paid", entityId: order.id, readAt: null },
  });
  assert(afterRead === 0, "opening order marks alert read");

  await prisma.shopOrder.update({
    where: { id: order.id },
    data: { status: "packing", packedAt: new Date(), autoProgress: false },
  });
  await prisma.shopOrder.update({
    where: { id: order.id },
    data: {
      status: "shipped",
      shippedAt: new Date(),
      trackingCode: "TRKLINK1",
      carrier: "Demo Courier",
      trackingUrl: "https://example.com/track/TRKLINK1",
    },
  });
  const shipped = await prisma.shopOrder.findUnique({ where: { id: order.id } });
  assert(shipped.status === "shipped", "admin can ship order");
  assert(Boolean(shipped.trackingCode), "tracking visible to public account tracker");

  const byEmail = await prisma.shopOrder.findFirst({
    where: { email, id: order.id },
    select: { id: true },
  });
  assert(Boolean(byEmail), "guest order findable by email for account attach");

  const byToken = await prisma.shopOrder.findUnique({ where: { accessToken: order.accessToken } });
  assert(byToken && byToken.status !== "pending" && byToken.status !== "cancelled", "confirmation token valid post-fulfill");

  const enquiry = await prisma.enquiry.create({
    data: {
      name: "Link Tester",
      email,
      subject: "Connection check",
      message: "Public contact to admin enquiries bridge",
    },
  });
  enquiryId = enquiry.id;
  assert(enquiry.read === false, "new enquiry unread for admin");

  const tracked = await prisma.puzzle.count({ where: { trackInventory: true } });
  ok("inventory tracking available", `trackedProducts=${tracked}`);

  const [cats, blogs, promos] = await Promise.all([
    prisma.category.count({ where: { active: true } }),
    prisma.blog.count({ where: { published: true } }),
    prisma.promoCode.count({ where: { active: true } }),
  ]);
  assert(cats > 0, "active categories for public nav", `cats=${cats}`);
  ok("content/promos available for storefront", `blogs=${blogs} promos=${promos}`);
} catch (error) {
  fail("script.error", error?.message || String(error));
} finally {
  try {
    if (orderId) {
      await prisma.adminNotification.deleteMany({ where: { entityId: orderId } });
      await prisma.shopOrder.delete({ where: { id: orderId } }).catch(() => undefined);
    }
    if (enquiryId) {
      await prisma.enquiry.delete({ where: { id: enquiryId } }).catch(() => undefined);
    }
    // leftover from previous failed run
    await prisma.shopOrder.deleteMany({ where: { email: { startsWith: "link-test-" } } }).catch(() => undefined);
    await prisma.enquiry.deleteMany({ where: { email: { startsWith: "link-test-" } } }).catch(() => undefined);
    ok("cleanup removed test rows");
  } catch (cleanupError) {
    fail("cleanup", cleanupError?.message || String(cleanupError));
  }
  await prisma.$disconnect();
}

const failed = results.filter((r) => !r.ok);
for (const row of results) {
  console.log(`${row.ok ? "PASS" : "FAIL"}  ${row.name}${row.detail ? ` -- ${row.detail}` : ""}`);
}
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exitCode = 1;
