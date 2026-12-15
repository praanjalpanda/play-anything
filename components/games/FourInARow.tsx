"use client";

import { useState, type CSSProperties } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";

const W = 7, H = 6;
const fresh = () => ({ board: Array<number>(W * H).fill(0), turn: 1, winner: 0, draw: false });

function connects(board: number[], i: number) {
  const p = board[i], r = Math.floor(i / W), c = i % W;
  return [[0, 1], [1, 0], [1, 1], [1, -1]].some(([dr, dc]) => {
    let n = 1;
    for (const s of [1, -1]) {
      let rr = r + dr * s, cc = c + dc * s;
      while (rr >= 0 && rr < H && cc >= 0 && cc < W && board[rr * W + cc] === p) {
        n++;
        rr += dr * s;
        cc += dc * s;
      }
    }
    return n >= 4;
  });
}

export default function FourInARow() {
  const [g, setG] = useState(fresh);

  const drop = (c: number) => {
    if (g.winner || g.draw) return;
    let r = H - 1;
    while (r >= 0 && g.board[r * W + c]) r--;
    if (r < 0) return;
    const board = [...g.board];
    const i = r * W + c;
    board[i] = g.turn;
    if (connects(board, i)) {
      setG({ ...g, board, winner: g.turn });
      finish("four-in-a-row", "win");
    } else {
      const draw = board.every(Boolean);
      setG({ board, turn: 3 - g.turn, winner: 0, draw });
      if (draw) finish("four-in-a-row", "draw");
      else feedback("small", sfx.place);
    }
  };

  const name = (p: number) => (p === 1 ? <span className="pk">PINK</span> : <span className="gd">GOLD</span>);

  return (
    <>
      <p className="status">{g.winner ? <>{name(g.winner)} WINS!</> : g.draw ? "DRAW!" : <>{name(g.turn)} TO MOVE</>}</p>
      <div className="grid" style={{ gridTemplateColumns: `repeat(${W}, 1fr)`, width: "min(100%, 480px)" }}>
        {g.board.map((p, i) => (
          <button key={i} className="cell" onClick={() => drop(i % W)} aria-label={`column ${(i % W) + 1}`}>
            {p > 0 && <span className={`disc drop p${p}`} style={{ "--r": Math.floor(i / W) } as CSSProperties} />}
          </button>
        ))}
      </div>
      <div className="row"><button onClick={() => setG(fresh())}>↻ Rematch</button></div>
    </>
  );
}
