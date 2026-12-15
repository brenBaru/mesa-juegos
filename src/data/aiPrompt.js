import { levelOptions, modeOptions, typeOptions } from "./options";

/* Instrucciones que acompañan al respaldo para que una IA complete los datos faltantes
   y devuelva un archivo que se pueda volver a importar. */
export const AI_PROMPT = `Te paso el respaldo de mi biblioteca de juegos de mesa (archivo JSON de la app Roll For Game).
Completá los datos que faltan de cada juego y devolveme el JSON completo, listo para importar.

Reglas:
1. Devolvé SOLO el JSON, con la misma estructura: un objeto con la lista "games". Sin texto antes ni después.
2. NO cambies ni borres el campo "id" de ningún juego, ni "personalNotes". No agregues ni quites juegos.
3. Completá lo que esté vacío o genérico:
   - "vibe": una línea corta y atractiva de qué se trata el juego.
   - "setup": lista de pasos cortos para preparar la partida (3 a 8 pasos).
   - "howTo": lista de pasos cortos de cómo se juega un turno y cómo se gana (4 a 10 pasos).
   - "min", "max" (jugadores), "timeMin", "timeMax" (minutos), "age" (ej: "10+").
   - "type": uno de ${typeOptions.map((t) => `"${t}"`).join(", ")}.
   - "mode": uno de ${modeOptions.map((t) => `"${t}"`).join(", ")}.
   - "level" (dificultad): uno de ${levelOptions.map((t) => `"${t}"`).join(", ")}.
4. Si un juego ya tiene pasos escritos, no los reemplaces: solo corregí errores evidentes.
5. Escribí en español rioplatense, claro y concreto, pensado para explicárselo a alguien en la mesa.
6. Si no conocés bien un juego, no inventes reglas: dejá "setup" y "howTo" como estaban.`;
