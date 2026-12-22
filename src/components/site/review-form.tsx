"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { initialState } from "@/lib/action-state";
import { submitReview } from "@/lib/actions/account";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";

export function ReviewForm({
  puzzleId,
  returnPath,
  signedIn,
  current,
}: {
  puzzleId: string;
  returnPath: string;
  signedIn: boolean;
  current?: { rating: number; body: string; imageUrl?: string };
}) {
  const router = useRouter();
  const [state, action] = useActionState(submitReview, initialState);
  const [preview, setPreview] = useState<string>("");

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, state.message, router]);

  if (!signedIn) {
    return (
      <p className="mt-4 text-sm text-[#9a9080]">
        <Link href={`/account/login?next=${encodeURIComponent(returnPath)}`} className="font-semibold text-[#e8d48a]">Log in</Link> to rate this puzzle.
      </p>
    );
  }

  return (
    <form action={action} className="mt-4 grid gap-3">
      <input type="hidden" name="puzzleId" value={puzzleId} />
      {state.message ? (
        <p className={`rounded-2xl px-4 py-3 text-sm ${state.ok ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border border-rose-500/30 bg-rose-500/10 text-rose-300"}`}>
          {state.message}
        </p>
      ) : null}
      <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
        Your rating
        <select name="rating" defaultValue={current ? String(current.rating) : "5"} className={storeFieldClass} aria-invalid={state.fieldErrors?.rating ? true : undefined}>
          {[5, 4, 3, 2, 1].map((value) => (
            <option key={value} value={value}>{value} star{value === 1 ? "" : "s"}</option>
          ))}
        </select>
        {state.fieldErrors?.rating ? <span className="text-sm text-rose-400">{state.fieldErrors.rating}</span> : null}
      </label>
      <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
        Comment
        <textarea name="body" rows={4} defaultValue={current?.body} placeholder="How did this puzzle play?" className={storeFieldClass} aria-invalid={state.fieldErrors?.body ? true : undefined} />
        {state.fieldErrors?.body ? <span className="text-sm text-rose-400">{state.fieldErrors.body}</span> : null}
      </label>
      <label className="grid gap-1 text-sm font-medium text-[#f3eee4]">
        Photo of your solved puzzle <span className="font-normal text-[#9a9080]">(optional)</span>
        <input
          type="file"
          name="photo"
          accept="image/png,image/jpeg,image/webp,image/heic,image/heif"
          className={storeFieldClass}
          aria-invalid={state.fieldErrors?.photo ? true : undefined}
          onChange={(event) => {
            const file = event.target.files?.[0];
            setPreview(file ? URL.createObjectURL(file) : "");
          }}
        />
        {state.fieldErrors?.photo ? <span className="text-sm text-rose-400">{state.fieldErrors.photo}</span> : null}
        <span className="text-xs font-normal text-[#7d766a]">JPG, PNG, WEBP or HEIC — shown with your review.</span>
      </label>
      {preview || current?.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview || current?.imageUrl} alt="Review photo preview" className="h-28 w-28 rounded-2xl object-cover" />
      ) : null}
      <button className={`${storeButtonClass} w-fit`}>{current ? "Update rating" : "Save rating"}</button>
    </form>
  );
}
