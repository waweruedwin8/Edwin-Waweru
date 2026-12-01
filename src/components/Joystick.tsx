import { useEffect, useRef } from "react";
import { input } from "@/world/input";
import { useWorld } from "@/world/store";

const RADIUS = 52;

/** Thumb-stick that writes straight into the shared input vector the rig reads. */
export function Joystick({ paused }: { paused: boolean }) {
  const openZone = useWorld((state) => state.openZone);
  const knob = useRef<HTMLDivElement>(null);
  const pointerId = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0 });

  const hidden = paused || Boolean(openZone);

  useEffect(() => {
    if (!hidden) return;
    pointerId.current = null;
    input.joystick.x = 0;
    input.joystick.y = 0;
    input.joystick.active = false;
  }, [hidden]);

  const move = (event: React.PointerEvent) => {
    if (pointerId.current !== event.pointerId) return;
    const dx = event.clientX - origin.current.x;
    const dy = event.clientY - origin.current.y;
    const scale = RADIUS / Math.max(RADIUS, Math.hypot(dx, dy));
    const nx = dx * scale;
    const ny = dy * scale;
    if (knob.current)
      knob.current.style.transform = `translate(${nx}px, ${ny}px)`;
    input.joystick.x = nx / RADIUS;
    input.joystick.y = -ny / RADIUS;
    input.joystick.active = true;
  };

  const release = (event: React.PointerEvent) => {
    if (pointerId.current !== event.pointerId) return;
    pointerId.current = null;
    if (knob.current) knob.current.style.transform = "";
    input.joystick.x = 0;
    input.joystick.y = 0;
    input.joystick.active = false;
  };

  if (hidden) return null;

  return (
    <div className="pointer-events-none absolute bottom-24 left-4 z-20 sm:hidden">
      <div
        role="application"
        aria-label="Movement joystick. Drag to walk through the district."
        className="pointer-events-auto relative grid size-32 touch-none place-items-center rounded-full border border-border bg-card/70 backdrop-blur"
        onPointerDown={(event) => {
          if (pointerId.current !== null) return;
          pointerId.current = event.pointerId;
          const rect = event.currentTarget.getBoundingClientRect();
          origin.current = {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
          move(event);
        }}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        <div className="absolute inset-3 rounded-full border border-border/70" />
        <div className="absolute top-1.5 text-[8px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
          Fwd
        </div>
        <div className="absolute bottom-1.5 text-[8px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
          Back
        </div>
        <div
          className="relative grid size-12 place-items-center rounded-full border border-signal bg-signal/25 text-[8px] font-bold uppercase tracking-[0.14em] text-signal"
          ref={knob}
        >
          <span className="sr-only">Joystick thumb</span>
          <i className="size-2 rounded-full bg-signal" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
