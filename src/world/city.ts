import { ALCOVES, OPEN_SPACES, PLAZAS } from "./player";

export type BuildingSeed = {
  key: string;
  /** Footprint centre */
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  /** Neon colour of the crown + window glow */
  tint: string;
  density: number;
  windowRows: number;
  windowCols: number;
  /** 0 = flat block, 1 = stepped tower */
  tiers: number;
  setbacks: boolean;
  antenna: boolean;
  vents: number;
  side: -1 | 1;
};

export type SignSeed = {
  key: string;
  position: [number, number, number];
  rotation: [number, number, number];
  text: string;
  color: string;
  size: number;
  vertical: boolean;
  flicker: number;
};

export type PropSeed = {
  key: string;
  kind: "vent" | "tank" | "crate" | "barrier" | "dish" | "ac";
  position: [number, number, number];
  rotation: number;
  scale: number;
};

const AVENUE_HALF = 9.5;

/** Side spurs linking plazas and alleys back to the avenue. */
const SPURS: { x: number; z: number; half: number }[] = [...PLAZAS, ...ALCOVES].map((p) => ({
  x: p.x,
  z: p.z,
  half: Math.abs(p.x) > 20 ? 5.4 : 5,
}));

/** Shortest gap between a footprint (half-extents hw/hd) and a circle. */
const gapToCircle = (x: number, z: number, hw: number, hd: number, cx: number, cz: number) =>
  Math.hypot(Math.max(0, Math.abs(cx - x) - hw), Math.max(0, Math.abs(cz - z) - hd));

/**
 * A slot is usable only if the whole footprint clears the avenue, every plaza,
 * every alley and every connecting spur. Testing the footprint (not the centre)
 * stops wide towers from spilling into walkable ground.
 */
const isClear = (x: number, z: number, hw: number, hd: number) => {
  if (Math.abs(x) > 42 || z > 34 || z < -202) return false;
  if (Math.abs(x) - hw < AVENUE_HALF) return false;

  for (const spot of OPEN_SPACES) {
    if (spot.r === 0) continue;
    if (gapToCircle(x, z, hw, hd, spot.x, spot.z) < spot.r + 1.2) return false;
  }

  for (const spur of SPURS) {
    if (Math.sign(x) !== Math.sign(spur.x)) continue;
    if (gapToCircle(x, z, hw, hd, spur.x, spur.z) < spur.half) return false;
    // the band between the avenue edge and the space it serves
    if (Math.abs(z - spur.z) - hd < spur.half && Math.abs(x) - hw < Math.abs(spur.x) + 3)
      return false;
  }

  return true;
};

const CROWN_TINTS = ["#2ff3e0", "#ff6b3d", "#ffb347", "#b06bff", "#4dd2ff"];

