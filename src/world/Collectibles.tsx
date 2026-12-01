import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { EGGS, type Egg } from "./data";
import { PALETTE } from "./rng";
import { getAudio } from "./audio";
import { useWorld } from "./store";
import { player } from "./player";
import { WorldLabel } from "./WorldLabel";

const COLLECT_RADIUS = 3.1;

export function Collectibles({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <group>
      {EGGS.map((egg) => (
        <Collectible key={egg.id} egg={egg} reducedMotion={reducedMotion} />
      ))}
    </group>
  );
}

function Collectible({
  egg,
  reducedMotion,
}: {
  egg: Egg;
  reducedMotion: boolean;
}) {
  const collected = useWorld((state) => state.visitedEggs.includes(egg.id));
  const collectEgg = useWorld((state) => state.collectEgg);

  const group = useRef<THREE.Group>(null);
  const core = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  const coreMat = useRef<THREE.MeshBasicMaterial>(null);
  const [close, setClose] = useState(false);

  const color = egg.accent === "signal" ? PALETTE.signal : PALETTE.hot;
  const baseHz = 196 * Math.pow(2, (EGGS.indexOf(egg) * 3) / 12);

  const take = () => {
    collectEgg(egg.id);
    getAudio().playEgg(baseHz);
  };

  useFrame(({ clock }) => {
    if (collected) return;
    const t = clock.elapsedTime;
    const dist = Math.hypot(
      egg.position[0] - player.position.x,
      egg.position[1] - player.position.y,
      egg.position[2] - player.position.z,
    );

    if (dist < COLLECT_RADIUS) {
      take();
      return;
    }

    const near = dist < 22;
    if (near !== close) setClose(near);

    if (group.current) {
      group.current.position.y =
        egg.position[1] + (reducedMotion ? 0 : Math.sin(t * 1.5) * 0.22);
    }
    if (core.current) {
      const s = 1 + (reducedMotion ? 0 : Math.sin(t * 2.6) * 0.09);
      core.current.scale.setScalar(s);
      core.current.rotation.y = reducedMotion ? 0 : t * 0.7;
    }
    if (coreMat.current) {
      // The clue: idle and far = barely there. Close = unmistakable.
      coreMat.current.opacity =
        0.1 + Math.min(1, dist / 18) * 0.28 + (close ? 0.42 : 0);
    }
    if (halo.current) {
      const pulse = reducedMotion ? 0.5 : (t * 0.42) % 1;
      halo.current.scale.setScalar(0.6 + pulse * 2.4);
      const mat = halo.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - pulse) * (close ? 0.5 : 0.14);
    }
  });

  if (collected) return null;

  return (
    <group ref={group} position={egg.position}>
      <mesh ref={core}>
        <icosahedronGeometry args={[0.46, 0]} />
        <meshBasicMaterial
          ref={coreMat}
          color={color}
          transparent
          opacity={0.3}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={halo}>
        <sphereGeometry args={[0.5, 12, 12]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.2}
          side={THREE.BackSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      {close && (
        <>
          <WorldLabel
            position={[0, 1.35, 0]}
            width={3.6}
            height={0.64}
            color={color}
          >
            {egg.name.toUpperCase()}
          </WorldLabel>
          <WorldLabel
            position={[0, -1.15, 0]}
            width={2.8}
            height={0.82}
            color="#b9d8e8"
            wrap
          >
            {egg.hint}
          </WorldLabel>
        </>
      )}

      <mesh
        onClick={(event) => {
          event.stopPropagation();
          take();
        }}
      >
        <sphereGeometry args={[COLLECT_RADIUS, 10, 10]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  );
}
