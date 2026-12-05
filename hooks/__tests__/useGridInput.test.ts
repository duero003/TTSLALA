import { act, renderHook } from "@testing-library/react";
import { useGridInput } from "../useGridInput";
import type { ClientPuzzle } from "@/types/puzzle";

const puzzle: ClientPuzzle = {
  sessionId: "test-session",
  level: "mini7",
  rows: 1,
  cols: 3,
  cells: [[{ blocked: false, number: 1 }, { blocked: false }, { blocked: false }]],
  entries: [
    { number: 1, direction: "across", row: 0, col: 0, length: 3, clueId: "c1", clueText: "Contoh clue" },
  ],
};

const noop = () => jest.fn();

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
    expect(result.current.cells).toEqual({ "0-0": "A", "0-1": "K", "0-2": "U" });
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
    expect(result.current.cells).toEqual({ "0-0": "A", "0-1": "K", "0-2": "U" });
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
    expect(result.current.cells["0-2"]).toBe("X");
    expect(result.current.active).toEqual({ row: 0, col: 2, direction: "across" });
  });
});
