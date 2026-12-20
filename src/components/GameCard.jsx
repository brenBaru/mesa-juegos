import { useState } from "react";
import { Clock, Star, Users } from "lucide-react";
import { Chip } from "./ui/Chip";
import { bestPlayersText, cardTilt, cleanVibe, gameTags, hasGuide, isPlayable, timeText, typeColor } from "../utils/gameUtils";

export function GameCard({ game, players, index = 0, isFav, onOpen, onToggleFav, children, footer, hideStatus = false }) {
  const [popKey, setPopKey] = useState(0);
  const canPlay = isPlayable(game, players);
  const showStatus = !hideStatus && players !== null && players !== undefined;
  const tags = gameTags(game);
  const vibe = cleanVibe(game.vibe);
  const best = bestPlayersText(game);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen?.())}
      className={`game-card deal-in group ${canPlay || !showStatus ? "" : "is-off"}`}
      style={{ "--type": typeColor(game.type, game.level), "--tilt": cardTilt(game), "--i": index }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em]" style={{ color: "rgb(var(--type))" }}>
            {tags.join(" · ") || "Juego de mesa"}
          </p>
          <h3 translate="no" className="notranslate mt-1 text-[1.2rem] font-bold leading-tight text-bone transition group-hover:text-[#fff6dc]">
            {game.name}
          </h3>
        </div>
        {onToggleFav && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setPopKey((k) => k + 1);
              onToggleFav(game.id);
            }}
            className={`-mr-1 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
              isFav ? "bg-gold/15 text-gold" : "text-muted/60 hover:bg-white/5 hover:text-gold"
            }`}
            aria-label={isFav ? "Quitar de favoritos" : "Marcar como favorito"}
            aria-pressed={isFav}
          >
            <Star key={popKey} size={20} className={popKey ? "fav-pop" : ""} fill={isFav ? "currentColor" : "none"} />
          </button>
        )}
      </div>

      <p className={`mt-2 line-clamp-2 text-sm leading-5 ${vibe ? "text-bone/65" : "italic text-muted/50"}`}>
        {vibe || (hasGuide(game) ? "Guía rápida lista para explicar." : "Sin descripción todavía.")}
      </p>

      {children}

      <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
        {showStatus && <Chip variant={canPlay ? "ok" : "danger"}>{canPlay ? `Entra con ${players}` : `No entra con ${players}`}</Chip>}
        <Chip>
          <Users size={12} />
          {game.min === game.max ? game.min : `${game.min}–${game.max}`}
        </Chip>
        <Chip>
          <Clock size={12} />
          {timeText(game)}
        </Chip>
        {best && (
          <Chip variant="gold" title="Cantidad ideal según la comunidad">
            Ideal {best}
          </Chip>
        )}
        {hasGuide(game) && (
          <Chip variant="sky" title="Tiene guía cargada">
            📜 Guía
          </Chip>
        )}
        {game.loan?.to && (
          <Chip variant="danger" title="Lo tenés prestado">
            📤 {game.loan.to}
          </Chip>
        )}
      </div>
      {footer}
    </div>
  );
}
