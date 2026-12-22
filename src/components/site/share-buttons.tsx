"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useScrollLock } from "@/lib/use-scroll-lock";

type Network = {
  label: string;
  href: string;
  color: string;
  icon: ReactNode;
};

const iconClass = "h-5 w-5";

export function ShareButtons({
  url,
  title,
  image,
  variant = "button",
  label = "Share this puzzle",
  className,
  align = variant === "icon" ? "right" : "left",
}: {
  url: string;
  title: string;
  image?: string;
  variant?: "button" | "icon";
  label?: string;
  className?: string;
  align?: "left" | "right";
}) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  useScrollLock(open && sheet);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);
  const text = `${title} — A3 IQ Puzzle`;
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);

  const networks: Network[] = [
    {
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`,
      color: "bg-[#25D366] text-white",
      icon: (
        <svg viewBox="0 0 24 24" className={iconClass} fill="currentColor" aria-hidden="true">
          <path d="M12.04 3.5a8.45 8.45 0 0 0-7.3 12.7L4 20.5l4.45-.7A8.45 8.45 0 1 0 12.04 3.5Zm0 15.4a7 7 0 0 1-3.56-.96l-.26-.15-2.64.42.43-2.57-.17-.27a7 7 0 1 1 6.2 3.53Zm3.84-5.24c-.21-.1-1.24-.61-1.43-.68-.19-.07-.33-.1-.47.1-.14.21-.54.68-.66.82-.12.14-.24.16-.45.05-.21-.1-.88-.32-1.68-1.03-.62-.55-1.04-1.23-1.16-1.44-.12-.21-.01-.32.09-.42.1-.1.21-.24.32-.36.1-.12.14-.21.21-.35.07-.14.03-.26-.02-.36-.05-.1-.47-1.13-.64-1.55-.17-.4-.34-.35-.47-.35h-.4c-.14 0-.36.05-.55.26-.19.21-.72.7-.72 1.71s.74 1.98.84 2.12c.1.14 1.45 2.21 3.52 3.1.49.21.88.34 1.18.43.5.16.95.14 1.31.08.4-.07 1.24-.51 1.41-.99.18-.49.18-.9.12-.99-.05-.08-.19-.14-.4-.24Z" />
        </svg>
      ),
    },
    {
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
      color: "bg-[#1877F2] text-white",
      icon: (
        <svg viewBox="0 0 24 24" className={iconClass} fill="currentColor" aria-hidden="true">
          <path d="M14.2 8.5h2.3V5.2h-2.3c-2.6 0-4.3 1.6-4.3 4.3v1.7H7.8v3.3h2.1V21h3.5v-6.5h2.5l.5-3.3h-3V10c0-.9.4-1.5 1.8-1.5Z" />
        </svg>
      ),
    },
    {
      label: "X",
      href: `https://twitter.com/intent/tweet?text=${t}&url=${u}`,
      color: "bg-black text-white ring-1 ring-white/30",
      icon: (
        <svg viewBox="0 0 24 24" className={iconClass} fill="currentColor" aria-hidden="true">
          <path d="M16.6 4H19l-4.6 5.3L20 20h-3.4l-3.3-6.1L9.4 20H7l5-6.8L4.5 4H8l3 5.6L16.6 4Z" />
        </svg>
      ),
    },
    {
      label: "Telegram",
      href: `https://t.me/share/url?url=${u}&text=${t}`,
      color: "bg-[#229ED9] text-white",
      icon: (
        <svg viewBox="0 0 24 24" className={iconClass} fill="currentColor" aria-hidden="true">
          <path d="M20.7 4.3 3.4 11c-1.2.5-1.2 1.2-.2 1.5l4.4 1.4 1.7 5.2c.2.6.1.8.7.8.5 0 .7-.2 1-.5l2.1-2.1 4.5 3.3c.8.5 1.4.2 1.6-.8l2.9-13.7c.3-1.2-.4-1.7-1.4-1.3ZM8.6 13.6l9.3-5.9c.5-.3.9-.1.5.2l-7.9 7.2-.3 3.3-1.6-4.8Z" />
        </svg>
      ),
    },
    {
      label: "Pinterest",
      href: `https://pinterest.com/pin/create/button/?url=${u}&description=${t}${image ? `&media=${encodeURIComponent(image)}` : ""}`,
      color: "bg-[#E60023] text-white",
      icon: (
        <svg viewBox="0 0 24 24" className={iconClass} fill="currentColor" aria-hidden="true">
          <path d="M12 3a9 9 0 0 0-3.3 17.4c-.1-.7-.1-1.8 0-2.6l1.1-4.6s-.3-.6-.3-1.4c0-1.3.8-2.3 1.7-2.3.8 0 1.2.6 1.2 1.3 0 .8-.5 2-.8 3.1-.2.9.5 1.7 1.4 1.7 1.7 0 3-1.8 3-4.4 0-2.3-1.6-3.9-4-3.9-2.7 0-4.3 2-4.3 4.2 0 .8.3 1.7.7 2.2.1.1.1.2.1.3l-.3 1.1c0 .2-.1.2-.3.1-1.2-.6-2-2.3-2-3.7 0-3 2.2-5.8 6.3-5.8 3.3 0 5.9 2.4 5.9 5.5 0 3.3-2.1 6-5 6-1 0-1.9-.5-2.2-1.1l-.6 2.3c-.2.8-.8 1.9-1.2 2.5A9 9 0 1 0 12 3Z" />
        </svg>
      ),
    },
    {
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
      color: "bg-[#0A66C2] text-white",
      icon: (
        <svg viewBox="0 0 24 24" className={iconClass} fill="currentColor" aria-hidden="true">
          <path d="M6.9 8.8H3.8V20h3.1V8.8ZM5.3 4a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6ZM20.2 13.6c0-3-1.6-4.9-4.2-4.9-1.4 0-2.4.8-2.8 1.5V8.8h-3V20h3.1v-5.6c0-1.5.3-2.9 2.1-2.9 1.8 0 1.8 1.7 1.8 3V20h3.1l-.1-6.4Z" />
        </svg>
      ),
    },
    {
      label: "Email",
      href: `mailto:?subject=${t}&body=${encodeURIComponent(`Check this out: ${url}`)}`,
      color: "bg-[#D4AF37] text-[#14110a]",
      icon: (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
          <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
          <path d="m4 7 8 6 8-6" />
        </svg>
      ),
    },
  ];

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copy this link", url);
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function moreApps() {
    try {
      await navigator.share({ title: text, text, url });
      setOpen(false);
    } catch {
      /* closed by user */
    }
  }

  function toggle() {
    if (!open) setSheet(window.matchMedia("(max-width: 639px)").matches);
    setOpen((value) => !value);
  }

  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const tile =
    "group flex flex-col items-center gap-1.5 rounded-xl px-1 py-2 text-[11px] font-medium text-[#d8d2c4] transition hover:bg-white/5 hover:text-[#f3eee4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]";
  const bubble = "grid h-11 w-11 place-items-center rounded-full shadow-[0_8px_18px_-10px_rgba(0,0,0,0.9)] transition group-hover:scale-110";

  return (
    <div ref={wrapRef} className={className ?? (variant === "icon" ? "relative" : "relative mt-4")}>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={variant === "icon" ? label : undefined}
        title={variant === "icon" ? "Share" : undefined}
        className={
          variant === "icon"
            ? "grid h-11 w-11 place-items-center rounded-full border border-[#D4AF37]/35 bg-[#151515] text-[#F5F3EB] transition hover:border-[#D4AF37] hover:text-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            : "inline-flex h-10 items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#151515] px-4 text-sm font-semibold text-[#D4AF37] transition hover:border-[#D4AF37] hover:bg-[#D4AF37]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
        }
      >
        <svg viewBox="0 0 24 24" className={variant === "icon" ? "h-5 w-5" : "h-4 w-4"} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="18" cy="5" r="2.5" />
          <circle cx="6" cy="12" r="2.5" />
          <circle cx="18" cy="19" r="2.5" />
          <path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" />
        </svg>
        {variant === "icon" ? null : "Share"}
      </button>

      {open ? (
        <>
          <div aria-hidden className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-[2px] sm:hidden" onClick={() => setOpen(false)} />
          <div
            role="dialog"
            aria-label={label}
            className={`fixed inset-x-0 bottom-0 z-[90] rounded-t-3xl border border-[#D4AF37]/25 bg-[#151515] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[0_-20px_50px_-20px_rgba(0,0,0,0.9)] sm:absolute sm:inset-x-auto sm:bottom-auto ${align === "right" ? "sm:right-0" : "sm:left-0"} sm:top-full sm:mt-2 sm:w-[22rem] sm:rounded-2xl sm:p-4 sm:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.95)]`}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#3a352c] sm:hidden" />
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#f3eee4]">{label}</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="grid h-8 w-8 place-items-center rounded-full text-[#a39d92] transition hover:bg-white/5 hover:text-[#f3eee4]"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <ul className="mt-3 grid grid-cols-4 gap-1">
              {networks.map((network) => (
                <li key={network.label}>
                  <a
                    href={network.href}
                    target={network.label === "Email" ? undefined : "_blank"}
                    rel="noopener noreferrer"
                    onClick={() => setOpen(false)}
                    className={tile}
                  >
                    <span className={`${bubble} ${network.color}`}>{network.icon}</span>
                    {network.label}
                  </a>
                </li>
              ))}
              {canNativeShare ? (
                <li>
                  <button type="button" onClick={moreApps} className={`${tile} w-full`}>
                    <span className={`${bubble} bg-[#2a2722] text-[#f3eee4]`}>
                      <svg viewBox="0 0 24 24" className={iconClass} fill="currentColor" aria-hidden="true">
                        <circle cx="5" cy="12" r="1.8" />
                        <circle cx="12" cy="12" r="1.8" />
                        <circle cx="19" cy="12" r="1.8" />
                      </svg>
                    </span>
                    More apps
                  </button>
                </li>
              ) : null}
            </ul>

            <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#D4AF37]/20 bg-[#0d0c0a] p-1.5 pl-3">
              <span className="min-w-0 flex-1 truncate text-xs text-[#a39d92]">{url}</span>
              <button
                type="button"
                onClick={copyLink}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
                  copied ? "bg-emerald-500 text-white" : "bg-[#D4AF37] text-[#14110a] hover:bg-[#e2c14f]"
                }`}
              >
                {copied ? "Copied!" : "Copy link"}
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

