import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "var(--primary)",
        "primary-hover": "var(--primary-hover)",
        bg: "var(--bg)",
        surface: "var(--surface)",
        text: "var(--text)",
        muted: "var(--muted)",
        "cell-blocked": "var(--cell-blocked)",
        cell: "var(--cell)",
        "cell-border": "var(--cell-border)",
        letter: "var(--letter)",
        "cell-number": "var(--cell-number)",
        "cell-active": "var(--cell-active)",
        "cell-word": "var(--cell-word)",
        correct: "var(--correct)",
        wrong: "var(--wrong)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
