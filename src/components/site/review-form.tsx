"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { initialState } from "@/lib/action-state";
import { submitReview } from "@/lib/actions/account";
import { storeButtonClass, storeFieldClass } from "@/lib/styles";

const ratingWords = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

function StarIcon({ filled, className = "" }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.8l2.8 5.7 6.3.9-4.55 4.43 1.07 6.27L12 17.14 6.38 20.1l1.07-6.27L2.9 9.4l6.3-.9L12 2.8Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function StarPicker({ value, onChange, invalid }: { value: number; onChange: (value: number) => void; invalid?: boolean }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <fieldset aria-invalid={invalid || undefined}>
      <legend className="text-sm font-medium text-[#f3eee4]">Your rating</legend>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((star) => (
            <label key={star} className="cursor-pointer" onMouseEnter={() => setHover(star)}>
              <input
                type="radio"
                name="rating"
                value={star}
                checked={value === star}
                onChange={() => onChange(star)}
                required
                className="peer sr-only"
              />
              <span className="sr-only">{`${star} star${star === 1 ? "" : "s"}`}</span>
              <StarIcon
                filled={star <= shown}
                className={`h-9 w-9 rounded-md transition duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-[#D4AF37] sm:h-10 sm:w-10 ${
                  star <= shown ? "scale-105 text-[#D4AF37] drop-shadow-[0_0_10px_rgba(212,175,55,0.45)]" : "text-[#5a5245] hover:text-[#8a7a50]"
                }`}
              />
            </label>
          ))}
        </div>
        <span className={`text-sm font-semibold ${shown ? "text-[#D4AF37]" : "text-[#8a8276]"}`}>{shown ? ratingWords[shown] : "Tap a star to rate"}</span>
      </div>
    </fieldset>
  );
}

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
  const [state, action, pending] = useActionState(submitReview, initialState);
  const [rating, setRating] = useState(current?.rating ?? 0);
  const [preview, setPreview] = useState<string>("");
  const [fileName, setFileName] = useState("");

  useEffect(() => {
    if (state !== initialState && state.ok) router.refresh();
  }, [state, router]);

  if (!signedIn) {
    const next = encodeURIComponent(`${returnPath}#reviews`);
    const loginHref = `/account/login?next=${next}`;
    return (
      <div className="flex h-full flex-col">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#D4AF37]/12 text-[#D4AF37]">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" />
              <path d="m13.5 6.5 4 4" />
            </svg>
          </span>
          <div>
            <h3 className="text-base font-semibold text-[#f3eee4]">Write a review</h3>
            <p className="mt-0.5 text-sm text-[#a39d92]">Solved this puzzle? Tell other puzzle lovers what you think.</p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-1" aria-label="Log in to rate this puzzle">
          {[1, 2, 3, 4, 5].map((star) => (
            <Link
              key={star}
              href={loginHref}
              aria-label={`Log in to rate ${star} star${star === 1 ? "" : "s"}`}
              className="group rounded-md text-[#4a443a] transition hover:text-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            >
              <StarIcon filled={false} className="h-8 w-8 transition group-hover:scale-110 sm:h-10 sm:w-10" />
            </Link>
          ))}
          <span className="ml-2 whitespace-nowrap text-xs font-medium text-[#8a8276] sm:ml-3 sm:text-sm">Tap a star to rate</span>
        </div>

        <ul className="mt-5 grid gap-2 text-sm text-[#bdb7aa]">
          {["Rate from 1 to 5 stars", "Share your solving experience", "Add a photo of your solved puzzle"].map((line) => (
            <li key={line} className="flex items-center gap-2">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#D4AF37]/15 text-[10px] text-[#D4AF37]">✓</span>
              {line}
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link href={loginHref} className={`${storeButtonClass} h-11 px-7`}>
            Log in to write a review
          </Link>
          <p className="text-center text-sm text-[#8a8276] sm:text-left">
            New here?{" "}
            <Link href={`/account/register?next=${next}`} className="font-semibold text-[#D4AF37] hover:text-[#e8d48a]">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="puzzleId" value={puzzleId} />
      <div>
        <h3 className="text-base font-semibold text-[#f3eee4]">{current ? "Update your review" : "Write a review"}</h3>
        <p className="mt-1 text-xs text-[#8a8276]">Your honest feedback helps other puzzle lovers choose.</p>
      </div>
      {state.message ? (
        <p
          role="status"
          className={`rounded-2xl px-4 py-3 text-sm ${state.ok ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border border-rose-500/30 bg-rose-500/10 text-rose-300"}`}
        >
          {state.message}
        </p>
      ) : null}

      <div>
        <StarPicker value={rating} onChange={setRating} invalid={Boolean(state.fieldErrors?.rating)} />
        {state.fieldErrors?.rating ? <span className="mt-1 block text-sm text-rose-400">{state.fieldErrors.rating}</span> : null}
      </div>

      <label className="grid gap-1.5 text-sm font-medium text-[#f3eee4]">
        Your review
        <textarea
          name="body"
          rows={4}
          defaultValue={current?.body}
          placeholder="What did you like? How challenging was it?"
          className={`${storeFieldClass} resize-y`}
          aria-invalid={state.fieldErrors?.body ? true : undefined}
        />
        {state.fieldErrors?.body ? <span className="text-sm text-rose-400">{state.fieldErrors.body}</span> : null}
      </label>

      <div className="grid gap-1.5">
        <span className="text-sm font-medium text-[#f3eee4]">
          Add a photo <span className="font-normal text-[#8a8276]">(optional)</span>
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#D4AF37]/35 bg-[#0d0c0a] px-4 py-3 transition hover:border-[#D4AF37]/70 hover:bg-[#15130f] focus-within:ring-2 focus-within:ring-[#D4AF37]/50">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#D4AF37]/12 text-[#D4AF37]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z" />
                <circle cx="12" cy="13.5" r="3.2" />
              </svg>
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-[#f3eee4]">{fileName || "Upload a photo of your solved puzzle"}</span>
              <span className="block text-xs text-[#8a8276]">JPG, PNG, WEBP or HEIC</span>
            </span>
            <input
              type="file"
              name="photo"
              accept="image/png,image/jpeg,image/webp,image/heic,image/heif"
              className="sr-only"
              aria-invalid={state.fieldErrors?.photo ? true : undefined}
              onChange={(event) => {
                const file = event.target.files?.[0];
                setPreview(file ? URL.createObjectURL(file) : "");
                setFileName(file?.name ?? "");
              }}
            />
          </label>
          {preview || current?.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview || current?.imageUrl} alt="Review photo preview" className="h-16 w-16 shrink-0 rounded-xl border border-[#D4AF37]/25 object-cover" />
          ) : null}
        </div>
        {state.fieldErrors?.photo ? <span className="text-sm text-rose-400">{state.fieldErrors.photo}</span> : null}
      </div>

      <button disabled={pending} className={`${storeButtonClass} h-11 w-full px-8 sm:w-fit`}>
        {pending ? "Saving…" : current ? "Update review" : "Submit review"}
      </button>
    </form>
  );
}
