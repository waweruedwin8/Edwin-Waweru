import { X } from "lucide-react";
import { PROFILE, zoneById } from "@/world/data";
import { PROJECT_GROUPS } from "@/world/projects";
import { useWorld } from "@/world/store";
import { ProjectGroups } from "./ProjectCatalog";

export function ProjectPanel() {
  const openZone = useWorld((state) => state.openZone);
  const closePanel = useWorld((state) => state.closePanel);
  const visited = useWorld((state) => state.visited);

  const zone = openZone ? zoneById(openZone) : undefined;
  if (!zone) return null;
  const logged = visited.includes(zone.id);

  return (
    <div
      className="absolute inset-0 z-30 flex items-end justify-center bg-[#04070c]/72 p-3 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${zone.number} ${zone.name} — ${zone.hero}`}
      onClick={closePanel}
    >
      <article
        className="panel-enter relative max-h-[86vh] w-full max-w-3xl overflow-y-auto border border-border bg-card shadow-[0_30px_90px_rgba(0,0,0,0.6)]"
        onClick={(event) => event.stopPropagation()}
      >
        <header
          className={`sticky top-0 flex items-start justify-between gap-4 border-b border-border bg-card/95 px-5 py-4 backdrop-blur ${
            zone.accent === "signal"
              ? "border-t-2 border-t-signal"
              : "border-t-2 border-t-hot"
          }`}
        >
          <div className="min-w-0">
            <p
              className={`text-[10px] font-bold uppercase tracking-[0.26em] ${zone.accent === "signal" ? "text-signal" : "text-hot"}`}
            >
              District {zone.number} · {zone.discipline}
            </p>
            <h2 className="mt-1 font-display text-4xl leading-none text-foreground sm:text-5xl">
              {zone.name}
            </h2>
            <p className="mt-1.5 text-sm font-semibold text-secondary-foreground">
              {zone.hero} — {zone.heroKind}
            </p>
          </div>
          <button
            type="button"
            onClick={closePanel}
            className="icon-control shrink-0"
            aria-label="Close project panel (Escape)"
          >
            <X />
          </button>
        </header>

        <div className="px-5 py-5">
          <p className="text-sm font-semibold leading-relaxed text-foreground">
            {zone.summary}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {zone.detail}
          </p>

          <div className="mt-5 flex flex-wrap gap-1.5">
            {zone.tech.map((tech) => (
              <span key={tech} className="tech-tag">
                {tech}
              </span>
            ))}
          </div>

          <div className="mt-6">
            <ProjectGroups groups={PROJECT_GROUPS[zone.id]} />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-signal">
              {logged ? "Zone logged" : "New log"} · +{zone.xp} XP
            </p>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
              Escape to return to the street
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}

export function ProfileDock() {
  const phase = useWorld((state) => state.phase);
  if (phase !== "exploring") return null;
  return (
    <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 sm:hidden">
      <div className="pointer-events-auto flex items-center gap-2 border border-border bg-card/95 px-3 py-2 backdrop-blur">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground">
          Edwin Waweru
        </span>
        <span className="text-[10px] text-muted-foreground">·</span>
        <a
          href={PROFILE.links[0]?.href}
          target="_blank"
          rel="noreferrer"
          className="text-[10px] font-bold uppercase tracking-[0.16em] text-signal"
        >
          GitHub
        </a>
        <a
          href={PROFILE.links[1]?.href}
          target="_blank"
          rel="noreferrer"
          className="text-[10px] font-bold uppercase tracking-[0.16em] text-signal"
        >
          LinkedIn
        </a>
        <a
          href={PROFILE.links[2]?.href}
          className="text-[10px] font-bold uppercase tracking-[0.16em] text-signal"
        >
          Email
        </a>
      </div>
    </div>
  );
}
