"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toggleFaqActive } from "@/lib/actions/faqs";
import { initialState } from "@/lib/action-state";
import { compactGhostButtonClass } from "@/lib/styles";

export function FaqActiveToggle({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  const [state, action] = useActionState(toggleFaqActive, initialState);

  useEffect(() => {
    if (state.ok && state.message) router.refresh();
  }, [state, router]);

  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={compactGhostButtonClass}>
        {active ? "Hide" : "Show"}
      </button>
      {state.message && !state.ok ? <span className="sr-only">{state.message}</span> : null}
    </form>
  );
}
