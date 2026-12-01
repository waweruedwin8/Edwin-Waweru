import { createFileRoute } from "@tanstack/react-router";
import {
  Component,
  Suspense,
  lazy,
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
import { ProfileDock, ProjectPanel } from "@/components/ProjectPanel";
import { Toasts } from "@/components/Toasts";
import { PROFILE, ZONES } from "@/world/data";
import { PROJECT_GROUPS } from "@/world/projects";
import { useWorld } from "@/world/store";

const Scene = lazy(() => import("@/world/Scene"));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Edwin Waweru | Software Engineer and Interactive Portfolio" },
      {
        name: "description",
        content:
          "Explore Edwin Waweru’s portfolio of platform engineering, adaptive music AI, database systems, and production operations through a game and project catalog.",
      },
      { property: "og:title", content: "Edwin Waweru — Enter the Signal" },
      {
        property: "og:description",
        content:
          "Explore a playable 3D city and browse Edwin Waweru’s software projects, from music AI to production operations.",
      },
      { property: "og:url", content: "https://edwinwaweru.dev/" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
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

function District() {
  const reducedMotion = usePrefersReducedMotion();
  const phase = useWorld((state) => state.phase);
  const theme = useWorld((state) => state.theme);
  const openZone = useWorld((state) => state.openZone);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  const exploring = phase === "exploring";
  const showProjects = () => {
    if (openZone) useWorld.getState().closePanel();
    setCatalogOpen(true);
  };

  useEffect(() => {
    if (exploring) main.current?.focus({ preventScroll: true });
  }, [exploring]);

  return (
    <main
      className="relative h-[100dvh] w-full overflow-hidden bg-background text-foreground outline-none"
      ref={main}
      tabIndex={-1}
    >
      {!exploring ? (
        <Intro onExplore={showProjects} />
      ) : (
        <>
          <SceneBoundary>
            <Suspense
              fallback={<SceneStatus>Loading the district…</SceneStatus>}
            >
              <Scene
                reducedMotion={reducedMotion}
                theme={theme}
                paused={catalogOpen || Boolean(openZone)}
                catalogOpen={catalogOpen}
                fallback={
                  <SceneStatus>
                    3D is unavailable. Choose a district or explore projects.
                  </SceneStatus>
                }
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
          <Hud onExplore={showProjects} />
          <Joystick paused={catalogOpen} />
          <Toasts />
          <ProfileDock />
        </>
      )}
      <ProjectPanel />
      {catalogOpen && <ProjectCatalog onClose={() => setCatalogOpen(false)} />}
      <AudioBridge />

      {exploring && (
        <h1 className="sr-only">
          {PROFILE.first} {PROFILE.last} — {PROFILE.role}, {PROFILE.location}
        </h1>
      )}

      {/* The 3D panel is client-only, so mirror the content for crawlers and screen readers. */}
      <div className="sr-only">
        <h2>Districts</h2>
        <ol>
          {ZONES.map((zone) => (
            <li key={zone.id}>
              <h3>
                {zone.number}. {zone.name} — {zone.discipline}
              </h3>
              <p>
                <strong>{zone.hero}</strong> — {zone.heroKind}. {zone.summary}
              </p>
              <p>{zone.detail}</p>
              <p>Stack: {zone.tech.join(", ")}.</p>
              {PROJECT_GROUPS[zone.id].map((group) => (
                <section key={group.title}>
                  <h4>{group.title}</h4>
                  {group.description && <p>{group.description}</p>}
                  <ul>
                    {group.projects.map((project) => (
                      <li key={project.name}>
                        <strong>{project.name}.</strong> {project.description}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </li>
          ))}
        </ol>

        <h2>Certifications</h2>
        <ul>
          {PROFILE.certifications.map((cert) => (
            <li key={cert}>{cert}</li>
          ))}
        </ul>
      </div>

      <noscript>
        <div className="absolute inset-0 z-40 grid place-items-center bg-background p-8 text-center">
          <div className="max-w-lg">
            <h2 className="font-display text-5xl text-foreground">
              Edwin Waweru
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">{PROFILE.bio}</p>
            <ul className="mt-5 space-y-1 text-left text-sm text-secondary-foreground">
              <li>
                <a
                  className="text-signal underline"
                  href={PROFILE.links[0]?.href}
                >
                  GitHub
                </a>{" "}
                · source repositories
              </li>
              <li>
                <a
                  className="text-signal underline"
                  href={PROFILE.links[1]?.href}
                >
                  LinkedIn
                </a>{" "}
                · platform engineering
              </li>
              <li>
                <a
                  className="text-signal underline"
                  href={PROFILE.links[2]?.href}
                >
                  Email
                </a>{" "}
                · {PROFILE.status}
              </li>
            </ul>
          </div>
        </div>
      </noscript>
    </main>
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
