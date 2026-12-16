"use client";

import { useState, type ReactNode } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";

const who = (p: number) => (p === 1 ? <span className="pk">PINK</span> : <span className="cy">CYAN</span>);
const rc = (i: number, n: number) => [Math.floor(i / n), i % n];

export function SquareBoard({ n, cell, onClick, marks, sel, light, label }: {
  n: number; cell: (i: number) => ReactNode; onClick: (i: number) => void; marks: number[]; sel: number;
  light?: (i: number) => boolean; label: (i: number) => string;
}) {
  return (
    <div className="sq-board" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
      {Array.from({ length: n * n }, (_, i) => {
        const [r, c] = rc(i, n);
        return (
          <button key={i} className={`sq-cell ${(light ? light(i) : (r + c) % 2 === 0) ? "lite" : ""} ${sel === i ? "sel" : ""}`} onClick={() => onClick(i)} aria-label={label(i)}>
            {cell(i)}
            {marks.includes(i) && <span className="hint" />}
          </button>
        );
      })}
    </div>
  );
}

const Piece = ({ p, king }: { p: number; king?: boolean }) => <span className={`disc ${p === 1 ? "p1" : "p2"} ${king ? "king" : ""}`}>{king ? "♛" : ""}</span>;

export function Checkers() {
  const N = 8;
  const fresh = () => ({
    board: Array.from({ length: 64 }, (_, i) => { const [r, c] = rc(i, N); return (r + c) % 2 === 1 ? (r < 3 ? 2 : r > 4 ? 1 : 0) : 0; }),
    turn: 1, sel: -1, chain: -1, winner: 0,
  });
  const [g, setG] = useState(fresh);
  const owner = (v: number) => (v === 1 || v === 3 ? 1 : v ? 2 : 0);
  const king = (v: number) => v > 2;
  const movesFrom = (b: number[], i: number) => {
    const v = b[i], p = owner(v), [r, c] = rc(i, N), steps: number[] = [], jumps: number[][] = [];
    const dirs = king(v) ? [-1, 1] : [p === 1 ? -1 : 1];
    for (const dr of dirs) for (const dc of [-1, 1]) {
      const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
      if (r1 < 0 || r1 >= N || c1 < 0 || c1 >= N) continue;
      if (!b[r1 * N + c1]) steps.push(r1 * N + c1);
      else if (owner(b[r1 * N + c1]) === 3 - p && r2 >= 0 && r2 < N && c2 >= 0 && c2 < N && !b[r2 * N + c2]) jumps.push([r2 * N + c2, r1 * N + c1]);
    }
    return { steps, jumps };
  };
  const mustJump = (b: number[], p: number) => b.some((v, i) => owner(v) === p && movesFrom(b, i).jumps.length > 0);
  const legal = (b: number[], i: number, p: number, chain: number) => {
    if (owner(b[i]) !== p || (chain >= 0 && chain !== i)) return [];
    const m = movesFrom(b, i);
    return chain >= 0 || mustJump(b, p) ? m.jumps.map((j) => j[0]) : m.steps;
  };
  const anyMove = (b: number[], p: number) => b.some((_, i) => legal(b, i, p, -1).length > 0);

  const click = (i: number) => {
    if (g.winner) return;
    if (owner(g.board[i]) === g.turn && g.chain < 0) return setG({ ...g, sel: i });
    if (g.sel < 0 || !legal(g.board, g.sel, g.turn, g.chain).includes(i)) return;
    const b = [...g.board];
    const jump = movesFrom(b, g.sel).jumps.find((j) => j[0] === i);
    b[i] = b[g.sel];
    b[g.sel] = 0;
    if (jump) b[jump[1]] = 0;
    const [r] = rc(i, N);
    const promoted = !king(b[i]) && ((g.turn === 1 && r === 0) || (g.turn === 2 && r === N - 1));
    if (promoted) b[i] += 2;
    if (jump && !promoted && movesFrom(b, i).jumps.length) {
      feedback("medium", sfx.score, "JUMP!");
      return setG({ ...g, board: b, sel: i, chain: i });
    }
    const next = 3 - g.turn;
    if (!anyMove(b, next)) { finish("checkers", "win"); return setG({ board: b, turn: g.turn, sel: -1, chain: -1, winner: g.turn }); }
    feedback(jump ? "medium" : "small", jump ? sfx.score : sfx.place);
    setG({ board: b, turn: next, sel: -1, chain: -1, winner: 0 });
  };

  return (
    <>
      <p className="status">{g.winner ? <>{who(g.winner)} WINS!</> : <>{who(g.turn)} TO MOVE{mustJump(g.board, g.turn) ? " · must capture" : ""}</>}</p>
      <SquareBoard n={N} sel={g.sel} marks={g.sel >= 0 ? legal(g.board, g.sel, g.turn, g.chain) : []} onClick={click}
        cell={(i) => g.board[i] ? <Piece p={owner(g.board[i])} king={king(g.board[i])} /> : null}
        label={(i) => `Square ${i + 1}`} />
      <div className="row"><button onClick={() => setG(fresh())}>↻ Rematch</button></div>
    </>
  );
}

