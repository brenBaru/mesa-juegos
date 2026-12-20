import { curatedGuides } from "../data/curatedGuides";

export function timeText(game) {
  const min = Number(game.timeMin) || 0;
  const max = Number(game.timeMax) || min;
  return min === max ? `${min} min` : `${min}–${max} min`;
}

export function timeLabel(game) {
  const max = Number(game.timeMax) || 0;
  if (max <= 25) return "Rápido";
  if (max <= 45) return "Medio";
  return "Largo";
}

/* players = null significa «sin filtro de jugadores»: entra todo. */
export function isPlayable(game, players) {
  if (players === null || players === undefined || players === "") return true;
  return Number(players) >= Number(game.min) && Number(players) <= Number(game.max);
}

export function getPlayerSpecificSetup(game, players) {
  if (!Array.isArray(game.playerSetups)) return [];
  const match = game.playerSetups.find((rule) => players >= rule.min && players <= rule.max);
  return match ? match.steps : [];
}

export function normalizeKey(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function gameKey(game) {
  return normalizeKey(game?.name || game?.id);
}

/* ── Colores por tipo de juego (canales RGB para usar con var(--type)) ── */
const TYPE_COLORS = {
  "roles ocultos": "214 92 110",
  party: "240 170 70",
  visual: "110 190 226",
  cooperativo: "110 210 150",
  social: "236 132 100",
  creativo: "190 140 236",
  estrategia: "100 146 236",
  destreza: "236 206 90",
  deduccion: "160 120 230",
  catalogo: "176 186 172"
};

const LEVEL_COLORS = { bajo: "128 220 168", medio: "236 186 82", alto: "186 146 238" };

export function typeColor(type, level) {
  const key = normalizeKey(type).replace(/-/g, " ");
  if ((!key || key === "catalogo") && level) return LEVEL_COLORS[normalizeKey(level)] || TYPE_COLORS.catalogo;
  return TYPE_COLORS[key] || TYPE_COLORS[key.replace(/ /g, "")] || "176 186 172";
}

/* Tilt pseudo-aleatorio pero estable por juego, para el efecto «cartas sobre la mesa». */
export function cardTilt(game) {
  const key = gameKey(game);
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) % 997;
  return `${((hash % 9) - 4) * 0.15}deg`;
}

/* Etiquetas sin repetir (antes salía «Cooperativo · Cooperativo»). */
export function gameTags(game) {
  const tags = [game.type, game.mode].filter(Boolean).filter((tag) => tag !== "Catálogo");
  return [...new Set(tags)];
}

const PLACEHOLDER_STEPS = new Set([
  "preparacion no disponible",
  "reglas no disponibles",
  "prepara los componentes del juego segun el reglamento",
  "juga siguiendo la secuencia indicada por el reglamento"
]);

export function realSteps(steps) {
  if (!Array.isArray(steps)) return [];
  return steps.filter((step) => {
    const key = normalizeKey(step).replace(/-/g, " ");
    return step && !PLACEHOLDER_STEPS.has(key);
  });
}

export function hasGuide(game) {
  return realSteps(game.setup).length > 0 || realSteps(game.howTo).length > 0;
}

/* El catálogo importado traía «Catálogo importado · BGG 8.6 · peso 3.86» como descripción. */
export function cleanVibe(vibe) {
  const text = String(vibe || "").trim();
  if (/^cat[aá]logo importado/i.test(text)) return "";
  if (/^juego (importado desde cat[aá]logo|agregado manualmente)\.?$/i.test(text)) return "";
  return text;
}

export function bestPlayersText(game) {
  const nums = String(game?.bestPlayers || "")
    .split(/[,\s]+/)
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);
  if (!nums.length) return "";
  if (nums.length === 1) return String(nums[0]);
  const contiguous = nums.every((n, i) => i === 0 || n === nums[i - 1] + 1);
  return contiguous ? `${nums[0]}–${nums[nums.length - 1]}` : nums.join(", ");
}

export function weightLabel(weight) {
  const w = Number(weight);
  if (!w) return "";
  if (w < 1.8) return "Liviano";
  if (w < 2.6) return "Medio";
  if (w < 3.4) return "Pesado";
  return "Muy pesado";
}

export function findCuratedGuide(name) {
  const key = normalizeKey(name);
  return curatedGuides.find((game) => normalizeKey(game.name) === key) || null;
}

export function defaultLinks(name) {
  return {
    videoUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} juego de mesa cómo se juega`)}`,
    rulesUrl: `https://www.google.com/search?q=${encodeURIComponent(`${name} reglas juego de mesa pdf`)}`
  };
}

/* Prepara un juego (del catálogo, de una guía curada o de una biblioteca compartida)
   para guardarlo en la biblioteca personal. */
