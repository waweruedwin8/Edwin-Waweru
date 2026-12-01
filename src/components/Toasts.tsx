import { useEffect } from "react";
import { X } from "lucide-react";
import { useWorld } from "@/world/store";

const LIFETIME = 7000;

export function Toasts() {
  const toasts = useWorld((state) => state.toasts);
  const dismissToast = useWorld((state) => state.dismissToast);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((toast) => setTimeout(() => dismissToast(toast.id), LIFETIME));
    return () => timers.forEach(clearTimeout);
  }, [toasts, dismissToast]);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none absolute right-3 top-1/2 z-20 flex w-[min(20rem,78vw)] -translate-y-1/2 flex-col gap-2 sm:top-28 sm:translate-y-0"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.slice(-3).map((toast) => (
        <div
          key={toast.id}
          className={`toast-enter pointer-events-auto relative border bg-card/95 p-3 pr-9 backdrop-blur ${
            toast.accent === "signal" ? "border-signal" : "border-hot"
          }`}
        >
          <p
            className={`font-display text-xl leading-none ${
              toast.accent === "signal" ? "text-signal" : "text-hot"
            }`}
          >
            {toast.title}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-secondary-foreground">{toast.body}</p>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="absolute right-1.5 top-1.5 grid size-6 place-items-center text-muted-foreground transition-colors hover:text-foreground"
            aria-label={`Dismiss ${toast.title}`}
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
