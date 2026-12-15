"use client";

import { useState } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";

type Line = { pts: number[]; ext?: number[] };
type MillConfig = {
  id: string;
  points: [number, number][];
  edges: [number, number][];
  lines: Line[];
  pieces: number;
  // mill: lines capture; line: first line wins; block: stuck player loses
  mode: "mill" | "line" | "block";
  fly?: boolean;
  protectMills?: boolean;
  captureWhilePlacing?: boolean;
  noLinesWhilePlacing?: boolean;
  start?: [number[], number[]];
  grid?: boolean;
};

function morrisBoard(diagonals: boolean) {
  const points: [number, number][] = [];
  const edges: [number, number][] = [];
  const lines: Line[] = [];
  [6, 22, 38].forEach((o, s) => {
    const f = 100 - o;
    points.push([o, o], [50, o], [f, o], [f, 50], [f, f], [50, f], [o, f], [o, 50]);
    for (let k = 0; k < 8; k++) edges.push([s * 8 + k, s * 8 + ((k + 1) % 8)]);
    [0, 2, 4, 6].forEach((c) => lines.push({ pts: [s * 8 + c, s * 8 + c + 1, s * 8 + ((c + 2) % 8)] }));
  });
  [1, 3, 5, 7].forEach((m) => {
    edges.push([m, 8 + m], [8 + m, 16 + m]);
    lines.push({ pts: [m, 8 + m, 16 + m] });
  });
  if (diagonals)
    [0, 2, 4, 6].forEach((c) => {
      edges.push([c, 8 + c], [8 + c, 16 + c]);
      lines.push({ pts: [c, 8 + c, 16 + c] });
    });
  return { points, edges, lines };
}

function threeByThree() {
  const points: [number, number][] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) points.push([15 + c * 35, 15 + r * 35]);
  const edges: [number, number][] = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8], [0, 4], [4, 8], [2, 4], [4, 6]];
  const lines: Line[] = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]].map((pts) => ({ pts }));
  return { points, edges, lines };
}

function daraBoard() {
  const R = 5, C = 6;
  const at = (r: number, c: number) => (r >= 0 && r < R && c >= 0 && c < C ? r * C + c : -1);
  const points: [number, number][] = [];
  const edges: [number, number][] = [];
  const lines: Line[] = [];
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      points.push([10 + c * 16, 14 + r * 18]);
      if (c + 1 < C) edges.push([at(r, c), at(r, c + 1)]);
      if (r + 1 < R) edges.push([at(r, c), at(r + 1, c)]);
      if (c + 2 < C) lines.push({ pts: [at(r, c), at(r, c + 1), at(r, c + 2)], ext: [at(r, c - 1), at(r, c + 3)].filter((p) => p >= 0) });
      if (r + 2 < R) lines.push({ pts: [at(r, c), at(r + 1, c), at(r + 2, c)], ext: [at(r - 1, c), at(r + 3, c)].filter((p) => p >= 0) });
    }
  return { points, edges, lines };
}

export const MILLS: Record<string, MillConfig> = {
  "nine-mens-morris": { id: "nine-mens-morris", ...morrisBoard(false), pieces: 9, mode: "mill", fly: true, protectMills: true, captureWhilePlacing: true },
  morabaraba: { id: "morabaraba", ...morrisBoard(true), pieces: 12, mode: "mill", fly: true, protectMills: true, captureWhilePlacing: true },
  achi: { id: "achi", ...threeByThree(), pieces: 4, mode: "line" },
  tapatan: { id: "tapatan", ...threeByThree(), pieces: 3, mode: "line" },
  dara: { id: "dara", ...daraBoard(), pieces: 12, mode: "mill", noLinesWhilePlacing: true, grid: true },
  "pong-hau-ki": {
    id: "pong-hau-ki",
    points: [[15, 15], [85, 15], [50, 50], [15, 85], [85, 85]],
    edges: [[0, 2], [1, 2], [3, 2], [4, 2], [0, 3], [1, 4], [3, 4]],
    lines: [],
    pieces: 0,
    mode: "block",
    start: [[0, 1], [3, 4]],
  },
};

type State = { board: number[]; toPlace: [number, number]; turn: number; selected: number; removing: boolean; winner: number; note: string };

function fresh(cfg: MillConfig): State {
  const board = Array(cfg.points.length).fill(0);
  cfg.start?.forEach((pts, p) => pts.forEach((i) => (board[i] = p + 1)));
  return { board, toPlace: [cfg.pieces, cfg.pieces], turn: 1, selected: -1, removing: false, winner: 0, note: "" };
}

