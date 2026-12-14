export function Meeple({ className = "h-4 w-4", filled = true }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.2c2.2 0 3.7 1.6 3.7 3.6 0 1.1-.5 2-1.2 2.7 2.6.6 6.6 1.9 7.3 3.6.4 1-.6 1.8-2 1.6-.9-.1-1.8-.4-2.6-.6.6 2.2 1.9 5.1 2.9 6.9.5.9-.1 1.8-1.1 1.8h-3.4c-.6 0-1-.3-1.3-.8L12 18.4l-2.3 4.6c-.3.5-.7.8-1.3.8H5c-1 0-1.6-.9-1.1-1.8 1-1.8 2.3-4.7 2.9-6.9-.8.2-1.7.5-2.6.6-1.4.2-2.4-.6-2-1.6.7-1.7 4.7-3 7.3-3.6-.7-.7-1.2-1.6-1.2-2.7 0-2 1.5-3.6 3.7-3.6Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={filled ? 0 : 1.6}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MeepleRow({ count, max = 10 }) {
  const shown = Math.min(count, max);
  return (
    <div className="flex items-end gap-[2px]" aria-hidden="true">
      {Array.from({ length: shown }).map((_, i) => (
        <Meeple key={i} className="h-3.5 w-3.5 text-gold/80" />
      ))}
      {count > max && <span className="ml-1 text-[10px] font-black text-gold/80">+{count - max}</span>}
    </div>
  );
}
