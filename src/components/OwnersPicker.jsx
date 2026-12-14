import { useState } from "react";
import { Check, Plus } from "lucide-react";

/* Elegir «quién lo tiene»: nombres conocidos + agregar uno nuevo (puede ser alguien sin cuenta). */
export function OwnersPicker({ known = [], value, onChange, label = "¿Quién lo tiene?" }) {
  const [draft, setDraft] = useState("");
  const names = [...new Set([...known, ...value].filter(Boolean))];

  const toggle = (name) => onChange(value.includes(name) ? value.filter((n) => n !== name) : [...value, name]);
  const add = () => {
    const name = draft.trim();
    if (!name) return;
    if (!value.includes(name)) onChange([...value, name]);
    setDraft("");
  };

  return (
    <div>
      <p className="field-label">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {names.map((name) => {
          const on = value.includes(name);
          return (
            <button key={name} type="button" onClick={() => toggle(name)} className={`chip !px-3 !py-1.5 !text-sm ${on ? "chip-active" : ""}`} aria-pressed={on}>
              {on && <Check size={13} />}
              {name}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder="Otro nombre (ej: Sofi)"
          className="field !min-h-[40px] !py-2 text-sm"
          maxLength={30}
        />
        <button type="button" onClick={add} disabled={!draft.trim()} className="btn btn-sm">
          <Plus size={15} /> Sumar
        </button>
      </div>
    </div>
  );
}