function CornerRace({ id, homes, dirs }: { id: string; homes: [number[], number[]]; dirs: number[][] }) {
  const N = 8;
  const fresh = () => ({ board: Array.from({ length: 64 }, (_, i): number => (homes[0].includes(i) ? 1 : homes[1].includes(i) ? 2 : 0)), turn: 1, sel: -1, winner: 0 });
  const [g, setG] = useState(fresh);
  const reach = (b: number[], from: number) => {
    const [r, c] = rc(from, N), out = new Set<number>();
    for (const [dr, dc] of dirs) {
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < N && cc >= 0 && cc < N && !b[rr * N + cc]) out.add(rr * N + cc);
    }
    const seen = new Set([from]), stack = [from];
    while (stack.length) {
      const [r0, c0] = rc(stack.pop()!, N);
      for (const [dr, dc] of dirs) {
        const r1 = r0 + dr, c1 = c0 + dc, r2 = r0 + 2 * dr, c2 = c0 + 2 * dc;
        if (r2 < 0 || r2 >= N || c2 < 0 || c2 >= N || !b[r1 * N + c1] || b[r2 * N + c2]) continue;
        const k = r2 * N + c2;
        if (!seen.has(k)) { seen.add(k); out.add(k); stack.push(k); }
      }
    }
    return [...out];
  };
  const click = (i: number) => {
    if (g.winner) return;
    if (g.board[i] === g.turn) return setG({ ...g, sel: i });
    if (g.sel < 0 || !reach(g.board, g.sel).includes(i)) return;
    const b = [...g.board];
    b[i] = g.turn;
    b[g.sel] = 0;
    if (homes[2 - g.turn].every((k) => b[k] === g.turn)) { finish(id, "win"); return setG({ board: b, turn: g.turn, sel: -1, winner: g.turn }); }
    feedback("small", sfx.place);
    setG({ board: b, turn: 3 - g.turn, sel: -1, winner: 0 });
  };
  return (
    <>
      <p className="status">{g.winner ? <>{who(g.winner)} WINS!</> : <>{who(g.turn)} TO MOVE · fill the opposite corner</>}</p>
      <SquareBoard n={N} sel={g.sel} marks={g.sel >= 0 ? reach(g.board, g.sel) : []} onClick={click}
        light={(i) => homes[0].includes(i) || homes[1].includes(i)}
        cell={(i) => g.board[i] ? <Piece p={g.board[i]} /> : null} label={(i) => `Square ${i + 1}`} />
      <div className="row"><button onClick={() => setG(fresh())}>↻ Rematch</button></div>
    </>
  );
}

