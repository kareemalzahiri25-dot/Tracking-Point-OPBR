import { useEffect, useState } from "react";
import {
  getSystemTheme,
  loadStoredTheme,
  saveStoredTheme,
  type ThemeMode,
} from "../models/theme.model";

export function useThemeController() {
  const [theme, setTheme] = useState<ThemeMode>(
    () => loadStoredTheme() ?? getSystemTheme(),
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      saveStoredTheme(next);
      return next;
    });
  };

  return { theme, toggleTheme };
}
