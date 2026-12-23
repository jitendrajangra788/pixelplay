/**
 * Careful HTTP smoke for every app/api route.
 * Usage: node scripts/test-apis.mjs [baseUrl]
 */
import { PrismaClient } from "@prisma/client";

const base = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
const prisma = new PrismaClient();

const results = [];

function record(name, pass, detail = "", status = "") {
  results.push({ name, pass, detail, status });
  const mark = pass ? "PASS" : "FAIL";
  console.log(`${mark}  ${name}${status ? ` [${status}]` : ""}${detail ? ` — ${detail}` : ""}`);
}

async function req(path, { method = "GET", headers = {}, body, redirect = "manual", expectJson } = {}) {
  const url = path.startsWith("http") ? path : `${base}${path}`;
  const started = Date.now();
  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body,
      redirect,
    });
  } catch (error) {
    return { ok: false, error: String(error?.message || error), ms: Date.now() - started };
  }
  const ms = Date.now() - started;
  const contentType = response.headers.get("content-type") || "";
  let text = "";
  let json = null;
  try {
    text = await response.text();
    if (expectJson || contentType.includes("application/json")) {
      json = text ? JSON.parse(text) : null;
    }
  } catch {
    json = null;
  }
  return {
    ok: true,
    status: response.status,
    headers: response.headers,
    text,
    json,
    ms,
    location: response.headers.get("location") || "",
  };
}

function isLocalBase(url) {
  return /localhost|127\.0\.0\.1/.test(url);
}

async function discoverFromHttp() {
  let slug = "";
  let id = "";
  const list = await req("/puzzles");
  const slugMatch = list.text?.match(/\/puzzles\/([a-z0-9-]+)/i);
  slug = slugMatch?.[1] || "";
  if (slug) {
    const detail = await req(`/puzzles/${slug}`);
    const idMatch =
      detail.text?.match(/puzzleId\\?":\\?"([a-z0-9]+)/i) ||
      detail.text?.match(/"puzzleId"\s*:\s*"([a-z0-9]+)"/i) ||
      detail.text?.match(/\b(cm[a-z0-9]{20,})\b/);
    id = idMatch?.[1] || "";
  }
  return {
    puzzles: slug ? [{ id, slug }] : [],
    photos: [],
    videos: [],
    promos: [],
    solutionPuzzle: slug ? { slug, solution: null } : null,
    db: false,
  };
}

async function loadFixtures() {
  // Remote targets must use HTTP discovery — local DB ids won't match Neon.
  if (!isLocalBase(base)) {
    console.log("Remote target — discovering fixtures from public pages.\n");
    return discoverFromHttp();
  }

  try {
    const puzzles = await prisma.puzzle.findMany({
      where: { published: true },
      take: 3,
      select: { id: true, slug: true },
    });
    const photos = await prisma.photo.findMany({ where: { published: true }, take: 1, select: { id: true } });
    const videos = await prisma.video.findMany({ where: { published: true }, take: 1, select: { id: true } });
    const promos = await prisma.promoCode.findMany({ take: 5, select: { code: true, active: true } });
    const solutionPuzzle = await prisma.puzzle.findFirst({
      where: { published: true, solution: { is: { published: true, pdfUrl: { not: "" } } } },
      select: { slug: true, solution: { select: { requireEmail: true, pdfUrl: true } } },
    });
    return { puzzles, photos, videos, promos, solutionPuzzle, db: true };
  } catch (error) {
    console.log(`DB fixtures unavailable (${String(error.message || error).split("\n")[0]}) — using HTTP discovery.\n`);
    return discoverFromHttp();
  }
}

