import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";

export function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme} aria-label={isDark ? "Passer en mode clair" : "Passer en mode sombre"} className="cursor-pointer rounded-lg p-2 hover:bg-white/15">
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
