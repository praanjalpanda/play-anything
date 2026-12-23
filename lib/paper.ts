// The pencil and paper games as plain rules, so the board and the computer players share them
type Side = 1 | 2;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

// marks are 1 for X and 2 for O; a full small board nobody won is 3
export type Nine = { cells: number[]; boards: number[]; turn: Side; next: number; win: 0 | 1 | 2 | 3 };
const three = (b: number[], from = 0) => { for (const [x, y, z] of LINES) { const v = b[from + x]; if (v && v < 3 && v === b[from + y] && v === b[from + z]) return v as Side; } return 0; };
export const nine = {
  lines: LINES,
  start: (): Nine => ({ cells: Array(81).fill(0), boards: Array(9).fill(0), turn: 1, next: -1, win: 0 }),
  moves: (s: Nine): number[] => (s.win ? [] : s.cells.flatMap((v, i) => { const b = Math.floor(i / 9); return v || s.boards[b] || (s.next >= 0 && s.next !== b) ? [] : [i]; })),
  play: (s: Nine, i: number): Nine => {
    const cells = [...s.cells], boards = [...s.boards], b = Math.floor(i / 9);
    cells[i] = s.turn;
    boards[b] = three(cells, b * 9) || (cells.slice(b * 9, b * 9 + 9).every(Boolean) ? 3 : 0);
    return { cells, boards, turn: s.turn === 1 ? 2 : 1, next: boards[i % 9] ? -1 : i % 9, win: three(boards) || (boards.every(Boolean) ? 3 : 0) };
  },
};

export type Six = { owner: number[]; turn: Side; win: 0 | 1 | 2; tri: number[] };
export const EDGES = [0, 1, 2, 3, 4, 5].flatMap((a) => [0, 1, 2, 3, 4, 5].filter((b) => a < b).map((b) => [a, b]));
const edge = (a: number, b: number) => EDGES.findIndex(([x, y]) => x === Math.min(a, b) && y === Math.max(a, b));
export const TRIANGLES = EDGES.flatMap(([a, b], e) => [0, 1, 2, 3, 4, 5].filter((c) => c > b).map((c) => [e, edge(a, c), edge(b, c)]));
export const six = {
  start: (): Six => ({ owner: Array(15).fill(0), turn: 1, win: 0, tri: [] }),
  moves: (s: Six): number[] => (s.win ? [] : s.owner.flatMap((o, e) => (o ? [] : [e]))),
  play: (s: Six, e: number): Six => {
    const owner = [...s.owner], other: Side = s.turn === 1 ? 2 : 1;
    owner[e] = s.turn;
    const tri = TRIANGLES.find((t) => t.includes(e) && t.every((x) => owner[x] === s.turn));
    return { owner, turn: other, win: tri ? other : 0, tri: tri ?? [] };
  },
};

// Lines 0-19 run across, row by row, then 20-39 run down
export const N = 4, across = (r: number, c: number) => r * N + c, down = (r: number, c: number) => N * (N + 1) + r * (N + 1) + c;
export const BOXES = Array.from({ length: N * N }, (_, i) => { const r = Math.floor(i / N), c = i % N; return [across(r, c), across(r + 1, c), down(r, c), down(r, c + 1)]; });
const BESIDE = Array.from({ length: 2 * N * (N + 1) }, (_, l) => BOXES.flatMap((b, i) => (b.includes(l) ? [i] : [])));
export type Dots = { lines: number[]; boxes: number[]; turn: Side; win: 0 | 1 | 2 | 3 };
export const tally = (s: Dots) => [1, 2].map((p) => s.boxes.filter((v) => v === p).length);
export const dots = {
  start: (): Dots => ({ lines: Array(40).fill(0), boxes: Array(N * N).fill(0), turn: 1, win: 0 }),
  moves: (s: Dots): number[] => (s.win ? [] : s.lines.flatMap((v, l) => (v ? [] : [l]))),
  play: (s: Dots, l: number): Dots => {
    const lines = [...s.lines], boxes = [...s.boxes];
    let scored = 0;
    lines[l] = s.turn;
    for (const b of BESIDE[l]) if (BOXES[b].every((x) => lines[x])) { boxes[b] = s.turn; scored++; }
    const q: Dots = { lines, boxes, turn: scored ? s.turn : s.turn === 1 ? 2 : 1, win: 0 }, [a, z] = tally(q);
    return a + z === N * N ? { ...q, win: a === z ? 3 : a > z ? 1 : 2 } : q;
  },
  // how many sides each box still needs
  need: (s: Dots) => BOXES.map((b) => b.filter((l) => !s.lines[l]).length), beside: BESIDE,
};
