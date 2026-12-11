import Image from "next/image";

const LOGO_SRC = "/brand/a3-iq-puzzles.webp";

function splitName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return { primary: parts[0], secondary: parts.slice(1).join(" ") };
  }
  return { primary: name, secondary: "" };
}

export function BrandLockup({
  name,
  large = false,
  light = false,
}: {
  name: string;
  large?: boolean;
  light?: boolean;
}) {
  const { primary, secondary } = splitName(name);
  const size = large ? "h-[3.25rem] w-[3.25rem] sm:h-16 sm:w-16" : "h-10 w-10 sm:h-12 sm:w-12";
  const px = large ? 64 : 48;

  return (
    <span className="group flex min-w-0 items-center gap-2.5 sm:gap-3.5">
      <span
        className={`brand-mark relative shrink-0 overflow-hidden rounded-full bg-[#12100c] ring-1 ring-[#d4af37]/45 transition duration-500 ease-out group-hover:ring-[#e8c84d]/80 ${size}`}
      >
        <Image
          src={LOGO_SRC}
          alt=""
          width={px}
          height={px}
          priority={!large}
          className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.05]"
          sizes={`${px}px`}
        />
      </span>

      <span className={`min-w-0 leading-none ${large ? "" : "max-[360px]:hidden"}`}>
        <span className="brand-primary block">
          <span
            className={`block truncate font-[family-name:var(--font-syne)] font-bold tracking-[-0.045em] transition duration-300 ${
              light ? "text-[#f3eee4] group-hover:text-white" : "text-[#14110e] group-hover:text-black"
            } ${large ? "text-[1.35rem] sm:text-[1.7rem]" : "text-[1.05rem] sm:text-[1.22rem]"}`}
          >
            {primary}
          </span>
        </span>
        {secondary ? (
          <span
            className={`brand-secondary mt-1.5 block truncate font-semibold uppercase ${
              large ? "text-[10px] tracking-[0.28em] sm:text-[11px]" : "text-[9px] tracking-[0.24em] sm:text-[10px] sm:tracking-[0.26em]"
            }`}
          >
            {secondary}
          </span>
        ) : null}
        {large ? (
          <span className={`mt-2.5 block text-[10px] font-medium uppercase tracking-[0.2em] ${light ? "text-[#9a9080]" : "text-neutral-400"}`}>
            Challenge · Solve · Evolve
          </span>
        ) : null}
      </span>
    </span>
  );
}

export function BrandSeal({
  className = "",
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const width =
    size === "sm"
      ? "w-[5.25rem] sm:w-[7.5rem] lg:w-[8.25rem]"
      : size === "lg"
        ? "w-[min(58vw,17.5rem)] sm:w-[min(42vw,20rem)]"
        : "w-[min(44vw,12.5rem)] sm:w-[13.5rem]";

  return (
    <div className={`brand-seal relative mx-auto aspect-square ${width} ${className}`}>
      <div
        aria-hidden="true"
        className="absolute inset-[-22%] rounded-full bg-[radial-gradient(circle,rgba(232,212,106,0.55),rgba(7,7,7,0.15)_45%,transparent_72%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="absolute inset-[-7%] rounded-full bg-[#070707]/80 ring-1 ring-[#e8d48a]/55 shadow-[0_0_0_1px_rgba(201,162,39,0.25)]"
      />
      <Image
        src={LOGO_SRC}
        alt="A3 IQ Puzzles"
        width={520}
        height={520}
        priority
        className="relative h-full w-full rounded-full object-cover shadow-[0_28px_70px_-18px_rgba(0,0,0,0.9)]"
        sizes="(min-width: 640px) 14rem, 44vw"
      />
    </div>
  );
}
