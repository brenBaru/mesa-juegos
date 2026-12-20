import { useEffect, useMemo, useState } from "react";
import { BookmarkPlus, Check, Copy, Eye, LogIn, MessageCircle, PenLine, Plus, RefreshCw, Search, Share2, Trash2, UserPlus, Users, X } from "lucide-react";
import { TopBar } from "../components/TopBar";
import { GameCard } from "../components/GameCard";
import { GuideView } from "../components/GuideView";
import { EmptyState } from "../components/EmptyState";
import { OwnersPicker } from "../components/OwnersPicker";
import { ConfirmModal, Modal } from "../components/ui/Modal";
import { Field } from "../components/ui/FormFields";
import { Chip } from "../components/ui/Chip";
import { PlayersStepper } from "./LibraryScreen";
import { curatedGuides } from "../data/curatedGuides";
import { LIBRARY_EMOJIS } from "../data/options";
import {
  addGamesToLibrary,
  addOwner,
  deleteLibrary,
  firstName,
  forgetLibrary,
  inviteLink,
  joinLibrary,
  leaveLibrary,
  regenerateInvite,
  removeLibraryGame,
  removeOwner,
  subscribeInvite,
  subscribeLibrary,
  subscribeLibraryGames,
  subscribeMembers,
  updateLibraryInfo,
  viewLink,
  subscribeWishes,
  syncLibraryFromMine
} from "../data/sharedLibraries";
import { cleanVibe, gameKey, gameTags, isPlayable, normalizeKey, sortGames, timeText } from "../utils/gameUtils";
import { GameRow } from "../components/GameRow";
import { ViewToolbar } from "../components/ViewToolbar";

/* Dueños de un juego compartido, marcando a quién se lo prestaron (sin decir a quién). */
function OwnerTags({ game, me }) {
  const lent = new Set(game.lentOut || []);
  if (!(game.owners || []).length) return <span className="text-xs italic text-bone/40">Sin dueño marcado</span>;
  return game.owners.map((o) => (
    <span
      key={o}
      title={lent.has(o) ? `${o} lo tiene prestado ahora` : undefined}
      className={`rounded-md px-2 py-0.5 text-xs font-bold ${o === me ? "bg-gold text-ink" : "bg-gold/10 text-gold"} ${lent.has(o) ? "opacity-70" : ""}`}
    >
      {o}
      {lent.has(o) ? " · 📤 prestado" : ""}
    </span>
  ));
}

/* ── Compartir: link para mirar / link para colaborar ── */
async function shareOrCopy(url, title, text, showToast) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch (error) {
      if (error?.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    showToast("Link copiado. ¡Pegalo donde quieras!", "🔗");
  } catch {
    window.prompt("Copiá el link:", url);
  }
}

