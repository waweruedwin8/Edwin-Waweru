import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PALETTE } from "./rng";
import { player } from "./player";

type Rotor = { mesh: THREE.Group; phase: number };

export function Drone({ reducedMotion }: { reducedMotion: boolean }) {
  const root = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Group>(null);
  const core = useRef<THREE.Mesh>(null);
  const rotors = useRef<Rotor[]>([]);

  if (rotors.current.length === 0) {
    rotors.current = [
      { mesh: new THREE.Group(), phase: 0 },
      { mesh: new THREE.Group(), phase: Math.PI / 2 },
      { mesh: new THREE.Group(), phase: Math.PI },
      { mesh: new THREE.Group(), phase: (3 * Math.PI) / 2 },
    ];
  }

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const g = root.current;
    if (!g) return;

    g.position.lerp(player.position, 1 - Math.pow(0.0009, delta));
    const heading = Math.atan2(player.facing.x, player.facing.z);
    const current = g.rotation.y;
    let diff = heading - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    g.rotation.y = current + diff * Math.min(1, delta * 9);

    if (shell.current) {
      const bank = THREE.MathUtils.clamp(-diff * 3.2, -0.34, 0.34);
      shell.current.rotation.z = THREE.MathUtils.lerp(
        shell.current.rotation.z,
        bank,
        delta * 7,
      );
      const hover = reducedMotion ? 0 : Math.sin(t * 2.1) * 0.09;
      shell.current.position.y = hover;
      const pulse = 1 + (reducedMotion ? 0 : Math.sin(t * 3.4) * 0.02);
      shell.current.scale.setScalar(pulse);
    }

    if (!reducedMotion) {
      for (const rotor of rotors.current) {
        if (!rotor.mesh) continue;
        rotor.mesh.rotation.y =
          t * 34 * (player.speed > 8 ? 1.5 : 1) + rotor.phase;
      }
    }

    const glow = 0.75 + (reducedMotion ? 0 : Math.sin(t * 4.2) * 0.25);
    if (core.current) {
      const mat = core.current.material as THREE.MeshBasicMaterial;
      mat.opacity = glow;
    }
  });

  return (
    <group ref={root} position={player.position}>
      <group ref={shell}>
        {/* hull */}
        <mesh castShadow>
          <octahedronGeometry args={[0.62, 0]} />
          <meshStandardMaterial
            color="#16222e"
            roughness={0.34}
            metalness={0.86}
            flatShading
          />
        </mesh>
        <mesh scale={[1, 0.42, 1]}>
          <octahedronGeometry args={[0.8, 0]} />
          <meshStandardMaterial
            color="#0e1822"
            roughness={0.42}
            metalness={0.8}
            flatShading
          />
        </mesh>

        {/* signal core */}
        <mesh ref={core}>
          <icosahedronGeometry args={[0.26, 0]} />
          <meshBasicMaterial
            color={PALETTE.signal}
            transparent
            opacity={0.85}
            toneMapped={false}
          />
        </mesh>

        {/* rotor booms + blades */}
        {[0, 1, 2, 3].map((i) => {
          const angle = (i * Math.PI) / 2 + Math.PI / 4;
          const rx = Math.cos(angle) * 0.72;
          const rz = Math.sin(angle) * 0.72;
          return (
            <group key={i}>
              <mesh
                position={[rx * 0.5, 0, rz * 0.5]}
                rotation={[0, -angle, 0]}
              >
                <boxGeometry args={[0.86, 0.07, 0.11]} />
                <meshStandardMaterial
                  color="#101b25"
                  roughness={0.5}
                  metalness={0.8}
                />
              </mesh>
              <group
                position={[rx, 0.06, rz]}
                ref={(node) => {
                  if (node) rotors.current[i] = { mesh: node, phase: angle };
                }}
              >
                <mesh>
                  <cylinderGeometry args={[0.055, 0.055, 0.22, 6]} />
                  <meshStandardMaterial
                    color="#0b141d"
                    roughness={0.4}
                    metalness={0.9}
                  />
                </mesh>
                <mesh position={[0, 0.14, 0]}>
                  <boxGeometry args={[0.92, 0.015, 0.11]} />
                  <meshBasicMaterial
                    color={PALETTE.signalDim}
                    transparent
                    opacity={0.55}
                    toneMapped={false}
                  />
                </mesh>
              </group>
            </group>
          );
        })}

        {/* trailing marker so the drone stays visible in heavy fog */}
        <mesh position={[0, -0.5, 0]}>
          <coneGeometry args={[0.18, 0.5, 6, 1, true]} />
          <meshBasicMaterial
            color={PALETTE.signal}
            transparent
            opacity={0.16}
            side={THREE.DoubleSide}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
