import { useEffect, useRef, useState } from "react";
import { Clock, RotateCcw, Users, X } from "lucide-react";
import { D12Glyph } from "./brand/D12Logo";
import { Chip } from "./ui/Chip";
import { cleanVibe, gameTags, timeText } from "../utils/gameUtils";

/* «¿No se deciden? Tirá el dado»: elige un juego al azar entre los que entran con el grupo. */
export function DiceRoller({ open, candidates, players, onClose, onOpenGame }) {
  const [phase, setPhase] = useState("rolling");
  const [face, setFace] = useState("?");
  const [flicker, setFlicker] = useState("");
  const [result, setResult] = useState(null);
  const [rollId, setRollId] = useState(0);
  const listRef = useRef(candidates);
  listRef.current = candidates;

  useEffect(() => {
    const list = listRef.current;
    if (!open || !list.length) return undefined;
    setPhase("rolling");
    setResult(null);

    const pick = list[Math.floor(Math.random() * list.length)];
    let ticks = 0;
    const interval = window.setInterval(() => {
      ticks += 1;
      setFace(String(1 + Math.floor(Math.random() * 12)));
      setFlicker(list[Math.floor(Math.random() * list.length)].name);
      if (ticks > 14) window.clearInterval(interval);
    }, 80);
    const done = window.setTimeout(() => {
      window.clearInterval(interval);
      setFace("★");
      setResult(pick);
      setPhase("result");
      if (navigator.vibrate) navigator.vibrate(30);
    }, 1300);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(done);
    };
  }, [open, rollId]);

  if (!open) return null;

  return (
    <div className="overlay !items-center px-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="relative w-full max-w-sm text-center" role="dialog" aria-modal="true" aria-label="Tirar el dado">
        <button type="button" onClick={onClose} className="btn btn-sm btn-icon absolute -top-2 right-0 z-10" aria-label="Cerrar">
          <X size={16} />
        </button>

        {!candidates.length ? (
          <div className="panel p-6">
            <p className="text-4xl">🎲</p>
            <h2 className="mt-3 text-2xl font-bold">No hay nada para tirar</h2>
            <p className="mt-2 text-sm text-bone/70">{players ? `Ningún juego de la lista entra con ${players} jugadores. Probá cambiar la cantidad o los filtros.` : "No hay juegos en la lista. Probá sacar algún filtro."}</p>
          </div>
        ) : (
          <>
            <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-gold/25 blur-3xl glow-pulse" />
              <div key={rollId} className={phase === "rolling" ? "dice-rolling" : ""}>
                <D12Glyph className="h-36 w-36 drop-shadow-[0_14px_20px_rgba(0,0,0,.7)]" label={face} />
              </div>
            </div>

            {phase === "rolling" ? (
              <p className="mt-6 h-16 font-display text-2xl font-bold text-bone/50">{flicker}</p>
            ) : (
              result && (
                <div className="flip-in panel mt-4 p-5 text-left">
                  <p className="eyebrow text-center">¡Salió!</p>
                  <h2 translate="no" className="notranslate shimmer-gold mt-1 text-center text-3xl font-bold leading-tight">
                    {result.name}
                  </h2>
                  {cleanVibe(result.vibe) && <p className="mt-2 text-center text-sm leading-6 text-bone/70">{cleanVibe(result.vibe)}</p>}
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    {gameTags(result).map((tag) => (
                      <Chip key={tag} variant="purple">{tag}</Chip>
                    ))}
                    <Chip><Users size={12} />{result.min}–{result.max}</Chip>
                    <Chip><Clock size={12} />{timeText(result)}</Chip>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setRollId((n) => n + 1)} className="btn">
                      <RotateCcw size={16} /> Otra vez
                    </button>
                    <button type="button" onClick={() => onOpenGame(result)} className="btn btn-gold">
                      ¡A jugar!
                    </button>
                  </div>
                </div>
              )
            )}
            <p className="mt-4 text-xs font-semibold text-bone/50">
              {players
                ? `Entre ${candidates.length} ${candidates.length === 1 ? "juego que entra" : "juegos que entran"} con ${players} jugadores`
                : `Entre tus ${candidates.length} ${candidates.length === 1 ? "juego" : "juegos"} · elegí cuántos son para afinar`}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
