import { useEffect, useState } from "react";
import { ChevronRight, Link2, LogIn, Plus, UserPlus, Users } from "lucide-react";
import { TopBar } from "../components/TopBar";
import { EmptyState } from "../components/EmptyState";
import { Modal } from "../components/ui/Modal";
import { Field } from "../components/ui/FormFields";
import { LIBRARY_EMOJIS } from "../data/options";
import { createLibrary, subscribeLibrary } from "../data/sharedLibraries";

function LibraryRow({ pointer, onOpen, index }) {
  const [live, setLive] = useState(undefined);

  useEffect(() => subscribeLibrary(pointer.id, setLive, () => setLive(null)), [pointer.id]);

  const name = live?.name || pointer.name;
  const emoji = live?.emoji || pointer.emoji || "🎲";
  const count = live ? live.gameCount ?? 0 : null;

  return (
    <li>
      <button type="button" onClick={() => onOpen(pointer.id)} className="game-card deal-in !min-h-0 !flex-row items-center gap-4 !py-4" style={{ "--i": index, "--type": "var(--mint)" }}>
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-gold/25 bg-black/30 text-3xl">{emoji}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-xl font-bold text-bone">{name}</span>
          <span className="mt-0.5 block text-sm text-bone/55">
            {pointer.role === "owner" ? "La creaste vos" : `De ${live?.ownerName || "un amigo"}`}
            {count !== null && ` · ${count} ${count === 1 ? "juego" : "juegos"}`}
            {live === null && " · ya no existe"}
          </span>
        </span>
        <ChevronRight className="shrink-0 text-gold/70" />
      </button>
    </li>
  );
}

export function LibrariesScreen({ user, onLogin, myLibraries, onOpenLibrary, showToast }) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState(LIBRARY_EMOJIS[0]);
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const create = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const id = await createLibrary(user, { name, emoji, description });
      setCreating(false);
      setName("");
      setDescription("");
      showToast("¡Biblioteca creada! Ahora sumá juegos e invitá gente.", "🏰");
      onOpenLibrary(id);
    } catch (error) {
      console.error(error);
      showToast("No se pudo crear. ¿Están publicadas las reglas de Firestore?", "⚠️");
    } finally {
      setBusy(false);
    }
  };

  const sorted = [...myLibraries].sort((a, b) => (a.name || "").localeCompare(b.name || ""));

  return (
    <>
      <TopBar
        right={
          user && (
            <button type="button" onClick={() => setCreating(true)} className="btn btn-sm btn-gold">
              <Plus size={16} /> Nueva
            </button>
          )
        }
      />
      <main className="mx-auto max-w-3xl space-y-5 px-4 pt-5 lg:px-6">
        <section>
          <p className="eyebrow">Entre amigos</p>
          <h1 className="mt-1 text-4xl font-bold leading-none text-bone sm:text-5xl">Bibliotecas compartidas</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-bone/65">
            Juntá en un solo lugar los juegos de varias personas, marcando quién tiene cada uno. Compartís el link y tus amigos ven qué hay para pedir prestado (o para llevar a la juntada).
          </p>
        </section>

        {!user ? (
          <EmptyState
            icon="🔐"
            title="Necesitás entrar con Google"
            actions={
              <button type="button" onClick={onLogin} className="btn btn-gold">
                <LogIn size={16} /> Entrar con Google
              </button>
            }
          >
            Las bibliotecas compartidas viven en la nube para que otros las puedan ver. Para ver una que te pasaron no hace falta cuenta: alcanza con abrir el link.
          </EmptyState>
        ) : sorted.length === 0 ? (
          <>
            <EmptyState
              icon="🏰"
              title="Todavía no tenés ninguna"
              actions={
                <button type="button" onClick={() => setCreating(true)} className="btn btn-gold">
                  <Plus size={16} /> Crear la primera
                </button>
              }
            >
              Por ejemplo: «Los juegos de casa» con los tuyos y los de tu pareja, o «Ludoteca del grupo» con los de todos.
            </EmptyState>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                [Plus, "1. Creala", "Le ponés nombre y un emoji."],
                [Users, "2. Cargá juegos", "Desde tu biblioteca o a mano, diciendo de quién es cada uno."],
                [Link2, "3. Compartí el link", "Uno para mirar y otro para que se sumen a colaborar."]
              ].map(([Icon, title, text], i) => (
                <div key={title} className="panel float-up p-4" style={{ "--i": i + 2 }}>
                  <Icon size={18} className="text-gold" />
                  <p className="mt-2 font-bold text-bone">{title}</p>
                  <p className="mt-1 text-sm leading-5 text-bone/60">{text}</p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <ul className="space-y-3">
            {sorted.map((pointer, i) => (
              <LibraryRow key={pointer.id} pointer={pointer} index={i} onOpen={onOpenLibrary} />
            ))}
          </ul>
        )}

        {user && sorted.length > 0 && (
          <p className="flex items-center gap-2 text-sm text-bone/50">
            <UserPlus size={15} /> ¿Te pasaron un link para colaborar? Abrilo y tocá «Unirme».
          </p>
        )}
      </main>

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        eyebrow="Nueva biblioteca"
        title="Armemos el estante común"
        footer={
          <button type="button" onClick={create} disabled={busy || !name.trim()} className="btn btn-gold w-full">
            {busy ? "Creando…" : "Crear biblioteca"}
          </button>
        }
      >
        <div className="space-y-4">
          <Field label="Nombre" value={name} onChange={setName} placeholder="Ej: Juegos de casa, Ludoteca del grupo…" autoFocus />
          <div>
            <p className="field-label">Ícono</p>
            <div className="flex flex-wrap gap-2">
              {LIBRARY_EMOJIS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setEmoji(e)}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border text-2xl transition ${
                    emoji === e ? "scale-110 border-gold bg-gold/15" : "border-bone/10 bg-black/20 hover:border-gold/40"
                  }`}
                  aria-pressed={emoji === e}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>
          <Field label="Descripción (opcional)" value={description} onChange={setDescription} placeholder="Ej: Lo que tenemos entre Bren y Sofi" />
        </div>
      </Modal>
    </>
  );
}
