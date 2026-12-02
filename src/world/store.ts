import { create } from "zustand";
import { persist } from "zustand/middleware";
import { eggById, zoneById } from "./data";
import { COMPLETE_EGGS, COMPLETE_ZONES, type Phase, type Toast } from "./score";

export type WorldState = {
  phase: Phase;
  theme: Theme;
  muted: boolean;
  audioReady: boolean;
  nearZone: string | null;
  openZone: string | null;
  visited: string[];
  visitedEggs: string[];
  lookTarget: string | null;
  toasts: Toast[];
  startedAt: number | null;

  enter: () => void;
  leave: () => void;
  pushToast: (title: string, body: string, accent: Toast["accent"]) => void;
  dismissToast: (id: number) => void;
  openZoneById: (id: string) => void;
  closePanel: () => void;
  setNearZone: (id: string | null) => void;
  setLookTarget: (id: string | null) => void;
  collectEgg: (id: string) => void;
  toggleMute: () => void;
  toggleTheme: () => void;
  markAudioReady: () => void;
};

export type Theme = "day" | "night";
export const WORLD_STORAGE_KEY = "signal-district-v1";

let toastSeq = 0;

export const useWorld = create<WorldState>()(
  persist(
    (set, get) => ({
      phase: "intro",
      theme: "night",
      muted: false,
      audioReady: false,
      nearZone: null,
      openZone: null,
      visited: [],
      visitedEggs: [],
      lookTarget: null,
      toasts: [],
      startedAt: null,

      enter: () => {
        if (get().phase === "exploring") return;
        const { visited, visitedEggs } = get();
        set({ phase: "exploring", startedAt: Date.now() });
        get().pushToast(
          "Signal acquired",
          visited.length > 0 || visitedEggs.length > 0
            ? `Welcome back — ${visited.length}/${COMPLETE_ZONES} zones, ${visitedEggs.length}/${COMPLETE_EGGS} signals.`
            : `${COMPLETE_ZONES} districts and ${COMPLETE_EGGS} hidden signals to explore.`,
          "signal",
        );
      },

      leave: () =>
        set({
          phase: "intro",
          audioReady: false,
          nearZone: null,
          openZone: null,
          lookTarget: null,
          toasts: [],
          startedAt: null,
        }),

      pushToast: (title, body, accent) =>
        set((state) => ({
          toasts: [
            ...state.toasts,
            { id: (toastSeq += 1), title, body, accent },
          ],
        })),

      dismissToast: (id) =>
        set((state) => ({
          toasts: state.toasts.filter((toast) => toast.id !== id),
        })),

      openZoneById: (id) => {
        const zone = zoneById(id);
        if (!zone) return;
        const fresh = !get().visited.includes(id);
        set((state) => ({
          openZone: id,
          nearZone: id,
          visited: fresh ? [...state.visited, id] : state.visited,
        }));
        if (fresh) {
          get().pushToast(
            `${zone.number} · ${zone.name}`,
            "Zone logged. Transmission decrypted.",
            zone.accent,
          );
        }
      },

      closePanel: () => set({ openZone: null }),

      setNearZone: (id) => {
        if (get().nearZone === id) return;
        set({ nearZone: id });
      },

      setLookTarget: (id) => {
        if (get().lookTarget === id) return;
        set({ lookTarget: id });
      },

      collectEgg: (id) => {
        const egg = eggById(id);
        if (!egg || get().visitedEggs.includes(id)) return;
        set((state) => ({ visitedEggs: [...state.visitedEggs, id] }));
        get().pushToast(egg.name, egg.lore, egg.accent);
        const { visited, visitedEggs } = get();
        if (
          visited.length >= COMPLETE_ZONES &&
          visitedEggs.length >= COMPLETE_EGGS
        ) {
          get().pushToast(
            "Full spectrum",
            "Every zone and every hidden signal recovered. The Long Mix is unlocked.",
            "hot",
          );
        }
      },

      toggleMute: () => set((state) => ({ muted: !state.muted })),
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === "night" ? "day" : "night" })),
      markAudioReady: () => set({ audioReady: true }),
    }),
    {
      name: WORLD_STORAGE_KEY,
      skipHydration: true,
      partialize: (state) => ({
        visited: state.visited,
        visitedEggs: state.visitedEggs,
        muted: state.muted,
        theme: state.theme,
      }),
    },
  ),
);
