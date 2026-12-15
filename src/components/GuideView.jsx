import { BookOpen, PlayCircle, Users } from "lucide-react";
import { getPlayerSpecificSetup, realSteps } from "../utils/gameUtils";

function StepList({ steps, seal }) {
  return (
    <ol className="space-y-2.5">
      {steps.map((step, index) => (
        <li key={index} className="flex gap-3 text-[0.95rem] leading-6">
          <span className={`seal ${seal}`}>{index + 1}</span>
          <span className="pt-0.5">{step}</span>
        </li>
      ))}
    </ol>
  );
}

export function GuideView({ game, players, onWriteGuide }) {
  const forPlayers = players ? getPlayerSpecificSetup(game, players) : [];
  const setup = realSteps(game.setup);
  const howTo = realSteps(game.howTo);
  const empty = !setup.length && !howTo.length && !forPlayers.length;

  return (
    <div className="scroll my-2">
      {empty ? (
        <div className="py-4 text-center">
          <p className="text-4xl" aria-hidden="true">🪶</p>
          <h2 className="mt-2 text-2xl font-bold">Pergamino en blanco</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-sepia/80">
            Todavía nadie escribió cómo se prepara ni cómo se juega. Cargalo una vez y la próxima no hace falta abrir el manual.
          </p>
          {onWriteGuide && (
            <button type="button" onClick={onWriteGuide} className="btn btn-gold mt-4">
              Escribir la guía
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {forPlayers.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
                <Users size={20} /> Para {players} jugadores
              </h2>
              <StepList steps={forPlayers} seal="seal-green" />
            </section>
          )}
          {setup.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
                <BookOpen size={20} /> Preparación
              </h2>
              <StepList steps={setup} seal="seal-blue" />
            </section>
          )}
          {howTo.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
                <PlayCircle size={20} /> Cómo se juega
              </h2>
              <StepList steps={howTo} seal="" />
            </section>
          )}
          <p className="border-t border-sepia/20 pt-3 text-xs leading-5 text-sepia/70">
            Guía para arrancar rápido. Para desempates o casos raros, el reglamento de tu edición manda.
          </p>
        </div>
      )}
    </div>
  );
}
