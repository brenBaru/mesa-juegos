import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./hooks/useAuth";
import {
  deleteGame,
  removeWish,
  setFavs as saveFavsToFirestore,
  setWish,
  subscribeFavs,
  subscribeGames,
  subscribeWishlist,
  upsertGame,
  upsertGames
} from "./data/firestoreGames";
import { curatedGuides } from "./data/curatedGuides";
import { APP_NAME } from "./data/options";
import { AI_PROMPT } from "./data/aiPrompt";
import { clearWishes, publishWishes, subscribeMyLibraries, syncGameToLibraries } from "./data/sharedLibraries";
import { ToastMessage } from "./components/ui/ToastMessage";
import { BottomNav } from "./components/BottomNav";
import { DiceRoller } from "./components/DiceRoller";
import { CatalogGameSheet } from "./components/CatalogGameSheet";
import { LoginScreen } from "./screens/LoginScreen";
import { LibraryScreen } from "./screens/LibraryScreen";
import { DetailScreen } from "./screens/DetailScreen";
import { AddGameScreen } from "./screens/AddGameScreen";
import { LibrariesScreen } from "./screens/LibrariesScreen";
import { SharedLibraryScreen } from "./screens/SharedLibraryScreen";
import { normalizeCatalogGame } from "./utils/catalogUtils";
import { gameKey, isPlayable, sortGames, timeLabel, toLibraryGame, wishFromGame } from "./utils/gameUtils";
import { getRecommendationKey, getRecommendedGames } from "./utils/recommendationUtils";

const LS = {
  games: "mesa-juegos-custom",
  favs: "mesa-juegos-favs",
  feedback: "mesa-juegos-recommendation-feedback",
  offline: "mesa-juegos-offline",
  legacyDismissed: "mesa-juegos-legacy-dismissed",
  uploadDismissed: "mesa-juegos-upload-dismissed",
  wishlist: "mesa-juegos-wishlist",
  wishShare: "mesa-juegos-wish-share",
  viewPrefs: "mesa-juegos-view"
};

function readLS(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function writeLS(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* almacenamiento lleno o bloqueado: seguimos en memoria */
  }
}

function routeFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const libId = params.get("biblioteca");
  if (libId) return { screen: "group", libId, invite: params.get("invitacion") || null };
  return { screen: "library" };
}

function urlForRoute(route) {
  if (route.screen === "group" && route.libId) {
    return `/?biblioteca=${route.libId}${route.invite ? `&invitacion=${route.invite}` : ""}`;
  }
  return "/";
}

export const emptyFilters = { query: "", type: "Todos", mode: "Todos", time: "Todos", loan: "Todos" };

