import { NextResponse } from "next/server";

/**
 * Google Search Console HTML-file verification.
 * Serves /google<TOKEN>.html with the exact body Google expects:
 *   google-site-verification: google<TOKEN>.html
 * TOKEN comes from GOOGLE_SITE_VERIFICATION in server env (bare token or
 * full filename both work). Any other single-segment path 404s here only
 * when no static/public route matched first.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ googleFile: string }> },
) {
  const { googleFile } = await params;
  const raw = (process.env.GOOGLE_SITE_VERIFICATION || "").trim();
  const token = raw.replace(/^google/i, "").replace(/\.html$/i, "");
  const expectedFile = token ? `google${token}.html` : "";
  if (!expectedFile || googleFile !== expectedFile) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return new NextResponse(`google-site-verification: ${expectedFile}`, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
