# 🎲 Roll For Game

Tu ludoteca de bolsillo: los juegos de mesa que tenés, cómo se juegan (para no leer el manual cada vez) y cuál sacar hoy según cuántos se sentaron a la mesa.

**Demo:** https://roll-for-game.vercel.app

## Qué hace

- **Biblioteca personal**: arranca vacía. Sumás juegos desde un catálogo de ~1.700 títulos (con puntaje BGG y cantidad ideal de jugadores), desde un pack de guías ya escritas, o a mano.
- **Guía rápida por juego**: preparación, cómo se juega y pasos según la cantidad de jugadores, en un pergamino fácil de leer. Más notas de la casa (reglas caseras, variantes).
- **Filtros** por jugadores, duración, modo y tipo. **Favoritos** con recomendaciones del catálogo.
- **Tirar el dado**: elige al azar un juego que entre con el grupo.
- **Bibliotecas compartidas**: juntá tus juegos con los de otras personas indicando quién tiene cada uno. Se comparten con dos links:
  - *Para mirar* (`/?biblioteca=<id>`): cualquiera lo ve sin cuenta; puede ver las guías, pedir un juego prestado por WhatsApp o copiarlo a su biblioteca.
  - *Para colaborar* (`/?biblioteca=<id>&invitacion=<código>`): quien lo abre entra con Google y puede sumar sus juegos. El código se puede regenerar para anular el link viejo.
- Sin cuenta todo se guarda en el navegador; al entrar con Google se ofrece subir esos juegos. Respaldo JSON (exportar/importar).

## Stack

React 18 + Vite 5 + Tailwind 3 + Firebase (Auth con Google y Firestore). Íconos: lucide-react.

## Desarrollo

```bash
npm install
npm run dev
```

Variables en `.env.local` (las mismas que en Vercel):

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

## Reglas de Firestore (necesarias para las bibliotecas compartidas)

Las reglas están en [`firestore.rules`](firestore.rules). Publicalas en Firebase Console → Firestore Database → **Reglas** (pegar y *Publicar*), o con la CLI:

```bash
firebase deploy --only firestore:rules
```

Modelo de datos:

| Ruta | Contenido |
| --- | --- |
| `users/{uid}/games/{id}` | biblioteca personal |
| `users/{uid}/meta/favs` | favoritos |
| `users/{uid}/libraries/{libId}` | accesos a «mis bibliotecas compartidas» |
| `libraries/{libId}` | nombre, emoji, dueño, cantidad de juegos (lectura pública) |
| `libraries/{libId}/games/{key}` | juego + `owners` (quién lo tiene) |
| `libraries/{libId}/members/{uid}` | personas que colaboran |
| `libraries/{libId}/secrets/invite` | código de invitación (solo miembros) |
| `libraries/{libId}/joins/{uid}` | prueba del código al unirse |

## Estructura

```
src/
  App.jsx                 estado global, navegación (con «atrás» del navegador), sincronización
  screens/                Login, Library (biblioteca/favoritos), Detail, AddGame, Libraries, SharedLibrary
  components/             GameCard, GuideView, DiceRoller, GameForm, OwnersPicker, TopBar, BottomNav...
  data/                   firestoreGames, sharedLibraries, curatedGuides (guías escritas), options
  utils/                  gameUtils, catalogUtils, recommendationUtils
  index.css               sistema de diseño «Mesa de juego»
public/catalog.json       catálogo
```
