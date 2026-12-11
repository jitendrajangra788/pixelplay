export function HomeGoldStreaks({ variant = "hero" }: { variant?: "hero" | "footer" }) {
  const isFooter = variant === "footer";

  return (
    <div
      aria-hidden="true"
      className={`home-gold-streaks pointer-events-none absolute inset-x-0 overflow-hidden ${
        isFooter ? "bottom-0 h-[28%] opacity-80" : "inset-0 opacity-40"
      }`}
    >
      <div className="home-gold-bloom home-gold-bloom-a" />
      <div className="home-gold-bloom home-gold-bloom-b" />

      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`goldBeamA-${variant}`} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#d4af37" stopOpacity="0" />
            <stop offset="30%" stopColor="#f0d56a" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#fff6c8" stopOpacity="1" />
            <stop offset="70%" stopColor="#e4c65a" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#8f7320" stopOpacity="0" />
          </linearGradient>
          <filter id={`goldGlow-${variant}`} x="-20%" y="-300%" width="140%" height="700%">
            <feGaussianBlur stdDeviation="7" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <path
          className="home-gold-beam home-gold-beam-a"
          d="M-80 620 C 260 540, 540 700, 860 600 S 1260 520, 1520 610"
          fill="none"
          stroke={`url(#goldBeamA-${variant})`}
          strokeWidth={isFooter ? "3" : "2"}
          filter={`url(#goldGlow-${variant})`}
        />
        <path
          className="home-gold-beam home-gold-beam-b"
          d="M-40 720 C 300 780, 580 640, 920 740 S 1280 800, 1520 720"
          fill="none"
          stroke={`url(#goldBeamA-${variant})`}
          strokeWidth="1.6"
          opacity="0.65"
          filter={`url(#goldGlow-${variant})`}
        />
      </svg>
    </div>
  );
}
