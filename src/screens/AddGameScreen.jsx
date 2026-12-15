import { useMemo, useState } from "react";
import { BookMarked, Check, Clock, Gauge, Plus, Search, Users } from "lucide-react";
import { TopBar } from "../components/TopBar";
import { GameForm, formToGame } from "../components/GameForm";
import { EmptyState } from "../components/EmptyState";
import { Chip } from "../components/ui/Chip";
import { curatedGuides } from "../data/curatedGuides";
import { emptyForm } from "../data/options";
import { bestPlayersText, gameKey, isPlayable, normalizeKey, timeText, typeColor } from "../utils/gameUtils";

function ResultRow({ game, owned, players, onAdd, onOpen, onPreview, index }) {
  const best = bestPlayersText(game);
  const fits = Boolean(players) && isPlayable(game, players);
  const [busy, setBusy] = useState(false);

  return (
    <li className="panel float-up flex items-center gap-3 p-3 pl-4" style={{ "--i": Math.min(index, 10), "--type": typeColor(game.type, game.level) }}>
      <span className="h-10 w-1 shrink-0 rounded-full" style={{ background: "rgb(var(--type))" }} />
      <button type="button" onClick={() => onPreview(game)} className="min-w-0 flex-1 text-left" aria-label={`Ver detalle de ${game.name}`}>
        <p translate="no" className="notranslate truncate font-display text-lg font-bold leading-tight text-bone">
          {game.name}
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1">
          <Chip variant={fits ? "ok" : "default"}>
            <Users size={11} /> {game.min}–{game.max}
          </Chip>
          <Chip>
            <Clock size={11} /> {timeText(game)}
          </Chip>
          {best && <Chip variant="gold">Ideal {best}</Chip>}
          {game.bggRating && (
            <Chip variant="sky">
              <Gauge size={11} /> {Number(game.bggRating).toFixed(1)}
            </Chip>
          )}
          {game.curated && <Chip variant="purple">📜 Con guía</Chip>}
        </div>
      </button>
      {owned ? (
        <button type="button" onClick={() => onOpen(owned)} className="btn btn-sm btn-mint shrink-0">
          <Check size={15} /> Lo tenés
        </button>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await onAdd(game);
            setBusy(false);
          }}
          className="btn btn-sm btn-gold shrink-0"
        >
          <Plus size={15} /> Sumar
        </button>
      )}
    </li>
  );
}

