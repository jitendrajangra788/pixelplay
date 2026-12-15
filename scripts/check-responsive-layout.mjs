/**
 * Puppeteer layout smoke: mobile / tablet / desktop overflow + JS errors.
 * Usage: node scripts/check-responsive-layout.mjs [baseUrl]
 */
const base = (process.argv[2] || "https://pixelplay-ypbz.vercel.app").replace(/\/$/, "");

const paths = [
  "/",
  "/puzzles",
  "/puzzles/safe-cracker-40",
  "/cart",
  "/checkout",
  "/faq",
  "/blog",
  "/gallery",
  "/videos",
  "/contact",
  "/about",
  "/account/login",
  "/categories",
  "/wishlist",
  "/search?q=lock",
  "/how-to-play",
  "/shipping",
  "/admin/login",
];

let puppeteer;
try {
  puppeteer = (await import("puppeteer")).default;
} catch {
  try {
    puppeteer = (await import("puppeteer-core")).default;
  } catch {
    console.error("NO_PUPPETEER — install puppeteer to run layout checks");
    process.exit(2);
  }
}

const browser = await puppeteer.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

async function check(width, height, label) {
  const page = await browser.newPage();
  await page.setViewport({
    width,
    height,
    isMobile: width < 500,
    hasTouch: width < 500,
    deviceScaleFactor: width < 500 ? 2 : 1,
  });

  const rows = [];
  for (const path of paths) {
    const errors = [];
    page.removeAllListeners("pageerror");
    page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 140)));
    try {
      const res = await page.goto(`${base}${path}`, {
        waitUntil: "domcontentloaded",
        timeout: 45000,
      });
      await new Promise((r) => setTimeout(r, 350));
      const layout = await page.evaluate(() => {
        const doc = document.documentElement;
        const body = document.body;
        const cw = doc.clientWidth;
        const sw = Math.max(doc.scrollWidth, body.scrollWidth);
        const offenders = [];
        for (const el of document.querySelectorAll("body *")) {
          const r = el.getBoundingClientRect();
          if (r.width > cw + 12) {
            offenders.push({
              tag: el.tagName,
              w: Math.round(r.width),
              cls: String(el.className || "").slice(0, 48),
            });
          }
        }
        offenders.sort((a, b) => b.w - a.w);
        return { cw, sw, overflow: sw > cw + 2, offenders: offenders.slice(0, 3) };
      });
      rows.push({ path, status: res?.status() ?? 0, ...layout, jsErrors: errors });
    } catch (e) {
      rows.push({
        path,
        status: 0,
        overflow: true,
        error: String(e.message || e).slice(0, 120),
        jsErrors: errors,
      });
    }
  }
  await page.close();

  console.log(`\n== ${label} ${width}x${height} ==`);
  let fail = 0;
  for (const r of rows) {
    const bad =
      Boolean(r.overflow) ||
      Boolean(r.jsErrors?.length) ||
      !r.status ||
      r.status >= 500 ||
      Boolean(r.error);
    if (bad) fail += 1;
    const bits = [
      `${r.status || "err"}`,
      `overflow=${Boolean(r.overflow)}`,
      r.jsErrors?.length ? `js=${r.jsErrors[0]}` : "",
      r.error || "",
      r.offenders?.[0] ? `wide=${r.offenders[0].tag}:${r.offenders[0].w}` : "",
    ].filter(Boolean);
    console.log(`${bad ? "FAIL" : "PASS"}  ${r.path} — ${bits.join(" · ")}`);
  }
  console.log(`${label}_FAILS=${fail}/${rows.length}`);
  return fail;
}

const fails =
  (await check(390, 844, "MOBILE")) +
  (await check(768, 1024, "TABLET")) +
  (await check(1280, 800, "DESKTOP"));

await browser.close();
console.log(`\nTOTAL_LAYOUT_FAILS=${fails}`);
process.exit(fails > 0 ? 1 : 0);
