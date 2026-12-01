import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ZONES } from "./data";
import { input } from "./input";
import { SPRINT, WALK, isWalkable, player } from "./player";
import { useWorld } from "./store";

const MOVE_KEYS: Record<string, Binding> = {
  KeyW: [0, 1],
  ArrowUp: [0, 1],
  KeyS: [0, -1],
  ArrowDown: [0, -1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

const SPRINT_KEYS = new Set(["ShiftLeft", "ShiftRight"]);

type Binding = readonly [number, number];

export function useKeyboardControls(paused: boolean, catalogOpen: boolean) {
  const closePanel = useWorld((state) => state.closePanel);
  const toggleMute = useWorld((state) => state.toggleMute);
  const openZone = useWorld((state) => state.openZoneById);

  useEffect(() => {
    const held = new Set<string>();

    const resync = () => {
      let x = 0;
      let y = 0;
      for (const code of held) {
        const binding = MOVE_KEYS[code];
        if (!binding) continue;
        x += binding[0];
        y += binding[1];
      }
      const length = Math.hypot(x, y);
      input.keyboard.x = length > 1 ? x / length : x;
      input.keyboard.y = length > 1 ? y / length : y;
      input.sprint = [...held].some((code) => SPRINT_KEYS.has(code));
    };

    const isTypingTarget = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      return !!target?.closest("input,textarea,select,[contenteditable]");
    };

    const down = (event: KeyboardEvent) => {
      if (
        catalogOpen ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.defaultPrevented
      )
        return;
      if (isTypingTarget(event)) return;

      if (event.key === "Escape") {
        closePanel();
        return;
      }
      if (paused) return;
      if (event.code === "KeyM" && !event.repeat) {
        toggleMute();
        return;
      }
      // The monolith signs invite "PRESS E", so honour that for the district
      // currently in range rather than shipping a dead prompt.
      if (event.code === "KeyE" && !event.repeat) {
        const inRange = useWorld.getState().nearZone;
        if (inRange) {
          event.preventDefault();
          openZone(inRange);
        }
        return;
      }
      if (MOVE_KEYS[event.code]) event.preventDefault();
      if (!MOVE_KEYS[event.code] && !SPRINT_KEYS.has(event.code)) return;
      held.add(event.code);
      resync();
    };

    const up = (event: KeyboardEvent) => {
      if (!held.delete(event.code)) return;
      resync();
    };

    const blur = () => {
      held.clear();
      resync();
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      blur();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [catalogOpen, paused, closePanel, toggleMute, openZone]);
}

const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const desired = new THREE.Vector3();
const aim = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export function Rig({
  reducedMotion,
  paused,
}: {
  reducedMotion: boolean;
  paused: boolean;
}) {
  const { camera } = useThree();
  const velocity = useRef(new THREE.Vector3());
  const started = useRef(false);
  const look = useRef(new THREE.Vector3(0, 2, 0));
  const fov = useRef(58);

  const setNearZone = useWorld((state) => state.setNearZone);
  const setLookTarget = useWorld((state) => state.setLookTarget);

  useFrame(({ clock }, rawDelta) => {
    if (paused) {
      velocity.current.setScalar(0);
      player.speed = 0;
      return;
    }
    const delta = Math.min(rawDelta, 1 / 30);
    const time = clock.elapsedTime;

    // ---- intent ----
    const jx = input.joystick.active ? input.joystick.x : 0;
    const jy = input.joystick.active ? input.joystick.y : 0;
    let ix = input.keyboard.x + jx;
    let iy = input.keyboard.y + jy;
    const mag = Math.hypot(ix, iy);
    if (mag > 1) {
      ix /= mag;
      iy /= mag;
    }

    // ---- camera basis (camera-relative movement) ----
    camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 1e-6) forward.set(0, 0, -1);
    forward.normalize();
    right.crossVectors(forward, UP).normalize();

    const magnitude = Math.min(1, Math.hypot(ix, iy));
    const sprinting = input.sprint && magnitude > 0.6;
    const targetSpeed = magnitude * (sprinting ? SPRINT : WALK);

    desired.set(0, 0, 0);
    if (magnitude > 0.02) {
      desired.addScaledVector(forward, iy);
      desired.addScaledVector(right, ix);
      if (desired.lengthSq() > 1e-6) desired.normalize();
      player.facing.lerp(desired, 1 - Math.pow(0.0006, delta));
      if (player.facing.lengthSq() > 1e-6) player.facing.normalize();
    }

    const velocityCurrent = velocity.current;
    const accel = magnitude > 0.02 ? 7.5 : 5.5;
    velocityCurrent.lerp(
      desired.multiplyScalar(targetSpeed),
      1 - Math.exp(-accel * delta),
    );
    player.speed = velocityCurrent.length();

    // ---- integrate + clamp to the navigable district ----
    const nextX = player.position.x + velocityCurrent.x * delta;
    const nextZ = player.position.z + velocityCurrent.z * delta;
    if (isWalkable(nextX, player.position.z)) player.position.x = nextX;
    else velocityCurrent.x = 0;
    if (isWalkable(player.position.x, nextZ)) player.position.z = nextZ;
    else velocityCurrent.z = 0;
    player.position.y = 1.4 + (reducedMotion ? 0 : Math.sin(time * 2.2) * 0.05);

    // ---- zone proximity + gaze ----
    let nearest: string | null = null;
    let nearestDist = 13.5;
    for (const zone of ZONES) {
      const dist = Math.hypot(
        zone.position[0] - player.position.x,
        zone.position[2] - player.position.z,
      );
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = zone.id;
      }
    }
    setNearZone(nearest);

    let gazed: string | null = null;
    let gazedScore = 0.72;
    for (const zone of ZONES) {
      const dx = zone.position[0] - player.position.x;
      const dz = zone.position[2] - player.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 26 || dist < 0.001) continue;
      const dot = (dx / dist) * forward.x + (dz / dist) * forward.z;
      if (dot > gazedScore) {
        gazedScore = dot;
        gazed = zone.id;
      }
    }
    setLookTarget(gazed);

    // ---- third-person camera ----
    const followZ = player.position.z + 8.6;
    const followX = player.position.x * 0.55;
    let camX = followX;
    let camZ = followZ;
    if (!isWalkable(camX, camZ)) {
      camX = THREE.MathUtils.clamp(camX, -8.6, 8.6);
      camZ = THREE.MathUtils.clamp(camZ, -190, 30);
    }
    desired.set(camX, 4.6, camZ);
    camera.position.lerp(
      desired,
      started.current ? 1 - Math.pow(0.0007, delta) : 1,
    );
    if (!started.current) {
      camera.position.copy(desired);
      started.current = true;
    }

    const drift = reducedMotion ? 0 : Math.sin(time * 0.16) * 0.5;
    look.current.lerp(
      aim
        .set(player.position.x, player.position.y + 0.4, player.position.z)
        .addScaledVector(forward, 6),
      1 - Math.pow(0.0009, delta),
    );
    camera.lookAt(look.current.x + drift, look.current.y, look.current.z);

    const targetFov =
      58 + (reducedMotion ? 0 : Math.min(10, player.speed * 0.55));
    fov.current = THREE.MathUtils.lerp(fov.current, targetFov, delta * 3);
    const cam = camera as THREE.PerspectiveCamera;
    if (Math.abs(cam.fov - fov.current) > 0.01) {
      cam.fov = fov.current;
      cam.updateProjectionMatrix();
    }
  });

  return null;
}
