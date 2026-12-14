import { Library, PlusCircle, Star, Users } from "lucide-react";

const TABS = [
  { id: "library", label: "Biblioteca", icon: Library },
  { id: "favorites", label: "Favoritos", icon: Star },
  { id: "groups", label: "Compartidas", icon: Users },
  { id: "add", label: "Agregar", icon: PlusCircle }
];

export function BottomNav({ screen, onNavigate }) {
  const active = screen === "detail" ? "library" : screen === "group" ? "groups" : screen;
  return (
    <nav className="tabbar fixed inset-x-0 bottom-0 z-40">
      <div className="mx-auto grid max-w-3xl grid-cols-4 gap-1.5 px-2 pt-2">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            className={`tab ${active === id ? "tab-on" : ""}`}
            aria-current={active === id ? "page" : undefined}
          >
            <Icon size={20} strokeWidth={2.2} />
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}
