import { useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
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
  catalogOpen,
  fallback,
  paused,
  reducedMotion,
  theme,
}: {
  catalogOpen: boolean;
  fallback: ReactNode;
  paused: boolean;
  reducedMotion: boolean;
  theme: Theme;
}) {
  const [compact] = useState(
    () => window.matchMedia("(pointer: coarse), (max-width: 640px)").matches,
  );
  useKeyboardControls(paused, catalogOpen);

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
        frameloop={paused ? "demand" : "always"}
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
        />
        <Rig paused={paused} reducedMotion={reducedMotion} />
        <ZoneBeacons reducedMotion={reducedMotion} />
        <Collectibles reducedMotion={reducedMotion} />
        <Drone reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
