import {
  ArrowRight,
  FileText,
  FolderOpen,
  Github,
  Linkedin,
  Mail,
  Newspaper,
  Radio,
  Volume2,
} from "lucide-react";
import { PROFILE, ZONES } from "@/world/data";
import { getAudio } from "@/world/audio";
import { PROJECT_GROUPS } from "@/world/projects";
import { useWorld } from "@/world/store";
import { COMPLETE_EGGS, COMPLETE_ZONES } from "@/world/score";
import { ThemeControl } from "./ThemeControl";

const GLYPHS = {
  GitHub: Github,
  LinkedIn: Linkedin,
  Email: Mail,
  Resume: FileText,
} as const;
const PROJECT_COUNT = Object.values(PROJECT_GROUPS).reduce(
  (total, groups) =>
    total + groups.reduce((count, group) => count + group.projects.length, 0),
  0,
);

export function Intro({ onExplore }: { onExplore: () => void }) {
  const enter = useWorld((state) => state.enter);
  const visited = useWorld((state) => state.visited.length);
  const eggs = useWorld((state) => state.visitedEggs.length);

  const start = () => {
    const audio = getAudio();
    void audio.start().then(
      () => useWorld.getState().markAudioReady(),
      () => undefined,
    );
    enter();
  };

  return (
    <div className="intro-surface pointer-events-auto absolute inset-0 flex flex-col justify-between overflow-y-auto px-5 py-6 sm:px-10 sm:py-9">
      <div className="flex items-start justify-between gap-4 text-[10px] font-bold uppercase tracking-[0.28em] text-muted-foreground">
        <span className="flex min-h-11 items-center gap-2">
          <i className="size-1.5 animate-pulse rounded-full bg-signal" />
          {PROFILE.location}
        </span>
        <ThemeControl showLabel />
      </div>

      <div className="my-10 max-w-4xl">
        <p className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.3em] text-hot">
          <Radio className="size-3.5" /> {PROFILE.status}
        </p>
        <h1 className="font-display text-[clamp(3.6rem,13vw,11rem)] leading-[0.82] text-foreground">
          EDWIN
          <br />
          <span className="text-stroke">WAWERU</span>
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-secondary-foreground sm:text-lg">
          {PROFILE.tagline}
        </p>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {PROFILE.bio}
        </p>

        <div className="mt-8 grid max-w-xl grid-cols-3 gap-px bg-border">
          <Stat label="Projects" value={String(PROJECT_COUNT)} />
          <Stat
            label="Districts"
            value={String(COMPLETE_ZONES).padStart(2, "0")}
          />
          <Stat
            label="Hidden signals"
            value={String(COMPLETE_EGGS).padStart(2, "0")}
            hot
          />
        </div>
      </div>

      <div className="flex flex-col gap-6 border-t border-border pt-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={start} className="intro-cta group">
              <Volume2 className="size-4" />
              Enter the signal
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </button>
            <button
              type="button"
              onClick={onExplore}
              className="project-control"
            >
              <FolderOpen aria-hidden="true" />
              Explore projects
            </button>
            <a href="/blog" className="project-control">
              <Newspaper aria-hidden="true" />
              Read blog
            </a>
          </div>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {visited > 0 || eggs > 0
              ? `Progress retained · ${visited}/${COMPLETE_ZONES} zones · ${eggs}/${COMPLETE_EGGS} signals`
              : "Sound begins on entry · headphones recommended"}
          </p>
          <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            <div className="flex gap-2">
              <dt className="text-foreground">WASD</dt>
              <dd>move</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-foreground">Click</dt>
              <dd>open zone</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-foreground">Esc</dt>
              <dd>close panel</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-foreground">Touch</dt>
              <dd>joystick</dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col gap-4 lg:items-end">
          <ul className="flex flex-wrap gap-2 lg:justify-end">
            {ZONES.map((zone) => (
              <li key={zone.id} className="zone-preview">
                <span
                  className={
                    zone.accent === "signal" ? "text-signal" : "text-hot"
                  }
                >
                  {zone.number}
                </span>
                {zone.name}
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            {PROFILE.links.map((link) => {
              const Icon = GLYPHS[link.label as keyof typeof GLYPHS] ?? Mail;
              return (
                <a
                  key={link.label}
                  href={link.href}
                  target={link.href.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  className="social-control"
                  aria-label={`${link.label} — ${link.handle}`}
                >
                  <Icon />
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  hot = false,
}: {
  label: string;
  value: string;
  hot?: boolean;
}) {
  return (
    <div className="bg-card px-3 py-3 sm:px-4">
      <div
        className={`font-display text-3xl leading-none ${hot ? "text-hot" : "text-signal"}`}
      >
        {value}
      </div>
      <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </div>
    </div>
  );
}
