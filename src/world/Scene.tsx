import { useEffect, useState, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Atmosphere, Rain } from "./Atmosphere";
import { Collectibles } from "./Collectibles";
import { District } from "./District";
import { Drone } from "./Drone";
import { Rig, useKeyboardControls } from "./Rig";
import { Street } from "./Street";
import { ZoneBeacons } from "./ZoneBeacons";
import type { Theme } from "./store";

const SKIES = {
  day: { sky: "#aecbd2", mist: "#b8cfd4", density: 0.0105 },
  night: { sky: "#04070c", mist: "#0b1826", density: 0.0135 },
};

export default function Scene({
  fallback,
  loading,
  paused,
  reducedMotion,
  theme,
}: {
  fallback: ReactNode;
  loading: ReactNode;
  paused: boolean;
  reducedMotion: boolean;
  theme: Theme;
}) {
  const [compact] = useState(
    () => window.matchMedia("(pointer: coarse), (max-width: 640px)").matches,
  );
  const [ready, setReady] = useState(false);
  useKeyboardControls(paused || !ready);

  const sky = SKIES[theme];

  return (
    <div className="absolute inset-0">
      <Canvas
        dpr={compact ? 1 : [1, 1.3]}
        gl={{
          antialias: !compact,
          powerPreference: "high-performance",
          alpha: false,
        }}
        camera={{ position: [0, 4.6, 34], fov: 58, near: 0.35, far: 380 }}
        frameloop={ready ? (paused ? "demand" : "always") : "never"}
        fallback={fallback}
      >
        <color attach="background" args={[sky.sky]} />
        <fogExp2 attach="fog" args={[sky.mist, sky.density]} />
        <Atmosphere theme={theme} />
        {theme === "night" && !reducedMotion && (
          <Rain count={compact ? 420 : 850} />
        )}
        <Street theme={theme} />
        <District
          detail={compact ? "compact" : "full"}
          reducedMotion={reducedMotion}
          loadSigns={ready && !paused}
        />
        <Rig paused={paused} reducedMotion={reducedMotion} />
        <ZoneBeacons reducedMotion={reducedMotion} />
        <Collectibles reducedMotion={reducedMotion} />
        <Drone reducedMotion={reducedMotion} />
        {!ready && <PrepareScene onReady={setReady} />}
      </Canvas>
      {!ready && loading}
    </div>
  );
}

function PrepareScene({ onReady }: { onReady: (ready: boolean) => void }) {
  const camera = useThree((state) => state.camera);
  const renderer = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    let active = true;
    let task: number | undefined;
    const frame = window.requestAnimationFrame(() => {
      // Give the loading status a chance to paint before queuing GPU work.
      task = window.setTimeout(async () => {
        try {
          await renderer.compileAsync(scene, camera);
        } catch {
          // The renderer can still compile on its first draw.
        }
        if (active) onReady(true);
      }, 0);
    });
    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(task);
    };
  }, [camera, onReady, renderer, scene]);

  return null;
}
