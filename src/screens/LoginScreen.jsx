import { BookOpen, Dices, Users } from "lucide-react";
import { D12Glyph } from "../components/brand/D12Logo";
import { APP_NAME } from "../data/options";

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.2-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.2 4 9.5 8.5 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.4 39.5 16.1 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z" />
    </svg>
  );
}

const FEATURES = [
  { icon: BookOpen, title: "Tu estante, con guías", text: "Cargás tus juegos y anotás cómo se arman y se juegan. Chau manual en cada partida.", color: "text-sky" },
  { icon: Dices, title: "¿No se deciden?", text: "Decís cuántos son y tirás el dado: sale un juego que entra con el grupo.", color: "text-gold" },
  { icon: Users, title: "Bibliotecas compartidas", text: "Juntá tus juegos con los de tus amigos y compartí el link para que elijan qué pedir.", color: "text-mint" }
];

export function LoginScreen({ authLoading, loginGoogle, onContinueOffline }) {
  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center justify-center px-5 py-10">
      <div className="pointer-events-none absolute left-1/2 top-10 h-64 w-64 -translate-x-1/2 rounded-full bg-gold/20 blur-[90px]" />

      <div className="relative text-center">
        <div className="mx-auto w-fit dice-idle">
          <D12Glyph className="h-28 w-28 drop-shadow-[0_18px_22px_rgba(0,0,0,.75)] sm:h-32 sm:w-32" label="12" />
        </div>
        <p className="eyebrow mt-6">Tu ludoteca de bolsillo</p>
        <h1 translate="no" className="notranslate mt-2 text-5xl font-bold leading-none text-bone sm:text-7xl">
          <span className="shimmer-gold">{APP_NAME}</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-bone/75 sm:text-lg">
          Todos los juegos que tenés, cómo se juegan y cuál sacar hoy según cuántos se sentaron a la mesa.
        </p>
      </div>

      <div className="relative mt-8 w-full max-w-sm space-y-3">
        <button type="button" onClick={loginGoogle} disabled={authLoading} className="btn btn-gold w-full !min-h-[54px] text-base">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white">
            <GoogleMark />
          </span>
          {authLoading ? "Cargando..." : "Entrar con Google"}
        </button>
        <button type="button" onClick={onContinueOffline} className="btn w-full">
          Probar sin cuenta
        </button>
        <p className="px-4 text-center text-xs leading-5 text-bone/50">
          Con cuenta, tu biblioteca se sincroniza entre dispositivos y podés armar bibliotecas compartidas. Sin cuenta, todo queda guardado en este navegador.
        </p>
      </div>
      <div className="relative mt-10 grid w-full gap-3 sm:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, text, color }, i) => (
          <div key={title} className="panel float-up p-4" style={{ "--i": i + 1 }}>
            <Icon className={color} size={22} />
            <h2 className="mt-2 text-lg font-bold text-bone">{title}</h2>
            <p className="mt-1 text-sm leading-6 text-bone/65">{text}</p>
          </div>
        ))}
      </div>

    </main>
  );
}
