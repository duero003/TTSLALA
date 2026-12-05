"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { PuzzleGrid } from "@/components/play/PuzzleGrid";
import { ClueList } from "@/components/play/ClueList";
import { ActiveClueBar } from "@/components/play/ActiveClueBar";
import { ClueDrawer } from "@/components/play/ClueDrawer";
import { useGridInput } from "@/hooks/useGridInput";
import { ClientPuzzle } from "@/types/puzzle";

interface PlayScreenProps {
  puzzle: ClientPuzzle;
}

export function PlayScreen({ puzzle }: PlayScreenProps) {
  const headerRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const clueBarRef = useRef<HTMLDivElement>(null);
  const [gridMaxHeight, setGridMaxHeight] = useState<string>("100dvh");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const {
    cells,
    active,
    activeEntry,
    hiddenInputRef,
    selectCell,
    selectEntry,
    toggleDirection,
    handleBeforeInput,
    handleKeyDown,
  } = useGridInput(puzzle);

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
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", recompute);
    };
  }, []);

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[var(--bg)]">
      <div ref={headerRef} className="flex shrink-0 items-center justify-between p-2 text-sm text-[var(--muted)]">
        <span>TTS LALA</span>
        <Link href="/leaderboard" className="rounded-lg px-3 py-1.5 font-medium text-[var(--primary)] hover:bg-[var(--cell-word)]">
          Leaderboard
        </Link>
      </div>

      <div className="flex flex-1 flex-col overflow-hidden md:flex-row md:gap-4 md:p-4">
        <div className="flex flex-1 items-center justify-center overflow-hidden">
          <div style={{ ["--grid-max-h" as string]: gridMaxHeight }}>
            <PuzzleGrid
              puzzle={puzzle}
              cells={cells}
              active={active}
              activeEntry={activeEntry}
              hiddenInputRef={hiddenInputRef}
              selectCell={selectCell}
              handleBeforeInput={handleBeforeInput}
              handleKeyDown={handleKeyDown}
            />
          </div>
        </div>

        <div className="hidden shrink-0 overflow-y-auto md:block md:w-72">
          <ClueList entries={puzzle.entries} activeEntry={activeEntry} onSelectEntry={selectEntry} />
        </div>
      </div>

      <div ref={clueBarRef} className="h-10 shrink-0 md:hidden">
        <ActiveClueBar
          activeEntry={activeEntry}
          onToggleDirection={toggleDirection}
          onOpenDrawer={() => setDrawerOpen(true)}
        />
      </div>

      <div ref={toolbarRef} className="shrink-0 p-2 text-center text-xs text-[var(--muted)]">
        Toolbar
      </div>

      <div className="md:hidden">
        <ClueDrawer
          open={drawerOpen}
          entries={puzzle.entries}
          activeEntry={activeEntry}
          onSelectEntry={selectEntry}
          onClose={() => setDrawerOpen(false)}
        />
      </div>
    </div>
  );
}
