import { Moon, Sun } from "lucide-react";
import { useWorld } from "@/world/store";

export function ThemeControl({ showLabel = false }: { showLabel?: boolean }) {
  const theme = useWorld((state) => state.theme);
  const toggleTheme = useWorld((state) => state.toggleTheme);
  const label =
    theme === "night" ? "Switch to day mode" : "Switch to night mode";

  return (
    <button
      aria-label={label}
      className={showLabel ? "theme-control" : "icon-control"}
      onClick={toggleTheme}
      title={label}
      type="button"
    >
      {theme === "night" ? (
        <Sun aria-hidden="true" />
      ) : (
        <Moon aria-hidden="true" />
      )}
      {showLabel && (
        <span>{theme === "night" ? "Day mode" : "Night mode"}</span>
      )}
    </button>
  );
}
