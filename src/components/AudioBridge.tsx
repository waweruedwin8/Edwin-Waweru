import { useEffect, useRef } from "react";
import { getAudio } from "@/world/audio";
import { useWorld } from "@/world/store";
import { isComplete } from "@/world/score";
import { zoneById } from "@/world/data";

/** Keeps the synth in step with world state. Renders nothing. */
export function AudioBridge() {
  const audioReady = useWorld((state) => state.audioReady);
  const muted = useWorld((state) => state.muted);
  const nearZone = useWorld((state) => state.nearZone);
  const visited = useWorld((state) => state.visited);
  const visitedEggs = useWorld((state) => state.visitedEggs);
  const celebrated = useRef(false);

  useEffect(() => {
    if (!audioReady) return;
    getAudio().setMuted(muted);
  }, [audioReady, muted]);

  useEffect(() => {
    if (!audioReady) return;
    getAudio().setZone(nearZone);
  }, [audioReady, nearZone]);

  useEffect(() => {
    if (!audioReady) return;
    const complete = isComplete({ visited, visitedEggs });
    getAudio().setDiscovery(complete);
    if (complete && !celebrated.current) {
      celebrated.current = true;
      const zone = zoneById(visited[0] ?? "signal");
      getAudio().playComplete();
      if (zone) getAudio().setZone(zone.id);
    }
  }, [audioReady, visited, visitedEggs]);

  return null;
}
