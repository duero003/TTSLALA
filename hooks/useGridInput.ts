import { useReducer, useRef, useMemo, useCallback } from "react";
import { ActiveCellState, ClientEntry, ClientPuzzle, Direction } from "@/types/puzzle";
import {
  buildCellIndex,
  cellKey,
  entryCells,
  isBlocked,
  orderedEntries,
} from "@/lib/grid/wordIndex";

export type GridCells = Record<string, string>; // cellKey -> satu huruf kapital

interface GridInputState {
  cells: GridCells;
  active: ActiveCellState;
  pencil: Record<string, boolean>;
  pencilMode: boolean;
  locked: Record<string,boolean>;
}

type GridInputAction =
  | { type: "SELECT_CELL"; row: number; col: number }
  | { type: "SELECT_ENTRY"; number: number; direction: Direction }
  | { type: "TYPE_LETTER"; letter: string }
  | { type: "BACKSPACE" }
  | { type: "MOVE"; dr: number; dc: number }
  | { type: "TOGGLE_DIRECTION" }
  | { type: "NEXT_CLUE" }
  | { type: "PREV_CLUE" }
  | { type: "CLEAR_ALL" }
  | { type: "SET_CELLS"; cells: GridCells }
  | { type: "TOGGLE_PENCIL" }
  | { type: "MAKE_INK"; keys?: string[] }
  | { type: "RESTORE"; state: GridInputState }
  | { type: "UNDO" };

function firstPlayableCell(puzzle: ClientPuzzle): ActiveCellState {
  for (let row = 0; row < puzzle.rows; row++) {
    for (let col = 0; col < puzzle.cols; col++) {
      if (!puzzle.cells[row][col].blocked) return { row, col, direction: "across" };
    }
  }
  return { row: 0, col: 0, direction: "across" };
}

