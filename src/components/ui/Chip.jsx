const VARIANTS = {
  default: "",
  ok: "chip-ok",
  danger: "chip-no",
  gold: "chip-gold",
  sky: "chip-sky",
  purple: "chip-plum"
};

export function Chip({ children, variant = "default", className = "", title }) {
  return (
    <span className={`chip ${VARIANTS[variant] || ""} ${className}`} title={title}>
      {children}
    </span>
  );
}