export default function App() {
  const { user, authLoading, loginGoogle, logout } = useAuth();
  const [route, setRoute] = useState(routeFromUrl);
  const [offline, setOffline] = useState(() => readLS(LS.offline, false));
  // null = sin filtro: se ven todos los juegos hasta que se elige una cantidad.
  // Cada solapa tiene su propio filtro de jugadores y de búsqueda (null = sin filtro).
  const [playersBy, setPlayersBy] = useState({ library: null, favorites: null, group: null });
  const [filtersBy, setFiltersBy] = useState({ library: emptyFilters, favorites: emptyFilters });
  const [toast, setToast] = useState(null);
  const [diceOpen, setDiceOpen] = useState(false);
  const [preview, setPreview] = useState(null); // { game, withFeedback }

  // La ficha de un juego usa el filtro de la solapa desde la que se abrió.
  const tab = route.screen === "detail" ? route.from || "library" : route.screen;
  const players = playersBy[tab] ?? null;
  const setPlayers = useCallback(
    (next) =>
      setPlayersBy((prev) => {
        const current = prev[tab] ?? null;
        return { ...prev, [tab]: typeof next === "function" ? next(current) : next };
      }),
    [tab]
  );
  const filterTab = tab === "favorites" ? "favorites" : "library";
  const filters = filtersBy[filterTab];
  const setFilters = useCallback(
    (next) => setFiltersBy((prev) => ({ ...prev, [filterTab]: typeof next === "function" ? next(prev[filterTab]) : next })),
    [filterTab]
  );

  const [localGames, setLocalGames] = useState(() => readLS(LS.games, []));
  const [localFavs, setLocalFavs] = useState(() => readLS(LS.favs, []));
  const [cloudGames, setCloudGames] = useState([]);
  const [cloudFavs, setCloudFavs] = useState([]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [myLibraries, setMyLibraries] = useState([]);
  const [localWishes, setLocalWishes] = useState(() => readLS(LS.wishlist, []));
  const [cloudWishes, setCloudWishes] = useState([]);
  const [wishShare, setWishShare] = useState(() => readLS(LS.wishShare, true));
  const [viewPrefs, setViewPrefs] = useState(() => readLS(LS.viewPrefs, { sort: "name", view: "cards" }));

  const [catalog, setCatalog] = useState([]);
  const [catalogState, setCatalogState] = useState("idle");
  const [feedback, setFeedback] = useState(() => readLS(LS.feedback, { hidden: [], boosted: [] }));
  const [legacyDismissed, setLegacyDismissed] = useState(() => readLS(LS.legacyDismissed, false));
  const [uploadDismissed, setUploadDismissed] = useState(() => readLS(LS.uploadDismissed, false));

  const games = user ? cloudGames : localGames;
  const favs = user ? cloudFavs : localFavs;
  const wishlist = user ? cloudWishes : localWishes;
  const libIds = useMemo(() => myLibraries.map((l) => l.id), [myLibraries]);

  /* ── Navegación con soporte para el botón «atrás» del navegador/celular ── */
  const navigate = useCallback((next, { replace = false } = {}) => {
    const url = urlForRoute(next);
    if (replace) window.history.replaceState(next, "", url);
    else window.history.pushState(next, "", url);
    setRoute(next);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    window.history.replaceState(routeFromUrl(), "", window.location.href);
    const onPop = (event) => setRoute(event.state || routeFromUrl());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const showToast = useCallback((message, icon) => {
    const id = Date.now();
    setToast({ message, icon, id });
    window.setTimeout(() => setToast((current) => (current?.id === id ? null : current)), 2800);
  }, []);

  /* ── Persistencia local ── */
  useEffect(() => writeLS(LS.feedback, feedback), [feedback]);
  useEffect(() => writeLS(LS.offline, offline), [offline]);
  useEffect(() => {
    if (!user) writeLS(LS.games, localGames);
  }, [localGames, user]);
  useEffect(() => {
    if (!user) writeLS(LS.favs, localFavs);
  }, [localFavs, user]);

  /* ── Datos en la nube ── */
  useEffect(() => {
    if (!user) {
      setCloudGames([]);
      setCloudFavs([]);
      setMyLibraries([]);
      setCloudWishes([]);
      return undefined;
    }
    setCloudLoading(true);
    const offGames = subscribeGames(user.uid, (list) => {
      setCloudGames(list);
      setCloudLoading(false);
    });
    const offFavs = subscribeFavs(user.uid, setCloudFavs);
    const offLibs = subscribeMyLibraries(user.uid, setMyLibraries, () => setMyLibraries([]));
    const offWishes = subscribeWishlist(user.uid, setCloudWishes);
    return () => {
      offWishes();
      offGames();
      offFavs();
      offLibs();
    };
  }, [user]);

  /* ── Catálogo: se carga recién cuando hace falta (pesa ~750 KB) ── */
  const ensureCatalog = useCallback(() => {
    if (catalogState !== "idle") return;
    setCatalogState("loading");
    fetch("/catalog.json")
      .then((res) => {
        if (!res.ok) throw new Error("No se pudo cargar catalog.json");
        return res.json();
      })
      .then((data) => {
        const list = Array.isArray(data) ? data : data.games || data.items || [];
        setCatalog(list.map(normalizeCatalogGame).filter((g) => g.name && g.name !== "Sin nombre"));
        setCatalogState("ready");
      })
      .catch((error) => {
        console.error("Error cargando catálogo", error);
        setCatalogState("error");
      });
  }, [catalogState]);

  useEffect(() => {
    if (["add", "favorites", "group"].includes(route.screen)) ensureCatalog();
  }, [route.screen, ensureCatalog]);

  /* ── Operaciones sobre la biblioteca personal ── */
  const saveGame = useCallback(
    async (game) => {
      if (user) {
        await upsertGame(user.uid, game);
        // Mantener al día la copia en las bibliotecas compartidas donde figura (en segundo plano).
        if (libIds.length) syncGameToLibraries(user, libIds, game).catch(() => {});
      } else setLocalGames((prev) => (prev.some((g) => g.id === game.id) ? prev.map((g) => (g.id === game.id ? game : g)) : [game, ...prev]));
    },
    [user, libIds]
  );

  const saveGames = useCallback(
    async (list) => {
      if (!list.length) return;
      if (user) await upsertGames(user.uid, list);
      else
        setLocalGames((prev) => {
          const ids = new Set(list.map((g) => g.id));
          return [...list, ...prev.filter((g) => !ids.has(g.id))];
        });
    },
    [user]
  );

  const removeGame = useCallback(
    async (game) => {
      if (user) {
        await deleteGame(user.uid, game.id);
        await saveFavsToFirestore(
          user.uid,
          favs.filter((id) => id !== game.id)
        );
      } else {
        setLocalGames((prev) => prev.filter((g) => g.id !== game.id));
        setLocalFavs((prev) => prev.filter((id) => id !== game.id));
      }
    },
    [user, favs]
  );

  const toggleFav = useCallback(
    async (id) => {
      const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
      if (user) await saveFavsToFirestore(user.uid, next);
      else setLocalFavs(next);
    },
    [user, favs]
  );

  /* ── Lista de deseos ── */
  useEffect(() => {
    if (!user) writeLS(LS.wishlist, localWishes);
  }, [localWishes, user]);
  useEffect(() => writeLS(LS.viewPrefs, viewPrefs), [viewPrefs]);
  useEffect(() => writeLS(LS.wishShare, wishShare), [wishShare]);

  async function dropWish(id) {
    if (user) await removeWish(user.uid, id);
    else setLocalWishes((prev) => prev.filter((w) => w.id !== id));
  }

  const toggleWish = async (game) => {
    const id = gameKey(game);
    try {
      if (wishlist.some((w) => w.id === id)) {
        await dropWish(id);
        showToast(`${game.name} salió de «Lo quiero».`, "↩️");
      } else {
        const wish = wishFromGame(game);
        if (user) await setWish(user.uid, wish);
        else setLocalWishes((prev) => [wish, ...prev]);
        showToast(`${game.name} quedó en tu lista de deseos.`, "🎁");
      }
    } catch (error) {
      console.error(error);
      showToast("No se pudo actualizar la lista de deseos.", "⚠️");
    }
  };

  // Publicar la lista de deseos en las bibliotecas compartidas («ideas de regalo»).
  const wishSignature = JSON.stringify([wishShare, libIds, wishlist.map((w) => w.id).sort()]);
  useEffect(() => {
    if (!user || !libIds.length) return undefined;
    const timer = window.setTimeout(() => {
      if (wishShare) publishWishes(user, libIds, wishlist);
      else clearWishes(user, libIds);
    }, 800);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, wishSignature]);

  const addToMyLibrary = useCallback(
    async (source, { open = false, silent = false } = {}) => {
      const existing = games.find((g) => gameKey(g) === gameKey(source));
      if (existing) {
        if (!silent) showToast(`${existing.name} ya estaba en tu biblioteca.`, "📚");
        if (open) navigate({ screen: "detail", gameId: existing.id });
        return existing;
      }
      const game = toLibraryGame(source);
      try {
        await saveGame(game);
        const wished = wishlist.find((w) => w.id === gameKey(game));
        if (wished) await dropWish(wished.id);
        if (!silent)
          showToast(
            wished ? `¡Lo conseguiste! ${game.name} pasó de «Lo quiero» a tu biblioteca.` : `${game.name} se sumó a tu biblioteca.`,
            wished ? "🎁" : "✨"
          );
        if (open) navigate({ screen: "detail", gameId: game.id });
        return game;
      } catch (error) {
        console.error(error);
        showToast("No se pudo guardar. Revisá tu conexión.", "⚠️");
        return null;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [games, saveGame, showToast, navigate, wishlist]
  );

  /* ── Banners de migración ── */
  const legacyFavGames = useMemo(() => {
    if (legacyDismissed) return [];
    const mine = new Set(games.map((g) => g.id));
    return curatedGuides.filter((g) => favs.includes(g.id) && !mine.has(g.id));
  }, [favs, games, legacyDismissed]);

  const pendingUpload = useMemo(() => {
    if (!user || uploadDismissed) return [];
    const stored = readLS(LS.games, []);
    const cloudIds = new Set(cloudGames.map((g) => g.id));
    return stored.filter((g) => !cloudIds.has(g.id));
  }, [user, uploadDismissed, cloudGames]);

  const restoreLegacy = async () => {
    await saveGames(legacyFavGames.map(toLibraryGame));
    showToast(`Recuperamos ${legacyFavGames.length} juegos a tu biblioteca.`, "📚");
  };

  const dismissLegacy = () => {
    setLegacyDismissed(true);
    writeLS(LS.legacyDismissed, true);
  };

  const uploadLocal = async () => {
    try {
      await saveGames(pendingUpload);
      const localFavIds = readLS(LS.favs, []);
      const mergedFavs = [...new Set([...cloudFavs, ...localFavIds])];
      if (user && mergedFavs.length !== cloudFavs.length) await saveFavsToFirestore(user.uid, mergedFavs);
      showToast(`Subimos ${pendingUpload.length} juegos a tu cuenta.`, "☁️");
      setUploadDismissed(true);
      writeLS(LS.uploadDismissed, true);
    } catch (error) {
      console.error(error);
      showToast("No pudimos subir los juegos. Probá de nuevo.", "⚠️");
    }
  };

  const dismissUpload = () => {
    setUploadDismissed(true);
    writeLS(LS.uploadDismissed, true);
  };

  /* ── Lista visible ── */
  const visibleGames = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const list = games
      .filter((g) => route.screen !== "favorites" || favs.includes(g.id))
      .filter((g) => isPlayable(g, players))
      .filter((g) => filters.type === "Todos" || g.type === filters.type)
      .filter((g) => filters.mode === "Todos" || g.mode === filters.mode)
      .filter((g) => filters.time === "Todos" || timeLabel(g) === filters.time)
      .filter((g) => !filters.loan || filters.loan === "Todos" || (filters.loan === "Prestados" ? Boolean(g.loan?.to) : !g.loan?.to))
      .filter((g) => !q || `${g.name} ${g.type} ${g.mode} ${g.vibe} ${g.loan?.to || ""}`.toLowerCase().includes(q));
    return sortGames(list, viewPrefs.sort);
  }, [games, favs, players, filters, route.screen, viewPrefs.sort]);

  const diceCandidates = visibleGames;

  const recommendations = useMemo(
    () =>
      getRecommendedGames({
        games,
        catalog,
        favoriteIds: favs,
        players,
        hiddenRecommendationKeys: feedback.hidden,
        boostedRecommendationKeys: feedback.boosted
      }),
    [games, catalog, favs, players, feedback]
  );

  const hideRecommendation = (game) => {
    const key = getRecommendationKey(game);
    setFeedback((prev) => ({ hidden: [...new Set([...prev.hidden, key])], boosted: prev.boosted.filter((k) => k !== key) }));
    showToast("Listo, no te lo mostramos más.", "🙈");
  };

  const boostRecommendation = (game) => {
    const key = getRecommendationKey(game);
    const already = feedback.boosted.includes(key);
    setFeedback((prev) => ({
      hidden: prev.hidden.filter((k) => k !== key),
      boosted: already ? prev.boosted.filter((k) => k !== key) : [...new Set([...prev.boosted, key])]
    }));
    showToast(already ? "Ok, lo sacamos de tus «más así»." : `Vamos a sugerir más parecidos a ${game.name}.`, already ? "↩️" : "👍");
  };

  const boostedKeys = useMemo(() => new Set(feedback.boosted), [feedback.boosted]);

  /* ── Respaldo JSON (pensado también para completarlo con una IA y volver a importarlo) ── */
  const exportBackup = () => {
    const clean = games.map((g) => {
      const { createdAt, updatedAt, custom, ...rest } = g; // eslint-disable-line no-unused-vars
      return rest;
    });
    const payload = {
      app: "roll-for-game",
      version: 3,
      exportedAt: new Date().toISOString(),
      instrucciones_para_ia: AI_PROMPT,
      favs,
      games: clean
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `roll-for-game-biblioteca-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importBackup = async (file) => {
    try {
      // Tolerante con lo que devuelven las IAs: bloques ```json, texto alrededor, lista suelta.
      const raw = (await file.text()).replace(/```(?:json)?/gi, "");
      const first = raw.search(/[[{]/);
      const last = Math.max(raw.lastIndexOf("}"), raw.lastIndexOf("]"));
      const data = JSON.parse(raw.slice(first, last + 1));
      const list = (Array.isArray(data) ? data : data.games || []).filter((g) => g && g.name);
      if (!list.length) throw new Error("vacío");

      const byId = new Map(games.map((g) => [g.id, g]));
      const byKey = new Map(games.map((g) => [gameKey(g), g]));
      let updated = 0;
      const merged = list.map((incoming, i) => {
        const existing = byId.get(incoming.id) || byKey.get(gameKey(incoming));
        if (existing) {
          updated += 1;
          const next = toLibraryGame({ ...existing, ...incoming, id: existing.id });
          next.personalNotes = incoming.personalNotes || existing.personalNotes || "";
          return next;
        }
        return toLibraryGame({ ...incoming, id: incoming.id || `custom-${Date.now()}-${i}` });
      });

      await saveGames(merged);
      if (Array.isArray(data.favs) && data.favs.length) {
        const mergedFavs = [...new Set([...favs, ...data.favs])];
        if (user) await saveFavsToFirestore(user.uid, mergedFavs);
        else setLocalFavs(mergedFavs);
      }
      const created = merged.length - updated;
      showToast(
        [updated && `${updated} ${updated === 1 ? "juego actualizado" : "juegos actualizados"}`, created && `${created} ${created === 1 ? "nuevo" : "nuevos"}`]
          .filter(Boolean)
          .join(" · ") + ".",
        "📦"
      );
    } catch (error) {
      console.error(error);
      showToast("No pudimos leer ese archivo. Tiene que ser el JSON de Roll For Game.", "⚠️");
    }
  };

  const copyAiPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_PROMPT);
      showToast("Instrucciones copiadas. Pegalas junto con el archivo.", "🤖");
    } catch {
      window.prompt("Copiá estas instrucciones:", AI_PROMPT);
    }
  };

  /* ── Título de la pestaña ── */
  const selectedGame = route.screen === "detail" ? games.find((g) => g.id === route.gameId) : null;
  const sharedTitle = useRef("");
  useEffect(() => {
    const titles = {
      library: "Mi biblioteca",
      favorites: "Favoritos",
      add: "Agregar juego",
      groups: "Bibliotecas compartidas",
      group: sharedTitle.current || "Biblioteca compartida",
      detail: selectedGame?.name || "Juego"
    };
    const gated = !user && !offline && route.screen !== "group";
    document.title = gated ? `${APP_NAME} · Tu ludoteca de bolsillo` : `${titles[route.screen] || "Inicio"} · ${APP_NAME}`;
  }, [route, selectedGame?.name, user, offline]);

  const setSharedTitle = useCallback((name) => {
    sharedTitle.current = name;
    if (name) document.title = `${name} · ${APP_NAME}`;
  }, []);

  /* ── Render ── */
  const goTab = (screen) => navigate({ screen });
  const openGame = (game) => navigate({ screen: "detail", gameId: game.id, from: ["library", "favorites"].includes(route.screen) ? route.screen : tab });

  const continueOffline = () => setOffline(true);
  const doLogout = async () => {
    await logout();
    setOffline(false);
    navigate({ screen: "library" }, { replace: true });
  };
  const doLogin = async () => {
    try {
      await loginGoogle();
    } catch (error) {
      if (error?.code !== "auth/popup-closed-by-user") showToast("No se pudo iniciar sesión con Google.", "⚠️");
    }
  };

  const isSharedVisit = route.screen === "group";
  if (!authLoading && !user && !offline && !isSharedVisit) {
    return (
      <>
        <ToastMessage toast={toast} />
        <LoginScreen authLoading={authLoading} loginGoogle={doLogin} onContinueOffline={continueOffline} />
      </>
    );
  }

  const common = { players, setPlayers, showToast, user, onLogin: doLogin };
  let content;

  if (route.screen === "detail") {
    content = (
      <DetailScreen
        {...common}
        game={selectedGame}
        loading={user ? cloudLoading : false}
        isFav={selectedGame ? favs.includes(selectedGame.id) : false}
        onBack={() => window.history.back()}
        onToggleFav={toggleFav}
        onSave={saveGame}
        onDelete={async (game) => {
          await removeGame(game);
          showToast(`${game.name} salió de tu biblioteca.`, "🗑️");
          navigate({ screen: "library" }, { replace: true });
        }}
        myLibraries={myLibraries}
        onOpenLibrary={(libId) => (libId ? navigate({ screen: "group", libId }) : goTab("groups"))}
      />
    );
  } else if (route.screen === "add") {
    content = (
      <AddGameScreen
        {...common}
        games={games}
        catalog={catalog}
        catalogState={catalogState}
        onAdd={addToMyLibrary}
        onCreate={async (game) => {
          await saveGame(game);
          showToast(`${game.name} quedó guardado.`, "✨");
          navigate({ screen: "detail", gameId: game.id }, { replace: true });
        }}
        onOpenGame={openGame}
        onPreviewGame={(game) => setPreview({ game })}
      />
    );
  } else if (route.screen === "groups") {
    content = <LibrariesScreen {...common} myLibraries={myLibraries} onOpenLibrary={(libId) => navigate({ screen: "group", libId })} />;
  } else if (route.screen === "group") {
    content = (
      <SharedLibraryScreen
        {...common}
        key={route.libId}
        libId={route.libId}
        invite={route.invite}
        authLoading={authLoading}
        myGames={games}
        catalog={catalog}
        onCopyToMine={(game) => addToMyLibrary(game)}
        onJoined={() => navigate({ screen: "group", libId: route.libId }, { replace: true })}
        onExit={() => goTab(user || offline ? "groups" : "library")}
        onTitle={setSharedTitle}
        isVisitorWithoutApp={!user && !offline}
        onEnterApp={() => {
          setOffline(true);
          goTab("library");
        }}
        onPreviewGame={(game) => setPreview({ game })}
        viewPrefs={viewPrefs}
        setViewPrefs={setViewPrefs}
      />
    );
  } else {
    content = (
      <LibraryScreen
        {...common}
        mode={route.screen === "favorites" ? "favorites" : "library"}
        games={games}
        favs={favs}
        loading={user ? cloudLoading : false}
        visibleGames={visibleGames}
        filters={filters}
        setFilters={setFilters}
        onOpenGame={openGame}
        onToggleFav={toggleFav}
        onRoll={() => setDiceOpen(true)}
        onNavigate={goTab}
        onLogout={doLogout}
        onExport={exportBackup}
        onImport={importBackup}
        onQuickAdd={(list) => saveGames(list.map(toLibraryGame)).then(() => showToast(`Sumamos ${list.length} juegos con guía.`, "📜"))}
        legacyFavGames={legacyFavGames}
        onRestoreLegacy={restoreLegacy}
        onDismissLegacy={dismissLegacy}
        pendingUpload={pendingUpload}
        onUploadLocal={uploadLocal}
        onDismissUpload={dismissUpload}
        recommendations={recommendations}
        onPreviewGame={(game) => setPreview({ game, withFeedback: true })}
        onBrowseCatalog={() => goTab("add")}
        onCopyAiPrompt={copyAiPrompt}
        boostedKeys={boostedKeys}
        viewPrefs={viewPrefs}
        setViewPrefs={setViewPrefs}
        wishlist={wishlist}
        onToggleWish={toggleWish}
        wishShare={wishShare}
        setWishShare={setWishShare}
        hasSharedLibraries={libIds.length > 0}
        onAddWishToLibrary={(wish) => addToMyLibrary(wish)}
        onHideRecommendation={hideRecommendation}
        onBoostRecommendation={boostRecommendation}
      />
    );
  }

  const showNav = user || offline;

  return (
    <div translate="no" className="notranslate min-h-screen pb-28">
      <ToastMessage toast={toast} />
      {content}
      {showNav && <BottomNav screen={route.screen} onNavigate={goTab} />}
      {preview && (
        <CatalogGameSheet
          game={preview.game}
          players={players}
          owned={games.find((g) => gameKey(g) === gameKey(preview.game))}
          boosted={boostedKeys.has(getRecommendationKey(preview.game))}
          onClose={() => setPreview(null)}
          onAdd={(game) => addToMyLibrary(game)}
          onOpenOwned={(game) => {
            setPreview(null);
            openGame(game);
          }}
          wished={wishlist.some((w) => w.id === gameKey(preview.game))}
          onToggleWish={() => toggleWish(preview.game)}
          onMoreLike={preview.withFeedback ? () => boostRecommendation(preview.game) : null}
          onNotInterested={preview.withFeedback ? () => hideRecommendation(preview.game) : null}
        />
      )}
      <DiceRoller
        open={diceOpen}
        candidates={diceCandidates}
        players={players}
        onClose={() => setDiceOpen(false)}
        onOpenGame={(game) => {
          setDiceOpen(false);
          openGame(game);
        }}
      />
    </div>
  );
}
