"use client";

import { useState } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const empty = () => Array<string>(9).fill("");
const lineOf = (b: string[]) => LINES.find(([x, y, z]) => b[x] && b[x] === b[y] && b[x] === b[z]);

export default function TicTacToe() {
  const [board, setBoard] = useState(empty);
  const line = lineOf(board);
  const filled = board.filter(Boolean).length;
  const turn = filled % 2 ? "O" : "X";

  const play = (i: number) => {
    if (board[i] || line) return;
    const next = [...board];
    next[i] = turn;
    setBoard(next);
    if (lineOf(next)) finish("tic-tac-toe", "win");
    else if (next.every(Boolean)) finish("tic-tac-toe", "draw");
    else feedback("small", sfx.place);
  };

  const who = (m: string) => <span className={m === "X" ? "pk" : "cy"}>{m}</span>;

  return (
    <>
      <p className="status">
        {line ? <>{who(board[line[0]])} WINS!</> : filled === 9 ? "DRAW!" : <>{who(turn)} TO MOVE</>}
      </p>
      <div className="grid" style={{ gridTemplateColumns: "repeat(3, 1fr)", width: "min(100%, 460px)" }}>
        {board.map((v, i) => (
          <button key={i} className={`cell ${line?.includes(i) ? "win" : ""}`} onClick={() => play(i)} aria-label={`Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}: ${v || "empty"}`}>
            {v && <span className={`mark ${v.toLowerCase()}`}>{v}</span>}
          </button>
        ))}
      </div>
      <div className="row"><button onClick={() => setBoard(empty())}>↻ Rematch</button></div>
    </>
  );
}