export default function MillGame({ cfg }: { cfg: MillConfig }) {
  const [g, setG] = useState(() => fresh(cfg));
  const adj = (i: number) => cfg.edges.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : []));
  const count = (b: number[], p: number) => b.filter((v) => v === p).length;
  const inLine = (b: number[], i: number) =>
    cfg.lines.some((l) => l.pts.includes(i) && l.pts.every((p) => b[p] === b[i]) && !(l.ext ?? []).some((p) => b[p] === b[i]));
  const placing = (s: State, p: number) => s.toPlace[p - 1] > 0;
  const canFly = (s: State, p: number) => !!cfg.fly && !placing(s, p) && count(s.board, p) === 3;
  const targets = (s: State, from: number) => {
    const p = s.board[from];
    const pool = canFly(s, p) ? s.board.map((_, i) => i) : adj(from);
    return pool.filter((i) => s.board[i] === 0);
  };
  const hasMove = (s: State, p: number) =>
    placing(s, p) ? s.board.includes(0) : s.board.some((v, i) => v === p && targets(s, i).length > 0);

  const endTurn = (s: State): State => {
    const next = 3 - s.turn;
    const t = { ...s, turn: next, selected: -1, removing: false, note: "" };
    const lost = (cfg.mode === "mill" && !placing(t, next) && count(t.board, next) + t.toPlace[next - 1] < 3) || !hasMove(t, next);
    if (lost) {
      finish(cfg.id, "win");
      return { ...t, winner: s.turn };
    }
    return t;
  };

  const afterPiece = (s: State, i: number, wasPlacing: boolean): State => {
    if (cfg.mode === "line" && inLine(s.board, i)) {
      finish(cfg.id, "win");
      return { ...s, winner: s.turn, selected: -1 };
    }
    if (cfg.mode === "mill" && inLine(s.board, i) && (!wasPlacing || cfg.captureWhilePlacing) && count(s.board, 3 - s.turn) > 0) {
      feedback("medium", sfx.score, "MILL!");
      return { ...s, removing: true, selected: -1, note: "Mill! Take one of their pieces." };
    }
    feedback("small", sfx.place);
    return endTurn(s);
  };

  const click = (i: number) => {
    if (g.winner) return;
    const me = g.turn, them = 3 - me;
    if (g.removing) {
      if (g.board[i] !== them) return;
      const all = g.board.flatMap((v, k) => (v === them ? [k] : []));
      if (cfg.protectMills && inLine(g.board, i) && !all.every((k) => inLine(g.board, k))) return setG({ ...g, note: "That piece is in a mill. Pick another." });
      const board = [...g.board];
      board[i] = 0;
      feedback("medium", sfx.down);
      return setG(endTurn({ ...g, board }));
    }
    if (placing(g, me)) {
      if (g.board[i] !== 0) return;
      const board = [...g.board];
      board[i] = me;
      if (cfg.noLinesWhilePlacing && inLine(board, i)) return setG({ ...g, note: "No lines of three while placing." });
      const toPlace: [number, number] = [...g.toPlace];
      toPlace[me - 1] -= 1;
      return setG(afterPiece({ ...g, board, toPlace }, i, true));
    }
    if (g.board[i] === me) return setG({ ...g, selected: i, note: "" });
    if (g.selected >= 0 && targets(g, g.selected).includes(i)) {
      const board = [...g.board];
      board[i] = me;
      board[g.selected] = 0;
      return setG(afterPiece({ ...g, board }, i, false));
    }
  };

  const hints = g.selected >= 0 ? targets(g, g.selected) : [];
  const name = (p: number) => (p === 1 ? <span className="pk">PINK</span> : <span className="cy">CYAN</span>);
  const status = g.winner ? <>{name(g.winner)} WINS!</>
    : g.removing ? <>{name(g.turn)}: REMOVE A PIECE</>
    : placing(g, g.turn) ? <>{name(g.turn)} PLACES ({g.toPlace[g.turn - 1]} left)</>
    : <>{name(g.turn)} MOVES{canFly(g, g.turn) ? " · CAN FLY" : ""}</>;

  return (
    <>
      <p className="status">{status}</p>
      {g.note && <p className="muted" style={{ textAlign: "center" }}>{g.note}</p>}
      <svg className={`mill-board ${cfg.grid ? "grid-board" : ""}`} viewBox="0 0 100 100">
        {cfg.edges.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={cfg.points[a][0]} y1={cfg.points[a][1]} x2={cfg.points[b][0]} y2={cfg.points[b][1]} />
        ))}
        {cfg.points.map(([x, y], i) => (
          <g key={i} onClick={() => click(i)} className="mill-pt" role="button" aria-label={`Point ${i + 1}: ${g.board[i] === 1 ? "pink" : g.board[i] === 2 ? "cyan" : "empty"}`}>
            <circle cx={x} cy={y} r={6} className="hit" />
            <circle cx={x} cy={y} r={1.8} className="dot" />
            {hints.includes(i) && <circle cx={x} cy={y} r={2.6} className="hint-dot" />}
            {g.board[i] > 0 && (
              <circle key={`${i}-${g.board[i]}`} cx={x} cy={y} r={4.4}
                className={`stone s${g.board[i]} ${g.selected === i ? "sel" : ""} ${g.removing && g.board[i] === 3 - g.turn ? "target" : ""}`} />
            )}
          </g>
        ))}
      </svg>
      <div className="row"><button onClick={() => setG(fresh(cfg))}>↻ Rematch</button></div>
    </>
  );
}

export const NineMensMorris = () => <MillGame cfg={MILLS["nine-mens-morris"]} />;
export const Morabaraba = () => <MillGame cfg={MILLS.morabaraba} />;
export const Achi = () => <MillGame cfg={MILLS.achi} />;
export const Tapatan = () => <MillGame cfg={MILLS.tapatan} />;
export const Dara = () => <MillGame cfg={MILLS.dara} />;
export const PongHauKi = () => <MillGame cfg={MILLS["pong-hau-ki"]} />;