export function AddGameScreen({ games, catalog, catalogState, players, onAdd, onCreate, onOpenGame, onPreviewGame }) {
  const [tab, setTab] = useState("catalog");
  const [query, setQuery] = useState("");
  const [onlyFits, setOnlyFits] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [limit, setLimit] = useState(30);

  const ownedByKey = useMemo(() => new Map(games.map((g) => [gameKey(g), g])), [games]);

  const pool = useMemo(() => {
    const curated = curatedGuides.map((g) => ({ ...g, curated: true }));
    const curatedKeys = new Set(curated.map(gameKey));
    return [...curated, ...catalog.filter((g) => !curatedKeys.has(gameKey(g)))];
  }, [catalog]);

  const results = useMemo(() => {
    const q = normalizeKey(query).replace(/-/g, " ");
    let list = pool;
    if (q.length >= 2) {
      const words = q.split(" ").filter(Boolean);
      list = pool
        .map((g) => {
          const name = normalizeKey(g.name).replace(/-/g, " ");
          const score = name.startsWith(q) ? 0 : name.includes(q) ? 1 : words.every((w) => name.includes(w)) ? 2 : 9;
          return { g, score };
        })
        .filter((x) => x.score < 9)
        .sort((a, b) => a.score - b.score)
        .map((x) => x.g);
    } else {
      list = pool.filter((g) => !g.curated);
    }
    if (onlyFits && players) list = list.filter((g) => isPlayable(g, players));
    return list;
  }, [pool, query, onlyFits, players]);
  const shownResults = results.slice(0, limit);

  const createManual = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await onCreate(formToGame(form));
      setForm({ ...emptyForm });
    } finally {
      setSaving(false);
    }
  };

  const browsing = normalizeKey(query).length < 2;

  return (
    <>
      <TopBar />
      <main className="mx-auto max-w-4xl space-y-4 px-4 pt-5 lg:px-6">
        <section>
          <p className="eyebrow">Nuevo en el estante</p>
          <h1 className="mt-1 text-4xl font-bold leading-none text-bone sm:text-5xl">Agregar juego</h1>
        </section>

        <div className="panel-felt grid grid-cols-2 gap-1 p-1" role="tablist">
          {[
            ["catalog", "Catálogo", Search],
            ["manual", "Cargar a mano", BookMarked]
          ].map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`tab !flex-row !justify-center !gap-2 !py-2.5 !text-sm ${tab === id ? "tab-on" : ""}`}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>

        {tab === "catalog" ? (
          <>
            <div className="panel p-3 sm:p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setLimit(30);
                  }}
                  placeholder="Ej: Catan, Dixit, Azul…"
                  className="field !pl-10"
                  aria-label="Buscar en el catálogo"
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                {players ? (
                  <button type="button" onClick={() => setOnlyFits((v) => !v)} className={`chip !py-1.5 ${onlyFits ? "chip-active" : ""}`}>
                    Solo los que entran con {players}
                  </button>
                ) : (
                  <span />
                )}
                <span className="text-xs font-semibold text-bone/50">
                  {catalogState === "ready"
                    ? `${pool.length.toLocaleString("es-AR")} juegos en el catálogo`
                    : catalogState === "error"
                      ? "No se pudo cargar el catálogo"
                      : "Cargando catálogo…"}
                </span>
              </div>
            </div>

            {browsing && <p className="eyebrow !text-bone/50">Los mejor rankeados · tocá un juego para ver el detalle</p>}

            {results.length > 0 ? (
              <ul className="space-y-2.5">
                {shownResults.map((game, i) => (
                  <ResultRow
                    key={`${game.curated ? "cur" : "cat"}-${game.id}`}
                    game={game}
                    index={i}
                    players={players}
                    owned={ownedByKey.get(gameKey(game))}
                    onAdd={onAdd}
                    onOpen={onOpenGame}
                    onPreview={onPreviewGame}
                  />
                ))}
              </ul>
            ) : null}
            {results.length > shownResults.length ? (
              <button type="button" onClick={() => setLimit((n) => n + 30)} className="btn w-full">
                Ver más ({(results.length - shownResults.length).toLocaleString("es-AR")} restantes)
              </button>
            ) : null}
            {results.length === 0 && catalogState !== "loading" && (
              <EmptyState
                icon="🧭"
                title={query.trim() ? `No encontramos «${query.trim()}»` : "Nada con ese filtro"}
                actions={
                  <button
                    type="button"
                    onClick={() => {
                      setForm({ ...emptyForm, name: query.trim() });
                      setTab("manual");
                    }}
                    className="btn btn-gold"
                  >
                    <Plus size={16} /> Cargarlo a mano
                  </button>
                }
              >
                Puede estar con otro nombre (probá en inglés) o no estar en el catálogo.
              </EmptyState>
            )}
          </>
        ) : (
          <section className="panel p-4 sm:p-5">
            <p className="text-sm leading-6 text-bone/65">
              Con nombre, jugadores y duración ya aparece en tu biblioteca. La guía la podés escribir ahora o más adelante.
            </p>
            <div className="mt-4">
              <GameForm form={form} setForm={setForm} />
            </div>
            <button type="button" onClick={createManual} disabled={saving || !form.name.trim()} className="btn btn-gold mt-5 w-full !min-h-[52px]">
              {saving ? "Guardando…" : "Guardar juego"}
            </button>
          </section>
        )}
      </main>
    </>
  );
}
