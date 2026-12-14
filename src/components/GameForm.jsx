import { Field, LabeledSelect, TextAreaField } from "./ui/FormFields";
import { emptyForm, levelOptions, modeOptions, typeOptions } from "../data/options";
import { defaultLinks, realSteps, splitLines } from "../utils/gameUtils";

const setupPlaceholder = ["Un paso por línea, por ejemplo:", "Separar las cartas por color.", "Repartir 5 a cada uno.", "El que jugó último arranca."].join("\n");
const howToPlaceholder = ["Un paso por línea, por ejemplo:", "En tu turno robás una carta.", "Jugás una acción.", "Gana quien llegue primero a 10 puntos."].join("\n");

export function gameToForm(game) {
  if (!game) return { ...emptyForm };
  return {
    name: game.name || "",
    min: game.min ?? 2,
    max: game.max ?? 6,
    type: game.type || "Party",
    mode: game.mode || "Competitivo",
    timeMin: game.timeMin ?? 20,
    timeMax: game.timeMax ?? 30,
    age: game.age && game.age !== "N/D" ? game.age : "",
    level: game.level || "Medio",
    vibe: game.vibe && !/^cat[aá]logo importado/i.test(game.vibe) ? game.vibe : "",
    videoUrl: game.videoUrl || "",
    rulesUrl: game.rulesUrl || "",
    setupText: realSteps(game.setup).join("\n"),
    howToText: realSteps(game.howTo).join("\n")
  };
}

export function formToGame(form, base = {}) {
  const name = form.name.trim();
  const links = defaultLinks(name);
  const min = Math.max(1, Number(form.min) || 1);
  const max = Math.max(min, Number(form.max) || min);
  const timeMin = Math.max(1, Number(form.timeMin) || 1);
  const timeMax = Math.max(timeMin, Number(form.timeMax) || timeMin);
  return {
    ...base,
    id: base.id || `custom-${Date.now()}`,
    custom: true,
    name,
    min,
    max,
    timeMin,
    timeMax,
    type: form.type,
    mode: form.mode,
    level: form.level,
    age: form.age.trim() || "N/D",
    vibe: form.vibe.trim(),
    videoUrl: form.videoUrl.trim() || links.videoUrl,
    rulesUrl: form.rulesUrl.trim() || links.rulesUrl,
    setup: splitLines(form.setupText),
    howTo: splitLines(form.howToText),
    playerSetups: Array.isArray(base.playerSetups) ? base.playerSetups : [],
    personalNotes: base.personalNotes || ""
  };
}

export function GameForm({ form, setForm, sections = ["basics", "guide"] }) {
  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));
  const types = typeOptions.includes(form.type) ? typeOptions : [form.type, ...typeOptions];

  return (
    <div className="space-y-4">
      {sections.includes("basics") && (
        <>
          <Field label="Nombre del juego" value={form.name} onChange={set("name")} placeholder="Ej: Codenames" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Field label="Mín. jugadores" type="number" min={1} value={form.min} onChange={set("min")} />
            <Field label="Máx. jugadores" type="number" min={1} value={form.max} onChange={set("max")} />
            <Field label="Minutos (mín.)" type="number" min={1} value={form.timeMin} onChange={set("timeMin")} />
            <Field label="Minutos (máx.)" type="number" min={1} value={form.timeMax} onChange={set("timeMax")} />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <LabeledSelect label="Tipo" value={form.type} onChange={set("type")} options={types} />
            <LabeledSelect label="Modo" value={form.mode} onChange={set("mode")} options={modeOptions} />
            <LabeledSelect label="Dificultad" value={form.level} onChange={set("level")} options={levelOptions} />
            <Field label="Edad" value={form.age} onChange={set("age")} placeholder="Ej: 10+" />
          </div>
          <Field label="De qué se trata (una línea)" value={form.vibe} onChange={set("vibe")} placeholder="Ej: Pistas de una palabra para encontrar a tus agentes" />
        </>
      )}
      {sections.includes("guide") && (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            <TextAreaField label="Preparación" value={form.setupText} onChange={set("setupText")} placeholder={setupPlaceholder} />
            <TextAreaField label="Cómo se juega" value={form.howToText} onChange={set("howToText")} placeholder={howToPlaceholder} />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Link a un video (opcional)" value={form.videoUrl} onChange={set("videoUrl")} placeholder="https://youtube.com/..." />
            <Field label="Link al reglamento (opcional)" value={form.rulesUrl} onChange={set("rulesUrl")} placeholder="https://..." />
          </div>
        </>
      )}
    </div>
  );
}
