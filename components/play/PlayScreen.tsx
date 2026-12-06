"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { PuzzleGrid } from "@/components/play/PuzzleGrid";
import { ClueList } from "@/components/play/ClueList";
import { ActiveClueBar } from "@/components/play/ActiveClueBar";
import { ClueDrawer } from "@/components/play/ClueDrawer";
import { PuzzleActionBar } from "@/components/play/PuzzleActionBar";
import { useGridInput } from "@/hooks/useGridInput";
import { useProgressMirror } from "@/hooks/useProgressMirror";
import { UserMenu } from "@/components/auth/UserMenu";
import { ThemeToggle } from "@/components/theme-toggle";
import { MAX_HINTS_PER_PUZZLE } from "@/config/game";
import type { CellMap } from "@/lib/session/types";
import type { ClientPuzzle } from "@/types/puzzle";

interface PlayScreenProps {
  puzzle: ClientPuzzle;
  initialCells?: Record<string,string>;
  initialPencilCells?: Record<string,boolean>;
  initialRevealed?: string[];
  initialHints?: {checks:number;letters:number;words:number};
  initialElapsedSeconds?: number;
  initialRevision?: number;
  initialPausedSeconds?: number;
  isDaily?: boolean;
  dailyNumber?: number;
}

function formatTime(seconds:number) {
  const mm=Math.floor(seconds/60).toString().padStart(2,"0");
  const ss=(seconds%60).toString().padStart(2,"0");
  return `${mm}:${ss}`;
}

