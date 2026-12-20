import { useState } from "react";
import { Clock, ExternalLink, Feather, Gauge, PenLine, Share2, Star, Trash2, Trophy, Users } from "lucide-react";
import { TopBar } from "../components/TopBar";
import { GuideView } from "../components/GuideView";
import { GameForm, formToGame, gameToForm } from "../components/GameForm";
import { OwnersPicker } from "../components/OwnersPicker";
import { ConfirmModal, Modal } from "../components/ui/Modal";
import { TextAreaField } from "../components/ui/FormFields";
import { Chip } from "../components/ui/Chip";
import { EmptyState } from "../components/EmptyState";
import { firstName, shareGameToLibrary } from "../data/sharedLibraries";
import { bestPlayersText, cleanVibe, gameTags, isPlayable, loanDays, timeText, todayISO, typeColor, weightLabel } from "../utils/gameUtils";
import { Field } from "../components/ui/FormFields";

function Stat({ icon: Icon, label, value, tone = "text-gold" }) {
  return (
    <div className="panel-felt px-3 py-2.5 text-center">
      <Icon size={16} className={`mx-auto ${tone}`} />
      <p className="mt-1 text-[0.6rem] font-extrabold uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="font-display text-lg font-bold leading-tight text-bone">{value}</p>
    </div>
  );
}

function ShareToLibraryModal({ open, onClose, game, user, myLibraries, showToast, onOpenLibrary }) {
  const [libId, setLibId] = useState(myLibraries[0]?.id || "");
  const [owners, setOwners] = useState(() => [firstName(user)]);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!libId) return;
    setBusy(true);
    try {
      const created = await shareGameToLibrary(libId, user, game, owners);
      const lib = myLibraries.find((l) => l.id === libId);
      showToast(created ? `${game.name} ahora está en «${lib?.name}».` : `Actualizamos quién tiene ${game.name}.`, "🤝");
      onClose();
    } catch (error) {
      console.error(error);
      showToast("No se pudo compartir. ¿Seguís siendo parte de esa biblioteca?", "⚠️");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} eyebrow="Compartir" title={`Sumar ${game.name} a una biblioteca`}>
      {myLibraries.length === 0 ? (
        <div className="text-sm leading-6 text-bone/70">
          Todavía no sos parte de ninguna biblioteca compartida. Creá una desde la pestaña <b>Compartidas</b> y después sumás juegos desde acá.
          <button type="button" onClick={() => onOpenLibrary(null)} className="btn btn-gold mt-4 w-full">
            Ir a Compartidas
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <p className="field-label">Biblioteca</p>
            <div className="grid gap-2">
              {myLibraries.map((lib) => (
                <button
                  key={lib.id}
                  type="button"
                  onClick={() => setLibId(lib.id)}
                  className={`btn justify-start ${libId === lib.id ? "!border-gold/70 !bg-gold/10" : ""}`}
                >
                  <span className="text-lg">{lib.emoji || "🎲"}</span>
                  <span className="truncate">{lib.name}</span>
                </button>
              ))}
            </div>
          </div>
          <OwnersPicker known={[firstName(user)]} value={owners} onChange={setOwners} />
          <button type="button" onClick={submit} disabled={busy || !libId} className="btn btn-gold w-full">
            {busy ? "Compartiendo…" : "Compartir"}
          </button>
        </div>
      )}
    </Modal>
  );
}

