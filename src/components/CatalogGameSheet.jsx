import { useState } from "react";
import { Check, Clock, ExternalLink, Gauge, Plus, ThumbsDown, ThumbsUp, Users } from "lucide-react";
import { Modal } from "./ui/Modal";
import { Chip } from "./ui/Chip";
import { GuideView } from "./GuideView";
import { bestPlayersText, cleanVibe, defaultLinks, findCuratedGuide, gameTags, hasGuide, isPlayable, timeText, weightLabel } from "../utils/gameUtils";

/* Ficha de un juego que todavía no está en tu biblioteca (catálogo o sugerencia).
   Se mira primero; sumarlo es una decisión aparte. */
export function CatalogGameSheet({ game, players, owned, boosted, wished, onToggleWish, onClose, onAdd, onOpenOwned, onMoreLike, onNotInterested }) {
  const [busy, setBusy] = useState(false);
  const curated = findCuratedGuide(game.name);
  const shown = curated ? { ...game, ...curated, bggRating: game.bggRating, bestPlayers: game.bestPlayers, weight: game.weight } : game;
  const links = defaultLinks(game.name);
  const best = bestPlayersText(shown);
  const weight = weightLabel(shown.weight);
  const vibe = cleanVibe(shown.vibe);
  const hasPlayers = players !== null && players !== undefined;

  return (
    <Modal open onClose={onClose} eyebrow={gameTags(shown).join(" · ") || "Del catálogo"} title={game.name} wide>
      {vibe && <p className="-mt-2 mb-3 text-sm leading-6 text-bone/75">{vibe}</p>}

      <div className="flex flex-wrap gap-1.5">
        {hasPlayers && (
          <Chip variant={isPlayable(shown, players) ? "ok" : "danger"}>{isPlayable(shown, players) ? `Entra con ${players}` : `No entra con ${players}`}</Chip>
        )}
        <Chip>
          <Users size={12} /> {shown.min}–{shown.max} jugadores
        </Chip>
        <Chip>
          <Clock size={12} /> {timeText(shown)}
        </Chip>
        {best && <Chip variant="gold">⭐ Ideal con {best}</Chip>}
        {shown.bggRating && (
          <Chip variant="sky">
            <Gauge size={12} /> BGG {Number(shown.bggRating).toFixed(1)}
          </Chip>
        )}
        {weight && <Chip variant="purple">{weight}</Chip>}
      </div>

      {game.recommendationReasons?.length > 0 && (
        <p className="mt-3 rounded-xl border border-gold/20 bg-gold/5 px-3 py-2 text-sm text-bone/75">
          🔮 Te lo sugerimos por: <span className="font-bold text-gold">{game.recommendationReasons.join(", ")}</span>
        </p>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2">
        <a href={links.videoUrl} target="_blank" rel="noreferrer" className="btn btn-sm">
          Video <ExternalLink size={13} />
        </a>
        <a href={links.rulesUrl} target="_blank" rel="noreferrer" className="btn btn-sm">
          Reglas <ExternalLink size={13} />
        </a>
        <a
          href={
            shown.bggId
              ? `https://boardgamegeek.com/boardgame/${shown.bggId}`
              : `https://boardgamegeek.com/geeksearch.php?action=search&objecttype=boardgame&q=${encodeURIComponent(game.name)}`
          }
          target="_blank"
          rel="noreferrer"
          className="btn btn-sm"
        >
          BGG <ExternalLink size={13} />
        </a>
      </div>

      {hasGuide(shown) ? (
        <>
          <h3 className="mb-1 mt-6 text-2xl font-bold text-bone">Cómo se juega</h3>
          <GuideView game={shown} players={players} />
        </>
      ) : (
        <p className="mt-5 rounded-xl bg-black/20 px-3 py-3 text-sm leading-6 text-bone/60">
          📜 Este juego no trae guía escrita. Si lo sumás, podés cargarla vos (o completarla con una IA, ver «Respaldo» en tu cuenta).
        </p>
      )}

      {(onMoreLike || onNotInterested) && (
        <div className="mt-5 grid grid-cols-2 gap-2">
          {onMoreLike && (
            <button type="button" onClick={onMoreLike} className={`btn ${boosted ? "btn-mint" : ""}`}>
              <ThumbsUp size={16} /> {boosted ? "Más así ✓" : "Más así"}
            </button>
          )}
          {onNotInterested && (
            <button
              type="button"
              onClick={() => {
                onNotInterested();
                onClose();
              }}
              className="btn"
            >
              <ThumbsDown size={16} /> No me interesa
            </button>
          )}
        </div>
      )}

      <div className="sticky bottom-0 -mx-5 -mb-5 mt-4 border-t border-gold/15 bg-[rgb(22_15_10/0.96)] px-5 py-4 sm:-mx-6 sm:-mb-6 sm:px-6">
        {owned ? (
          <button type="button" onClick={() => onOpenOwned(owned)} className="btn btn-mint w-full">
            <Check size={16} /> Ya está en tu biblioteca · abrir
          </button>
        ) : (
          <div className="grid grid-cols-[auto_1fr] gap-2">
            {onToggleWish && (
              <button
                type="button"
                onClick={onToggleWish}
                className={`btn !min-h-[50px] ${wished ? "!border-plum/60 !bg-plum/15 !text-plum" : ""}`}
                aria-pressed={wished}
                title="Lista de deseos"
              >
                🎁 {wished ? "Lo quiero ✓" : "Lo quiero"}
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await onAdd(game);
                setBusy(false);
              }}
              className="btn btn-gold w-full !min-h-[50px]"
            >
              <Plus size={18} /> {busy ? "Sumando…" : wished ? "¡Lo conseguí!" : "Sumar a mi biblioteca"}
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
