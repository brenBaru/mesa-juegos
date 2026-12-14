import { ArrowLeft } from "lucide-react";
import { D12Logo } from "./brand/D12Logo";
import { APP_NAME, APP_SUBTITLE } from "../data/options";

export function TopBar({ onBack, backLabel = "Volver", right, title, eyebrow }) {
  return (
    <header className="sticky top-0 z-30 border-b border-gold/15 bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 lg:px-6">
        {onBack ? (
          <button type="button" onClick={onBack} className="btn btn-sm">
            <ArrowLeft size={16} />
            {backLabel}
          </button>
        ) : (
          <div className="flex min-w-0 items-center gap-3">
            <D12Logo compact />
            <div className="min-w-0">
              <p translate="no" className="notranslate truncate font-display text-xl font-bold leading-none text-bone sm:text-2xl">
                {title || APP_NAME}
              </p>
              <p className="mt-1 hidden text-[10px] font-extrabold uppercase tracking-[0.2em] text-gold/80 sm:block">{eyebrow || APP_SUBTITLE}</p>
            </div>
          </div>
        )}
        <div className="flex items-center gap-2">{right}</div>
      </div>
    </header>
  );
}
