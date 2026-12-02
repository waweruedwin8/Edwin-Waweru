import { createFileRoute } from "@tanstack/react-router";
import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AudioBridge } from "@/components/AudioBridge";
import { Hud } from "@/components/Hud";
import { Intro } from "@/components/Intro";
import { Joystick } from "@/components/Joystick";
import { ProjectCatalog } from "@/components/ProjectCatalog";
import { PortfolioNav } from "@/components/PortfolioNav";
import { ProjectPanel } from "@/components/ProjectPanel";
import { Toasts } from "@/components/Toasts";
import { getAudio, stopAudio } from "@/world/audio";
import { PROFILE } from "@/world/data";
import { useWorld } from "@/world/store";

const loadScene = () => import("@/world/Scene");
const Scene = lazy(loadScene);

function preloadScene() {
  void loadScene().catch(() => undefined);
}

export const Route = createFileRoute("/")({
  loader: async () => {
    const { getAllPosts } = await import("@/blog/posts");
    const post = getAllPosts()[0];
    return {
      latestPost: post
        ? { title: post.title, summary: post.summary, slug: post.slug }
        : null,
    };
  },
  head: () => ({
    meta: [
      { title: "Edwin Waweru | Software Engineer and Interactive Portfolio" },
      {
        name: "description",
        content:
          "Edwin Waweru is a backend and cloud software engineer in Nairobi. Explore his projects, résumé, technical writing, and playable music-console portfolio.",
      },
      {
        property: "og:title",
        content: "Edwin Waweru | Backend and Cloud Software Engineer",
      },
      {
        property: "og:description",
        content:
          "Explore a playable 3D city and browse Edwin Waweru’s software projects, from music AI to production operations.",
      },
      { property: "og:url", content: "https://edwinwaweru.dev/" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://edwinwaweru.dev/" }],
  }),
  component: District,
});

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

type PortfolioSection = "projects" | "resume" | "contact";
type PortfolioDestination = PortfolioSection | "home" | "play";

function District() {
  const { latestPost } = Route.useLoaderData();
  const reducedMotion = usePrefersReducedMotion();
  const phase = useWorld((state) => state.phase);
  const theme = useWorld((state) => state.theme);
  const openZone = useWorld((state) => state.openZone);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const returnTo = useRef<PortfolioDestination | null>(null);
  const exploring = phase === "exploring";

  function showProjects() {
    if (openZone) useWorld.getState().closePanel();
    setCatalogOpen(true);
  }

  function enterGame() {
    const world = useWorld.getState();
    if (world.phase === "exploring") return;
    const audio = getAudio();
    audio.setMuted(world.muted);
    world.enter();
    void audio.start().then(
      () => {
        if (audio.isRunning && useWorld.getState().phase === "exploring") {
          useWorld.getState().markAudioReady();
        }
      },
      () => undefined,
    );
  }

  const returnToPortfolio = useCallback((destination: PortfolioDestination) => {
    returnTo.current = destination;
    setCatalogOpen(false);
    useWorld.getState().leave();
    stopAudio();
  }, []);

  useEffect(() => {
    if (exploring) {
      stage.current?.focus({ preventScroll: true });
      return;
    }
    const destinationId = returnTo.current;
    if (!destinationId) return;
    returnTo.current = null;
    if (destinationId === "home") {
      const { pathname, search } = window.location;
      window.history.replaceState(window.history.state, "", pathname + search);
      document
        .getElementById("portfolio-content")
        ?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
      return;
    }
    if (
      destinationId !== "play" &&
      window.location.hash !== `#${destinationId}`
    ) {
      window.location.hash = destinationId;
    }
    const destination = document.getElementById(
      destinationId === "play" ? "play-game" : destinationId,
    );
    destination?.focus({ preventScroll: true });
    destination?.scrollIntoView({ block: "nearest" });
  }, [exploring]);

  useEffect(() => {
    return () => {
      const world = useWorld.getState();
      if (world.phase !== "exploring") return;
      world.leave();
      stopAudio();
    };
  }, []);

  useEffect(() => {
    if (!exploring) return;

    function escape(event: KeyboardEvent) {
      if (
        event.key !== "Escape" ||
        event.repeat ||
        event.defaultPrevented ||
        catalogOpen
      )
        return;
      const world = useWorld.getState();
      if (world.phase !== "exploring") return;
      event.preventDefault();
      if (world.openZone) {
        world.closePanel();
        return;
      }
      returnToPortfolio("play");
    }

    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [catalogOpen, exploring, returnToPortfolio]);

  const catalog = catalogOpen ? (
    <ProjectCatalog onClose={() => setCatalogOpen(false)} />
  ) : null;

  if (!exploring) {
    return (
      <>
        <PortfolioNav />
        <Intro
          onExplore={showProjects}
          onGame={enterGame}
          onGameIntent={preloadScene}
          latestPost={latestPost}
        />
        {catalog}
      </>
    );
  }

  return (
    <div className="portfolio-game-shell">
      <PortfolioNav
        inGame
        onGame={() => stage.current?.focus()}
        onHome={() => returnToPortfolio("home")}
        onSection={returnToPortfolio}
      />
      <main
        id="game"
        className="portfolio-game-stage relative w-full overflow-hidden bg-background text-foreground outline-none"
        ref={stage}
        tabIndex={-1}
      >
        <h1 className="sr-only">
          {PROFILE.first} {PROFILE.last} — Enter the signal
        </h1>
        <SceneBoundary>
          <Suspense fallback={<SceneStatus>Loading the district…</SceneStatus>}>
            <Scene
              reducedMotion={reducedMotion}
              theme={theme}
              paused={catalogOpen || Boolean(openZone)}
              fallback={
                <SceneStatus>
                  3D is unavailable. Choose a district or explore projects.
                </SceneStatus>
              }
              loading={<SceneStatus>Loading the district…</SceneStatus>}
            />
          </Suspense>
        </SceneBoundary>
        <div
          className="pointer-events-none absolute inset-0 vignette"
          aria-hidden="true"
        />
        {theme === "night" && !reducedMotion && (
          <div
            className="pointer-events-none absolute inset-0 scanlines"
            aria-hidden="true"
          />
        )}
        <Hud
          onExplore={showProjects}
          onExit={() => returnToPortfolio("play")}
        />
        <Joystick paused={catalogOpen} />
        <Toasts />
        <ProjectPanel />
        {catalog}
        <AudioBridge />
      </main>
    </div>
  );
}

function SceneStatus({ children }: { children: ReactNode }) {
  return (
    <div className="intro-surface pointer-events-none absolute inset-0 grid place-items-center px-6 text-center">
      <p
        className="console-panel px-4 py-3 text-sm text-foreground"
        role="status"
      >
        {children}
      </p>
    </div>
  );
}

class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (this.state.failed) {
      return (
        <SceneStatus>
          3D is unavailable. Choose a district or explore projects.
        </SceneStatus>
      );
    }
    return this.props.children;
  }
}
