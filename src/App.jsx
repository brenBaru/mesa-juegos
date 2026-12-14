import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./hooks/useAuth";
import { deleteGame, setFavs as saveFavsToFirestore, subscribeFavs, subscribeGames, upsertGame, upsertGames } from "./data/firestoreGames";
import { curatedGuides } from "./data/curatedGuides";
import { APP_NAME } from "./data/options";
import { subscribeMyLibraries } from "./data/sharedLibraries";
import { ToastMessage } from "./components/ui/ToastMessage";
import { BottomNav } from "./components/BottomNav";
import { DiceRoller } from "./components/DiceRoller";
import { LoginScreen } from "./screens/LoginScreen";
import { LibraryScreen } from "./screens/LibraryScreen";
import { DetailScreen } from "./screens/DetailScreen";
import { AddGameScreen } from "./screens/AddGameScreen";
import { LibrariesScreen } from "./screens/LibrariesScreen";
import { SharedLibraryScreen } from "./screens/SharedLibraryScreen";
import { normalizeCatalogGame } from "./utils/catalogUtils";
import { gameKey, isPlayable, timeLabel, toLibraryGame } from "./utils/gameUtils";
import { getRecommendationKey, getRecommendedGames } from "./utils/recommendationUtils";

const LS = {
  games: "mesa-juegos-custom",
  favs: "mesa-juegos-favs",
  feedback: "mesa-juegos-recommendation-feedback",
  players: "mesa-juegos-players",
  offline: "mesa-juegos-offline",
  legacyDismissed: "mesa-juegos-legacy-dismissed",
  uploadDismissed: "mesa-juegos-upload-dismissed"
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

export const emptyFilters = { query: "", onlyPlayable: true, type: "Todos", mode: "Todos", time: "Todos" };

export default function App() {
  const { user, authLoading, loginGoogle, logout } = useAuth();
  const [route, setRoute] = useState(routeFromUrl);
  const [offline, setOffline] = useState(() => readLS(LS.offline, false));
  const [players, setPlayers] = useState(() => readLS(LS.players, 4));
  const [filters, setFilters] = useState(emptyFilters);
  const [toast, setToast] = useState(null);
  const [diceOpen, setDiceOpen] = useState(false);

  const [localGames, setLocalGames] = useState(() => readLS(LS.games, []));
  const [localFavs, setLocalFavs] = useState(() => readLS(LS.favs, []));
  const [cloudGames, setCloudGames] = useState([]);
  const [cloudFavs, setCloudFavs] = useState([]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [myLibraries, setMyLibraries] = useState([]);

  const [catalog, setCatalog] = useState([]);
  const [catalogState, setCatalogState] = useState("idle");
  const [feedback, setFeedback] = useState(() => readLS(LS.feedback, { hidden: [], boosted: [] }));
  const [legacyDismissed, setLegacyDismissed] = useState(() => readLS(LS.legacyDismissed, false));
  const [uploadDismissed, setUploadDismissed] = useState(() => readLS(LS.uploadDismissed, false));

  const games = user ? cloudGames : localGames;
  const favs = user ? cloudFavs : localFavs;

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
  useEffect(() => writeLS(LS.players, players), [players]);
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
      return undefined;
    }
    setCloudLoading(true);
    const offGames = subscribeGames(user.uid, (list) => {
      setCloudGames(list);
      setCloudLoading(false);
    });
    const offFavs = subscribeFavs(user.uid, setCloudFavs);
    const offLibs = subscribeMyLibraries(user.uid, setMyLibraries, () => setMyLibraries([]));
    return () => {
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
      if (user) await upsertGame(user.uid, game);
      else setLocalGames((prev) => (prev.some((g) => g.id === game.id) ? prev.map((g) => (g.id === game.id ? game : g)) : [game, ...prev]));
    },
    [user]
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
        await saveFavsToFirestore(user.uid, favs.filter((id) => id !== game.id));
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
        if (!silent) showToast(`${game.name} se sumó a tu biblioteca.`, "✨");
        if (open) navigate({ screen: "detail", gameId: game.id });
        return game;
      } catch (error) {
        console.error(error);
        showToast("No se pudo guardar. Revisá tu conexión.", "⚠️");
        return null;
      }
    },
    [games, saveGame, showToast, navigate]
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
    return games
      .filter((g) => route.screen !== "favorites" || favs.includes(g.id))
      .filter((g) => !filters.onlyPlayable || isPlayable(g, players))
      .filter((g) => filters.type === "Todos" || g.type === filters.type)
      .filter((g) => filters.mode === "Todos" || g.mode === filters.mode)
      .filter((g) => filters.time === "Todos" || timeLabel(g) === filters.time)
      .filter((g) => !q || `${g.name} ${g.type} ${g.mode} ${g.vibe}`.toLowerCase().includes(q))
      .sort((a, b) => Number(isPlayable(b, players)) - Number(isPlayable(a, players)) || a.name.localeCompare(b.name));
  }, [games, favs, players, filters, route.screen]);

  const diceCandidates = useMemo(() => visibleGames.filter((g) => isPlayable(g, players)), [visibleGames, players]);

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
    setFeedback((prev) => ({ hidden: prev.hidden.filter((k) => k !== key), boosted: [...new Set([...prev.boosted, key])] }));
    showToast("Vamos a sugerir más parecidos.", "🔮");
  };

  /* ── Respaldo JSON ── */
  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ app: "roll-for-game", version: 2, exportedAt: new Date().toISOString(), games, favs }, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `roll-for-game-biblioteca-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importBackup = async (file) => {
    try {
      const data = JSON.parse(await file.text());
      const list = (Array.isArray(data) ? data : data.games || []).filter((g) => g && g.name);
      if (!list.length) throw new Error("vacío");
      await saveGames(list.map((g, i) => toLibraryGame({ ...g, id: g.id || `custom-${Date.now()}-${i}` })));
      if (Array.isArray(data.favs) && data.favs.length) {
        const merged = [...new Set([...favs, ...data.favs])];
        if (user) await saveFavsToFirestore(user.uid, merged);
        else setLocalFavs(merged);
      }
      showToast(`Importamos ${list.length} juegos.`, "📦");
    } catch (error) {
      console.error(error);
      showToast("Ese archivo no parece un respaldo de Roll For Game.", "⚠️");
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
  const openGame = (game) => navigate({ screen: "detail", gameId: game.id });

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
      />
    );
  } else if (route.screen === "groups") {
    content = (
      <LibrariesScreen
        {...common}
        myLibraries={myLibraries}
        onOpenLibrary={(libId) => navigate({ screen: "group", libId })}
      />
    );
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
        onAddRecommendation={(game) => addToMyLibrary(game, { open: true })}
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
