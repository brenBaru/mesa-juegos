export function Field({ label, value, onChange, type = "text", placeholder = "", inputMode, autoFocus, onKeyDown, min }) {
  return (
    <label className="block">
      {label && <span className="field-label">{label}</span>}
      <input
        type={type}
        value={value}
        min={min}
        inputMode={inputMode || (type === "number" ? "numeric" : undefined)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onKeyDown={onKeyDown}
        onChange={(e) => onChange(e.target.value)}
        className="field"
      />
    </label>
  );
}

export function TextAreaField({ label, value, onChange, placeholder, rows }) {
  return (
    <label className="block">
      {label && <span className="field-label">{label}</span>}
      <textarea value={value} rows={rows} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="field" />
    </label>
  );
}

export function LabeledSelect({ label, value, onChange, options }) {
  return (
    <label className="block">
      {label && <span className="field-label">{label}</span>}
      <select value={value} onChange={(e) => onChange(e.target.value)} className="field">
        {options.map((option) => {
          const opt = typeof option === "string" ? { value: option, label: option } : option;
          return (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          );
        })}
      </select>
    </label>
  );
}