export const buildCity = (seed: number) => {
  const rng = (function () {
    let s = seed >>> 0 || 7;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  })();

  const buildings: BuildingSeed[] = [];
  const signs: SignSeed[] = [];
  const props: PropSeed[] = [];

  const SIGN_BUDGET = 42;
  const PROP_BUDGET = 150;

  const rows = 30;
  for (let row = 0; row < rows; row += 1) {
    const z = 26 - row * 7.6;
    for (const side of [-1, 1] as const) {
      const perSide = 2 + (rng() > 0.62 ? 1 : 0);
      for (let slot = 0; slot < perSide; slot += 1) {
        const x = side * (AVENUE_HALF + 3.4 + slot * 8.2 + rng() * 2.2);
        const depth = 5.2 + rng() * 4.2;
        const width = 5.6 + rng() * 3.4;
        if (!isClear(x, z, width / 2, depth / 2)) continue;

        const edgeBoost = Math.abs(x) / 30;
        const height = 7 + Math.pow(rng(), 1.6) * (26 + edgeBoost * 30) + (row < 4 ? 6 : 0);
        const tint = CROWN_TINTS[Math.floor(rng() * CROWN_TINTS.length)] ?? "#2ff3e0";
        const tiers = rng() > 0.72 ? 2 + Math.floor(rng() * 2) : 1;
        const windowRows = Math.max(2, Math.floor(height / 3.1));
        const windowCols = Math.max(2, Math.floor(width / 2.1));

        buildings.push({
          key: `b-${row}-${side}-${slot}`,
          x,
          z,
          width,
          depth,
          height,
          tint,
          density: 0.24 + rng() * 0.4,
          windowRows,
          windowCols,
          tiers,
          setbacks: tiers > 1,
          antenna: height > 24 && rng() > 0.55,
          vents: Math.floor(rng() * 3),
          side,
        });

        if (signs.length < SIGN_BUDGET && rng() > 0.42) {
          const vertical = rng() > 0.5;
          signs.push({
            key: `s-${row}-${side}-${slot}`,
            position: [
              x - side * (width / 2 + 0.35),
              3.2 + rng() * Math.min(height * 0.55, 9),
              z + (rng() - 0.5) * depth * 0.5,
            ],
            rotation: [0, side === -1 ? Math.PI / 2 : -Math.PI / 2, 0],
            text: vertical
              ? (SIGN_WORDS_VERTICAL[Math.floor(rng() * SIGN_WORDS_VERTICAL.length)] ?? "OPEN")
              : (SIGN_WORDS[Math.floor(rng() * SIGN_WORDS.length)] ?? "OPEN"),
            color: rng() > 0.35 ? tint : "#2ff3e0",
            size: vertical ? 0.62 : 0.5,
            vertical,
            flicker: rng(),
          });
        }

        const propCount = Math.floor(rng() * 3);
        for (let p = 0; p < propCount; p += 1) {
          if (props.length >= PROP_BUDGET) break;
          const kind =
            (["vent", "tank", "crate", "barrier", "dish", "ac"] as const)[Math.floor(rng() * 6)] ??
            "vent";
          props.push({
            key: `p-${row}-${side}-${slot}-${p}`,
            kind,
            position: [
              x + (rng() - 0.5) * width * 0.7,
              0,
              z + side * (depth / 2 + 0.9 + rng() * 0.6),
            ],
            rotation: rng() * Math.PI,
            scale: 0.75 + rng() * 0.6,
          });
        }
      }
    }
  }

  // Far silhouette skyline — dense, unlit, pure atmosphere.
  for (let i = 0; i < 90; i += 1) {
    const angle = rng() * Math.PI * 2;
    const dist = 110 + rng() * 150;
    const x = Math.cos(angle) * dist;
    const z = -78 + Math.sin(angle) * dist;
    buildings.push({
      key: `far-${i}`,
      x,
      z,
      width: 8 + rng() * 16,
      depth: 8 + rng() * 16,
      height: 20 + Math.pow(rng(), 1.4) * 90,
      tint: "#12303f",
      density: 0.06,
      windowRows: 2,
      windowCols: 2,
      tiers: 1,
      setbacks: false,
      antenna: rng() > 0.7,
      vents: 0,
      side: x < 0 ? -1 : 1,
    });
  }

  return { buildings, signs, props, avenueHalf: AVENUE_HALF };
};

export const SIGN_WORDS = [
  "NOODLES",
  "24H",
  "RAMEN",
  "PACHINKO",
  "SYNTH",
  "KARAOKE",
  "LAUNDRY",
  "SECTOR 7",
  "OPEN",
  "CLINIC",
  "PAWN",
  "TUNER",
  "SHOES",
  "RECORDS",
  "FUEL",
] as const;

export const SIGN_WORDS_VERTICAL = [
  "HOTEL",
  "BAR",
  "BATHS",
  "MASSAGE",
  "ARCADE",
  "SAUNA",
  "CASH",
  "LOANS",
] as const;

export const ZONE_SIGN_WORDS: Record<string, string[]> = {
  signal: ["MAESTRO", "ADAPTIVE", "SOLFA"],
  vault: ["EDSQL", "INDEX", "PARSE"],
  commons: ["HONEST", "VERIFIED", "COMMONS"],
  spine: ["SPINE", "TICKETS", "FLEET"],
};
