"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { setPhotoPublished } from "@/lib/actions/photos";
import { compactGhostButtonClass } from "@/lib/styles";

export function PhotoPublishToggle({ id, published }: { id: string; published: boolean }) {
  const [state, action] = useActionState(setPhotoPublished, initialState);
  return (
    <form action={action} className="inline-flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="published" value={published ? "false" : "true"} />
      <button type="submit" className={compactGhostButtonClass}>
        {published ? "Unpublish" : "Publish"}
      </button>
      {state.message ? <span className={`text-xs ${state.ok ? "text-emerald-700" : "text-rose-600"}`}>{state.message}</span> : null}
    </form>
  );
}
