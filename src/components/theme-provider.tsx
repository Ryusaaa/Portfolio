"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

export type Theme = "dark" | "light";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggleTheme: () => {},
  setTheme: () => {},
});

function applyThemeClass(theme: Theme, animate = false) {
  const root = document.documentElement;
  if (animate) {
    root.classList.add("theme-transition");
    window.setTimeout(() => root.classList.remove("theme-transition"), 360);
  }
  root.classList.remove("dark", "light");
  root.classList.add(theme);
}

function subscribeSystemTheme(callback: () => void) {
  const mq = window.matchMedia?.("(prefers-color-scheme: light)");
  if (!mq) return () => {};
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getSystemThemeSnapshot(): Theme {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function getServerThemeSnapshot(): Theme {
  return "dark";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemTheme = useSyncExternalStore(
    subscribeSystemTheme,
    getSystemThemeSnapshot,
    getServerThemeSnapshot
  );
  const [override, setOverride] = useState<Theme | null>(null);
  const animateNextRef = useRef(false);

  const theme: Theme = override ?? systemTheme;

  useEffect(() => {
    const animate = animateNextRef.current;
    animateNextRef.current = false;
    applyThemeClass(theme, animate);
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    animateNextRef.current = true;
    setOverride(next);
  }, []);

  const toggleTheme = useCallback(() => {
    animateNextRef.current = true;
    setOverride((prev) => {
      const current = prev ?? getSystemThemeSnapshot();
      return current === "dark" ? "light" : "dark";
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