function LinkCard({ icon: Icon, title, text, url, shareText, libraryName, showToast, tone }) {
  return (
    <div className={`rounded-2xl border p-4 ${tone}`}>
      <div className="flex items-start gap-3">
        <Icon size={20} className="mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-bold text-bone">{title}</p>
          <p className="mt-0.5 text-sm leading-5 text-bone/60">{text}</p>
          <p className="mt-2 truncate rounded-lg bg-black/30 px-2 py-1.5 font-mono text-xs text-bone/60">{url}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => shareOrCopy(url, libraryName, shareText, showToast)} className="btn btn-sm">
          <Share2 size={14} /> Compartir
        </button>
        <a href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}`} target="_blank" rel="noreferrer" className="btn btn-sm">
          <MessageCircle size={14} /> WhatsApp
        </a>
      </div>
      <button
        type="button"
        onClick={() => navigator.clipboard?.writeText(url).then(() => showToast("Link copiado.", "🔗"))}
        className="btn btn-sm btn-quiet mt-1 w-full"
      >
        <Copy size={14} /> Copiar link
      </button>
    </div>
  );
}

function ShareModal({ open, onClose, library, inviteCode, isOwner, showToast }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} eyebrow="Invitar" title={`Compartir «${library.name}»`}>
      <div className="space-y-3">
        <LinkCard
          icon={Eye}
          title="Para mirar"
          text="Ven todos los juegos, de quién es cada uno y las guías. No necesitan cuenta ni pueden cambiar nada."
          url={viewLink(library.id)}
          shareText={`Mirá los juegos de «${library.name}» en Roll For Game 🎲`}
          libraryName={library.name}
          showToast={showToast}
          tone="border-sky/30 bg-sky/5 text-sky"
        />
        {inviteCode && (
          <LinkCard
            icon={UserPlus}
            title="Para colaborar"
            text="Quien lo abra (con Google) se suma y puede cargar sus propios juegos. Pasalo solo a quien quieras."
            url={inviteLink(library.id, inviteCode)}
            shareText={`Sumate a «${library.name}» y cargá tus juegos de mesa 🎲`}
            libraryName={library.name}
            showToast={showToast}
            tone="border-gold/35 bg-gold/5 text-gold"
          />
        )}
        {isOwner && inviteCode && (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await regenerateInvite(library.id).catch(() => showToast("No se pudo regenerar.", "⚠️"));
              setBusy(false);
              showToast("Listo: el link de colaborar anterior dejó de funcionar.", "🔒");
            }}
            className="btn btn-sm btn-quiet w-full"
          >
            <RefreshCw size={14} /> Generar un link de colaborar nuevo (anula el anterior)
          </button>
        )}
      </div>
    </Modal>
  );
}

/* ── Sumar juegos a la biblioteca compartida ── */
function AddGamesModal({ open, onClose, library, user, myGames, catalog, knownOwners, existingKeys, showToast, initialTab, preselectAll }) {
  const [tab, setTab] = useState(initialTab || (myGames.length ? "mine" : "search"));
  const [owners, setOwners] = useState(() => [firstName(user)]);
  const [picked, setPicked] = useState(() => (preselectAll ? new Set(myGames.filter((g) => !existingKeys.has(gameKey(g))).map((g) => g.id)) : new Set()));
  const [query, setQuery] = useState("");
  const [manual, setManual] = useState({ name: "", min: 2, max: 6 });
  const [busy, setBusy] = useState(false);

  const available = myGames.filter((g) => !existingKeys.has(gameKey(g))).sort((a, b) => a.name.localeCompare(b.name));
  const alreadyShared = myGames.length - available.length;

  const searchResults = useMemo(() => {
    const q = normalizeKey(query).replace(/-/g, " ");
    if (q.length < 2) return [];
    const pool = [...curatedGuides, ...catalog];
    const seen = new Set();
    return pool
      .filter((g) => {
        const k = gameKey(g);
        if (seen.has(k)) return false;
        seen.add(k);
        return normalizeKey(g.name).replace(/-/g, " ").includes(q);
      })
      .slice(0, 8);
  }, [query, catalog]);

  const submit = async (entries) => {
    if (!entries.length) return;
    setBusy(true);
    try {
      const created = await addGamesToLibrary(library.id, user, entries, [...existingKeys]);
      showToast(created ? `Sumamos ${created} ${created === 1 ? "juego" : "juegos"} a «${library.name}».` : "Actualizamos quién los tiene.", "🤝");
      onClose();
    } catch (error) {
      console.error(error);
      showToast("No se pudo guardar. ¿Seguís siendo colaborador/a?", "⚠️");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} eyebrow="Sumar juegos" title={library.name} wide>
      <div className="panel-felt mb-4 grid grid-cols-2 gap-1 p-1" role="tablist">
        {[
          ["mine", "De mi biblioteca"],
          ["search", "Buscar o a mano"]
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`tab !py-2 !text-sm ${tab === id ? "tab-on" : ""}`}
          >
            {label}
          </button>
        ))}
      </div>

      <OwnersPicker known={knownOwners} value={owners} onChange={setOwners} label="Son de…" />

      {tab === "mine" ? (
        <div className="mt-4">
          {available.length === 0 ? (
            <p className="rounded-xl bg-black/20 p-4 text-sm text-bone/60">
              {myGames.length ? "Todos tus juegos ya están en esta biblioteca. 🎉" : "Tu biblioteca personal está vacía. Usá «Buscar o a mano»."}
            </p>
          ) : (
            <>
              <div className="mb-2 flex items-center justify-between">
                <p className="field-label !mb-0">
                  {picked.size} de {available.length} elegidos{alreadyShared ? ` · ${alreadyShared} ya estaban` : ""}
                </p>
                <button
                  type="button"
                  onClick={() => setPicked(picked.size === available.length ? new Set() : new Set(available.map((g) => g.id)))}
                  className="chip"
                >
                  {picked.size === available.length ? "Ninguno" : "Todos"}
                </button>
              </div>
              <ul className="max-h-[40vh] space-y-1.5 overflow-y-auto pr-1">
                {available.map((g) => {
                  const on = picked.has(g.id);
                  return (
                    <li key={g.id}>
                      <button
                        type="button"
                        onClick={() =>
                          setPicked((prev) => {
                            const next = new Set(prev);
                            if (next.has(g.id)) next.delete(g.id);
                            else next.add(g.id);
                            return next;
                          })
                        }
                        className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                          on ? "border-gold/60 bg-gold/10" : "border-bone/10 bg-black/20 hover:border-gold/30"
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${on ? "border-gold bg-gold text-ink" : "border-bone/30"}`}
                        >
                          {on && <Check size={14} strokeWidth={3} />}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-semibold text-bone">{g.name}</span>
                        <span className="shrink-0 text-xs text-bone/50">
                          {g.min}–{g.max} · {timeText(g)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <button
            type="button"
            disabled={busy || !picked.size || !owners.length}
            onClick={() => submit(available.filter((g) => picked.has(g.id)).map((game) => ({ game, owners })))}
            className="btn btn-gold mt-4 w-full"
          >
            {busy ? "Sumando…" : `Sumar ${picked.size || ""} a la biblioteca`}
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar en el catálogo…" className="field !pl-10" />
          </div>
          {searchResults.length > 0 && (
            <ul className="space-y-1.5">
              {searchResults.map((g) => {
                const inLib = existingKeys.has(gameKey(g));
                return (
                  <li key={gameKey(g)} className="flex items-center gap-3 rounded-xl border border-bone/10 bg-black/20 px-3 py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-bone">{g.name}</span>
                      <span className="text-xs text-bone/50">
                        {g.min}–{g.max} jugadores · {timeText(g)}
                      </span>
                    </span>
                    <button
                      type="button"
                      disabled={busy || !owners.length}
                      onClick={() => submit([{ game: g, owners }])}
                      className="btn btn-sm btn-gold shrink-0"
                    >
                      {inLib ? "Lo tengo" : "Sumar"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="divider-ornament text-xs">o a mano</div>
          <div className="grid grid-cols-[1fr_70px_70px] gap-2">
            <Field label="Nombre" value={manual.name} onChange={(name) => setManual((m) => ({ ...m, name }))} placeholder="Ej: Truco" />
            <Field label="Mín." type="number" value={manual.min} onChange={(min) => setManual((m) => ({ ...m, min }))} />
            <Field label="Máx." type="number" value={manual.max} onChange={(max) => setManual((m) => ({ ...m, max }))} />
          </div>
          <button
            type="button"
            disabled={busy || !manual.name.trim() || !owners.length}
            onClick={() =>
              submit([
                {
                  game: {
                    name: manual.name.trim(),
                    min: Number(manual.min) || 1,
                    max: Math.max(Number(manual.min) || 1, Number(manual.max) || 1),
                    timeMin: 30,
                    timeMax: 30
                  },
                  owners
                }
              ]).then(() => setManual({ name: "", min: 2, max: 6 }))
            }
            className="btn w-full"
          >
            <Plus size={16} /> Sumar «{manual.name.trim() || "…"}»
          </button>
        </div>
      )}
    </Modal>
  );
}

/* ── Ficha de un juego de la biblioteca compartida ── */
function SharedGameSheet({ game, library, players, user, isMember, me, knownOwners, alreadyMine, onClose, onCopyToMine, showToast }) {
  const [confirm, setConfirm] = useState(false);
  const [editOwners, setEditOwners] = useState(false);
  const owners = game.owners || [];
  const iHaveIt = owners.includes(me);

  const askText = `¡Hola! ¿Me prestás *${game.name}*? Lo vi en la biblioteca «${library.name}» de Roll For Game 🎲 ${viewLink(library.id)}`;

  return (
    <Modal open onClose={onClose} eyebrow={gameTags(game).join(" · ") || "Juego"} title={game.name} wide>
      {cleanVibe(game.vibe) && <p className="-mt-2 mb-3 text-sm leading-6 text-bone/70">{cleanVibe(game.vibe)}</p>}
      <div className="flex flex-wrap gap-1.5">
        {players && (
          <Chip variant={isPlayable(game, players) ? "ok" : "danger"}>{isPlayable(game, players) ? `Entra con ${players}` : `No entra con ${players}`}</Chip>
        )}
        <Chip>
          <Users size={12} /> {game.min}–{game.max}
        </Chip>
        <Chip>{timeText(game)}</Chip>
        {game.addedByName && <Chip>Lo cargó {game.addedByName}</Chip>}
      </div>

      <div className="panel-felt mt-4 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="field-label !mb-0">Lo tiene{owners.length > 1 ? "n" : ""}</p>
          {isMember && (
            <button type="button" onClick={() => setEditOwners((v) => !v)} className="chip">
              <PenLine size={12} /> {editOwners ? "Listo" : "Editar"}
            </button>
          )}
        </div>
        {editOwners ? (
          <div className="mt-2">
            <OwnersPicker
              known={knownOwners}
              value={owners}
              label=""
              onChange={(next) => {
                const added = next.filter((n) => !owners.includes(n));
                const removed = owners.filter((n) => !next.includes(n));
                Promise.all([...added.map((n) => addOwner(library.id, game.id, n)), ...removed.map((n) => removeOwner(library.id, game.id, n))]).catch(() =>
                  showToast("No se pudo actualizar.", "⚠️")
                );
              }}
            />
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {owners.length ? (
              owners.map((o) => (
                <Chip key={o} variant={(game.lentOut || []).includes(o) ? "danger" : "gold"}>
                  🎲 {o}
                  {(game.lentOut || []).includes(o) ? " · prestado ahora" : ""}
                </Chip>
              ))
            ) : (
              <span className="text-sm text-bone/50">Nadie marcado todavía.</span>
            )}
          </div>
        )}
        {isMember && !editOwners && (
          <button
            type="button"
            onClick={() =>
              (iHaveIt ? removeOwner(library.id, game.id, me) : addOwner(library.id, game.id, me)).catch(() => showToast("No se pudo actualizar.", "⚠️"))
            }
            className={`btn btn-sm mt-3 ${iHaveIt ? "" : "btn-mint"}`}
          >
            {iHaveIt ? "En realidad no lo tengo" : "¡Yo también lo tengo!"}
          </button>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(askText)}`} target="_blank" rel="noreferrer" className="btn btn-sm">
          <MessageCircle size={14} /> Pedirlo prestado
        </a>
        <button type="button" disabled={alreadyMine} onClick={() => onCopyToMine(game)} className="btn btn-sm btn-gold">
          <BookmarkPlus size={14} /> {alreadyMine ? "Ya está en la tuya" : user ? "A mi biblioteca" : "Guardar en este equipo"}
        </button>
      </div>

      <h3 className="mb-1 mt-6 text-2xl font-bold text-bone">Cómo se juega</h3>
      <GuideView game={game} players={players} />

      {isMember && (
        <button type="button" onClick={() => setConfirm(true)} className="btn btn-quiet mt-4 w-full !text-ruby/80">
          <Trash2 size={14} /> Quitar de esta biblioteca
        </button>
      )}
      <ConfirmModal
        open={confirm}
        danger
        title={`¿Quitar ${game.name}?`}
        message="Sale de la biblioteca compartida para todos. Las bibliotecas personales no se tocan."
        confirmLabel="Quitar"
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          await removeLibraryGame(library.id, game.id).catch(() => showToast("No se pudo quitar.", "⚠️"));
          setConfirm(false);
          onClose();
        }}
      />
    </Modal>
  );
}

/* ── Ajustes: renombrar, salir, borrar ── */
function SettingsModal({ open, onClose, library, user, isOwner, games, members, onGone, showToast }) {
  const [name, setName] = useState(library.name);
  const [emoji, setEmoji] = useState(library.emoji || "🎲");
  const [description, setDescription] = useState(library.description || "");
  const [confirm, setConfirm] = useState(null);

  return (
    <Modal open={open} onClose={onClose} eyebrow="Ajustes" title={library.name}>
      {isOwner && (
        <div className="space-y-3">
          <Field label="Nombre" value={name} onChange={setName} />
          <div className="flex flex-wrap gap-2">
            {LIBRARY_EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setEmoji(e)}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border text-xl ${emoji === e ? "border-gold bg-gold/15" : "border-bone/10 bg-black/20"}`}
              >
                {e}
              </button>
            ))}
          </div>
          <Field label="Descripción" value={description} onChange={setDescription} />
          <button
            type="button"
            disabled={!name.trim()}
            onClick={async () => {
              await updateLibraryInfo(user, library.id, { name: name.trim(), emoji, description: description.trim() }).catch(() =>
                showToast("No se pudo guardar.", "⚠️")
              );
              showToast("Guardado.", "🏰");
              onClose();
            }}
            className="btn btn-gold w-full"
          >
            Guardar cambios
          </button>
        </div>
      )}

      <div className="mt-5">
        <p className="field-label">Personas ({members.length})</p>
        <ul className="space-y-1.5">
          {members.map((m) => (
            <li key={m.uid} className="flex items-center gap-2 text-sm text-bone/80">
              {m.photoURL ? (
                <img src={m.photoURL} alt="" className="h-7 w-7 rounded-full" referrerPolicy="no-referrer" />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold/15 text-xs">🎲</span>
              )}
              {m.name}
              <span className="text-xs text-bone/40">{m.role === "owner" ? "· creó la biblioteca" : "· colabora"}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 border-t border-bone/10 pt-4">
        {isOwner ? (
          <button type="button" onClick={() => setConfirm("delete")} className="btn btn-quiet w-full !text-ruby/80">
            <Trash2 size={14} /> Borrar la biblioteca
          </button>
        ) : (
          <button type="button" onClick={() => setConfirm("leave")} className="btn btn-quiet w-full !text-ruby/80">
            <X size={14} /> Salir de esta biblioteca
          </button>
        )}
      </div>

      <ConfirmModal
        open={Boolean(confirm)}
        danger
        title={confirm === "delete" ? "¿Borrar para todos?" : "¿Salir?"}
        message={
          confirm === "delete"
            ? `Se borra «${library.name}» con sus ${games.length} juegos, y los links dejan de funcionar. No se puede deshacer.`
            : "Vas a dejar de poder editarla. Los juegos que cargaste se quedan."
        }
        confirmLabel={confirm === "delete" ? "Borrar" : "Salir"}
        onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          try {
            if (confirm === "delete")
              await deleteLibrary(
                user,
                library.id,
                games.map((g) => g.id),
                members.map((m) => m.uid)
              );
            else await leaveLibrary(user, library.id);
            setConfirm(null);
            onGone(confirm === "delete" ? "Biblioteca borrada." : "Saliste de la biblioteca.");
          } catch (error) {
            console.error(error);
            showToast("No se pudo completar.", "⚠️");
          }
        }}
      />
    </Modal>
  );
}