/* ── Préstamo: a quién y desde cuándo ── */
function LoanPanel({ game, onSave, showToast, user }) {
  const [editing, setEditing] = useState(false);
  const [to, setTo] = useState("");
  const [since, setSince] = useState(todayISO());
  const loan = game.loan?.to ? game.loan : null;
  const days = loanDays(loan);

  const save = async (nextLoan) => {
    try {
      await onSave({ ...game, loan: nextLoan });
      showToast(nextLoan ? `Anotado: ${game.name} lo tiene ${nextLoan.to}.` : `¡${game.name} volvió a casa!`, nextLoan ? "📤" : "🏠");
      setEditing(false);
    } catch {
      showToast("No se pudo guardar.", "⚠️");
    }
  };

  return (
    <section className={`panel p-4 ${loan ? "!border-ruby/40" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow !text-ruby">Préstamo</p>
          {loan ? (
            <>
              <p className="mt-1 font-display text-xl font-bold text-bone">📤 Lo tiene {loan.to}</p>
              <p className={`text-sm ${days > 30 ? "font-bold text-ruby" : "text-bone/60"}`}>
                Desde el {new Date(`${loan.since}T00:00:00`).toLocaleDateString("es-AR", { day: "numeric", month: "long" })}
                {days > 0 && ` · hace ${days} ${days === 1 ? "día" : "días"}`}
                {days > 30 && " · ¡ya es hora de reclamarlo!"}
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-bone/60">🏠 Está en casa.</p>
          )}
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => (loan ? save(null) : (setTo(""), setSince(todayISO()), setEditing(true)))}
            className={`btn btn-sm shrink-0 ${loan ? "btn-mint" : ""}`}
          >
            {loan ? "Ya me lo devolvieron" : "Lo presté"}
          </button>
        )}
      </div>
      {editing && (
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Field
              label="¿A quién?"
              value={to}
              onChange={setTo}
              placeholder="Ej: Juan"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && to.trim() && save({ to: to.trim(), since })}
            />
            <Field label="Desde" type="date" value={since} onChange={setSince} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setEditing(false)} className="btn btn-sm">
              Cancelar
            </button>
            <button type="button" disabled={!to.trim()} onClick={() => save({ to: to.trim(), since: since || todayISO() })} className="btn btn-sm btn-gold">
              Guardar préstamo
            </button>
          </div>
          {user && <p className="text-xs text-bone/50">En tus bibliotecas compartidas va a figurar como «prestado» (sin decir a quién).</p>}
        </div>
      )}
    </section>
  );
}

export function DetailScreen({ game, loading, players, isFav, onBack, onToggleFav, onSave, onDelete, user, onLogin, myLibraries, onOpenLibrary, showToast }) {
  const [editing, setEditing] = useState(null); // null | "all" | "guide"
  const [form, setForm] = useState(() => gameToForm(game));
  const [notesOpen, setNotesOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!game) {
    return (
      <>
        <TopBar onBack={onBack} />
        <main className="mx-auto max-w-3xl px-4 pt-8">
          {loading ? (
            <p className="py-16 text-center font-display text-xl text-bone/50">Buscando en el estante…</p>
          ) : (
            <EmptyState icon="🕳️" title="Ese juego ya no está">
              Puede que lo hayan borrado desde otro dispositivo.
            </EmptyState>
          )}
        </main>
      </>
    );
  }

  const canPlay = isPlayable(game, players);
  const vibe = cleanVibe(game.vibe);
  const best = bestPlayersText(game);
  const weight = weightLabel(game.weight);

  const openEditor = (mode) => {
    setForm(gameToForm(game));
    setEditing(mode);
  };

  const saveForm = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await onSave(formToGame(form, game));
      showToast(editing === "guide" ? "Guía guardada. ¡Chau manual!" : "Cambios guardados.", "🪶");
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const saveNotes = async () => {
    await onSave({ ...game, personalNotes: notes.trim() });
    setNotesOpen(false);
    showToast("Nota guardada.", "📝");
  };

  return (
    <>
      <TopBar
        onBack={onBack}
        right={
          <>
            <button type="button" onClick={() => openEditor("all")} className="btn btn-sm">
              <PenLine size={15} /> Editar
            </button>
            <button
              type="button"
              onClick={() => onToggleFav(game.id)}
              className={`btn btn-sm btn-icon ${isFav ? "!border-gold/60 !text-gold" : ""}`}
              aria-label={isFav ? "Quitar de favoritos" : "Marcar como favorito"}
            >
              <Star key={String(isFav)} size={18} className={isFav ? "fav-pop" : ""} fill={isFav ? "currentColor" : "none"} />
            </button>
          </>
        }
      />

      <main className="mx-auto grid max-w-6xl items-start gap-5 px-4 pt-5 lg:grid-cols-[0.9fr_1.1fr] lg:grid-rows-[auto_1fr] lg:px-6">
        <aside className="space-y-4 lg:col-start-1">
          <section className="panel float-up overflow-hidden p-5" style={{ "--type": typeColor(game.type, game.level) }}>
            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full blur-3xl" style={{ background: "rgb(var(--type) / 0.25)" }} />
            <div className="relative flex flex-wrap gap-1.5">
              {players && <Chip variant={canPlay ? "ok" : "danger"}>{canPlay ? `Entra con ${players}` : `No entra con ${players}`}</Chip>}
              {gameTags(game).map((tag) => (
                <Chip key={tag} variant="purple">
                  {tag}
                </Chip>
              ))}
            </div>
            <h1 translate="no" className="notranslate relative mt-3 text-4xl font-bold leading-[1.05] text-bone sm:text-5xl">
              {game.name}
            </h1>
            {vibe ? (
              <p className="relative mt-3 text-base leading-7 text-bone/75">{vibe}</p>
            ) : (
              <button
                type="button"
                onClick={() => openEditor("all")}
                className="relative mt-3 text-sm italic text-muted underline decoration-dotted underline-offset-4 hover:text-bone"
              >
                Agregar una línea de qué se trata
              </button>
            )}

            <div className="relative mt-5 grid grid-cols-3 gap-2">
              <Stat icon={Users} label="Jugadores" value={game.min === game.max ? game.min : `${game.min}–${game.max}`} tone="text-mint" />
              <Stat icon={Clock} label="Duración" value={timeText(game)} tone="text-sky" />
              <Stat icon={Trophy} label="Dificultad" value={weight || game.level} tone="text-plum" />
            </div>
            {(best || game.bggRating || (game.age && game.age !== "N/D")) && (
              <div className="relative mt-3 flex flex-wrap gap-1.5">
                {best && <Chip variant="gold">⭐ Ideal con {best}</Chip>}
                {game.bggRating && (
                  <Chip variant="sky">
                    <Gauge size={12} /> BGG {Number(game.bggRating).toFixed(1)}
                  </Chip>
                )}
                {game.age && game.age !== "N/D" && <Chip>Edad {game.age}</Chip>}
              </div>
            )}

            <div className="relative mt-5 grid grid-cols-2 gap-2">
              {game.videoUrl && (
                <a href={game.videoUrl} target="_blank" rel="noreferrer" className="btn btn-sm">
                  Ver video <ExternalLink size={14} />
                </a>
              )}
              {game.rulesUrl && (
                <a href={game.rulesUrl} target="_blank" rel="noreferrer" className="btn btn-sm">
                  Reglamento <ExternalLink size={14} />
                </a>
              )}
            </div>
          </section>
        </aside>

        <section className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Guía rápida</p>
              <h2 className="mt-1 text-3xl font-bold text-bone">Cómo se juega</h2>
            </div>
            <button type="button" onClick={() => openEditor("guide")} className="btn btn-sm">
              <PenLine size={15} /> Editar guía
            </button>
          </div>
          <GuideView game={game} players={players} onWriteGuide={() => openEditor("guide")} />
        </section>

        <aside className="space-y-4 lg:col-start-1">
          <LoanPanel game={game} onSave={onSave} showToast={showToast} user={user} />

          <section className="panel p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow !text-plum">Notas de la casa</p>
                <p className="mt-1 text-xs text-bone/55">Reglas caseras, variantes, quién siempre gana…</p>
              </div>
              {!notesOpen && (
                <button
                  type="button"
                  onClick={() => {
                    setNotes(game.personalNotes || "");
                    setNotesOpen(true);
                  }}
                  className="btn btn-sm"
                >
                  <Feather size={14} /> {game.personalNotes ? "Editar" : "Escribir"}
                </button>
              )}
            </div>
            {notesOpen ? (
              <div className="mt-3 space-y-2">
                <TextAreaField value={notes} onChange={setNotes} placeholder="Ej: jugamos con la variante corta; el que perdió la última arranca." />
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setNotesOpen(false)} className="btn btn-sm">
                    Cancelar
                  </button>
                  <button type="button" onClick={saveNotes} className="btn btn-sm btn-gold">
                    Guardar nota
                  </button>
                </div>
              </div>
            ) : game.personalNotes ? (
              <p className="mt-3 whitespace-pre-line rounded-xl border-l-2 border-plum/60 bg-plum/5 py-2 pl-3 pr-2 font-display text-[1.05rem] italic leading-7 text-bone/85">
                {game.personalNotes}
              </p>
            ) : null}
          </section>

          <section className="panel p-4">
            <p className="eyebrow !text-mint">Compartir</p>
            <p className="mt-1 text-sm leading-6 text-bone/65">Sumalo a una biblioteca compartida para que tus amigos vean que lo tenés (y cómo se juega).</p>
            {user ? (
              <button type="button" onClick={() => setShareOpen(true)} className="btn btn-mint mt-3 w-full">
                <Share2 size={16} /> Sumar a una biblioteca compartida
              </button>
            ) : (
              <button type="button" onClick={onLogin} className="btn mt-3 w-full">
                Entrá con Google para compartir
              </button>
            )}
          </section>

          <button type="button" onClick={() => setConfirmDelete(true)} className="btn btn-quiet w-full !text-ruby/80 hover:!text-ruby">
            <Trash2 size={15} /> Sacar de mi biblioteca
          </button>
        </aside>
      </main>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        eyebrow={editing === "guide" ? "Pluma en mano" : "Editar juego"}
        title={editing === "guide" ? `Guía de ${game.name}` : game.name}
        wide
        footer={
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setEditing(null)} className="btn">
              Cancelar
            </button>
            <button type="button" onClick={saveForm} disabled={saving || !form.name.trim()} className="btn btn-gold">
              {saving ? "Guardando…" : "Guardar"}
            </button>
          </div>
        }
      >
        <GameForm form={form} setForm={setForm} sections={editing === "guide" ? ["guide"] : ["basics", "guide"]} />
      </Modal>

      <ConfirmModal
        open={confirmDelete}
        danger
        title={`¿Sacar ${game.name}?`}
        message="Se borra de tu biblioteca junto con tu guía y tus notas. Las bibliotecas compartidas no se tocan."
        confirmLabel="Sí, sacarlo"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          onDelete(game);
        }}
      />

      {shareOpen && (
        <ShareToLibraryModal
          open
          onClose={() => setShareOpen(false)}
          game={game}
          user={user}
          myLibraries={myLibraries}
          showToast={showToast}
          onOpenLibrary={onOpenLibrary}
        />
      )}
    </>
  );
}
