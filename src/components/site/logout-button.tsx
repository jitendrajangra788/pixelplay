"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

export function LogoutButton({ compact = false, className }: { compact?: boolean; className?: string }) {
  const [pending, setPending] = useState(false);

  return (
    <form action="/api/account/logout" method="post" onSubmit={() => setPending(true)} className={className}>
      <button
        type="submit"
        disabled={pending}
        aria-label={compact ? "Log out" : undefined}
        title={compact ? "Log out" : undefined}
        className={cn(
          "inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-rose-400/20 bg-rose-500/[0.06] font-semibold text-rose-300 transition hover:border-rose-400/45 hover:bg-rose-500/15 hover:text-rose-200 disabled:cursor-wait disabled:opacity-70",
          compact ? "h-9 w-9" : "h-10 px-4 text-[13px]",
        )}
      >
        <LogOut className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
        {compact ? null : pending ? "Logging out…" : "Log out"}
      </button>
    </form>
  );
}
