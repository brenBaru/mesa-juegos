export function EmptyState({ icon = "🎲", title, children, actions }) {
  return (
    <div className="panel float-up px-5 py-8 text-center sm:px-8">
      <p className="text-5xl" aria-hidden="true">{icon}</p>
      <h2 className="mt-3 text-2xl font-bold text-bone">{title}</h2>
      <div className="mx-auto mt-2 max-w-lg text-sm leading-6 text-bone/65">{children}</div>
      {actions && <div className="mt-5 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}
