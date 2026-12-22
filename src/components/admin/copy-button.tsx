"use client";

import { useState } from "react";
import { compactGhostButtonClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function CopyButton({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1600);
        } catch {
          setCopied(false);
        }
      }}
      className={cn(compactGhostButtonClass, className)}
    >
      {copied ? "Copied ✓" : label}
    </button>
  );
}