const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ALL8 = [...ORTHO, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const cells = (f: (r: number, c: number) => boolean) => Array.from({ length: 64 }, (_, i) => i).filter((i) => f(Math.floor(i / 8), i % 8));
export const Ugolki = () => <CornerRace id="ugolki" dirs={ORTHO} homes={[cells((r, c) => r > 4 && c < 3), cells((r, c) => r < 3 && c > 4)]} />;
export const Halma = () => <CornerRace id="halma" dirs={ALL8} homes={[cells((r, c) => 7 - r + c <= 3), cells((r, c) => r + 7 - c <= 3)]} />;

export function Tablut() {
  const N = 9, THRONE = 40;
  const fresh = () => {
    const board = Array(81).fill(0);
    for (const [r, c] of [[0, 3], [0, 4], [0, 5], [1, 4]]) for (const [rr, cc] of [[r, c], [c, 8 - r], [8 - r, 8 - c], [8 - c, r]]) board[rr * N + cc] = 1;
    for (const [r, c] of [[2, 4], [3, 4], [5, 4], [6, 4], [4, 2], [4, 3], [4, 5], [4, 6]]) board[r * N + c] = 2;
    board[THRONE] = 3;
    return { board, turn: 1, sel: -1, winner: 0, note: "" };
  };
  const [g, setG] = useState(fresh);
  const side = (v: number) => (v === 1 ? 1 : v ? 2 : 0);
  const targets = (b: number[], i: number) => {
    const [r, c] = rc(i, N), out: number[] = [];
    for (const [dr, dc] of ORTHO) {
      let rr = r + dr, cc = c + dc;
      while (rr >= 0 && rr < N && cc >= 0 && cc < N && !b[rr * N + cc]) {
        if (rr * N + cc !== THRONE || b[i] === 3) out.push(rr * N + cc);
        else break;
        rr += dr; cc += dc;
      }
    }
    return out;
  };
  const hostile = (b: number[], k: number, p: number) => side(b[k]) === p || (k === THRONE && !b[k]);
  const click = (i: number) => {
    if (g.winner) return;
    if (side(g.board[i]) === g.turn) return setG({ ...g, sel: i });
    if (g.sel < 0 || !targets(g.board, g.sel).includes(i)) return;
    const b = [...g.board];
    b[i] = b[g.sel]; b[g.sel] = 0;
    const [r, c] = rc(i, N);
    let caught = 0, kingTaken = false;
    for (const [dr, dc] of ORTHO) {
      const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
      if (r2 < 0 || r2 >= N || c2 < 0 || c2 >= N || r1 < 0 || r1 >= N || c1 < 0 || c1 >= N) continue;
      const k = r1 * N + c1;
      if (b[k] && b[k] !== 3 && side(b[k]) === 3 - g.turn && hostile(b, r2 * N + c2, g.turn)) { b[k] = 0; caught++; }
    }
    const kingAt = b.indexOf(3);
    if (g.turn === 1 && kingAt >= 0) {
      const [kr, kc] = rc(kingAt, N);
      const around = ORTHO.map(([dr, dc]) => [kr + dr, kc + dc]).filter(([rr, cc]) => rr >= 0 && rr < N && cc >= 0 && cc < N).map(([rr, cc]) => rr * N + cc);
      kingTaken = around.length === 4 && around.every((k) => b[k] === 1 || (k === THRONE && !b[k]));
    }
    const [kr, kc] = rc(b.indexOf(3), N);
    const escaped = kr === 0 || kc === 0 || kr === N - 1 || kc === N - 1;
    if (kingTaken || escaped) { finish("tablut", "win"); return setG({ board: b, turn: g.turn, sel: -1, winner: kingTaken ? 1 : 2, note: kingTaken ? "The king is surrounded." : "The king escaped!" }); }
    feedback(caught ? "medium" : "small", caught ? sfx.score : sfx.place, caught ? `+${caught}` : undefined);
    setG({ board: b, turn: 3 - g.turn, sel: -1, winner: 0, note: "" });
  };
  const name = (p: number) => (p === 1 ? <span className="cy">ATTACKERS</span> : <span className="pk">DEFENDERS</span>);
  return (
    <>
      <p className="status">{g.winner ? <>{name(g.winner)} WIN! {g.note}</> : <>{name(g.turn)} TO MOVE</>}</p>
      <SquareBoard n={N} sel={g.sel} marks={g.sel >= 0 ? targets(g.board, g.sel) : []} onClick={click}
        light={(i) => i === THRONE || [0, 8, 72, 80].includes(i)}
        cell={(i) => g.board[i] === 3 ? <span className="disc p1 king">♛</span> : g.board[i] ? <Piece p={g.board[i] === 1 ? 2 : 1} /> : null}
        label={(i) => `Square ${i + 1}`} />
      <div className="row"><button onClick={() => setG(fresh())}>↻ Rematch</button></div>
    </>
  );
}