export function PlayScreen({ puzzle, initialCells={}, initialPencilCells={}, initialRevealed=[], initialHints={checks:0,letters:0,words:0}, initialElapsedSeconds=0, initialRevision=0, initialPausedSeconds=0, isDaily=false, dailyNumber }: PlayScreenProps) {
  const headerRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const clueBarRef = useRef<HTMLDivElement>(null);
  const [gridMaxHeight, setGridMaxHeight] = useState<string>("100dvh");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [wrongCells,setWrongCells]=useState<string[]>([]);
  const [elapsedSeconds,setElapsedSeconds]=useState(initialElapsedSeconds);
  const [hintsUsed,setHintsUsed]=useState(initialHints);
  const revisionRef=useRef(initialRevision);
  const saveBusy=useRef(false);
  const pausedSecondsRef=useRef(initialPausedSeconds);
  const hiddenAtRef=useRef<number|null>(null);
  const mountedAtRef=useRef(Date.now());
  const initialElapsedRef=useRef(initialElapsedSeconds);
  const initialPausedRef=useRef(initialPausedSeconds);

  const {
    cells, pencilCells, pencilMode, lockedCells, active, activeEntry, hiddenInputRef, selectCell, selectEntry,
    toggleDirection, handleBeforeInput, handleKeyDown, clearAll, setCells, togglePencil, makeInk, undo, canUndo,
  } = useGridInput(puzzle,initialCells,initialPencilCells,initialRevealed);

  const toCellMap=useCallback(():CellMap=>Object.fromEntries(Object.entries(cells).map(([key,letter])=>[key,{letter,pencil:Boolean(pencilCells[key])}])),[cells,pencilCells]);
  const getElapsedSeconds=useCallback(()=>elapsedSeconds,[elapsedSeconds]);
  const snapshotRef=useRef({elapsedSeconds,cells:toCellMap()});
  snapshotRef.current={elapsedSeconds,cells:toCellMap()};
  const getMirrorSnapshot=useCallback(()=>({cells:snapshotRef.current.cells,elapsedSeconds:snapshotRef.current.elapsedSeconds,hints:hintsUsed,revision:revisionRef.current,pausedSeconds:pausedSecondsRef.current,revealed:Object.keys(lockedCells).filter((key)=>lockedCells[key]),puzzle,dailyNumber}),[hintsUsed,lockedCells,puzzle,dailyNumber]);
  const writeMirrorNow=useProgressMirror({sessionId:puzzle.sessionId,level:puzzle.level,isDaily,getSnapshot:getMirrorSnapshot});

  useEffect(()=>{
    const timer=window.setInterval(()=>{if(document.visibilityState==="visible")setElapsedSeconds((s)=>s+1)},1000);
    const onVisibility=()=>{
      if(document.visibilityState==="hidden"){if(hiddenAtRef.current===null)hiddenAtRef.current=Date.now();}
      else if(hiddenAtRef.current!==null){pausedSecondsRef.current+=Math.max(0,(Date.now()-hiddenAtRef.current)/1000);hiddenAtRef.current=null;}
    };
    document.addEventListener("visibilitychange",onVisibility);
    return ()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",onVisibility)};
  },[]);

  const saveProgress=useCallback(async()=>{
    if(saveBusy.current)return;
    saveBusy.current=true;
    try {
      const nextRevision=++revisionRef.current;
      const snapshot=snapshotRef.current;
      await fetch(`/api/puzzle/${puzzle.sessionId}/progress`,{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({revision:nextRevision,elapsedSeconds:snapshot.elapsedSeconds,pausedSeconds:pausedSecondsRef.current,cells:snapshot.cells}),
        keepalive:true,
      });
    } catch { /* local input remains available; next autosave retries */ }
    finally { saveBusy.current=false; }
  },[puzzle.sessionId]);

  // Account for time spent away when the page is navigated away from or closed.
  // Visibility changes may already have recorded some of this pause, so use max().
  const flushPausedTime=useCallback(()=>{
    const now=Date.now();
    if(hiddenAtRef.current!==null){
      pausedSecondsRef.current+=Math.max(0,(now-hiddenAtRef.current)/1000);
      hiddenAtRef.current=null;
    }
    const wallSinceMount=Math.max(0,(now-mountedAtRef.current)/1000);
    const activeSinceMount=Math.max(0,snapshotRef.current.elapsedSeconds-initialElapsedRef.current);
    const estimatedTotal=initialPausedRef.current+Math.max(0,wallSinceMount-activeSinceMount);
    pausedSecondsRef.current=Math.max(pausedSecondsRef.current,estimatedTotal);
    writeMirrorNow();
  },[writeMirrorNow]);

  useEffect(()=>{
    const timer=window.setInterval(()=>{void saveProgress()},4000);
    const onHide=()=>{if(document.visibilityState==="hidden")void saveProgress()};
    const onPageHide=()=>{flushPausedTime();void saveProgress()};
    window.addEventListener("pagehide",onPageHide);
    document.addEventListener("visibilitychange",onHide);
    return ()=>{
      flushPausedTime();
      window.clearInterval(timer);
      window.removeEventListener("pagehide",onPageHide);
      document.removeEventListener("visibilitychange",onHide);
      void saveProgress();
    };
  },[saveProgress,flushPausedTime]);

  useEffect(()=>{if(wrongCells.length===0)return;const timer=window.setTimeout(()=>setWrongCells([]),1000);return()=>window.clearTimeout(timer)},[wrongCells]);

  useLayoutEffect(() => {
    const recompute = () => {
      const headerH = headerRef.current?.offsetHeight ?? 0;
      const toolbarH = toolbarRef.current?.offsetHeight ?? 0;
      const clueBarH = clueBarRef.current?.offsetHeight ?? 0;
      setGridMaxHeight(`calc(100dvh - ${headerH + toolbarH + clueBarH}px)`);
    };
    recompute();
    const observer = new ResizeObserver(recompute);
    [headerRef, toolbarRef, clueBarRef].forEach((ref) => ref.current && observer.observe(ref.current));
    window.addEventListener("resize", recompute);
    return () => { observer.disconnect(); window.removeEventListener("resize", recompute); };
  }, []);

  const getSelection=useCallback(()=>activeEntry?{
    row:activeEntry.row,col:activeEntry.col,
    word:{number:activeEntry.number,direction:activeEntry.direction},
  }:null,[activeEntry]);
  const makeActiveWordInk=()=>{if(!activeEntry)return;const keys=Array.from({length:activeEntry.length},(_,i)=>activeEntry.direction==="across"?`${activeEntry.row},${activeEntry.col+i}`:`${activeEntry.row+i},${activeEntry.col}`);makeInk(keys)};
  const handleReveal=(revealed:Record<string,string>)=>setCells(revealed);
  const handleGaveUp=(solution:Record<string,string>)=>setCells(solution);

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[var(--bg)]">
      <div ref={headerRef} className="flex shrink-0 flex-wrap items-center justify-between gap-2 p-2 text-sm text-[var(--muted)]">
        <Link href="/" className="font-bold text-[var(--primary)]">TTS LALA</Link>
        <div className="flex flex-wrap items-center justify-end gap-2"><span aria-label="Waktu bermain" className="tabular-nums">{formatTime(elapsedSeconds)}</span><Link href="/leaderboard" className="rounded-lg px-2 py-1.5 font-medium text-[var(--primary)] hover:bg-[var(--cell-word)]">Peringkat</Link><UserMenu /><ThemeToggle /></div>
      </div>

      <div className="flex flex-1 flex-col overflow-hidden md:flex-row md:gap-4 md:p-4">
        <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden">
          <div className="flex h-full min-h-0 w-full min-w-0 items-center justify-center" style={{ ["--grid-max-h" as string]: gridMaxHeight }}>
            <PuzzleGrid puzzle={puzzle} cells={cells} pencilCells={pencilCells} lockedCells={lockedCells} wrongCells={wrongCells} active={active} activeEntry={activeEntry}
              hiddenInputRef={hiddenInputRef} selectCell={selectCell}
              handleBeforeInput={handleBeforeInput} handleKeyDown={handleKeyDown}/>
          </div>
        </div>
        <div className="hidden shrink-0 overflow-y-auto md:block md:w-72">
          <ClueList entries={puzzle.entries} sessionId={puzzle.sessionId} activeEntry={activeEntry} onSelectEntry={selectEntry}/>
        </div>
      </div>

      <div ref={clueBarRef} className="h-10 shrink-0 md:hidden">
        <ActiveClueBar activeEntry={activeEntry} onToggleDirection={toggleDirection} onOpenDrawer={()=>setDrawerOpen(true)}/>
      </div>

      <div ref={toolbarRef} className="shrink-0 border-t border-[var(--cell-border)] bg-[var(--surface)] p-2">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
          <p className="w-full text-xs text-[var(--muted)]">{Object.keys(cells).length} kotak terisi{Object.values(pencilCells).filter(Boolean).length>0?` (+${Object.values(pencilCells).filter(Boolean).length} pensil)`:""}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={undo} disabled={!canUndo} className="rounded-xl border border-[var(--cell-border)] px-3 py-2 text-sm disabled:opacity-40">Undo</button>
            <button type="button" onClick={()=>{if(window.confirm("Hapus semua huruf, termasuk pensil?"))clearAll()}} className="rounded-xl border border-[var(--cell-border)] px-3 py-2 text-sm">Hapus semua</button>
            <button type="button" aria-pressed={pencilMode} onClick={togglePencil} className={`rounded-xl border px-3 py-2 text-sm ${pencilMode?"border-[var(--primary)] bg-[var(--cell-word)] text-[var(--primary)]":"border-[var(--cell-border)]"}`}>✎ Pensil {pencilMode?"Aktif":""}</button>
            <button type="button" onClick={makeActiveWordInk} className="rounded-xl border border-[var(--cell-border)] px-3 py-2 text-sm" disabled={!activeEntry || !Object.values(pencilCells).some(Boolean)}>Tinta kata ini</button>
            <button type="button" onClick={()=>{if(window.confirm("Ubah semua huruf pensil menjadi tinta?"))makeInk()}} className="rounded-xl border border-[var(--cell-border)] px-3 py-2 text-sm" disabled={!Object.values(pencilCells).some(Boolean)}>Jadikan tinta</button>
          </div>
          <PuzzleActionBar sessionId={puzzle.sessionId} initialHints={initialHints} maxHints={MAX_HINTS_PER_PUZZLE}
            getCells={toCellMap} getSelection={getSelection} getElapsedSeconds={getElapsedSeconds}
            onWrongCells={setWrongCells} onReveal={handleReveal} onGaveUp={handleGaveUp} onHintsChange={setHintsUsed}/>
        </div>
      </div>

      <div className="md:hidden"><ClueDrawer open={drawerOpen} entries={puzzle.entries} sessionId={puzzle.sessionId} activeEntry={activeEntry} onSelectEntry={selectEntry} onClose={()=>setDrawerOpen(false)}/></div>
    </div>
  );
}
