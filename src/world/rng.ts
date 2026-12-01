export const PALETTE = {
  void: "#04070c",
  charcoal: "#0a1119",
  charcoalLit: "#111c27",
  steel: "#1d2b3a",
  signal: "#2ff3e0",
  signalDim: "#0e7d78",
  hot: "#ff6b3d",
  hotDim: "#a83a1c",
  amber: "#ffb347",
  violet: "#b06bff",
  bone: "#e8f4ff",
  fog: "#0b1826",
} as const;

export type Rng = () => number;

export const makeRng = (seed: number): Rng => {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
};

export const range = (rng: Rng, min: number, max: number) => min + rng() * (max - min);

export const pick = <T>(rng: Rng, list: readonly T[]): T => {
  const index = Math.floor(rng() * list.length);
  return list[Math.min(index, list.length - 1)] as T;
};

export const chance = (rng: Rng, probability: number) => rng() < probability;

export const hexToRgb = (hex: string): [number, number, number] => {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
};