/* ── Pantalla ── */
export function SharedLibraryScreen({
  libId,
  invite,
  user,
  authLoading,
  onLogin,
  players,
  setPlayers,
  myGames,
  catalog,
  onCopyToMine,
  onJoined,
  onExit,
  onTitle,
  isVisitorWithoutApp,
  onEnterApp,
  showToast,
  onPreviewGame,
  viewPrefs,
  setViewPrefs
}) {
  const [library, setLibrary] = useState(undefined);
  const [games, setGames] = useState([]);
  const [members, setMembers] = useState([]);
  const [inviteCode, setInviteCode] = useState(null);
  const [ownerFilter, setOwnerFilter] = useState("Todos");
  const [query, setQuery] = useState("");
  const [openGameId, setOpenGameId] = useState(null);
  const [modal, setModal] = useState(null); // "share" | "add" | "settings"
  const [joining, setJoining] = useState(false);
  const [wishes, setWishes] = useState([]);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const offLib = subscribeLibrary(libId, setLibrary, () => setLibrary(null));
    const offGames = subscribeLibraryGames(libId, setGames, () => setGames([]));
    const offMembers = subscribeMembers(libId, setMembers, () => setMembers([]));
    const offWishes = subscribeWishes(libId, setWishes);
    return () => {
      offLib();
      offGames();
      offMembers();
      offWishes();
    };
  }, [libId]);

  const isMember = Boolean(user && members.some((m) => m.uid === user.uid));
  const isOwner = Boolean(user && library?.ownerUid === user.uid);
  const me = user ? firstName(user) : "";

  useEffect(() => {
    if (!isMember) {
      setInviteCode(null);
      return undefined;
    }
    return subscribeInvite(libId, setInviteCode);
  }, [isMember, libId]);

  useEffect(() => {
    if (library?.name) onTitle(library.name);
  }, [library?.name, onTitle]);

  const knownOwners = useMemo(() => {
    const names = [...members.map((m) => m.name), ...games.flatMap((g) => g.owners || [])].filter(Boolean);
    return [...new Set(names)].sort((a, b) => a.localeCompare(b));
  }, [members, games]);

  const existingKeys = useMemo(() => new Set(games.map((g) => g.id)), [games]);
  const myKeys = useMemo(() => new Set(myGames.map(gameKey)), [myGames]);

  // Juegos que pasan el filtro de jugadores y la búsqueda (antes de elegir persona): base de los conteos.
  const baseFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return games.filter((g) => isPlayable(g, players)).filter((g) => !q || g.name.toLowerCase().includes(q));
  }, [games, query, players]);
  const ownerCounts = useMemo(() => {
    const counts = new Map();
    baseFiltered.forEach((g) => (g.owners || []).forEach((o) => counts.set(o, (counts.get(o) || 0) + 1)));
    return counts;
  }, [baseFiltered]);
  const pendingMine = myGames.filter((g) => !existingKeys.has(gameKey(g))).length;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = games
      .filter((g) => ownerFilter === "Todos" || (g.owners || []).includes(ownerFilter))
      .filter((g) => isPlayable(g, players))
      .filter((g) => !q || g.name.toLowerCase().includes(q));
    return sortGames(list, viewPrefs.sort);
  }, [games, ownerFilter, query, players, viewPrefs.sort]);

  const openGame = games.find((g) => g.id === openGameId);

  const [wantJoin, setWantJoin] = useState(false);

  const join = async () => {
    if (!user) {
      setWantJoin(true);
      onLogin();
      return;
    }
    setWantJoin(false);
    setJoining(true);
    try {
      await joinLibrary(user, library, invite);
      showToast(`¡Bienvenida/o a «${library.name}»! Ya podés sumar tus juegos.`, "🎉");
      onJoined();
    } catch (error) {
      console.error(error);
      showToast("Ese link de invitación ya no es válido. Pedí uno nuevo.", "🔒");
    } finally {
      setJoining(false);
    }
  };

  // Si tocó «Entrar con Google y unirme», al volver del login se une solo.
  useEffect(() => {
    if (wantJoin && user && library && members.length && !isMember && !joining) join();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantJoin, user, library, members, isMember]);

  if (library === undefined) {
    return (
      <>
        <TopBar onBack={onExit} />
        <p className="py-24 text-center font-display text-xl text-bone/50">Abriendo la biblioteca…</p>
      </>
    );
  }

  if (library === null) {
    return (
      <>
        <TopBar onBack={onExit} />
        <main className="mx-auto max-w-2xl px-4 pt-10">
          <EmptyState
            icon="🏚️"
            title="Esta biblioteca no existe"
            actions={
              <>
                {user && (
                  <button type="button" onClick={() => forgetLibrary(user.uid, libId).then(onExit)} className="btn">
                    Quitarla de mi lista
                  </button>
                )}
                <button type="button" onClick={isVisitorWithoutApp ? onEnterApp : onExit} className="btn btn-gold">
                  Ir a Roll For Game
                </button>
              </>
            }
          >
            Puede que la hayan borrado o que el link esté incompleto.
          </EmptyState>
        </main>
      </>
    );
  }

  const memberNames = members.map((m) => m.name);
  const membersText =
    memberNames.length <= 3 ? memberNames.join(", ").replace(/, ([^,]*)$/, " y $1") : `${memberNames.slice(0, 2).join(", ")} y ${memberNames.length - 2} más`;

  return (
    <>
      <TopBar
        onBack={onExit}
        backLabel={isVisitorWithoutApp ? "Roll For Game" : "Volver"}
        right={
          isMember && (
            <>
              <button type="button" onClick={() => setModal("settings")} className="btn btn-sm btn-icon" aria-label="Ajustes de la biblioteca">
                <PenLine size={16} />
              </button>
              <button type="button" onClick={() => setModal("share")} className="btn btn-sm btn-gold">
                <Share2 size={15} /> Invitar
              </button>
            </>
          )
        }
      />

      <main className="mx-auto max-w-6xl space-y-4 px-4 pt-5 lg:px-6">
        <section className="panel float-up relative overflow-hidden p-5 sm:p-6">
          <div className="pointer-events-none absolute -right-6 -top-10 select-none text-[9rem] leading-none opacity-[0.08]" aria-hidden="true">
            {library.emoji || "🎲"}
          </div>
          <div className="relative flex items-start gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-gold/30 bg-black/30 text-4xl shadow-[inset_0_2px_10px_rgba(0,0,0,.5)]">
              {library.emoji || "🎲"}
            </span>
            <div className="min-w-0">
              <p className="eyebrow">Biblioteca compartida</p>
              <h1 className="mt-1 text-3xl font-bold leading-tight text-bone sm:text-4xl">{library.name}</h1>
              {library.description && <p className="mt-1 text-sm text-bone/65">{library.description}</p>}
              <p className="mt-2 flex items-center gap-1.5 text-sm text-bone/55">
                <Users size={14} /> {membersText || library.ownerName} · {games.length} {games.length === 1 ? "juego" : "juegos"}
              </p>
            </div>
          </div>
        </section>

        {invite && !isMember && (
          <section className="panel float-up border-gold/50 p-4 sm:flex sm:items-center sm:justify-between sm:gap-4">
            <div className="flex gap-3">
              <span className="text-3xl">💌</span>
              <div>
                <p className="font-bold text-bone">Te invitaron a colaborar</p>
                <p className="text-sm leading-6 text-bone/65">Sumate para cargar tus juegos y marcar cuáles tenés.</p>
              </div>
            </div>
            <button type="button" onClick={join} disabled={joining || authLoading} className="btn btn-gold mt-3 w-full shrink-0 sm:mt-0 sm:w-auto">
              {user ? <UserPlus size={16} /> : <LogIn size={16} />}
              {joining ? "Uniéndote…" : user ? "Unirme" : "Entrar con Google y unirme"}
            </button>
          </section>
        )}

        <section className="panel p-3 sm:p-4">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,300px)_1fr] lg:items-center">
            <PlayersStepper players={players} setPlayers={setPlayers} />
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar juego…" className="field !pl-10" />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["Todos", ...knownOwners].map((name) => {
              const count = name === "Todos" ? baseFiltered.length : ownerCounts.get(name) || 0;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setOwnerFilter(name)}
                  className={`chip !py-1.5 ${ownerFilter === name ? "chip-active" : ""} ${count === 0 && ownerFilter !== name ? "opacity-50" : ""}`}
                >
                  {name === "Todos" ? "De todos" : `De ${name}`}
                  <span className={`rounded-full px-1.5 text-[0.68rem] font-black ${ownerFilter === name ? "bg-ink/20" : "bg-bone/10"}`}>{count}</span>
                </button>
              );
            })}
          </div>
          {games.length > 0 && (
            <p className="mt-3 text-sm font-semibold text-bone/60" aria-live="polite">
              {visible.length === games.length ? (
                `${games.length} ${games.length === 1 ? "juego" : "juegos"} en total`
              ) : (
                <>
                  Mostrando <span className="text-gold">{visible.length}</span> de {games.length}
                  {ownerFilter !== "Todos" && ` · de ${ownerFilter}`}
                  {players ? ` · entran con ${players}` : ""}
                </>
              )}
            </p>
          )}
        </section>

        {isMember && (
          <div className="grid gap-2 sm:flex">
            <button
              type="button"
              onClick={() => setModal("import")}
              disabled={!myGames.length}
              className="btn btn-gold !min-h-[52px]"
              title={myGames.length ? "" : "Tu biblioteca personal está vacía"}
            >
              <BookmarkPlus size={18} /> Importar de mi biblioteca
              {pendingMine > 0 && <span className="rounded-full bg-ink/20 px-2 py-0.5 text-xs font-black">{pendingMine} nuevos</span>}
            </button>
            <button type="button" onClick={() => setModal("add")} className="btn !min-h-[52px]">
              <Plus size={18} /> Buscar o cargar a mano
            </button>
            {myGames.length > 0 && games.length > 0 && (
              <button
                type="button"
                disabled={syncing}
                onClick={async () => {
                  setSyncing(true);
                  try {
                    const n = await syncLibraryFromMine(library.id, user, myGames, games);
                    showToast(
                      n ? `Actualizamos ${n} ${n === 1 ? "juego" : "juegos"} con los datos de tu biblioteca.` : "No había juegos tuyos para actualizar.",
                      "🔄"
                    );
                  } catch (error) {
                    console.error(error);
                    showToast("No se pudo actualizar.", "⚠️");
                  } finally {
                    setSyncing(false);
                  }
                }}
                className="btn btn-quiet !min-h-[52px]"
                title="Copia guías, descripciones y datos de tus juegos a esta biblioteca"
              >
                <RefreshCw size={16} className={syncing ? "animate-spin" : ""} /> {syncing ? "Actualizando…" : "Actualizar desde mi biblioteca"}
              </button>
            )}
          </div>
        )}

        {games.length === 0 ? (
          <EmptyState icon="📭" title="Todavía no hay juegos">
            {isMember
              ? "Tocá «Importar de mi biblioteca» para traer los tuyos, o «Buscar o cargar a mano» para sumar los de alguien más."
              : "Cuando carguen juegos, van a aparecer acá."}
          </EmptyState>
        ) : visible.length === 0 ? (
          <EmptyState icon="🔍" title="Nada con esos filtros">
            Probá con otra persona o cantidad de jugadores.
          </EmptyState>
        ) : (
          <>
            <ViewToolbar
              sort={viewPrefs.sort}
              setSort={(sort) => setViewPrefs((p) => ({ ...p, sort }))}
              view={viewPrefs.view}
              setView={(view) => setViewPrefs((p) => ({ ...p, view }))}
              count={visible.length}
              label=""
            />
            {viewPrefs.view === "list" ? (
              <ul className="space-y-2 pb-4">
                {visible.map((game) => (
                  <GameRow
                    key={game.id}
                    game={game}
                    players={players}
                    onOpen={() => setOpenGameId(game.id)}
                    extra={
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <OwnerTags game={game} me={me} />
                      </div>
                    }
                  />
                ))}
              </ul>
            ) : (
              <section className="grid gap-4 pb-4 sm:grid-cols-2 xl:grid-cols-3">
                {visible.map((game, i) => (
                  <GameCard key={game.id} game={game} players={players} index={i} onOpen={() => setOpenGameId(game.id)}>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <OwnerTags game={game} me={me} />
                    </div>
                  </GameCard>
                ))}
              </section>
            )}
          </>
        )}

        {wishes.some((w) => (w.games || []).length) && (
          <section className="pb-4">
            <div className="divider-ornament my-4 text-sm">🎁</div>
            <p className="eyebrow !text-plum">Ideas de regalo</p>
            <h2 className="mt-1 text-2xl font-bold text-bone">Lo que les gustaría tener</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {wishes
                .filter((w) => (w.games || []).length)
                .map((w) => (
                  <div key={w.uid} className="panel p-4">
                    <p className="font-display text-lg font-bold text-bone">{w.uid === user?.uid ? "Vos" : w.name}</p>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {w.games.map((g) => (
                        <li key={g.id}>
                          <button type="button" onClick={() => onPreviewGame(g)} className="chip chip-plum !py-1">
                            🎁 {g.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
            </div>
          </section>
        )}

        {isVisitorWithoutApp && (
          <section className="panel mt-6 p-5 text-center">
            <p className="text-3xl">🎲</p>
            <h2 className="mt-2 text-2xl font-bold text-bone">¿Y tus juegos?</h2>
            <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-bone/65">
              Armá tu propia biblioteca en Roll For Game: guías para no leer el manual y un dado para decidir qué jugar.
            </p>
            <button type="button" onClick={onEnterApp} className="btn btn-gold mt-4">
              Armar la mía
            </button>
          </section>
        )}
      </main>

      {openGame && (
        <SharedGameSheet
          game={openGame}
          library={library}
          players={players}
          user={user}
          isMember={isMember}
          me={me}
          knownOwners={knownOwners}
          alreadyMine={myKeys.has(gameKey(openGame))}
          onClose={() => setOpenGameId(null)}
          onCopyToMine={onCopyToMine}
          showToast={showToast}
        />
      )}
      {modal === "share" && (
        <ShareModal open onClose={() => setModal(null)} library={library} inviteCode={inviteCode} isOwner={isOwner} showToast={showToast} />
      )}
      {(modal === "add" || modal === "import") && (
        <AddGamesModal
          open
          initialTab={modal === "import" ? "mine" : "search"}
          preselectAll={modal === "import"}
          onClose={() => setModal(null)}
          library={library}
          user={user}
          myGames={myGames}
          catalog={catalog}
          knownOwners={knownOwners}
          existingKeys={existingKeys}
          showToast={showToast}
        />
      )}
      {modal === "settings" && (
        <SettingsModal
          open
          onClose={() => setModal(null)}
          library={library}
          user={user}
          isOwner={isOwner}
          games={games}
          members={members}
          showToast={showToast}
          onGone={(msg) => {
            setModal(null);
            showToast(msg, "👋");
            onExit();
          }}
        />
      )}
    </>
  );
}
