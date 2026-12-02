import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { buildCity } from "./city";
import { PALETTE } from "./rng";
import { WorldLabel } from "./WorldLabel";

type Body = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  tone: number;
};
type Win = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: THREE.Color;
};

const tmp = new THREE.Object3D();

const BOX_PROPS = new Set(["vent", "crate", "barrier", "ac"]);

export function District({
  detail,
  loadSigns,
  reducedMotion,
}: {
  detail: "compact" | "full";
  loadSigns: boolean;
  reducedMotion: boolean;
}) {
  const city = useMemo(() => buildCity(20260929), []);
  const signs = useMemo(
    () =>
      detail === "compact"
        ? city.signs.filter((_, index) => index % 2 === 0)
        : city.signs,
    [city.signs, detail],
  );

  const bodies = useMemo<Body[]>(() => {
    const out: Body[] = [];
    for (const b of city.buildings) {
      out.push({
        x: b.x,
        y: b.height / 2,
        z: b.z,
        w: b.width,
        h: b.height,
        d: b.depth,
        tone: 0,
      });
      if (b.setbacks) {
        let y = b.height;
        for (let t = 1; t <= b.tiers; t += 1) {
          const shrink = 1 - t * 0.19;
          const h = b.height * (0.16 + 0.05 * t);
          y += h / 2;
          out.push({
            x: b.x,
            y,
            z: b.z,
            w: b.width * shrink,
            h,
            d: b.depth * shrink,
            tone: 0.12,
          });
        }
      }
      if (b.antenna) {
        out.push({
          x: b.x,
          y: b.height + 3.4,
          z: b.z,
          w: 0.22,
          h: 6.8,
          d: 0.22,
          tone: 0.3,
        });
      }
      for (let v = 0; v < b.vents; v += 1) {
        out.push({
          x: b.x + (v - b.vents / 2) * 1.5,
          y: b.height * (b.setbacks ? 0.42 : 1) + 0.55,
          z: b.z,
          w: 1.1,
          h: 1.1,
          d: 1.1,
          tone: 0.2,
        });
      }
    }
    return out;
  }, [city.buildings]);

  const windows = useMemo<Win[]>(() => {
    const out: Win[] = [];
    for (const b of city.buildings) {
      if (b.key.startsWith("far-")) continue;
      const glow = new THREE.Color(b.tint);
      const warm = new THREE.Color("#ffb347");
      for (let r = 0; r < b.windowRows; r += 1) {
        for (let c = 0; c < b.windowCols; c += 1) {
          const seed = (r * 31 + c * 17 + b.x * 7 + b.z * 3) % 100;
          if (
            seed / 100 > b.density ||
            (detail === "compact" && (r + c) % 2 === 1)
          )
            continue;
          const y = 2.4 + r * 3.1;
          if (y > b.height - 1.2) continue;
          const ox = (c - (b.windowCols - 1) / 2) * 2.1;
          const color = seed % 7 === 0 ? warm : glow;
          // face the avenue (-side) and the cross street (+z)
          out.push({
            x: b.x - b.side * (b.width / 2 + 0.06),
            y,
            z: b.z + ox,
            w: 0.08,
            h: 1.35,
            d: 0.95,
            color,
          });
          if (seed % 3 !== 0) {
            out.push({
              x: b.x + ox,
              y,
              z: b.z + b.depth / 2 + 0.06,
              w: 0.95,
              h: 1.35,
              d: 0.08,
              color,
            });
          }
        }
      }
    }
    return out;
  }, [city.buildings, detail]);

  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const winRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const charcoal = new THREE.Color(PALETTE.charcoal);
    const steel = new THREE.Color(PALETTE.steel);
    const bodyColor = new THREE.Color();
    if (body) {
      bodies.forEach((b, i) => {
        tmp.position.set(b.x, b.y, b.z);
        tmp.scale.set(b.w, b.h, b.d);
        tmp.rotation.set(0, 0, 0);
        tmp.updateMatrix();
        body.setMatrixAt(i, tmp.matrix);
        const shade = 0.055 + b.tone * 0.5;
        body.setColorAt(i, bodyColor.copy(charcoal).lerp(steel, shade));
      });
      body.instanceMatrix.needsUpdate = true;
      if (body.instanceColor) body.instanceColor.needsUpdate = true;
      body.computeBoundingSphere();
    }
    const win = winRef.current;
    if (win) {
      windows.forEach((w, i) => {
        tmp.position.set(w.x, w.y, w.z);
        tmp.rotation.set(0, 0, 0);
        tmp.scale.set(w.w, w.h, w.d);
        tmp.updateMatrix();
        win.setMatrixAt(i, tmp.matrix);
        win.setColorAt(i, w.color);
      });
      win.instanceMatrix.needsUpdate = true;
      if (win.instanceColor) win.instanceColor.needsUpdate = true;
      win.computeBoundingSphere();
    }
  }, [bodies, windows]);

  // Window flicker
  const winMat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (reducedMotion || !winMat.current) return;
    const t = clock.elapsedTime;
    winMat.current.opacity =
      0.72 + Math.sin(t * 1.7) * 0.05 + Math.sin(t * 7.3) * 0.03;
  });

  const propBoxes = useMemo(
    () => city.props.filter((p) => BOX_PROPS.has(p.kind)),
    [city.props],
  );
  const propRounds = useMemo(
    () => city.props.filter((p) => !BOX_PROPS.has(p.kind)),
    [city.props],
  );
  const boxRef = useRef<THREE.InstancedMesh>(null);
  const roundRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const steel = new THREE.Color(PALETTE.steel);
    const charcoal = new THREE.Color(PALETTE.charcoalLit);
    const propColor = new THREE.Color();
    if (box) {
      propBoxes.forEach((p, i) => {
        tmp.position.set(
          p.position[0],
          p.kind === "vent" ? 0.55 : 0.45,
          p.position[2],
        );
        tmp.rotation.set(0, p.rotation, 0);
        const h = p.kind === "vent" ? 1.1 : 0.9;
        tmp.scale.set(p.scale, h, p.scale);
        tmp.updateMatrix();
        box.setMatrixAt(i, tmp.matrix);
        box.setColorAt(i, propColor.copy(steel).lerp(charcoal, (i % 5) / 5));
      });
      box.instanceMatrix.needsUpdate = true;
      if (box.instanceColor) box.instanceColor.needsUpdate = true;
    }
    const round = roundRef.current;
    if (round) {
      const roundColor = steel.clone().multiplyScalar(0.85);
      propRounds.forEach((p, i) => {
        const tank = p.kind === "tank";
        tmp.position.set(p.position[0], tank ? 1.5 : 2.6, p.position[2]);
        tmp.rotation.set(tank ? 0 : Math.PI / 2, 0, 0);
        tmp.scale.set(
          p.scale,
          tank ? 0.9 : 1.1,
          tank ? p.scale : p.scale * 0.3,
        );
        tmp.updateMatrix();
        round.setMatrixAt(i, tmp.matrix);
        round.setColorAt(i, roundColor);
      });
      round.instanceMatrix.needsUpdate = true;
      if (round.instanceColor) round.instanceColor.needsUpdate = true;
    }
  }, [propBoxes, propRounds]);

  return (
    <group>
      <instancedMesh
        ref={bodyRef}
        args={[undefined, undefined, bodies.length]}
        frustumCulled={false}
        castShadow={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.82} metalness={0.24} flatShading />
      </instancedMesh>

      <instancedMesh
        ref={winRef}
        args={[undefined, undefined, windows.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial
          ref={winMat}
          transparent
          opacity={0.8}
          toneMapped={false}
        />
      </instancedMesh>

      <instancedMesh
        ref={boxRef}
        args={[undefined, undefined, propBoxes.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.9} metalness={0.35} flatShading />
      </instancedMesh>

      <instancedMesh
        ref={roundRef}
        args={[undefined, undefined, propRounds.length]}
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.5, 0.5, 1, 8]} />
        <meshStandardMaterial roughness={0.7} metalness={0.5} flatShading />
      </instancedMesh>

      <Signage signs={signs} load={loadSigns} />
    </group>
  );
}

function Signage({
  signs,
  load,
}: {
  signs: ReturnType<typeof buildCity>["signs"];
  load: boolean;
}) {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    if (!load || visibleCount >= signs.length) return;
    const frame = window.requestAnimationFrame(() => {
      setVisibleCount(Math.min(visibleCount + 6, signs.length));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [load, signs.length, visibleCount]);

  return (
    <group>
      {signs.slice(0, visibleCount).map((sign) => (
        <group key={sign.key} position={sign.position} rotation={sign.rotation}>
          <WorldLabel
            color={sign.color}
            width={sign.vertical ? 3.1 : 4}
            height={sign.size * 1.8}
            rotation={sign.vertical ? [0, 0, -Math.PI / 2] : [0, 0, 0]}
          >
            {sign.text}
          </WorldLabel>
          <mesh position={[0, 0, -0.06]}>
            <planeGeometry args={sign.vertical ? [1.5, 3.4] : [4.2, 1.15]} />
            <meshBasicMaterial
              color={sign.color}
              transparent
              opacity={0.5}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
