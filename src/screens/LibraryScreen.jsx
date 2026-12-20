import { useMemo, useRef, useState } from "react";
import { Check, Cloud, Download, LogIn, LogOut, Minus, Plus, Search, SlidersHorizontal, Upload, UserRound, X } from "lucide-react";
import { TopBar } from "../components/TopBar";
import { GameCard } from "../components/GameCard";
import { EmptyState } from "../components/EmptyState";
import { Modal } from "../components/ui/Modal";
import { Chip } from "../components/ui/Chip";
import { GameRow } from "../components/GameRow";
import { ViewToolbar } from "../components/ViewToolbar";
import { MeepleRow } from "../components/ui/Meeple";
import { D12Glyph } from "../components/brand/D12Logo";
import { curatedGuides } from "../data/curatedGuides";
import { modeOptions, timeOptions } from "../data/options";
import { isPlayable } from "../utils/gameUtils";
import { getRecommendationKey } from "../utils/recommendationUtils";

const emptyFilters = { query: "", type: "Todos", mode: "Todos", time: "Todos", loan: "Todos" };

/* ── Lista de deseos («Lo quiero») ── */
function WishlistSection({
  wishlist,
  players,
  user,
  wishShare,
  setWishShare,
  hasSharedLibraries,
  onPreviewGame,
  onToggleWish,
  onAddWishToLibrary,
  onBrowseCatalog
}) {
  const sorted = [...wishlist].sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
  return (
    <section className="space-y-3 pb-6">
      <p className="text-sm leading-6 text-bone/65">
        Juegos que te gustaría tener. Cuando lo consigas, tocá <b className="text-gold">¡Lo conseguí!</b> y pasa solo a tu biblioteca.
      </p>

      {user && hasSharedLibraries && (
        <label className="panel-felt flex cursor-pointer items-start gap-3 p-3">
          <input type="checkbox" checked={wishShare} onChange={(e) => setWishShare(e.target.checked)} className="mt-1 h-4 w-4 accent-[rgb(236,186,82)]" />
          <span className="text-sm leading-5 text-bone/75">
            <b className="text-bone">Mostrar mi lista en mis bibliotecas compartidas</b>
            <br />
            Aparece como «ideas de regalo» para quienes vean esas bibliotecas.
          </span>
        </label>
      )}

      {sorted.length === 0 ? (
        <EmptyState
          icon="🎁"
          title="Tu lista de deseos está vacía"
          actions={
            <button type="button" onClick={onBrowseCatalog} className="btn btn-gold">
              🧭 Explorar catálogo
            </button>
          }
        >
          Abrí cualquier juego del catálogo o de las sugerencias y tocá <b>🎁 Lo quiero</b>.
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {sorted.map((wish) => (
            <GameRow
              key={wish.id}
              game={wish}
              players={players}
              onOpen={() => onPreviewGame(wish)}
              extra={
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => onAddWishToLibrary(wish)} className="chip chip-gold !py-1">
                    ✨ ¡Lo conseguí!
                  </button>
                  <button type="button" onClick={() => onPreviewGame(wish)} className="chip !py-1">
                    Ver ficha
                  </button>
                  <button type="button" onClick={() => onToggleWish(wish)} className="chip !py-1">
                    Quitar
                  </button>
                </div>
              }
            />
          ))}
        </ul>
      )}
    </section>
  );
}

/* Cantidad de jugadores: arranca en «Todos» (sin filtro). Con + / − se elige un número
   y la lista se filtra; bajando de 1 o tocando «Todos» se vuelve a ver todo. */