export function toLibraryGame(source) {
  const curated = findCuratedGuide(source.name);
  const base = curated
    ? {
        ...curated,
        ...source,
        id: source.id || curated.id,
        type: source.type && source.type !== "Catálogo" ? source.type : curated.type,
        vibe: cleanVibe(source.vibe) || curated.vibe,
        setup: realSteps(source.setup).length ? source.setup : curated.setup,
        howTo: realSteps(source.howTo).length ? source.howTo : curated.howTo,
        playerSetups: Array.isArray(source.playerSetups) && source.playerSetups.length ? source.playerSetups : curated.playerSetups
      }
    : source;
  const links = defaultLinks(base.name);

  const game = {
    id: base.id || `custom-${Date.now()}`,
    name: base.name,
    min: Number(base.min) || 1,
    max: Number(base.max) || Number(base.min) || 4,
    type: base.type || "Catálogo",
    mode: base.mode || "Competitivo",
    timeMin: Number(base.timeMin) || 30,
    timeMax: Number(base.timeMax) || Number(base.timeMin) || 30,
    age: base.age || "N/D",
    level: base.level || "Medio",
    vibe: cleanVibe(base.vibe),
    videoUrl: base.videoUrl || links.videoUrl,
    rulesUrl: base.rulesUrl || links.rulesUrl,
    setup: realSteps(base.setup),
    howTo: realSteps(base.howTo),
    playerSetups: Array.isArray(base.playerSetups) ? base.playerSetups : [],
    personalNotes: base.personalNotes || "",
    loan: base.loan && base.loan.to ? { to: String(base.loan.to), since: base.loan.since || todayISO() } : null,
    addedAt: base.addedAt || Date.now(),
    custom: true
  };

  ["bggId", "bggRating", "weight", "bestPlayers", "recommendedPlayers"].forEach((key) => {
    if (base[key] !== undefined && base[key] !== null && base[key] !== "") game[key] = base[key];
  });

  return game;
}

export function splitLines(text) {
  return String(text || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/* ── Préstamos ── */
export function loanDays(loan) {
  if (!loan?.since) return 0;
  const since = new Date(`${loan.since}T00:00:00`);
  return Math.max(0, Math.floor((Date.now() - since.getTime()) / 86400000));
}

export function loanText(loan) {
  if (!loan?.to) return "";
  const days = loanDays(loan);
  const when = days === 0 ? "desde hoy" : days === 1 ? "desde ayer" : `hace ${days} días`;
  return `Prestado a ${loan.to} · ${when}`;
}

/* ── Orden ── */
export const SORT_OPTIONS = [
  { value: "name", label: "Nombre (A–Z)" },
  { value: "recent", label: "Agregados recientes" },
  { value: "short", label: "Más cortos primero" },
  { value: "players", label: "Para más jugadores" },
  { value: "rating", label: "Mejor puntuados (BGG)" }
];

export function addedTime(game) {
  if (game.addedAt) return Number(game.addedAt);
  const ts = game.createdAt;
  if (ts?.seconds) return ts.seconds * 1000;
  if (typeof ts === "number") return ts;
  const fromId = String(game.id || "").match(/custom-(\d{12,})/);
  return fromId ? Number(fromId[1]) : 0;
}

export function sortGames(list, sort = "name") {
  const byName = (a, b) => a.name.localeCompare(b.name);
  const sorted = [...list];
  if (sort === "recent") return sorted.sort((a, b) => addedTime(b) - addedTime(a) || byName(a, b));
  if (sort === "short") return sorted.sort((a, b) => (Number(a.timeMax) || 0) - (Number(b.timeMax) || 0) || byName(a, b));
  if (sort === "players") return sorted.sort((a, b) => (Number(b.max) || 0) - (Number(a.max) || 0) || byName(a, b));
  if (sort === "rating") return sorted.sort((a, b) => (Number(b.bggRating) || 0) - (Number(a.bggRating) || 0) || byName(a, b));
  return sorted.sort(byName);
}

/* ── Lista de deseos ── */
export function wishFromGame(game) {
  const wish = {
    id: gameKey(game),
    name: game.name,
    min: Number(game.min) || 1,
    max: Number(game.max) || Number(game.min) || 4,
    timeMin: Number(game.timeMin) || 30,
    timeMax: Number(game.timeMax) || Number(game.timeMin) || 30,
    type: game.type || "Catálogo",
    mode: game.mode || "Competitivo",
    level: game.level || "Medio",
    addedAt: Date.now()
  };
  ["bggId", "bggRating", "weight", "bestPlayers"].forEach((key) => {
    if (game[key] !== undefined && game[key] !== null && game[key] !== "") wish[key] = game[key];
  });
  return wish;
}
