import { EGGS, XP_BASE, ZONES } from "./data";
import type { Zone } from "./data";

export type Phase = "intro" | "exploring";

export type Toast = {
  id: number;
  title: string;
  body: string;
  accent: "signal" | "hot";
};

export const COMPLETE_ZONES = ZONES.length;
export const COMPLETE_EGGS = EGGS.length;
export const XP_MAX =
  XP_BASE +
  ZONES.reduce((sum, zone) => sum + zone.xp, 0) +
  EGGS.reduce((sum, egg) => sum + egg.xp, 0);

export { XP_BASE };

const ZONE_XP = new Map<string, number>(ZONES.map((zone) => [zone.id, zone.xp]));
const EGG_XP = new Map(EGGS.map((egg) => [egg.id, egg.xp]));

export type Progress = { visited: string[]; visitedEggs: string[] };

export const scoreOf = ({ visited, visitedEggs }: Progress) =>
  XP_BASE +
  visited.reduce((sum, id) => sum + (ZONE_XP.get(id) ?? 0), 0) +
  visitedEggs.reduce((sum, id) => sum + (EGG_XP.get(id) ?? 0), 0);

export const levelFor = (xp: number) => 12 + Math.floor((xp / XP_CEILING) * 100);

export const levelProgress = (xp: number) =>
  Math.max(0, Math.min(100, ((xp - XP_BASE) / (XP_MAX - XP_BASE)) * 100));

const XP_CEILING = 4000;

export const isComplete = (state: Progress) =>
  state.visited.length >= COMPLETE_ZONES && state.visitedEggs.length >= COMPLETE_EGGS;

export const currentMission = ({ visited, visitedEggs }: Progress) => {
  const next: Zone | undefined = ZONES.find((zone) => !visited.includes(zone.id));
  if (next) return `Reach ${next.name}`;
  const egg = EGGS.find((item) => !visitedEggs.includes(item.id));
  if (egg) return `Recover ${egg.name}`;
  return "Full spectrum achieved";
};
