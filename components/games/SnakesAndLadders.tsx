"use client";

import { useState } from "react";

const JUMPS: Record<number, number> = {
  4: 14, 9: 31, 20: 38, 28: 84, 40: 59, 51: 67, 63: 81, 71: 91,
  17: 7, 54: 34, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 99: 78,
};

const squares = Array.from({ length: 100 }, (_, k) => {
  const row = 9 - Math.floor(k / 10), col = k % 10;
  return row * 10 + (row % 2 === 0 ? col + 1 : 10 - col);
});

export default function SnakesAndLadders() {
  const [count, setCount] = useState(0);
  const [pos, setPos] = useState<number[]>([]);
  const [turn, setTurn] = useState(0);
  const [log, setLog] = useState("");
  const winner = pos.indexOf(100);

  const start = (n: number) => {
    setCount(n);
    setPos(Array(n).fill(0));
    setTurn(0);
    setLog("");
  };

  const roll = () => {
    const d = 1 + Math.floor(Math.random() * 6);
    const from = pos[turn];
    let to = from + d;
    let msg = `Player ${turn + 1} rolled ${d}`;
    if (to > 100) {
      to = from;
      msg += ", needs an exact roll";
    } else if (JUMPS[to]) {
      msg += JUMPS[to] > to ? `, ladder up to ${JUMPS[to]}!` : `, snake down to ${JUMPS[to]}`;
      to = JUMPS[to];
    }
    const next = [...pos];
    next[turn] = to;
    setPos(next);
    setLog(msg);
    if (to !== 100) setTurn((turn + 1) % count);
  };

  if (!count)
    return (
      <div className="box">
        <p>How many players?</p>
        <div className="row">{[2, 3, 4].map((n) => <button key={n} onClick={() => start(n)}>{n}</button>)}</div>
      </div>
    );

  return (
    <>
      <p className="status">
        {winner >= 0 ? `Player ${winner + 1} wins!` : <>Player {turn + 1}&apos;s turn <span className={`tok p${turn + 1}`} style={{ display: "inline-block" }} /></>}
      </p>
      <p className="muted">{log || "Roll to start."}</p>
      <div className="row">
        <button className="primary" onClick={roll} disabled={winner >= 0}>Roll dice</button>
        <button onClick={() => setCount(0)}>New game</button>
      </div>
      <div className="snake-board">
        {squares.map((n) => (
          <div key={n} className={`sq ${JUMPS[n] ? (JUMPS[n] > n ? "up" : "down") : ""}`}>
            {n}{JUMPS[n] ? ` ${JUMPS[n] > n ? "↑" : "↓"}${JUMPS[n]}` : ""}
            <div className="tokens">
              {pos.map((p, k) => p === n && <span key={k} className={`tok p${k + 1}`} />)}
            </div>
          </div>
        ))}
      </div>
      <p className="muted">Off the board: {pos.map((p, k) => (p === 0 ? `P${k + 1}` : null)).filter(Boolean).join(", ") || "nobody"}</p>
    </>
  );
}
