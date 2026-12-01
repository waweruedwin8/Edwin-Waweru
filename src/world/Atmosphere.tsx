import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { makeRng, range } from "./rng";
import type { Theme } from "./store";

const RAIN_HEIGHT = 46;
const RAIN_SPAN = 96;

const rainVertex = /* glsl */ `
  uniform float uTime;
  uniform float uHeight;
  uniform float uSpeed;
  attribute float aSpeed;
  varying float vFade;
  void main() {
    vec3 p = position;
    float speed = uSpeed * aSpeed;
    float y = mod(p.y - uTime * speed, uHeight);
    p.y = y;
    vFade = 1.0 - abs(y / uHeight - 0.5) * 1.4;
    vec4 world = modelMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const rainFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vFade;
  void main() {
    gl_FragColor = vec4(uColor, 0.30 * max(vFade, 0.0));
  }
`;

export function Rain({ count }: { count: number }) {
  const { camera } = useThree();
  const group = useRef<THREE.Group>(null);
  const material = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const rng = makeRng(31337);
    const positions = new Float32Array(count * 2 * 3);
    const aSpeed = new Float32Array(count * 2);
    for (let i = 0; i < count; i += 1) {
      const x = range(rng, -RAIN_SPAN / 2, RAIN_SPAN / 2);
      const y = range(rng, 0, RAIN_HEIGHT);
      const z = range(rng, -RAIN_SPAN / 2, RAIN_SPAN / 2);
      const len = range(rng, 0.9, 2.4);
      const s = range(rng, 0.7, 1.5);
      const o = i * 6;
      positions[o] = x;
      positions[o + 1] = y;
      positions[o + 2] = z;
      positions[o + 3] = x + 0.06;
      positions[o + 4] = y - len;
      positions[o + 5] = z;
      aSpeed[i * 2] = s;
      aSpeed[i * 2 + 1] = s;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(aSpeed, 1));
    return geo;
  }, [count]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ clock }) => {
    const uTime = material.current?.uniforms["uTime"];
    if (uTime) uTime.value = clock.elapsedTime;
    if (group.current) {
      group.current.position.x = camera.position.x;
      group.current.position.z = camera.position.z;
    }
  });

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uHeight: { value: RAIN_HEIGHT },
      uSpeed: { value: 22 },
      uColor: { value: new THREE.Color("#9fe8ff") },
    }),
    [],
  );

  return (
    <group ref={group}>
      <lineSegments geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          ref={material}
          vertexShader={rainVertex}
          fragmentShader={rainFragment}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>
    </group>
  );
}

export function Atmosphere({ theme }: { theme: Theme }) {
  const daylight = theme === "day";
  return (
    <>
      <hemisphereLight
        color={daylight ? "#def4ff" : "#5992b2"}
        groundColor={daylight ? "#9f8e7b" : "#1e263a"}
        intensity={daylight ? 1.75 : 1}
      />
      <directionalLight
        position={[18, 34, 26]}
        intensity={daylight ? 2.15 : 1}
        color={daylight ? "#fff1d6" : "#84b4d6"}
      />
    </>
  );
}