async function main() {
  console.log(`API tests → ${base}\n`);

  const { puzzles, photos, videos, promos, solutionPuzzle } = await loadFixtures();
  const puzzle = puzzles[0];
  const activePromo = promos.find((p) => p.active);

  // --- /api/catalog ---
  {
    const empty = await req("/api/catalog");
    record(
      "GET /api/catalog (empty)",
      empty.ok && empty.status === 200 && Array.isArray(empty.json),
      empty.ok ? `${empty.ms}ms · ${JSON.stringify(empty.json).slice(0, 80)}` : empty.error,
      empty.status,
    );
  }
  {
    const miss = await req("/api/catalog?items=puzzle:does-not-exist");
    record(
      "GET /api/catalog (missing id)",
      miss.ok && miss.status === 200 && Array.isArray(miss.json) && miss.json.length === 0,
      miss.ok ? `${miss.ms}ms · len=${miss.json?.length}` : miss.error,
      miss.status,
    );
  }
  if (puzzle?.id) {
    const parts = [`puzzle:${puzzle.id}`];
    if (photos[0]) parts.push(`photo:${photos[0].id}`);
    if (videos[0]) parts.push(`video:${videos[0].id}`);
    const hit = await req(`/api/catalog?items=${parts.join(",")}`);
    record(
      "GET /api/catalog (real ids)",
      hit.ok && hit.status === 200 && Array.isArray(hit.json) && hit.json.length >= 1,
      hit.ok ? `${hit.ms}ms · cards=${hit.json?.length}` : hit.error,
      hit.status,
    );
  } else {
    record("GET /api/catalog (real ids)", true, "skipped — no local puzzle ids (HTTP-only mode)");
  }
  {
    const bad = await req("/api/catalog?items=foo:bar,not-a-ref");
    record(
      "GET /api/catalog (invalid refs ignored)",
      bad.ok && bad.status === 200 && Array.isArray(bad.json) && bad.json.length === 0,
      bad.ok ? `${bad.ms}ms` : bad.error,
      bad.status,
    );
  }

  // --- /api/promo ---
  {
    const empty = await req("/api/promo?code=&subtotal=0");
    record(
      "GET /api/promo (empty code)",
      empty.ok && empty.status === 200 && empty.json && empty.json.ok === false,
      empty.ok ? `${empty.ms}ms · ${empty.json?.message || ""}` : empty.error,
      empty.status,
    );
  }
  {
    const badSub = await req("/api/promo?code=X&subtotal=-5");
    record(
      "GET /api/promo (negative subtotal → 400)",
      badSub.ok && badSub.status === 400,
      badSub.ok ? `${badSub.ms}ms · ${badSub.json?.message || badSub.text.slice(0, 60)}` : badSub.error,
      badSub.status,
    );
  }
  {
    const fake = await req("/api/promo?code=NOTAREALCODE&subtotal=50000");
    record(
      "GET /api/promo (unknown code)",
      fake.ok && fake.status === 200 && fake.json && fake.json.ok === false,
      fake.ok ? `${fake.ms}ms · ${fake.json?.message || ""}` : fake.error,
      fake.status,
    );
  }
  if (activePromo) {
    const real = await req(`/api/promo?code=${encodeURIComponent(activePromo.code)}&subtotal=50000`);
    record(
      `GET /api/promo (active ${activePromo.code})`,
      real.ok && real.status === 200 && typeof real.json?.ok === "boolean",
      real.ok ? `${real.ms}ms · ok=${real.json?.ok} ${real.json?.message || real.json?.label || ""}` : real.error,
      real.status,
    );
  } else {
    record("GET /api/promo (active code)", true, "skipped — no active promo in DB (ok)");
  }

  // --- /api/account/logout ---
  {
    const get = await req("/api/account/logout", { redirect: "manual" });
    record(
      "GET /api/account/logout → 303 /",
      get.ok && get.status === 303 && (get.location === "/" || get.location === `${base}/`),
      get.ok ? `${get.ms}ms · loc=${get.location}` : get.error,
      get.status,
    );
  }
  {
    const post = await req("/api/account/logout", { method: "POST", redirect: "manual" });
    record(
      "POST /api/account/logout → 303 /",
      post.ok && post.status === 303 && (post.location === "/" || post.location === `${base}/`),
      post.ok ? `${post.ms}ms · loc=${post.location}` : post.error,
      post.status,
    );
  }

  // --- /api/admin/alerts ---
  {
    const unauth = await req("/api/admin/alerts");
    record(
      "GET /api/admin/alerts (no auth → 401)",
      unauth.ok && unauth.status === 401 && unauth.json?.error === "Unauthorized",
      unauth.ok ? `${unauth.ms}ms` : unauth.error,
      unauth.status,
    );
  }
  {
    const unauthPost = await req("/api/admin/alerts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    record(
      "POST /api/admin/alerts (no auth → 401)",
      unauthPost.ok && unauthPost.status === 401,
      unauthPost.ok ? `${unauthPost.ms}ms` : unauthPost.error,
      unauthPost.status,
    );
  }

  // --- /api/admin/reports/export ---
  {
    const unauth = await req("/api/admin/reports/export?type=orders&format=csv");
    record(
      "GET /api/admin/reports/export (no auth → 401)",
      unauth.ok && unauth.status === 401,
      unauth.ok ? `${unauth.ms}ms` : unauth.error,
      unauth.status,
    );
  }
  {
    const badType = await req("/api/admin/reports/export?type=not-a-type");
    // Without auth should still 401 before type check — either is acceptable if 401
    record(
      "GET /api/admin/reports/export (unknown type, no auth)",
      badType.ok && (badType.status === 401 || badType.status === 400),
      badType.ok ? `${badType.ms}ms` : badType.error,
      badType.status,
    );
  }

  // --- /api/puzzles/[slug]/download ---
  {
    const miss = await req("/api/puzzles/does-not-exist-slug/download", { redirect: "manual" });
    record(
      "GET /api/puzzles/.../download (missing → redirect)",
      miss.ok && (miss.status === 307 || miss.status === 302 || miss.status === 303),
      miss.ok ? `${miss.ms}ms · loc=${miss.location}` : miss.error,
      miss.status,
    );
  }
  if (solutionPuzzle?.slug) {
    const dl = await req(`/api/puzzles/${solutionPuzzle.slug}/download`, { redirect: "manual" });
    const okRedirect = dl.ok && (dl.status === 307 || dl.status === 302 || dl.status === 303);
    const gateOrFile =
      okRedirect &&
      (dl.location.includes("/solution") ||
        dl.location.includes(".pdf") ||
        dl.location.startsWith("http") ||
        Boolean(solutionPuzzle.solution?.pdfUrl));
    record(
      `GET /api/puzzles/${solutionPuzzle.slug}/download`,
      okRedirect && gateOrFile,
      dl.ok
        ? `${dl.ms}ms · requireEmail=${Boolean(solutionPuzzle.solution?.requireEmail)} · loc=${dl.location}`
        : dl.error,
      dl.status,
    );
  } else if (puzzle?.slug) {
    const dl = await req(`/api/puzzles/${puzzle.slug}/download`, { redirect: "manual" });
    record(
      `GET /api/puzzles/${puzzle.slug}/download (no published PDF)`,
      dl.ok && (dl.status === 307 || dl.status === 302 || dl.status === 303) && dl.location.includes("/solution"),
      dl.ok ? `${dl.ms}ms · loc=${dl.location}` : dl.error,
      dl.status,
    );
  } else {
    record("GET /api/puzzles/.../download", false, "no puzzles to test");
  }

  // Wrong methods sanity
  {
    const postCatalog = await req("/api/catalog", { method: "POST" });
    record(
      "POST /api/catalog → 405/404/not 200-json-array",
      postCatalog.ok && postCatalog.status !== 200,
      postCatalog.ok ? `${postCatalog.ms}ms` : postCatalog.error,
      postCatalog.status,
    );
  }

  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) {
    console.log("Failures:");
    for (const f of failed) console.log(`  - ${f.name}: ${f.detail}`);
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
