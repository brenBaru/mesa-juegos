import { LayoutGrid, List } from "lucide-react";
import { SORT_OPTIONS } from "../utils/gameUtils";

export function ViewToolbar({ sort, setSort, view, setView, count, label }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm font-semibold text-bone/60">{label ?? `${count} ${count === 1 ? "juego" : "juegos"}`}</p>
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor="sort-select">
          Ordenar
        </label>
        <select id="sort-select" value={sort} onChange={(e) => setSort(e.target.value)} className="field !min-h-[36px] !w-auto !py-1.5 !text-sm">
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <div className="flex rounded-xl border border-bone/15 bg-black/25 p-0.5" role="group" aria-label="Vista">
          {[
            ["cards", LayoutGrid, "Cartas"],
            ["list", List, "Lista compacta"]
          ].map(([id, Icon, title]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              title={title}
              aria-label={title}
              aria-pressed={view === id}
              className={`flex h-8 w-9 items-center justify-center rounded-lg transition ${view === id ? "bg-gold text-ink" : "text-muted hover:text-bone"}`}
            >
              <Icon size={16} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