export function PlayersStepper({ players, setPlayers, compact = false }) {
  const active = players !== null && players !== undefined;
  return (
    <div className={`flex items-center justify-between gap-3 ${compact ? "" : "panel-felt px-3 py-2.5"}`}>
      <div className="min-w-0">
        <p className="eyebrow !text-[0.62rem]">Jugadores</p>
        {active ? (
          <div className="mt-1 flex items-center gap-2">
            <span className="hidden sm:block">
              <MeepleRow count={players} />
            </span>
            <button type="button" onClick={() => setPlayers(null)} className="chip !py-0.5 !text-[0.68rem]">
              <X size={11} /> Ver todos
            </button>
          </div>
        ) : (
          <p className="mt-1 text-xs text-bone/50">Elegí cuántos son para filtrar</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!active}
          onClick={() => setPlayers((p) => (p <= 1 ? null : p - 1))}
          className="btn btn-sm btn-icon"
          aria-label="Menos jugadores"
        >
          <Minus size={16} />
        </button>
        <span
          key={String(players)}
          className={`float-up text-center font-display font-bold tabular-nums ${active ? "w-9 text-3xl text-gold" : "w-14 text-lg text-bone/70"}`}
          aria-live="polite"
        >
          {active ? players : "Todos"}
        </span>
        <button
          type="button"
          onClick={() => setPlayers((p) => (p === null || p === undefined ? 2 : Math.min(30, p + 1)))}
          className="btn btn-sm btn-icon btn-gold"
          aria-label="Más jugadores"
        >
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}

function FilterGroup({ label, options, value, onChange }) {
  return (
    <div>
      <p className="field-label">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {["Todos", ...options].map((option) => (
          <button key={option} type="button" onClick={() => onChange(option)} className={`chip !py-1.5 ${value === option ? "chip-active" : ""}`}>
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function Banner({ icon, title, children, actions }) {
  return (
    <div className="panel float-up flex flex-col gap-3 border-gold/35 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-3">
        <span className="text-2xl" aria-hidden="true">
          {icon}
        </span>
        <div>
          <p className="font-bold text-bone">{title}</p>
          <p className="mt-0.5 text-sm leading-6 text-bone/65">{children}</p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">{actions}</div>
    </div>
  );
}

function StarterPack({ onQuickAdd }) {
  const [picked, setPicked] = useState(() => new Set());
  const toggle = (id) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="panel mt-4 p-4 sm:p-5">
      <p className="eyebrow">Atajo</p>
      <h3 className="mt-1 text-xl font-bold text-bone">¿Tenés alguno de estos? Ya traen la guía escrita</h3>
      <p className="mt-1 text-sm text-bone/60">Marcá los que tengas y los sumamos de una.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {curatedGuides.map((game) => {
          const on = picked.has(game.id);
          return (
            <button
              key={game.id}
              type="button"
              onClick={() => toggle(game.id)}
              className={`chip !px-3 !py-2 !text-sm ${on ? "chip-active" : ""}`}
              aria-pressed={on}
            >
              {on ? <Check size={14} /> : <Plus size={14} />}
              {game.name}
            </button>
          );
        })}
      </div>
      <button type="button" disabled={!picked.size} onClick={() => onQuickAdd(curatedGuides.filter((g) => picked.has(g.id)))} className="btn btn-gold mt-4">
        Sumar {picked.size || ""} {picked.size === 1 ? "juego" : "juegos"}
      </button>
    </div>
  );
}

function AccountSheet({ open, onClose, user, onLogin, onLogout, onExport, onImport, onCopyAiPrompt, gamesCount }) {
  const fileRef = useRef(null);
  return (
    <Modal open={open} onClose={onClose} eyebrow="Tu cuenta" title={user ? user.displayName || "Jugador" : "Modo sin cuenta"} tone="panel">
      <div className="panel-felt flex items-center gap-3 p-3">
        {user?.photoURL ? (
          <img src={user.photoURL} alt="" className="h-11 w-11 rounded-full border border-gold/40" referrerPolicy="no-referrer" />
        ) : (
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold/15 text-gold">
            <UserRound size={20} />
          </span>
        )}
        <div className="min-w-0 text-sm">
          <p className="truncate font-bold text-bone">{user ? user.email : "Guardando en este navegador"}</p>
          <p className="text-bone/55">
            {gamesCount} {gamesCount === 1 ? "juego" : "juegos"} en tu biblioteca {user ? "· sincronizado ☁️" : ""}
          </p>
        </div>
      </div>

      {!user && (
        <button type="button" onClick={onLogin} className="btn btn-gold mt-3 w-full">
          <LogIn size={16} /> Entrar con Google para sincronizar
        </button>
      )}

      <p className="field-label mt-5">Respaldo</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onExport} className="btn">
          <Download size={16} /> Exportar
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className="btn">
          <Upload size={16} /> Importar
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImport(file);
            e.target.value = "";
          }}
        />
      </div>
      <p className="mt-2 text-xs leading-5 text-bone/50">
        Bajá un archivo con todos tus juegos, guías y notas. Sirve para pasarlos a otro dispositivo o cuenta.
      </p>

      <div className="mt-4 rounded-2xl border border-sky/25 bg-sky/5 p-4">
        <p className="font-bold text-bone">🤖 Completar datos con una IA</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-6 text-bone/70">
          <li>
            Tocá <b>Exportar</b> (el archivo ya trae las instrucciones adentro).
          </li>
          <li>Subilo a Claude u otra IA y pedile que complete lo que falta. Si querés, pegá también las instrucciones.</li>
          <li>
            Guardá el JSON que te devuelve y tocá <b>Importar</b>: actualiza tus juegos sin duplicarlos.
          </li>
        </ol>
        <button type="button" onClick={onCopyAiPrompt} className="btn btn-sm mt-3 w-full">
          Copiar instrucciones para la IA
        </button>
        <p className="mt-2 text-xs leading-5 text-bone/50">Revisá las guías después: una IA puede equivocarse con reglas de juegos poco conocidos.</p>
      </div>

      {user && (
        <button type="button" onClick={onLogout} className="btn btn-quiet mt-5 w-full">
          <LogOut size={16} /> Cerrar sesión
        </button>
      )}
    </Modal>
  );
}

export function LibraryScreen({
  mode,
  user,
  onLogin,
  onLogout,
  onExport,
  onImport,
  players,
  setPlayers,
  games,
  favs,
  loading,
  visibleGames,
  filters,
  setFilters,
  onOpenGame,
  onToggleFav,
  onRoll,
  onNavigate,
  onQuickAdd,
  legacyFavGames,
  onRestoreLegacy,
  onDismissLegacy,
  pendingUpload,
  onUploadLocal,
  onDismissUpload,
  recommendations,
  onPreviewGame,
  onBrowseCatalog,
  onCopyAiPrompt,
  boostedKeys,
  onHideRecommendation,
  onBoostRecommendation,
  viewPrefs,
  setViewPrefs,
  wishlist,
  onToggleWish,
  wishShare,
  setWishShare,
  hasSharedLibraries,
  onAddWishToLibrary
}) {
  const [showFilters, setShowFilters] = useState(false);
  const [favMode, setFavMode] = useState("favs"); // "favs" | "wish"
  const [accountOpen, setAccountOpen] = useState(false);
  const isFavs = mode === "favorites";

  const typesInLibrary = useMemo(() => [...new Set(games.map((g) => g.type).filter(Boolean))].sort(), [games]);
  const activeFilters = [filters.type, filters.mode, filters.time, filters.loan || "Todos"].filter((v) => v !== "Todos").length;
  const lentCount = games.filter((g) => g.loan?.to).length;
  const showingWishlist = isFavs && favMode === "wish";
  const set = (patch) => setFilters((prev) => ({ ...prev, ...patch }));
  const playableCount = games.filter((g) => isPlayable(g, players)).length;
  const hasPlayers = players !== null && players !== undefined;
  const libraryEmpty = !loading && games.length === 0;

  return (
    <>
      <TopBar
        right={
          <>
            <button type="button" onClick={onRoll} disabled={!games.length} className="btn btn-sm btn-gold" title="Elegir un juego al azar">
              <D12Glyph className="h-5 w-5" label="" />
              <span className="hidden sm:inline">Tirar el dado</span>
              <span className="sm:hidden">Tirar</span>
            </button>
            <button type="button" onClick={() => setAccountOpen(true)} className="btn btn-sm btn-icon" aria-label="Cuenta y respaldo">
              {user?.photoURL ? (
                <img src={user.photoURL} alt="" className="h-7 w-7 rounded-full" referrerPolicy="no-referrer" />
              ) : user ? (
                <UserRound size={18} />
              ) : (
                <Cloud size={18} className="text-muted" />
              )}
            </button>
          </>
        }
      />

      <main className="mx-auto max-w-6xl space-y-4 px-4 pt-5 lg:px-6">
        <section className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">{isFavs ? "Los de siempre" : "Tu estante"}</p>
            <h1 className="mt-1 text-4xl font-bold leading-none text-bone sm:text-5xl">{isFavs ? "Favoritos" : "Mi biblioteca"}</h1>
          </div>
          {!libraryEmpty && !showingWishlist && (
            <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
              <p className="text-sm font-semibold text-bone/60">
                {isFavs ? `${favs.length} marcados` : `${games.length} ${games.length === 1 ? "juego" : "juegos"}`}
                {hasPlayers && (
                  <>
                    {" "}
                    ·{" "}
                    <span className="text-mint">
                      {playableCount} entran con {players}
                    </span>
                  </>
                )}
              </p>
              <div className="flex shrink-0 gap-2">
                {lentCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      set({ loan: filters.loan === "Prestados" ? "Todos" : "Prestados" });
                    }}
                    className={`btn btn-sm ${filters.loan === "Prestados" ? "!border-ruby/60 !bg-ruby/15" : ""}`}
                  >
                    📤 {lentCount} {lentCount === 1 ? "prestado" : "prestados"}
                  </button>
                )}
                <button type="button" onClick={onBrowseCatalog} className="btn btn-sm">
                  🧭 Explorar catálogo
                </button>
              </div>
            </div>
          )}
        </section>

        {isFavs && (
          <div className="panel-felt grid grid-cols-2 gap-1 p-1" role="tablist">
            {[
              ["favs", `⭐ Favoritos (${favs.length})`],
              ["wish", `🎁 Lo quiero (${wishlist.length})`]
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={favMode === id}
                onClick={() => setFavMode(id)}
                className={`tab !py-2.5 !text-sm ${favMode === id ? "tab-on" : ""}`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {pendingUpload.length > 0 && (
          <Banner
            icon="☁️"
            title={`Tenés ${pendingUpload.length} ${pendingUpload.length === 1 ? "juego guardado" : "juegos guardados"} en este dispositivo`}
            actions={
              <>
                <button type="button" onClick={onDismissUpload} className="btn btn-sm btn-quiet">
                  Ahora no
                </button>
                <button type="button" onClick={onUploadLocal} className="btn btn-sm btn-gold">
                  Subir a mi cuenta
                </button>
              </>
            }
          >
            Los cargaste antes de iniciar sesión. Si los subís, vas a verlos en todos tus dispositivos.
          </Banner>
        )}

        {legacyFavGames.length > 0 && (
          <Banner
            icon="📦"
            title="Los juegos precargados ya no vienen por defecto"
            actions={
              <>
                <button type="button" onClick={onDismissLegacy} className="btn btn-sm btn-quiet">
                  Descartar
                </button>
                <button type="button" onClick={onRestoreLegacy} className="btn btn-sm btn-gold">
                  Sumarlos
                </button>
              </>
            }
          >
            Ahora cada biblioteca arranca vacía. Tenías {legacyFavGames.length} de esos en favoritos ({legacyFavGames.map((g) => g.name).join(", ")}). ¿Los
            sumamos a la tuya?
          </Banner>
        )}

        {showingWishlist ? (
          <WishlistSection
            wishlist={wishlist}
            players={players}
            user={user}
            wishShare={wishShare}
            setWishShare={setWishShare}
            hasSharedLibraries={hasSharedLibraries}
            onPreviewGame={onPreviewGame}
            onToggleWish={onToggleWish}
            onAddWishToLibrary={onAddWishToLibrary}
            onBrowseCatalog={onBrowseCatalog}
          />
        ) : libraryEmpty ? (
          <>
            <EmptyState
              icon="🗝️"
              title="Tu estante está vacío"
              actions={
                <>
                  <button type="button" onClick={() => onNavigate("add")} className="btn btn-gold">
                    <Search size={16} /> Buscar en el catálogo
                  </button>
                  <button type="button" onClick={() => onNavigate("add")} className="btn">
                    <Plus size={16} /> Cargar uno a mano
                  </button>
                </>
              }
            >
              Sumá los juegos que tenés en casa. Hay un catálogo de más de 1.600 títulos para no tipear todo, y después podés escribir tu guía para cada uno.
            </EmptyState>
            <StarterPack onQuickAdd={onQuickAdd} />
          </>
        ) : (
          <>
            <section className="panel p-3 sm:p-4">
              <div className="grid gap-3 lg:grid-cols-[minmax(0,300px)_1fr] lg:items-center">
                <PlayersStepper players={players} setPlayers={setPlayers} />
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
                    <input
                      value={filters.query}
                      onChange={(e) => set({ query: e.target.value })}
                      placeholder={isFavs ? "Buscar en favoritos..." : "Buscar en tu biblioteca..."}
                      className="field !pl-10 !pr-10"
                      aria-label="Buscar juego"
                    />
                    {filters.query && (
                      <button
                        type="button"
                        onClick={() => set({ query: "" })}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted hover:text-bone"
                        aria-label="Borrar búsqueda"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFilters((v) => !v)}
                    className={`btn shrink-0 ${showFilters || activeFilters ? "btn-mint" : ""}`}
                    aria-expanded={showFilters}
                    aria-label="Filtros"
                  >
                    <SlidersHorizontal size={16} />
                    <span className="hidden sm:inline">Filtros</span>
                    {activeFilters > 0 && <span className="rounded-full bg-mint px-1.5 text-xs font-black text-ink">{activeFilters}</span>}
                  </button>
                </div>
              </div>

              {showFilters && (
                <div className="float-up mt-4 grid gap-4 border-t border-gold/15 pt-4 md:grid-cols-2">
                  <FilterGroup label="Duración" options={timeOptions} value={filters.time} onChange={(time) => set({ time })} />
                  {lentCount > 0 && (
                    <FilterGroup label="Dónde está" options={["En casa", "Prestados"]} value={filters.loan || "Todos"} onChange={(loan) => set({ loan })} />
                  )}
                  <FilterGroup label="Modo" options={modeOptions} value={filters.mode} onChange={(mode) => set({ mode })} />
                  {typesInLibrary.length > 1 && <FilterGroup label="Tipo" options={typesInLibrary} value={filters.type} onChange={(type) => set({ type })} />}
                  <div className="md:col-span-2">
                    <button type="button" onClick={() => setFilters(emptyFilters)} className="btn btn-sm btn-quiet">
                      Limpiar filtros
                    </button>
                  </div>
                </div>
              )}
            </section>

            {loading && <p className="py-10 text-center font-display text-xl text-bone/50">Acomodando el estante…</p>}

            {!loading && visibleGames.length === 0 && (
              <EmptyState
                icon={isFavs && !favs.length ? "⭐" : "🔍"}
                title={isFavs && !favs.length ? "Todavía no marcaste favoritos" : "Nada por acá con esos filtros"}
                actions={
                  isFavs && !favs.length ? (
                    <button type="button" onClick={() => onNavigate("library")} className="btn btn-gold">
                      Ir a mi biblioteca
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setFilters(emptyFilters);
                        setPlayers(null);
                      }}
                      className="btn btn-gold"
                    >
                      Ver todos mis juegos
                    </button>
                  )
                }
              >
                {isFavs && !favs.length
                  ? "Tocá la estrella de los juegos que más salen y armá tu lista rápida para la próxima juntada."
                  : hasPlayers
                    ? `Ninguno entra con ${players} jugadores con estos filtros. Probá otra cantidad o tocá «Ver todos».`
                    : "Probá con otra búsqueda o sacá algún filtro."}
              </EmptyState>
            )}

            {!loading && visibleGames.length > 0 && (
              <ViewToolbar
                sort={viewPrefs.sort}
                setSort={(sort) => setViewPrefs((p) => ({ ...p, sort }))}
                view={viewPrefs.view}
                setView={(view) => setViewPrefs((p) => ({ ...p, view }))}
                count={visibleGames.length}
                label={`Mostrando ${visibleGames.length} de ${isFavs ? favs.length : games.length}`}
              />
            )}

            {viewPrefs.view === "list" ? (
              <ul className="space-y-2 pb-4">
                {visibleGames.map((game) => (
                  <GameRow
                    key={game.id}
                    game={game}
                    players={players}
                    isFav={favs.includes(game.id)}
                    onOpen={() => onOpenGame(game)}
                    onToggleFav={onToggleFav}
                  />
                ))}
              </ul>
            ) : (
              <section className="grid gap-4 pb-4 sm:grid-cols-2 xl:grid-cols-3">
                {visibleGames.map((game, i) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    players={players}
                    index={i}
                    isFav={favs.includes(game.id)}
                    onOpen={() => onOpenGame(game)}
                    onToggleFav={onToggleFav}
                  />
                ))}
              </section>
            )}
          </>
        )}

        {isFavs && !showingWishlist && favs.length > 0 && (
          <section className="pb-6">
            <div className="divider-ornament my-4 text-sm">✦</div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">El oráculo sugiere</p>
                <h2 className="mt-1 text-3xl font-bold text-bone">También podrían gustarte</h2>
                <p className="mt-1 max-w-xl text-sm leading-6 text-bone/60">
                  Según tus favoritos. Tocá uno para ver de qué se trata, y usá <b className="text-mint">👍 Más así</b> o{" "}
                  <b className="text-bone/80">🙈 No me interesa</b> para afinar lo que te sugerimos.
                </p>
              </div>
              <button type="button" onClick={onBrowseCatalog} className="btn btn-sm shrink-0">
                🧭 Ver todo el catálogo
              </button>
            </div>

            {recommendations.length === 0 ? (
              <p className="mt-4 rounded-xl bg-black/20 p-4 text-sm text-bone/60">Consultando el catálogo…</p>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {recommendations.map((game, i) => {
                  const fromCatalog = game.recommendationSource === "catalog";
                  const boosted = boostedKeys.has(getRecommendationKey(game));
                  return (
                    <GameCard
                      key={`rec-${game.recommendationSource}-${game.id}`}
                      game={game}
                      players={players}
                      index={i}
                      onOpen={() => (fromCatalog ? onPreviewGame(game) : onOpenGame(game))}
                      footer={
                        <div className="-mx-1 mt-4 grid grid-cols-2 gap-2 border-t border-gold/15 pt-3" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => onBoostRecommendation(game)}
                            className={`btn btn-sm ${boosted ? "btn-mint" : ""}`}
                            aria-pressed={boosted}
                          >
                            👍 {boosted ? "Más así ✓" : "Más así"}
                          </button>
                          <button type="button" onClick={() => onHideRecommendation(game)} className="btn btn-sm">
                            🙈 No me interesa
                          </button>
                        </div>
                      }
                    >
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Chip variant={fromCatalog ? "sky" : "ok"}>{fromCatalog ? "🧭 Del catálogo" : "📚 Ya lo tenés"}</Chip>
                        {game.recommendationReasons?.length > 0 && (
                          <span className="text-xs text-bone/55">
                            por <span className="font-bold text-gold">{game.recommendationReasons.join(", ")}</span>
                          </span>
                        )}
                      </div>
                    </GameCard>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      <AccountSheet
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        user={user}
        onLogin={() => {
          setAccountOpen(false);
          onLogin();
        }}
        onLogout={() => {
          setAccountOpen(false);
          onLogout();
        }}
        onExport={onExport}
        onImport={onImport}
        onCopyAiPrompt={onCopyAiPrompt}
        gamesCount={games.length}
      />
    </>
  );
}
