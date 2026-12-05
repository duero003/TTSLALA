import { LEVELS, QUALITY_GATES } from "../../config/game";
import type { LevelId } from "../../config/game";
import type { Board } from "./board";

export interface BoardMetrics {
  wordCount: number;
  filledCells: number;
  density: number;
  multiCrossRatio: number;
  connected: boolean;
  passedGate: boolean;
}

/** Which placed words cross which (PRD 6.4: crossings are cells shared by an across and a down word). */
function crossingGraph(board: Board): number[][] {
  const { size, placed } = board;
  const acrossOwner = new Int16Array(size * size).fill(-1);
  const downOwner = new Int16Array(size * size).fill(-1);
  placed.forEach((p, i) => {
    for (let k = 0; k < p.word.length; k++) {
      const across = p.direction === "across";
      const idx = (across ? p.row : p.row + k) * size + (across ? p.col + k : p.col);
      if (across) acrossOwner[idx] = i;
      else downOwner[idx] = i;
    }
  });
  const graph: number[][] = placed.map(() => []);
  for (let idx = 0; idx < size * size; idx++) {
    const a = acrossOwner[idx];
    const d = downOwner[idx];
    if (a >= 0 && d >= 0) {
      graph[a].push(d);
      graph[d].push(a);
    }
  }
  return graph;
}

export function measureBoard(board: Board, level: LevelId): BoardMetrics {
  const cfg = LEVELS[level];
  const gate = QUALITY_GATES[cfg.gate];
  const wordCount = board.placed.length;
  const filledCells = board.filledCount();
  const density = filledCells / (board.size * board.size);

  const graph = crossingGraph(board);
  const multi = graph.filter((neighbors) => neighbors.length >= 2).length;
  const multiCrossRatio = wordCount === 0 ? 0 : multi / wordCount;

  let connected = wordCount > 0;
  if (wordCount > 0) {
    const seen = new Set<number>([0]);
    const stack = [0];
    while (stack.length > 0) {
      const cur = stack.pop() as number;
      for (const next of graph[cur]) {
        if (!seen.has(next)) {
          seen.add(next);
          stack.push(next);
        }
      }
    }
    connected = seen.size === wordCount;
  }

  const passedGate =
    wordCount >= cfg.minWords &&
    connected &&
    multiCrossRatio >= gate.minMultiCrossRatio &&
    density >= gate.minDensity;

  return { wordCount, filledCells, density, multiCrossRatio, connected, passedGate };
}

/** How close an attempt is to passing the gate (higher is better, 4 = perfect). */
export function fitness(metrics: BoardMetrics, level: LevelId): number {
  const cfg = LEVELS[level];
  const gate = QUALITY_GATES[cfg.gate];
  return (
    Math.min(1, metrics.wordCount / cfg.minWords) +
    Math.min(1, metrics.multiCrossRatio / gate.minMultiCrossRatio) +
    Math.min(1, metrics.density / gate.minDensity) +
    (metrics.connected ? 1 : 0)
  );
}
