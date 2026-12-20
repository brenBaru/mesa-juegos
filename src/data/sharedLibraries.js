import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch
} from "firebase/firestore";
import { db } from "../firebase";
import { gameKey, realSteps, cleanVibe } from "../utils/gameUtils";

/*
  Modelo de datos (ver firestore.rules):

  libraries/{libId}                    → { name, emoji, description, ownerUid, ownerName, gameCount }
  libraries/{libId}/members/{uid}      → { uid, name, photoURL, role: "owner" | "editor" }
  libraries/{libId}/games/{gameKey}    → juego + { owners: [nombres], addedBy, addedByName }
  libraries/{libId}/secrets/invite     → { code }   (solo lo leen los miembros)
  libraries/{libId}/joins/{uid}        → { code }   (prueba del código al unirse)
  users/{uid}/libraries/{libId}        → acceso directo para listar «mis bibliotecas»

  Cualquiera con el link (el id es aleatorio) puede VER la biblioteca.
  Para COLABORAR hace falta el link con ?invitacion=<code> y estar logueado.
*/

const libRef = (libId) => doc(db, "libraries", libId);
const libGamesCol = (libId) => collection(db, "libraries", libId, "games");
const libGameRef = (libId, gameId) => doc(db, "libraries", libId, "games", gameId);
const membersCol = (libId) => collection(db, "libraries", libId, "members");
const memberRef = (libId, uid) => doc(db, "libraries", libId, "members", uid);
const inviteRef = (libId) => doc(db, "libraries", libId, "secrets", "invite");
const joinRef = (libId, uid) => doc(db, "libraries", libId, "joins", uid);
const pointerRef = (uid, libId) => doc(db, "users", uid, "libraries", libId);
const pointersCol = (uid) => collection(db, "users", uid, "libraries");
const wishesCol = (libId) => collection(db, "libraries", libId, "wishes");
const wishesRef = (libId, uid) => doc(db, "libraries", libId, "wishes", uid);

export function randomCode(length = 12) {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const values = new Uint32Array(length);
  crypto.getRandomValues(values);
  return Array.from(values, (v) => alphabet[v % alphabet.length]).join("");
}

export function firstName(user) {
  const raw = user?.displayName || user?.email || "Yo";
  return String(raw).split(/[\s@]/)[0] || "Yo";
}

export function viewLink(libId) {
  return `${window.location.origin}/?biblioteca=${libId}`;
}

export function inviteLink(libId, code) {
  return `${window.location.origin}/?biblioteca=${libId}&invitacion=${code}`;
}

/* ── Suscripciones ── */

export function subscribeMyLibraries(uid, callback, onError) {
  return onSnapshot(pointersCol(uid), (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), onError);
}

export function subscribeLibrary(libId, callback, onError) {
  return onSnapshot(libRef(libId), (snap) => callback(snap.exists() ? { id: snap.id, ...snap.data() } : null), onError);
}

export function subscribeLibraryGames(libId, callback, onError) {
  return onSnapshot(libGamesCol(libId), (snap) => callback(snap.docs.map((d) => ({ ...d.data(), id: d.id }))), onError);
}

export function subscribeMembers(libId, callback, onError) {
  return onSnapshot(membersCol(libId), (snap) => callback(snap.docs.map((d) => ({ ...d.data(), uid: d.id }))), onError);
}

export function subscribeInvite(libId, callback) {
  return onSnapshot(
    inviteRef(libId),
    (snap) => callback(snap.exists() ? snap.data().code : null),
    () => callback(null)
  );
}

/* ── Acciones ── */

