import { useLayoutEffect, useMemo, useRef } from "react";
import { Matrix4, type InstancedMesh } from "three";
import { PALETTE, makeRng, range } from "./rng";
import type { Theme } from "./store";

const AVENUE_HALF = 9.5;

export function Street({ theme }: { theme: Theme }) {
  const daylight = theme === "day";
  const puddleMesh = useRef<InstancedMesh>(null);
  const grateMesh = useRef<InstancedMesh>(null);
  const puddles = useMemo(() => {
    const rng = makeRng(4242);
    return Array.from({ length: 26 }, () => ({
      x: range(rng, -34, 34),
      z: range(rng, -192, 30),
      s: range(rng, 1.6, 5.2),
    }));
  }, []);

  const grates = useMemo(() => {
    const rng = makeRng(777);
    return Array.from({ length: 34 }, () => ({
      x: range(rng, -AVENUE_HALF + 1, AVENUE_HALF - 1),
      z: range(rng, -190, 28),
    }));
  }, []);

  useLayoutEffect(() => {
    const transform = new Matrix4();
    const puddle = puddleMesh.current;
    const grate = grateMesh.current;
    if (puddle) {
      puddles.forEach(({ x, z, s }, index) => {
        puddle.setMatrixAt(
          index,
          transform
            .makeRotationX(-Math.PI / 2)
            .multiply(new Matrix4().makeScale(s, s, 1))
            .setPosition(x, 0.012, z),
        );
      });
      puddle.instanceMatrix.needsUpdate = true;
    }
    if (grate) {
      grates.forEach(({ x, z }, index) => {
        grate.setMatrixAt(
          index,
          transform.makeRotationX(-Math.PI / 2).setPosition(x, 0.03, z),
        );
      });
      grate.instanceMatrix.needsUpdate = true;
    }
  }, [grates, puddles]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -80]}>
        <planeGeometry args={[200, 320]} />
        <meshStandardMaterial
          color={daylight ? "#576d75" : "#15202d"}
          roughness={daylight ? 0.88 : 0.38}
          metalness={0.15}
        />
      </mesh>

      <instancedMesh
        ref={puddleMesh}
        args={[undefined, undefined, puddles.length]}
      >
        <circleGeometry args={[1, 12]} />
        <meshStandardMaterial
          color={daylight ? "#67828f" : "#243f53"}
          roughness={0.21}
        />
      </instancedMesh>

      {/* Central signal channel — the only saturated light on the ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -80]}>
        <planeGeometry args={[0.55, 250]} />
        <meshBasicMaterial
          color={PALETTE.signal}
          transparent
          opacity={0.5}
          toneMapped={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -80]}>
        <planeGeometry args={[2.6, 250]} />
        <meshBasicMaterial
          color={PALETTE.signalDim}
          transparent
          opacity={0.11}
          toneMapped={false}
        />
      </mesh>

      {/* Avenue edge lighting */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[side * (AVENUE_HALF - 0.4), 0.02, -80]}
        >
          <planeGeometry args={[0.14, 250]} />
          <meshBasicMaterial
            color={PALETTE.hotDim}
            transparent
            opacity={0.42}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Kerbs */}
      {[-1, 1].map((side) => (
        <mesh
          key={`k${side}`}
          position={[side * (AVENUE_HALF + 0.55), 0.09, -80]}
        >
          <boxGeometry args={[0.55, 0.18, 250]} />
          <meshStandardMaterial
            color={PALETTE.steel}
            roughness={0.9}
            metalness={0.2}
          />
        </mesh>
      ))}

      {/* Drainage grates */}
      <instancedMesh
        ref={grateMesh}
        args={[undefined, undefined, grates.length]}
      >
        <planeGeometry args={[1.5, 1.5]} />
        <meshStandardMaterial
          color="#182633"
          roughness={0.65}
          metalness={0.2}
        />
      </instancedMesh>
    </group>
  );
}
