"use client";

import { useState } from "react";

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const empty = () => Array<string>(9).fill("");

export default function TicTacToe() {
  const [board, setBoard] = useState(empty);
  const line = LINES.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]);
  const filled = board.filter(Boolean).length;
  const turn = filled % 2 ? "O" : "X";

  const play = (i: number) => {
    if (board[i] || line) return;
    const next = [...board];
    next[i] = turn;
    setBoard(next);
  };

  return (
    <>
      <p className="status">{line ? `${board[line[0]]} wins!` : filled === 9 ? "Draw" : `${turn} to move`}</p>
      <div className="grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        {board.map((v, i) => (
          <button key={i} className="cell" onClick={() => play(i)}>{v}</button>
        ))}
      </div>
      <div className="row"><button onClick={() => setBoard(empty())}>Restart</button></div>
    </>
  );
}
