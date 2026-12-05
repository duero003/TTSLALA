"use client";

import { useTheme } from "@/lib/theme/theme-provider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      aria-label={theme === "light" ? "Aktifkan mode gelap" : "Aktifkan mode terang"}
      className="rounded-full px-3 py-1.5 text-sm border border-cell-border bg-surface text-text hover:bg-cell-word transition-colors"
    >
      {theme === "light" ? "🌙 Gelap" : "☀️ Terang"}
    </button>
  );
}
