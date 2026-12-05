"use client";

import { useEffect, useMemo, useState } from "react";
import { orderedEntries } from "@/lib/grid/wordIndex";
import { ClientEntry, Direction } from "@/types/puzzle";
import styles from "./ClueList.module.css";

interface ClueListProps {
  entries: ClientEntry[];
  activeEntry?: ClientEntry;
  onSelectEntry: (entry: ClientEntry) => void;
}

export function ClueList({ entries, activeEntry, onSelectEntry }: ClueListProps) {
  const [tab, setTab] = useState<Direction>(activeEntry?.direction ?? "across");

  useEffect(() => {
    if (activeEntry) setTab(activeEntry.direction);
  }, [activeEntry?.number, activeEntry?.direction]);

  const grouped = useMemo(() => {
    const sorted = orderedEntries(entries);
    return {
      across: sorted.filter((e) => e.direction === "across"),
      down: sorted.filter((e) => e.direction === "down"),
    };
  }, [entries]);

  const list = grouped[tab];

  return (
    <div className={styles.panel}>
      <div className={styles.tabs} role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "across"}
          className={tab === "across" ? styles.tabActive : styles.tab}
          onClick={() => setTab("across")}
        >
          Mendatar
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "down"}
          className={tab === "down" ? styles.tabActive : styles.tab}
          onClick={() => setTab("down")}
        >
          Menurun
        </button>
      </div>
      <ul
        className={styles.list}
        role="listbox"
        aria-label={tab === "across" ? "Daftar clue mendatar" : "Daftar clue menurun"}
      >
        {list.map((entry) => {
          const isActive = activeEntry?.number === entry.number && activeEntry?.direction === entry.direction;
          return (
            <li key={`${entry.direction}-${entry.number}`}>
              <button
                type="button"
                role="option"
                aria-selected={isActive}
                className={isActive ? styles.itemActive : styles.item}
                onClick={() => onSelectEntry(entry)}
              >
                <span className={styles.itemNumber}>{entry.number}.</span>
                <span className={styles.itemClue}>{entry.clueText}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
