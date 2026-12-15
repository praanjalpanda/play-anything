"use client";

import { useState } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";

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
const count = (board: number[], p: number) => board.filter((v) => v === p).length;
const name = (p: number) => (p === 1 ? "BLACK" : "WHITE");
const juice = (flipped: number) =>
  flipped >= 4 ? feedback("medium", sfx.flip, `+${flipped}`) : feedback("small", sfx.flip);

export default function Flip() {
  const [g, setG] = useState(fresh);

  const play = (i: number) => {
    if (g.over) return;
    const f = flips(g.board, i, g.turn);
    if (!f.length) return;
    const board = [...g.board];
    for (const k of [i, ...f]) board[k] = g.turn;
    const other = 3 - g.turn;
    if (hasMove(board, other)) {
      setG({ board, turn: other, note: "", over: false });
      juice(f.length);
    } else if (hasMove(board, g.turn)) {
      setG({ board, turn: g.turn, note: `${name(other)} has no move and passes.`, over: false });
      juice(f.length);
    } else {
      setG({ board, turn: g.turn, note: "", over: true });
      finish("flip", count(board, 1) === count(board, 2) ? "draw" : "win");
    }
  };

  const black = count(g.board, 1), white = count(g.board, 2);

  return (
    <>
      <div className="teams">
        <div className={`team ${!g.over && g.turn === 1 ? "on" : ""}`}>BLACK<b>{black}</b></div>
        <div className={`team ${!g.over && g.turn === 2 ? "on" : ""}`}>WHITE<b>{white}</b></div>
      </div>
      {g.over && <p className="status">{black === white ? "DRAW!" : `${black > white ? "BLACK" : "WHITE"} WINS!`}</p>}
      {g.note && <p className="muted" style={{ textAlign: "center" }}>{g.note}</p>}
      <div className="grid felt" style={{ gridTemplateColumns: "repeat(8, 1fr)", gap: 3, width: "min(100%, 480px)" }}>
        {g.board.map((p, i) => (
          <button key={i} className="cell" onClick={() => play(i)} aria-label={`Row ${Math.floor(i / 8) + 1}, column ${(i % 8) + 1}: ${p ? name(p).toLowerCase() : flips(g.board, i, g.turn).length ? "empty, valid move" : "empty"}`}>
            {p ? (
              <span key={p} className={`disc flipdisc ${p === 1 ? "black" : "white"}`} />
            ) : (
              !g.over && flips(g.board, i, g.turn).length > 0 && <span className="hint" />
            )}
          </button>
        ))}
      </div>
      <div className="row"><button onClick={() => setG(fresh())}>↻ Rematch</button></div>
    </>
  );
}
