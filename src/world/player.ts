import * as THREE from "three";

export const AVENUE_HALF = 8.6;
export const Z_START = 30;
export const Z_END = -190;

/** The four zone plazas, carved out of the avenue. */
export const PLAZAS: { x: number; z: number; r: number }[] = [
  { x: -21, z: -4, r: 9.5 },
  { x: 21, z: -44, r: 9.5 },
  { x: -21, z: -86, r: 9.5 },
  { x: 21, z: -128, r: 10 },
];

/** Dead-end side alleys that hide the collectibles. */
export const ALCOVES: { x: number; z: number; r: number }[] = [
  { x: -24, z: 22, r: 8.5 },
  { x: 25, z: -30, r: 8.5 },
  { x: -17, z: -66, r: 7 },
  { x: 26, z: -104, r: 8.5 },
];

const SPUR_HALF = 3.6;
const ALCOVE_SPUR_HALF = 3.2;

/** A spur only extends on the same side as the space it serves. */
const linked = (
  x: number,
  z: number,
  spots: { x: number; z: number }[],
  half: number,
) =>
  spots.some(
    (p) =>
      Math.abs(z - p.z) <= half &&
      Math.sign(x) === Math.sign(p.x) &&
      Math.abs(x) <= Math.abs(p.x) + 0.5,
  );

export const isWalkable = (x: number, z: number) => {
  if (z < Z_END || z > Z_START) return false;
  if (Math.abs(x) <= AVENUE_HALF) return true;
  if (linked(x, z, PLAZAS, SPUR_HALF)) return true;
  if (linked(x, z, ALCOVES, ALCOVE_SPUR_HALF)) return true;
  if (PLAZAS.some((p) => Math.hypot(x - p.x, z - p.z) <= p.r)) return true;
  return ALCOVES.some((p) => Math.hypot(x - p.x, z - p.z) <= p.r);
};

/** Keeps procedural architecture out of everywhere the visitor can walk. */
export const OPEN_SPACES: { x: number; z: number; r: number }[] = [
  ...PLAZAS,
  ...ALCOVES,
  // the avenue itself
  { x: 0, z: (Z_START + Z_END) / 2, r: 0 },
];

/** Mutable, non-reactive player transform. The rig writes it; the drone reads it. */
export const player = {
  position: new THREE.Vector3(0, 1.4, 26),
  facing: new THREE.Vector3(0, 0, -1),
  speed: 0,
};

export const SPRINT = 25;
export const WALK = 12;
