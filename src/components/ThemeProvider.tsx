"use client";

import { Moon, Sun } from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type AppTheme = "dark" | "light";

interface ThemeContextValue {
  theme: AppTheme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggleTheme: () => {},
});

const STORAGE_KEY = "kira_site_theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<AppTheme>("dark");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") {
        setTheme(saved);
        document.documentElement.dataset.theme = saved;
        return;
      }
    } catch {
      // Ignore storage read errors
    }
    document.documentElement.dataset.theme = "dark";
  }, []);

  function toggleTheme() {
    setTheme((prev) => {
      const next: AppTheme = prev === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={
        isDark
          ? "Включить светлую розовую тему"
          : "Включить тёмную фиолетовую тему"
      }
      aria-label={
        isDark
          ? "Включить светлую розовую тему"
          : "Включить тёмную фиолетовую тему"
      }
      className="theme-btn inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition"
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-[#E6A4C2]" />
      ) : (
        <Moon className="h-4 w-4 text-[#8D4B7A]" />
      )}
      {!compact && (
        <span className="hidden sm:inline">
          {isDark ? "Розовая" : "Фиолетовая"}
        </span>
      )}
    </button>
  );
}
