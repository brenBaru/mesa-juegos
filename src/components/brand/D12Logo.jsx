export function D12Glyph({ className = "h-8 w-8", label = "12" }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="d12-face" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f8dc8c" />
          <stop offset="0.5" stopColor="#ecba52" />
          <stop offset="1" stopColor="#a8741f" />
        </linearGradient>
      </defs>
      <path d="M50 4 L86 18 L97 52 L76 89 L50 97 L24 89 L3 52 L14 18 Z" fill="url(#d12-face)" stroke="#5c3d10" strokeWidth="3" strokeLinejoin="round" />
      <path d="M50 4 L50 26 M14 18 L32 38 M86 18 L68 38 M3 52 L27 57 M97 52 L73 57 M24 89 L38 70 M76 89 L62 70" stroke="#7a5417" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
      <path d="M50 26 L68 38 L73 57 L62 70 L38 70 L27 57 L32 38 Z" fill="#fff3cf" fillOpacity="0.35" stroke="#7a5417" strokeWidth="2.5" strokeLinejoin="round" />
      <text x="50" y="60" textAnchor="middle" fontSize="24" fontWeight="900" fill="#3b2508" fontFamily="Eczar, Georgia, serif">{label}</text>
    </svg>
  );
}

export function D12Logo({ compact = false }) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center rounded-2xl border border-gold/30 bg-black/30 shadow-[inset_0_2px_10px_rgba(0,0,0,.5)] ${
        compact ? "h-11 w-11" : "h-14 w-14"
      }`}
    >
      <div className="absolute inset-1 rounded-xl bg-gold/10 blur-md glow-pulse" />
      <D12Glyph className={`relative ${compact ? "h-8 w-8" : "h-10 w-10"}`} />
    </div>
  );
}
