import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { ZONES, type Zone } from "./data";
import { PALETTE } from "./rng";
import { getAudio } from "./audio";
import { useWorld } from "./store";
import { WorldLabel } from "./WorldLabel";

export function ZoneBeacons({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <group>
      {ZONES.map((zone) => (
        <ZoneBeacon key={zone.id} zone={zone} reducedMotion={reducedMotion} />
      ))}
    </group>
  );
}

function ZoneBeacon({
  zone,
  reducedMotion,
}: {
  zone: Zone;
  reducedMotion: boolean;
}) {
  const visited = useWorld((state) => state.visited.includes(zone.id));
  const openZoneById = useWorld((state) => state.openZoneById);
  const near = useWorld((state) => state.nearZone === zone.id);
  const previousVisit = useRef(visited);
  const [hover, setHover] = useState(false);

  const column = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const ringOuter = useRef<THREE.Mesh>(null);
  const pad = useRef<THREE.Mesh>(null);
  const columnMat = useRef<THREE.MeshBasicMaterial>(null);
  const label = useRef<THREE.Group>(null);

  const color = zone.accent === "signal" ? PALETTE.signal : PALETTE.hot;

  useEffect(() => {
    if (visited && !previousVisit.current)
      getAudio().playDiscovery(zone.rootHz);
    previousVisit.current = visited;
  }, [visited, zone.rootHz]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const active = near || hover;
    const wave = reducedMotion ? 0 : Math.sin(t * 1.6) * 0.5 + 0.5;

    if (column.current) {
      const s = 0.85 + wave * 0.15 + (active ? 0.18 : 0);
      column.current.scale.set(1, s, 1);
    }
    if (columnMat.current) {
      columnMat.current.opacity =
        (visited ? 0.16 : 0.1) + wave * 0.05 + (active ? 0.14 : 0);
    }
    if (ring.current) {
      const pulse = reducedMotion ? 0.5 : (t * 0.34) % 1;
      ring.current.scale.setScalar(1 + pulse * 1.9);
      const mat = ring.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - pulse) * (active ? 0.55 : 0.3);
    }
    if (ringOuter.current) {
      const mat = ringOuter.current.material as THREE.MeshBasicMaterial;
      mat.opacity = visited ? 0.7 : active ? 0.55 : 0.28;
    }
    if (pad.current) {
      const mat = pad.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = active ? 1.4 : 0.6;
    }
    if (label.current && !reducedMotion) {
      label.current.position.y = 0.06 + Math.sin(t * 1.1) * 0.06;
    }
  });

  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    openZoneById(zone.id);
  };

  return (
    <group position={zone.position}>
      {/* light column */}
      <mesh ref={column} position={[0, 9, 0]}>
        <cylinderGeometry args={[2.9, 3.4, 18, 14, 1, true]} />
        <meshBasicMaterial
          ref={columnMat}
          color={color}
          transparent
          opacity={0.12}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* floor pad + rings */}
      <mesh ref={pad} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[6.4, 40]} />
        <meshStandardMaterial
          color="#0b1620"
          emissive={color}
          emissiveIntensity={0.6}
          roughness={0.28}
          metalness={0.8}
          transparent
          opacity={0.9}
        />
      </mesh>
      <mesh
        ref={ringOuter}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.06, 0]}
      >
        <ringGeometry args={[6.5, 6.9, 48]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.4}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[6.2, 6.5, 48]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.4}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* monolith sign */}
      <group ref={label} position={[0, 0.06, -3.4]}>
        <mesh position={[0, 4.6, -0.35]}>
          <boxGeometry args={[8.4, 5.4, 0.28]} />
          <meshStandardMaterial
            color="#080f16"
            roughness={0.6}
            metalness={0.5}
          />
        </mesh>
        <mesh position={[0, 4.6, -0.2]}>
          <planeGeometry args={[8.1, 5.1]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.12}
            toneMapped={false}
          />
        </mesh>
        <WorldLabel
          position={[0, 6.05, 0]}
          width={7.7}
          height={1.75}
          color={color}
        >
          {zone.name.toUpperCase()}
        </WorldLabel>
        <WorldLabel
          position={[0, 4.75, 0]}
          width={7.2}
          height={0.68}
          color="#cfe8f5"
        >
          {zone.discipline.toUpperCase()}
        </WorldLabel>
        <WorldLabel
          position={[0, 3.5, 0]}
          width={7.2}
          height={0.98}
          color="#a9cfde"
        >
          {`${zone.number} / ${zone.hero.toUpperCase()}`}
        </WorldLabel>
        <WorldLabel
          position={[0, 2.55, 0]}
          width={7.2}
          height={0.5}
          color={visited ? color : "#e8f4ff"}
        >
          {visited
            ? "SIGNAL LOGGED · OPEN AGAIN ANY TIME"
            : "CLICK OR PRESS E TO OPEN"}
        </WorldLabel>
      </group>

      {/* interaction volume */}
      <mesh
        position={[0, 4, 0]}
        onClick={select}
        onPointerOver={(event) => {
          event.stopPropagation();
          setHover(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHover(false);
          document.body.style.cursor = "";
        }}
      >
        <cylinderGeometry args={[6.6, 6.6, 14, 12]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  );
}
