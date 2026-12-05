import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useGridInput } from "../useGridInput";
import type { ClientPuzzle } from "@/types/puzzle";

const puzzle: ClientPuzzle = {
  sessionId: "test-session",
  level: "mini7",
  rows: 3,
  cols: 3,
  cells: [
    [{ blocked: false, number: 1 }, { blocked: false }, { blocked: false }],
    [{ blocked: false }, { blocked: false }, { blocked: false }],
    [{ blocked: false }, { blocked: false }, { blocked: false }],
  ],
  entries: [
    { number: 1, direction: "across", row: 0, col: 0, length: 3, clueId: "c-across", clueText: "Clue mendatar" },
    { number: 1, direction: "down", row: 0, col: 0, length: 3, clueId: "c-down", clueText: "Clue menurun" },
  ],
};

const noop = () => vi.fn();

describe("useGridInput — typing mengisi satu huruf per sel dan maju dengan benar (AC #19)", () => {
  it("via keyboard fisik (desktop)", () => {
    const { result } = renderHook(() => useGridInput(puzzle));
    act(() => {
      result.current.hiddenInputRef.current = document.createElement("input");
    });
    for (const key of ["A", "K", "U"]) {
      act(() => {
        result.current.handleKeyDown({ key, shiftKey: false, preventDefault: noop() } as unknown as React.KeyboardEvent<HTMLInputElement>);
      });
    }
    expect(result.current.cells).toEqual({ "0,0": "A", "0,1": "K", "0,2": "U" });
    expect(result.current.active).toEqual({ row: 0, col: 2, direction: "across" });
  });

  it("via onBeforeInput (keyboard virtual mobile), dan hidden input direset tiap keystroke", () => {
    const { result } = renderHook(() => useGridInput(puzzle));
    const el = document.createElement("input");
    act(() => {
      result.current.hiddenInputRef.current = el;
    });
    for (const data of ["A", "K", "U"]) {
      el.value = data;
      act(() => {
        result.current.handleBeforeInput({
          nativeEvent: { data, inputType: "insertText" } as InputEvent,
          preventDefault: noop(),
        } as unknown as React.FormEvent<HTMLInputElement>);
      });
      expect(el.value).toBe("");
    }
    expect(result.current.cells).toEqual({ "0,0": "A", "0,1": "K", "0,2": "U" });
    expect(result.current.active).toEqual({ row: 0, col: 2, direction: "across" });
  });

  it("sel aktif tidak nyangkut/mengulang saat kata sudah penuh", () => {
    const { result } = renderHook(() => useGridInput(puzzle));
    act(() => {
      result.current.hiddenInputRef.current = document.createElement("input");
    });
    for (const key of ["A", "K", "U", "X"]) {
      act(() => {
        result.current.handleKeyDown({ key, shiftKey: false, preventDefault: noop() } as unknown as React.KeyboardEvent<HTMLInputElement>);
      });
    }
    expect(result.current.cells["0,2"]).toBe("X");
    expect(result.current.active).toEqual({ row: 0, col: 2, direction: "across" });
  });
});

describe("useGridInput — clue selection dan direction toggle (sesi 7)", () => {
  it("toggleDirection berpindah ke arah lain hanya jika entry-nya ada di sel itu", () => {
    const { result } = renderHook(() => useGridInput(puzzle));
    act(() => {
      result.current.hiddenInputRef.current = document.createElement("input");
    });
    expect(result.current.active.direction).toBe("across"); // default di (0,0)
    act(() => {
      result.current.toggleDirection();
    });
    expect(result.current.active.direction).toBe("down"); // (0,0) juga punya entry "down"
    act(() => {
      result.current.toggleDirection();
    });
    expect(result.current.active.direction).toBe("across");
  });

  it("selectEntry memindahkan sel aktif ke huruf pertama entry yang dipilih", () => {
    const { result } = renderHook(() => useGridInput(puzzle));
    act(() => {
      result.current.hiddenInputRef.current = document.createElement("input");
    });
    const downEntry = puzzle.entries.find((e) => e.direction === "down")!;
    act(() => {
      result.current.selectEntry(downEntry);
    });
    expect(result.current.active).toEqual({ row: 0, col: 0, direction: "down" });
    expect(result.current.activeEntry?.clueText).toBe("Clue menurun");
  });
});

describe("useGridInput — pencil mode",()=>{
 it("stores pencil letters separately and normal typing converts them to ink",()=>{
  const {result}=renderHook(()=>useGridInput(puzzle));
  act(()=>{result.current.togglePencil();result.current.handleKeyDown({key:"A",shiftKey:false,preventDefault:noop()} as unknown as React.KeyboardEvent<HTMLInputElement>);});
  expect(result.current.cells["0,0"]).toBe("A");
  expect(result.current.pencilCells["0,0"]).toBe(true);
  act(()=>{result.current.togglePencil();result.current.selectCell(0,0);result.current.handleKeyDown({key:"B",shiftKey:false,preventDefault:noop()} as unknown as React.KeyboardEvent<HTMLInputElement>);});
  expect(result.current.cells["0,0"]).toBe("B");
  expect(result.current.pencilCells["0,0"]).toBe(false);
 });
 it("does not overwrite an ink cell while pencil mode is active",()=>{
  const {result}=renderHook(()=>useGridInput(puzzle));
  act(()=>{result.current.handleKeyDown({key:"A",shiftKey:false,preventDefault:noop()} as unknown as React.KeyboardEvent<HTMLInputElement>);result.current.selectCell(0,0);result.current.togglePencil();result.current.handleKeyDown({key:"B",shiftKey:false,preventDefault:noop()} as unknown as React.KeyboardEvent<HTMLInputElement>);});
  expect(result.current.cells["0,0"]).toBe("A");
 });
 it("keeps revealed cells locked even when clearing the grid",()=>{
  const {result}=renderHook(()=>useGridInput(puzzle));
  act(()=>{result.current.setCells({"0,0":"A"});result.current.clearAll();result.current.selectCell(0,0);result.current.handleKeyDown({key:"B",shiftKey:false,preventDefault:noop()} as unknown as React.KeyboardEvent<HTMLInputElement>);});
  expect(result.current.cells["0,0"]).toBe("A");
 });
});

 it("undo mengembalikan isi sel dan status pensil sebelumnya",()=>{
  const {result}=renderHook(()=>useGridInput(puzzle));
  act(()=>{result.current.togglePencil();result.current.handleKeyDown({key:"A",shiftKey:false,preventDefault:noop()} as unknown as React.KeyboardEvent<HTMLInputElement>);});
  expect(result.current.pencilCells["0,0"]).toBe(true);
  act(()=>{result.current.undo()});
  expect(result.current.cells["0,0"]).toBeUndefined();
  expect(result.current.pencilCells["0,0"]).toBeUndefined();
 });
