"use client";

import { useEffect, useMemo, useState } from "react";
import { orderedEntries } from "@/lib/grid/wordIndex";
import { ClientEntry, Direction } from "@/types/puzzle";
import styles from "./ClueList.module.css";

interface ClueListProps {
  entries: ClientEntry[];
  activeEntry?: ClientEntry;
  onSelectEntry: (entry: ClientEntry) => void;
  sessionId: string;
}

export function ClueList({ entries, activeEntry, onSelectEntry, sessionId }: ClueListProps) {
  const [reportStatus,setReportStatus]=useState<string | null>(null);
  const [reporting,setReporting]=useState<string | null>(null);
  const report=async(entry:ClientEntry)=>{
    if(!entry.wordId)return;
    const reason=window.prompt("Apa yang keliru dari petunjuk ini? (Opsional, maksimal 200 karakter)");
    if(reason===null)return;
    setReporting(`${entry.direction}-${entry.number}`);setReportStatus(null);
    try{
      const response=await fetch("/api/report",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({clueId:Number(entry.clueId),wordId:entry.wordId,sessionId,reason:reason.slice(0,200)})});
      const body=await response.json();if(!response.ok)throw new Error(body?.error?.message||"Laporan gagal dikirim.");
      setReportStatus("Terima kasih, laporan petunjuk sudah dikirim.");
    }catch(e){setReportStatus(e instanceof Error?e.message:"Laporan gagal dikirim.");}
    finally{setReporting(null);}
  };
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
            <li key={`${entry.direction}-${entry.number}`} className="flex items-start gap-1">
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
              <button type="button" disabled={!entry.wordId || reporting!==null} onClick={()=>void report(entry)} className="shrink-0 rounded px-1 py-1 text-[11px] text-[var(--muted)] hover:text-[var(--primary)] disabled:opacity-40">{reporting===`${entry.direction}-${entry.number}`?"...":"Lapor"}</button>
            </li>
          );
        })}
      </ul>
      {reportStatus && <p role="status" className="px-2 py-1 text-xs text-[var(--muted)]">{reportStatus}</p>}
    </div>
  );
}
