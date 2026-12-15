import Link from "next/link";
import { cn } from "@/lib/utils";

type SocialItem = {
  label: "Instagram" | "Facebook" | "WhatsApp" | "YouTube" | "X";
  href: string;
};

export function socialLinksFromSettings(settings: {
  instagram?: string | null;
  facebook?: string | null;
  discord?: string | null;
  youtube?: string | null;
  twitter?: string | null;
}): SocialItem[] {
  const items: Array<SocialItem | null> = [
    settings.instagram ? { label: "Instagram", href: settings.instagram } : null,
    settings.facebook ? { label: "Facebook", href: settings.facebook } : null,
    settings.discord?.includes("wa.me") ? { label: "WhatsApp", href: settings.discord } : null,
    settings.youtube ? { label: "YouTube", href: settings.youtube } : { label: "YouTube", href: "/videos" },
    settings.twitter ? { label: "X", href: settings.twitter } : null,
  ];
  return items.filter(Boolean) as SocialItem[];
}

export function SocialIconRow({
  items,
  className = "",
}: {
  items: SocialItem[];
  className?: string;
}) {
  if (!items.length) return null;
  return (
    <ul className={cn("flex flex-wrap items-center gap-2.5", className)}>
      {items.map((item) => {
        const external = item.href.startsWith("http");
        const className =
          "grid h-11 w-11 place-items-center rounded-full border border-[#d4af37]/30 bg-gradient-to-b from-[#1a1612] to-[#100e0b] text-[#e8d48a] shadow-[0_12px_28px_-16px_rgba(201,162,39,0.65)] transition hover:-translate-y-0.5 hover:border-[#e4c65a]/70 hover:text-[#f6e7a8] hover:shadow-[0_16px_32px_-14px_rgba(201,162,39,0.85)]";
        const icon = <SocialGlyph name={item.label} />;
        return (
          <li key={item.label}>
            {external ? (
              <a href={item.href} target="_blank" rel="noreferrer" aria-label={item.label} title={item.label} className={className}>
                {icon}
              </a>
            ) : (
              <Link href={item.href} aria-label={item.label} title={item.label} className={className}>
                {icon}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function SocialGlyph({ name }: { name: SocialItem["label"] }) {
  const common = "h-[1.15rem] w-[1.15rem]";
  if (name === "Instagram") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" aria-hidden="true">
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" stroke="currentColor" strokeWidth="1.7" />
        <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.7" />
        <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" />
      </svg>
    );
  }
  if (name === "Facebook") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="currentColor" aria-hidden="true">
        <path d="M14.2 8.5h2.3V5.2h-2.3c-2.6 0-4.3 1.6-4.3 4.3v1.7H7.8v3.3h2.1V21h3.5v-6.5h2.5l.5-3.3h-3V10c0-.9.4-1.5 1.8-1.5Z" />
      </svg>
    );
  }
  if (name === "WhatsApp") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="currentColor" aria-hidden="true">
        <path d="M12.04 3.5a8.45 8.45 0 0 0-7.3 12.7L4 20.5l4.45-.7A8.45 8.45 0 1 0 12.04 3.5Zm0 15.4a7 7 0 0 1-3.56-.96l-.26-.15-2.64.42.43-2.57-.17-.27a7 7 0 1 1 6.2 3.53Zm3.84-5.24c-.21-.1-1.24-.61-1.43-.68-.19-.07-.33-.1-.47.1-.14.21-.54.68-.66.82-.12.14-.24.16-.45.05-.21-.1-.88-.32-1.68-1.03-.62-.55-1.04-1.23-1.16-1.44-.12-.21-.01-.32.09-.42.1-.1.21-.24.32-.36.1-.12.14-.21.21-.35.07-.14.03-.26-.02-.36-.05-.1-.47-1.13-.64-1.55-.17-.4-.34-.35-.47-.35h-.4c-.14 0-.36.05-.55.26-.19.21-.72.7-.72 1.71s.74 1.98.84 2.12c.1.14 1.45 2.21 3.52 3.1.49.21.88.34 1.18.43.5.16.95.14 1.31.08.4-.07 1.24-.51 1.41-.99.18-.49.18-.9.12-.99-.05-.08-.19-.14-.4-.24Z" />
      </svg>
    );
  }
  if (name === "YouTube") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="currentColor" aria-hidden="true">
        <path d="M21.6 8.2a2.6 2.6 0 0 0-1.8-1.9C18.2 5.9 12 5.9 12 5.9s-6.2 0-7.8.4A2.6 2.6 0 0 0 2.4 8.2 27 27 0 0 0 2 12a27 27 0 0 0 .4 3.8 2.6 2.6 0 0 0 1.8 1.9c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.9A27 27 0 0 0 22 12a27 27 0 0 0-.4-3.8ZM10 15.1V8.9l5.2 3.1L10 15.1Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={common} fill="currentColor" aria-hidden="true">
      <path d="M16.6 4H19l-4.6 5.3L20 20h-3.4l-3.3-6.1L9.4 20H7l5-6.8L4.5 4H8l3 5.6L16.6 4Z" />
    </svg>
  );
}
