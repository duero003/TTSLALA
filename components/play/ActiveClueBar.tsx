"use client";

import { ClientEntry } from "@/types/puzzle";
import styles from "./ActiveClueBar.module.css";

interface ActiveClueBarProps {
  activeEntry?: ClientEntry;
  onToggleDirection: () => void;
  onOpenDrawer: () => void;
}

export function ActiveClueBar({ activeEntry, onToggleDirection, onOpenDrawer }: ActiveClueBarProps) {
  return (
    <div className={styles.bar}>
      <button
        type="button"
        className={styles.directionButton}
        onClick={onToggleDirection}
        aria-label="Ganti arah mendatar/menurun"
      >
        {activeEntry?.direction === "down" ? "↓" : "→"}
      </button>
      <button type="button" className={styles.clueText} onClick={onOpenDrawer}>
        {activeEntry ? `${activeEntry.number}. ${activeEntry.clueText}` : "Ketuk sel untuk mulai"}
      </button>
    </div>
  );
}
