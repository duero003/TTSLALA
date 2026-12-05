"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { PuzzleGrid } from "@/components/play/PuzzleGrid";
import { ClientPuzzle } from "@/types/puzzle";

interface PlayScreenProps {
  puzzle: ClientPuzzle;
}

export function PlayScreen({ puzzle }: PlayScreenProps) {
  const headerRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const clueBarRef = useRef<HTMLDivElement>(null);
  const [gridMaxHeight, setGridMaxHeight] = useState<string>("100dvh");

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
      <div ref={headerRef} className="shrink-0 p-2 text-sm text-[var(--muted)]">
        TTS LALA
      </div>

      <div className="flex flex-1 flex-col overflow-hidden md:flex-row md:gap-4 md:p-4">
        <div className="flex flex-1 items-center justify-center overflow-hidden">
          <div style={{ ["--grid-max-h" as string]: gridMaxHeight }}>
            <PuzzleGrid puzzle={puzzle} />
          </div>
        </div>

        <div className="hidden shrink-0 overflow-y-auto md:block md:w-72" />
      </div>

      <div ref={clueBarRef} className="h-10 shrink-0 md:hidden" />

      <div ref={toolbarRef} className="shrink-0 p-2 text-center text-xs text-[var(--muted)]">
        Toolbar
      </div>
    </div>
  );
}