export function useGridInput(puzzle: ClientPuzzle, initialCells: GridCells = {}, initialPencilCells: Record<string,boolean> = {}, initialRevealed: string[] = []) {
  const cellIndex = useMemo(() => buildCellIndex(puzzle.entries), [puzzle.entries]);
  const sortedEntries = useMemo(() => orderedEntries(puzzle.entries), [puzzle.entries]);
  const hiddenInputRef = useRef<HTMLInputElement | null>(null);

  const [state, dispatch] = useReducer(
    (prev: GridInputState, action: GridInputAction): GridInputState => {
      switch (action.type) {
        case "SELECT_CELL": {
          const { row, col } = action;
          if (isBlocked(puzzle, row, col)) return prev;
          const entriesHere = cellIndex.get(cellKey(row, col)) ?? {};
          const sameCell = prev.active.row === row && prev.active.col === col;
          if (sameCell) {
            const other: Direction = prev.active.direction === "across" ? "down" : "across";
            return entriesHere[other] ? { ...prev, active: { row, col, direction: other } } : prev;
          }
          const direction: Direction =
            entriesHere[prev.active.direction] != null
              ? prev.active.direction
              : entriesHere.across
                ? "across"
                : entriesHere.down
                  ? "down"
                  : prev.active.direction;
          return { ...prev, active: { row, col, direction } };
        }

        case "SELECT_ENTRY": {
          const entry = puzzle.entries.find(
            (e) => e.number === action.number && e.direction === action.direction
          );
          if (!entry) return prev;
          const first = entryCells(entry)[0];
          return { ...prev, active: { ...first, direction: entry.direction } };
        }

        case "TYPE_LETTER": {
          const letter = action.letter.toUpperCase();
          if (!/^[A-Z]$/.test(letter)) return prev;
          const { row, col } = prev.active;
          if (isBlocked(puzzle, row, col)) return prev;
          const key = cellKey(row,col);
          if (prev.locked[key]) return prev;
          if (prev.pencilMode && prev.cells[key] && !prev.pencil[key]) return prev;
          const nextCells = { ...prev.cells, [key]: letter };
          const nextPencil = { ...prev.pencil, [key]: prev.pencilMode };
          const entry = cellIndex.get(cellKey(row, col))?.[prev.active.direction];
          if (!entry) return { ...prev, cells: nextCells, pencil: nextPencil };
          const wordCells = entryCells(entry);
          const idx = wordCells.findIndex((c) => c.row === row && c.col === col);
          const next = wordCells[idx + 1];
          const nextActive = next ? { ...next, direction: prev.active.direction } : prev.active;
          return { ...prev, cells: nextCells, pencil: nextPencil, active: nextActive };
        }

        case "BACKSPACE": {
          const { row, col } = prev.active;
          const key = cellKey(row, col);
          if (prev.locked[key]) return prev;
          if (prev.cells[key]) {
            const nextCells = { ...prev.cells };
            delete nextCells[key];
            const nextPencil={...prev.pencil};delete nextPencil[key];
            return { ...prev, cells: nextCells, pencil: nextPencil };
          }
          const entry = cellIndex.get(key)?.[prev.active.direction];
          if (!entry) return prev;
          const wordCells = entryCells(entry);
          const idx = wordCells.findIndex((c) => c.row === row && c.col === col);
          const previous = wordCells[idx - 1];
          if (!previous) return prev;
          const nextCells = { ...prev.cells };
          const previousKey=cellKey(previous.row,previous.col);
          delete nextCells[previousKey];
          const nextPencil={...prev.pencil};delete nextPencil[previousKey];
          return { ...prev, cells: nextCells, pencil: nextPencil, active: { ...previous, direction: prev.active.direction } };
        }

        case "MOVE": {
          const targetRow = prev.active.row + action.dr;
          const targetCol = prev.active.col + action.dc;
          if (isBlocked(puzzle, targetRow, targetCol)) return prev;
          const direction: Direction = action.dc !== 0 ? "across" : "down";
          return { ...prev, active: { row: targetRow, col: targetCol, direction } };
        }

        case "TOGGLE_DIRECTION": {
          const other: Direction = prev.active.direction === "across" ? "down" : "across";
          const entriesHere = cellIndex.get(cellKey(prev.active.row, prev.active.col)) ?? {};
          return entriesHere[other] ? { ...prev, active: { ...prev.active, direction: other } } : prev;
        }

        case "NEXT_CLUE":
        case "PREV_CLUE": {
          if (sortedEntries.length === 0) return prev;
          const currentEntry = cellIndex.get(cellKey(prev.active.row, prev.active.col))?.[prev.active.direction];
          const currentIdx = currentEntry
            ? sortedEntries.findIndex((e) => e.number === currentEntry.number && e.direction === currentEntry.direction)
            : -1;
          const step = action.type === "NEXT_CLUE" ? 1 : -1;
          const nextIdx = currentIdx === -1 ? 0 : (currentIdx + step + sortedEntries.length) % sortedEntries.length;
          const nextEntry = sortedEntries[nextIdx];
          const first = entryCells(nextEntry)[0];
          return { ...prev, active: { ...first, direction: nextEntry.direction } };
        }

        case "RESTORE":
          return action.state;

        case "CLEAR_ALL": {
          const cells={...prev.cells};const pencil={...prev.pencil};
          for(const key of Object.keys(cells))if(!prev.locked[key]){delete cells[key];delete pencil[key];}
          return { ...prev, cells, pencil };
        }

        case "SET_CELLS": {
          const pencil={...prev.pencil};const locked={...prev.locked};
          for(const key of Object.keys(action.cells)){delete pencil[key];locked[key]=true;}
          return { ...prev, cells: { ...prev.cells, ...action.cells }, pencil, locked };
        }

        case "TOGGLE_PENCIL":
          return { ...prev, pencilMode: !prev.pencilMode };

        case "MAKE_INK": {
          const pencil={...prev.pencil};
          const keys=action.keys ?? Object.keys(pencil);
          for(const key of keys) if(key in pencil) pencil[key]=false;
          return { ...prev, pencil };
        }

        default:
          return prev;
      }
    },
    undefined,
    (): GridInputState => ({ cells: initialCells, pencil: initialPencilCells, pencilMode: false, locked:Object.fromEntries(initialRevealed.map(key=>[key,true])), active: firstPlayableCell(puzzle) })
  );

  const stateRef=useRef(state);
  stateRef.current=state;
  const undoStackRef=useRef<GridInputState[]>([]);
  const send=useCallback((action:GridInputAction)=>{
    if(["TYPE_LETTER","BACKSPACE","CLEAR_ALL","MAKE_INK"].includes(action.type)){
      undoStackRef.current.push(stateRef.current);
      if(undoStackRef.current.length>50)undoStackRef.current.shift();
    }
    if(action.type==="UNDO"){
      const previous=undoStackRef.current.pop();
      if(previous)dispatch({type:"RESTORE",state:previous});
      return;
    }
    dispatch(action);
  },[]);

  const handleBeforeInput = useCallback((e: React.FormEvent<HTMLInputElement>) => {
    const native = e.nativeEvent as InputEvent;
    if (native.inputType?.startsWith("delete")) {
      e.preventDefault();
      send({ type: "BACKSPACE" });
      if (hiddenInputRef.current) hiddenInputRef.current.value = "";
      return;
    }
    const data = native.data;
    if (!data) return;
    e.preventDefault();
    send({ type: "TYPE_LETTER", letter: data.slice(-1) });
    if (hiddenInputRef.current) hiddenInputRef.current.value = "";
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    const { key } = e;
    if (key === "Unidentified") return;
    if (/^[a-zA-Z]$/.test(key) && !(e.altKey && (key === "p" || key === "P"))) {
      e.preventDefault();
      send({ type: "TYPE_LETTER", letter: key });
      if (hiddenInputRef.current) hiddenInputRef.current.value = "";
      return;
    }
    switch (key) {
      case "p":
      case "P":
        if (!e.altKey) break;
        e.preventDefault();
        send({ type: "TOGGLE_PENCIL" });
        break;
      case "Backspace":
        e.preventDefault();
        send({ type: "BACKSPACE" });
        break;
      case "ArrowUp":
        e.preventDefault();
        send({ type: "MOVE", dr: -1, dc: 0 });
        break;
      case "ArrowDown":
        e.preventDefault();
        send({ type: "MOVE", dr: 1, dc: 0 });
        break;
      case "ArrowLeft":
        e.preventDefault();
        send({ type: "MOVE", dr: 0, dc: -1 });
        break;
      case "ArrowRight":
        e.preventDefault();
        send({ type: "MOVE", dr: 0, dc: 1 });
        break;
      case "Tab":
        e.preventDefault();
        send({ type: e.shiftKey ? "PREV_CLUE" : "NEXT_CLUE" });
        break;
      case " ":
        e.preventDefault();
        send({ type: "TOGGLE_DIRECTION" });
        break;
      default:
        break;
    }
    if (hiddenInputRef.current) hiddenInputRef.current.value = "";
  }, []);

  const selectCell = useCallback((row: number, col: number) => {
    send({ type: "SELECT_CELL", row, col });
    hiddenInputRef.current?.focus();
  }, []);

  const selectEntry = useCallback((entry: ClientEntry) => {
    send({ type: "SELECT_ENTRY", number: entry.number, direction: entry.direction });
    hiddenInputRef.current?.focus();
  }, []);

  const toggleDirection = useCallback(() => {
    send({ type: "TOGGLE_DIRECTION" });
    hiddenInputRef.current?.focus();
  }, []);

  const activeEntry = cellIndex.get(cellKey(state.active.row, state.active.col))?.[state.active.direction];

  return {
    cells: state.cells,
    pencilCells: state.pencil,
    pencilMode: state.pencilMode,
    lockedCells: state.locked,
    active: state.active,
    activeEntry,
    cellIndex,
    hiddenInputRef,
    selectCell,
    selectEntry,
    toggleDirection,
    handleBeforeInput,
    handleKeyDown,
    clearAll: () => send({ type: "CLEAR_ALL" }),
    setCells: (cells: GridCells) => send({ type: "SET_CELLS", cells }),
    togglePencil: () => send({ type: "TOGGLE_PENCIL" }),
    makeInk: (keys?: string[]) => send({ type: "MAKE_INK", keys }),
    undo: () => send({ type: "UNDO" }),
    canUndo: undoStackRef.current.length>0,
  };
}
