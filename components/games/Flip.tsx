"use client";

import { useState } from "react";

const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];

function fresh() {
  const board = Array<number>(64).fill(0);
  board[27] = board[36] = 2;
  board[28] = board[35] = 1;
  return { board, turn: 1, note: "", over: false };
}

function flips(board: number[], i: number, p: number) {
  if (board[i]) return [];
  const out: number[] = [];
  const r0 = Math.floor(i / 8), c0 = i % 8;
  for (const [dr, dc] of DIRS) {
    const run: number[] = [];
    let r = r0 + dr, c = c0 + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === 3 - p) {
      run.push(r * 8 + c);
      r += dr;
      c += dc;
    }
    if (run.length && r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === p) out.push(...run);
  }
  return out;
}

const hasMove = (board: number[], p: number) => board.some((_, i) => flips(board, i, p).length > 0);
const name = (p: number) => (p === 1 ? "Black" : "White");

export default function Flip() {
  const [g, setG] = useState(fresh);

  const play = (i: number) => {
    if (g.over) return;
    const f = flips(g.board, i, g.turn);
    if (!f.length) return;
    const board = [...g.board];
    for (const k of [i, ...f]) board[k] = g.turn;
    const other = 3 - g.turn;
    if (hasMove(board, other)) setG({ board, turn: other, note: "", over: false });
    else if (hasMove(board, g.turn)) setG({ board, turn: g.turn, note: `${name(other)} has no move and passes.`, over: false });
    else setG({ board, turn: g.turn, note: "", over: true });
  };

  const black = g.board.filter((v) => v === 1).length;
  const white = g.board.filter((v) => v === 2).length;
  const result = black === white ? "Draw" : `${black > white ? "Black" : "White"} wins!`;

  return (
    <>
      <p className="status">Black {black} · White {white} — {g.over ? result : `${name(g.turn)} to move`}</p>
      {g.note && <p className="muted">{g.note}</p>}
      <div className="grid" style={{ gridTemplateColumns: "repeat(8, 1fr)", gap: 2 }}>
        {g.board.map((p, i) => (
          <button key={i} className="cell" style={{ borderRadius: 4, background: "#2b5d3a" }} onClick={() => play(i)}>
            {p ? <span className={`disc ${p === 1 ? "black" : "white"}`} /> : !g.over && flips(g.board, i, g.turn).length > 0 && <span className="hint" />}
          </button>
        ))}
      </div>
      <div className="row"><button onClick={() => setG(fresh())}>Restart</button></div>
    </>
  );
}
