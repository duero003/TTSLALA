"use client";

import { ClientEntry } from "@/types/puzzle";
import { ClueList } from "./ClueList";
import styles from "./ClueDrawer.module.css";

interface ClueDrawerProps {
  open: boolean;
  entries: ClientEntry[];
  activeEntry?: ClientEntry;
  onSelectEntry: (entry: ClientEntry) => void;
  onClose: () => void;
  sessionId: string;
}

export function ClueDrawer({ open, entries, activeEntry, onSelectEntry, onClose, sessionId }: ClueDrawerProps) {
  if (!open) return null;
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.sheet} onClick={(e) => e.stopPropagation()}>
        <div className={styles.handle} />
        <ClueList
          entries={entries}
          sessionId={sessionId}
          activeEntry={activeEntry}
          onSelectEntry={(entry) => {
            onSelectEntry(entry);
            onClose();
          }}
        />
      </div>
    </div>
  );
}
