/**
 * HTTP + layout checks for public pages at mobile/desktop mindsets.
 * Usage: node scripts/check-responsive.mjs [baseUrl]
 */
const base = (process.argv[2] || "https://pixelplay-ypbz.vercel.app").replace(/\/$/, "");

const pages = [
  "/",
  "/puzzles",
  "/categories",
  "/cart",
  "/checkout",
  "/wishlist",
  "/blog",
  "/faq",
  "/gallery",
  "/videos",
  "/contact",
  "/about",
  "/shipping",
  "/shipping-returns",
  "/how-to-play",
  "/search?q=lock",
  "/privacy",
  "/terms",
  "/account/login",
  "/account/register",
  "/admin/login",
  "/solutions",
];

const results = [];

function record(name, pass, detail = "") {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

async function checkPage(path) {
  const url = `${base}${path}`;
  const started = Date.now();
  let res;
  try {
    res = await fetch(url, { redirect: "follow" });
  } catch (error) {
    record(path, false, `network: ${error.message}`);
    return;
  }
  const ms = Date.now() - started;
  const html = await res.text();
  const statusOk = res.status >= 200 && res.status < 400;
  const lower = html.toLowerCase();
  const crash =
    lower.includes("application error") ||
    lower.includes("internal server error") ||
    lower.includes("uncaught") ||
    (lower.includes("error:") && lower.includes("digest"));
  const hasViewport = /name=["']viewport["']/i.test(html);
  const hasOverflowRisk = /style=["'][^"']*width:\s*\d{4,}px/i.test(html);
  const tooShort = html.length < 400;

  const pass = statusOk && !crash && hasViewport && !tooShort;
  record(
    path,
    pass,
    `${res.status} ${ms}ms · ${html.length}b · viewport=${hasViewport}${crash ? " · CRASH_MARKERS" : ""}${hasOverflowRisk ? " · wide-inline" : ""}`,
  );
}

async function main() {
  console.log(`Responsive / page health → ${base}\n`);
  for (const path of pages) {
    await checkPage(path);
  }
  // discover one puzzle + blog for detail pages
  try {
    const puzzles = await (await fetch(`${base}/puzzles`)).text();
    const slug = puzzles.match(/\/puzzles\/([a-z0-9-]+)/i)?.[1];
    if (slug) await checkPage(`/puzzles/${slug}`);
  } catch {
    record("/puzzles/[slug]", false, "could not discover");
  }
  try {
    const blog = await (await fetch(`${base}/blog`)).text();
    const slug = blog.match(/\/blog\/([a-z0-9-]+)/i)?.[1];
    if (slug) await checkPage(`/blog/${slug}`);
  } catch {
    record("/blog/[slug]", false, "could not discover");
  }

  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) {
    for (const f of failed) console.log(`  - ${f.name}: ${f.detail}`);
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
