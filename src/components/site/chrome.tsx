import Link from "next/link";
import { storeGhostClass } from "@/lib/styles";

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-4 sm:px-6 ${className}`}>{children}</div>;
}

export function SectionTitle({
  eyebrow,
  title,
  text,
  href,
  action,
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow ? <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">{eyebrow}</p> : null}
        <h2 className={`font-semibold tracking-tight text-black ${eyebrow ? "mt-2" : ""} text-2xl sm:text-3xl`}>{title}</h2>
        {text ? <p className="mt-3 leading-7 text-neutral-500">{text}</p> : null}
      </div>
      {href && action ? (
        <Link href={href} className="text-sm font-medium text-neutral-600 transition hover:text-black">
          {action}
        </Link>
      ) : null}
    </div>
  );
}

export function PageHero({ title, text }: { eyebrow?: string; title: string; text: string }) {
  return (
    <section className="border-b border-neutral-200 bg-white">
      <Container className="py-8 sm:py-12 md:py-16">
        <h1 className="max-w-3xl text-[1.85rem] font-semibold tracking-tight text-black sm:text-4xl md:text-5xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-neutral-500 sm:mt-4 sm:text-base">{text}</p>
      </Container>
    </section>
  );
}

export function EmptyNote({
  children,
  href,
  action,
}: {
  children: React.ReactNode;
  href?: string;
  action?: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#d9c9a8] bg-[#fbf7f0] px-5 py-10 text-center">
      <p className="text-sm leading-6 text-neutral-600">{children}</p>
      {href && action ? (
        <Link href={href} className="mt-4 inline-flex rounded-full bg-[#1c1f26] px-4 py-2 text-xs font-semibold text-[#e4c65a]">
          {action}
        </Link>
      ) : null}
    </div>
  );
}

export function GhostLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={storeGhostClass}>
      {children}
    </Link>
  );
}
