import { NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { saveImage, saveVideo } from "@/lib/uploads";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const actor = await getAdminActor();
  if (!actor || !(can(actor.role, "content:write") || can(actor.role, "catalog:write"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const form = await request.formData();
    const kind = String(form.get("kind") || "image").toLowerCase();
    const file = form.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
    }

    if (kind === "video") {
      const url = await saveVideo(file);
      if (!url) return NextResponse.json({ error: "Video upload failed." }, { status: 400 });
      return NextResponse.json({ ok: true, kind: "video", url });
    }

    const url = await saveImage(file);
    if (!url) return NextResponse.json({ error: "Image upload failed." }, { status: 400 });
    return NextResponse.json({ ok: true, kind: "image", url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