export async function createLibrary(user, { name, emoji, description }) {
  const ref = doc(collection(db, "libraries"));
  const code = randomCode();
  const batch = writeBatch(db);
  const cleanName = name.trim() || "Biblioteca compartida";

  batch.set(ref, {
    name: cleanName,
    emoji: emoji || "🎲",
    description: (description || "").trim(),
    ownerUid: user.uid,
    ownerName: firstName(user),
    gameCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  batch.set(memberRef(ref.id, user.uid), {
    uid: user.uid,
    name: firstName(user),
    photoURL: user.photoURL || "",
    role: "owner",
    joinedAt: serverTimestamp()
  });
  batch.set(inviteRef(ref.id), { code });
  batch.set(pointerRef(user.uid, ref.id), {
    name: cleanName,
    emoji: emoji || "🎲",
    role: "owner",
    joinedAt: serverTimestamp()
  });

  await batch.commit();
  return ref.id;
}

export async function joinLibrary(user, library, code) {
  const batch = writeBatch(db);
  batch.set(joinRef(library.id, user.uid), { code, at: serverTimestamp() });
  batch.set(memberRef(library.id, user.uid), {
    uid: user.uid,
    name: firstName(user),
    photoURL: user.photoURL || "",
    role: "editor",
    joinedAt: serverTimestamp()
  });
  batch.set(pointerRef(user.uid, library.id), {
    name: library.name,
    emoji: library.emoji || "🎲",
    role: "editor",
    joinedAt: serverTimestamp()
  });
  await batch.commit();
}

export async function leaveLibrary(user, libId) {
  const batch = writeBatch(db);
  batch.delete(wishesRef(libId, user.uid));
  batch.delete(memberRef(libId, user.uid));
  batch.delete(pointerRef(user.uid, libId));
  await batch.commit();
}

export async function forgetLibrary(uid, libId) {
  await deleteDoc(pointerRef(uid, libId));
}

export async function updateLibraryInfo(user, libId, patch) {
  await updateDoc(libRef(libId), { ...patch, updatedAt: serverTimestamp() });
  await updateDoc(pointerRef(user.uid, libId), {
    ...(patch.name ? { name: patch.name } : {}),
    ...(patch.emoji ? { emoji: patch.emoji } : {})
  }).catch(() => {});
}

export async function regenerateInvite(libId) {
  const batch = writeBatch(db);
  batch.set(inviteRef(libId), { code: randomCode() });
  await batch.commit();
}

export async function deleteLibrary(user, libId, gameIds, memberIds) {
  const batch = writeBatch(db);
  gameIds.forEach((id) => batch.delete(libGameRef(libId, id)));
  memberIds.filter((id) => id !== user.uid).forEach((id) => batch.delete(memberRef(libId, id)));
  batch.delete(inviteRef(libId));
  batch.delete(libRef(libId));
  batch.delete(pointerRef(user.uid, libId));
  await batch.commit();
  // La membresía propia se borra al final: las reglas la usan para autorizar lo anterior.
  await deleteDoc(memberRef(libId, user.uid)).catch(() => {});
}

/* Datos que viajan a la biblioteca compartida: lo necesario para mostrar la carta y la guía. */
export function sharedGamePayload(game) {
  const payload = {
    name: game.name,
    min: Number(game.min) || 1,
    max: Number(game.max) || Number(game.min) || 4,
    timeMin: Number(game.timeMin) || 30,
    timeMax: Number(game.timeMax) || Number(game.timeMin) || 30,
    type: game.type || "Catálogo",
    mode: game.mode || "Competitivo",
    level: game.level || "Medio",
    age: game.age || "N/D",
    vibe: cleanVibe(game.vibe),
    videoUrl: game.videoUrl || "",
    rulesUrl: game.rulesUrl || "",
    setup: realSteps(game.setup),
    howTo: realSteps(game.howTo),
    playerSetups: Array.isArray(game.playerSetups) ? game.playerSetups : []
  };
  ["bggId", "bggRating", "weight", "bestPlayers"].forEach((key) => {
    if (game[key] !== undefined && game[key] !== null && game[key] !== "") payload[key] = game[key];
  });
  return payload;
}

/**
 * Suma juegos a la biblioteca. Si el juego ya estaba (mismo nombre), solo agrega los dueños.
 * entries: [{ game, owners: ["Bren"] }]
 */
export async function addGamesToLibrary(libId, user, entries, existingIds = []) {
  const existing = new Set(existingIds);
  const batch = writeBatch(db);
  let created = 0;

  entries.forEach(({ game, owners }) => {
    const id = gameKey(game);
    if (!id) return;
    const ownerList = (owners || []).map((o) => o.trim()).filter(Boolean);

    if (existing.has(id)) {
      batch.update(libGameRef(libId, id), {
        ...(ownerList.length ? { owners: arrayUnion(...ownerList) } : {}),
        updatedAt: serverTimestamp()
      });
    } else {
      existing.add(id);
      created += 1;
      batch.set(libGameRef(libId, id), {
        ...sharedGamePayload(game),
        owners: ownerList,
        addedBy: user.uid,
        addedByName: firstName(user),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  });

  if (created) batch.update(libRef(libId), { gameCount: increment(created), updatedAt: serverTimestamp() });
  await batch.commit();
  return created;
}

export async function setGameOwners(libId, gameId, owners) {
  await updateDoc(libGameRef(libId, gameId), { owners, updatedAt: serverTimestamp() });
}

export async function addOwner(libId, gameId, name) {
  await updateDoc(libGameRef(libId, gameId), { owners: arrayUnion(name), updatedAt: serverTimestamp() });
}

export async function removeOwner(libId, gameId, name) {
  await updateDoc(libGameRef(libId, gameId), { owners: arrayRemove(name), updatedAt: serverTimestamp() });
}

export async function removeLibraryGame(libId, gameId) {
  const batch = writeBatch(db);
  batch.delete(libGameRef(libId, gameId));
  batch.update(libRef(libId), { gameCount: increment(-1), updatedAt: serverTimestamp() });
  await batch.commit();
}

/* Para compartir un juego desde la ficha personal sin tener la biblioteca abierta. */
export async function shareGameToLibrary(libId, user, game, owners) {
  const id = gameKey(game);
  const snap = await getDoc(libGameRef(libId, id));
  return addGamesToLibrary(libId, user, [{ game, owners }], snap.exists() ? [id] : []);
}

/* ── Juegos que mantienen sus datos ──
   Cuando guardás un juego en tu biblioteca, se actualiza en las compartidas donde figura
   y vos sos dueña/o (o lo cargaste). Si tu versión no tiene guía o descripción, no borra
   la que haya escrito otra persona. También refleja si lo tenés prestado. */
function syncPatch(user, game) {
  const me = firstName(user);
  const payload = sharedGamePayload(game);
  if (!payload.setup.length) delete payload.setup;
  if (!payload.howTo.length) delete payload.howTo;
  if (!payload.playerSetups.length) delete payload.playerSetups;
  if (!payload.vibe) delete payload.vibe;
  return {
    ...payload,
    lentOut: game.loan?.to ? arrayUnion(me) : arrayRemove(me),
    syncedBy: me,
    updatedAt: serverTimestamp()
  };
}

function isMine(user, sharedGame) {
  return (sharedGame.owners || []).includes(firstName(user)) || sharedGame.addedBy === user.uid;
}

export async function syncGameToLibraries(user, libIds, game) {
  const id = gameKey(game);
  let updated = 0;
  for (const libId of libIds) {
    try {
      const snap = await getDoc(libGameRef(libId, id));
      if (!snap.exists() || !isMine(user, snap.data())) continue;
      await updateDoc(libGameRef(libId, id), syncPatch(user, game));
      updated += 1;
    } catch (error) {
      console.warn("No se pudo sincronizar con", libId, error?.code || error);
    }
  }
  return updated;
}

/* Botón «Actualizar desde mi biblioteca» dentro de una compartida. */
export async function syncLibraryFromMine(libId, user, myGames, libraryGames) {
  const mineByKey = new Map(myGames.map((g) => [gameKey(g), g]));
  const batch = writeBatch(db);
  let updated = 0;
  libraryGames.forEach((shared) => {
    const mine = mineByKey.get(shared.id);
    if (!mine || !isMine(user, shared)) return;
    batch.update(libGameRef(libId, shared.id), syncPatch(user, mine));
    updated += 1;
  });
  if (updated) await batch.commit();
  return updated;
}

/* ── Lista de deseos compartida como «ideas de regalo» ── */
export function subscribeWishes(libId, callback) {
  return onSnapshot(
    wishesCol(libId),
    (snap) => callback(snap.docs.map((d) => ({ ...d.data(), uid: d.id }))),
    () => callback([])
  );
}

export async function publishWishes(user, libIds, wishes) {
  const games = wishes.map(({ id, name, min, max, timeMin, timeMax, bggId, bggRating, bestPlayers }) => {
    const item = { id, name, min, max, timeMin, timeMax };
    if (bggId) item.bggId = bggId;
    if (bggRating) item.bggRating = bggRating;
    if (bestPlayers) item.bestPlayers = bestPlayers;
    return item;
  });
  await Promise.all(
    libIds.map((libId) =>
      setDoc(wishesRef(libId, user.uid), { name: firstName(user), games, updatedAt: serverTimestamp() }).catch((error) =>
        console.warn("No se pudo publicar la lista de deseos en", libId, error?.code || error)
      )
    )
  );
}

export async function clearWishes(user, libIds) {
  await Promise.all(libIds.map((libId) => deleteDoc(wishesRef(libId, user.uid)).catch(() => {})));
}
