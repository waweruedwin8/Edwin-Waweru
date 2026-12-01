import {
  Compass,
  FileText,
  FolderOpen,
  Github,
  Headphones,
  Linkedin,
  Mail,
  Newspaper,
  Radar,
  Volume2,
  VolumeX,
} from "lucide-react";
import { EGGS, PROFILE, ZONES } from "@/world/data";
import { useWorld } from "@/world/store";
import {
  COMPLETE_EGGS,
  COMPLETE_ZONES,
  XP_MAX,
  currentMission,
  isComplete,
  levelFor,
  levelProgress,
  scoreOf,
} from "@/world/score";
import { ThemeControl } from "./ThemeControl";

export function Hud({ onExplore }: { onExplore: () => void }) {
  const phase = useWorld((state) => state.phase);
  const muted = useWorld((state) => state.muted);
  const toggleMute = useWorld((state) => state.toggleMute);
  const visited = useWorld((state) => state.visited);
  const visitedEggs = useWorld((state) => state.visitedEggs);
  const nearZone = useWorld((state) => state.nearZone);
  const lookTarget = useWorld((state) => state.lookTarget);
  const openZoneById = useWorld((state) => state.openZoneById);

  if (phase !== "exploring") return null;

  const state = { visited, visitedEggs, phase };
  const xp = scoreOf(state);
  const complete = isComplete(state);

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="hud-panel pointer-events-auto w-full min-w-0 max-w-[21rem] p-3">
          <div className="flex items-center justify-between gap-3">
            <span className="panel-label flex items-center gap-1.5">
              <Compass className="size-3.5 text-signal" /> Mission
            </span>
            <span className="font-mono text-[10px] text-signal">
              LV {levelFor(xp)}
            </span>
          </div>
          <p className="mt-1.5 truncate text-sm font-semibold text-foreground">
            {currentMission(state)}
          </p>
          <div className="mt-2.5 h-2.5 overflow-hidden border border-border bg-background">
            <div
              className="h-full bg-signal transition-[width] duration-700 ease-out"
              style={{ width: `${Math.min(100, levelProgress(xp))}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
            <span className="font-mono text-signal">
              {xp.toLocaleString()} XP
            </span>
            <span>max {XP_MAX.toLocaleString()}</span>
          </div>
        </div>

        <div className="pointer-events-auto flex shrink-0 flex-wrap items-center justify-end gap-2">
          {complete && (
            <span className="hud-panel hidden items-center gap-1.5 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-hot lg:flex">
              <i className="size-1.5 animate-pulse rounded-full bg-hot" /> Full
              spectrum
            </span>
          )}

          {/* Contact links stay reachable on desktop, not just behind an open panel. */}
          <nav
            className="hud-panel hidden items-center gap-1 p-1 lg:flex"
            aria-label="Contact"
          >
            {PROFILE.links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target={link.href.startsWith("mailto:") ? undefined : "_blank"}
                rel="noreferrer"
                className="flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-signal focus-visible:text-signal"
                title={link.handle}
              >
                {link.label === "GitHub" && <Github className="size-3.5" />}
                {link.label === "LinkedIn" && <Linkedin className="size-3.5" />}
                {link.label === "Email" && <Mail className="size-3.5" />}
                {link.label === "Resume" && <FileText className="size-3.5" />}
                {link.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            onClick={onExplore}
            className="icon-control"
            aria-label="Explore projects"
            title="Explore projects"
          >
            <FolderOpen aria-hidden="true" />
          </button>
          <a href="/blog" className="icon-control" aria-label="Read blog" title="Read blog">
            <Newspaper aria-hidden="true" />
          </a>
          <ThemeControl />
          <button
            type="button"
            onClick={toggleMute}
            className="icon-control"
            aria-label={muted ? "Unmute district audio" : "Mute district audio"}
            aria-pressed={muted}
            title={muted ? "Unmute" : "Mute"}
          >
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
        </div>
      </div>

      {lookTarget && <Prompt zoneId={lookTarget} />}

      <div className="flex items-end justify-between gap-3">
        <nav
          className="hud-panel pointer-events-auto flex max-w-full flex-col gap-1 p-2"
          aria-label="Project districts"
        >
          <span className="panel-label px-1.5 py-1">Districts</span>
          <div className="flex flex-wrap gap-1.5 sm:max-w-md">
            {ZONES.map((zone) => {
              const done = visited.includes(zone.id);
              const near = nearZone === zone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => openZoneById(zone.id)}
                  className={`zone-button ${zone.accent === "signal" ? "zone-signal" : "zone-hot"} ${done ? "is-done" : ""} ${near ? "is-near" : ""}`}
                  aria-current={near ? "true" : undefined}
                >
                  <span className="font-mono text-[10px] opacity-70">
                    {zone.number}
                  </span>
                  <span className="truncate">{zone.name}</span>
                  {done && <span aria-hidden="true">✓</span>}
                </button>
              );
            })}
          </div>
          <p className="px-1.5 pb-1 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {visited.length}/{COMPLETE_ZONES} logged
          </p>
        </nav>

        <div className="hud-panel pointer-events-auto hidden p-3 sm:block">
          <span className="panel-label flex items-center gap-1.5">
            <Radar className="size-3.5 text-hot" /> Discoveries
          </span>
          <div className="mt-2 flex gap-1.5">
            {EGGS.map((egg) => {
              const found = visitedEggs.includes(egg.id);
              return (
                <span
                  key={egg.id}
                  className={`size-3.5 border ${found ? "border-hot bg-hot" : "border-border bg-background"}`}
                  title={found ? egg.name : "Signal not found"}
                />
              );
            })}
          </div>
          <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
            {visitedEggs.length}/{COMPLETE_EGGS} hidden
          </p>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {currentMission(state)}. {visited.length} of {COMPLETE_ZONES} districts
        logged, {visitedEggs.length} of {COMPLETE_EGGS} hidden signals
        recovered.
      </p>
    </div>
  );
}

function Prompt({ zoneId }: { zoneId: string }) {
  const openZoneById = useWorld((state) => state.openZoneById);
  const zone = ZONES.find((item) => item.id === zoneId);
  if (!zone) return null;
  return (
    <div className="absolute left-1/2 top-[62%] -translate-x-1/2 text-center">
      <button
        type="button"
        onClick={() => openZoneById(zone.id)}
        className={`pointer-events-auto flex items-center gap-2 border bg-background/85 px-4 py-2 backdrop-blur-sm transition-colors ${
          zone.accent === "signal"
            ? "border-signal text-signal hover:bg-signal hover:text-primary-foreground"
            : "border-hot text-hot hover:bg-hot hover:text-primary-foreground"
        }`}
      >
        <Headphones className="size-3.5" />
        <span className="text-[11px] font-bold uppercase tracking-[0.2em]">
          Open {zone.name} · {zone.hero}
        </span>
      </button>
    </div>
  );
}
