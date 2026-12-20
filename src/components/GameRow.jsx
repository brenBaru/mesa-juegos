import { Star } from "lucide-react";
import { bestPlayersText, hasGuide, isPlayable, timeText, typeColor } from "../utils/gameUtils";

/* Vista compacta: una fila por juego, para bibliotecas grandes. */
export function GameRow({ game, players, isFav, onOpen, onToggleFav, extra }) {
  const hasPlayers = players !== null && players !== undefined;
  const fits = isPlayable(game, players);
  const best = bestPlayersText(game);

  return (
    <li
      className={`flex items-center gap-3 rounded-2xl border border-gold/15 bg-card/80 px-3 py-2.5 transition hover:border-gold/40 hover:bg-card ${
        hasPlayers && !fits ? "opacity-55" : ""
      }`}
      style={{ "--type": typeColor(game.type, game.level) }}
    >
      <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: "rgb(var(--type))", boxShadow: "0 0 10px rgb(var(--type) / .5)" }} />
      <div className="min-w-0 flex-1">
        <button type="button" onClick={onOpen} className="block w-full min-w-0 text-left">
          <span translate="no" className="notranslate block truncate font-display text-[1.05rem] font-bold leading-tight text-bone">
            {game.name}
          </span>
          <span className="mt-0.5 block truncate text-xs text-bone/55">
            👥 {game.min === game.max ? game.min : `${game.min}–${game.max}`} · ⏱ {timeText(game)}
            {best ? ` · ideal ${best}` : ""}
            {hasGuide(game) ? " · 📜" : ""}
            {game.loan?.to ? ` · 📤 ${game.loan.to}` : ""}
          </span>
        </button>
        {extra}
      </div>
      {onToggleFav && (
        <button
          type="button"
          onClick={() => onToggleFav(game.id)}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isFav ? "text-gold" : "text-muted/50 hover:text-gold"}`}
          aria-label={isFav ? "Quitar de favoritos" : "Marcar como favorito"}
          aria-pressed={isFav}
        >
          <Star size={18} fill={isFav ? "currentColor" : "none"} />
        </button>
      )}
    </li>
  );
}
