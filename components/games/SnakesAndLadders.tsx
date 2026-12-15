"use client";

import { useState } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";

const JUMPS: Record<number, number> = {
  4: 14, 9: 31, 20: 38, 28: 84, 40: 59, 51: 67, 63: 81, 71: 91,
  17: 7, 54: 34, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 99: 78,
};

const squares = Array.from({ length: 100 }, (_, k) => {
  const row = 9 - Math.floor(k / 10), col = k % 10;
  return row * 10 + (row % 2 === 0 ? col + 1 : 10 - col);
});

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const d6 = () => 1 + Math.floor(Math.random() * 6);

export default function SnakesAndLadders() {
  const [count, setCount] = useState(0);
  const [pos, setPos] = useState<number[]>([]);
  const [turn, setTurn] = useState(0);
  const [log, setLog] = useState("");
  const [face, setFace] = useState(1);
  const [rolling, setRolling] = useState(false);
  const winner = pos.indexOf(100);

  const start = (n: number) => {
    setCount(n);
    setPos(Array(n).fill(0));
    setTurn(0);
    setLog("");
  };

  const land = (d: number) => {
    const from = pos[turn];
    let to = from + d;
    let msg = `P${turn + 1} rolled ${d}`;
    if (to > 100) {
      to = from;
      msg += ", needs an exact roll";
      feedback("small", sfx.place);
    } else if (JUMPS[to]) {
      const up = JUMPS[to] > to;
      msg += up ? `, LADDER up to ${JUMPS[to]}!` : `, SNAKE! down to ${JUMPS[to]}`;
      feedback("medium", up ? sfx.up : sfx.down, `${up ? "+" : ""}${JUMPS[to] - to}`);
      to = JUMPS[to];
    } else feedback("small", sfx.place);
    const next = [...pos];
    next[turn] = to;
    setPos(next);
    setLog(msg);
    if (to === 100) finish("snakes-and-ladders", "win");
    else setTurn((turn + 1) % count);
  };

  const roll = () => {
    setRolling(true);
    let n = 0;
    const t = setInterval(() => {
      setFace(d6());
      sfx.tick();
      if (++n < 9) return;
      clearInterval(t);
      const d = d6();
      setFace(d);
      setRolling(false);
      land(d);
    }, 70);
  };

  if (!count)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="huge">HOW MANY PLAYERS?</p>
        <div className="row">{[2, 3, 4].map((n) => <button key={n} className="primary xl" onClick={() => start(n)}>{n}</button>)}</div>
      </div>
    );

  return (
    <>
      <p className="status">
        {winner >= 0 ? `PLAYER ${winner + 1} WINS!` : <>PLAYER {turn + 1}&apos;S TURN <span className={`tok p${turn + 1}`}>{turn + 1}</span></>}
      </p>
      <div className="dice-row">
        <div className={`die ${rolling ? "rolling" : ""}`}>
          {Array.from({ length: 9 }, (_, k) => <i key={k} className={PIPS[face].includes(k) ? "on" : ""} />)}
        </div>
        <button className="primary xl" onClick={roll} disabled={rolling || winner >= 0}>ROLL!</button>
      </div>
      <p className="muted" style={{ textAlign: "center" }}>{log || "Roll to start. Exact roll needed to land on 100."}</p>
      <div className="snake-board">
        {squares.map((n) => (
          <div key={n} className={`sq ${JUMPS[n] ? (JUMPS[n] > n ? "up" : "down") : ""}`}>
            {n}{JUMPS[n] ? ` ${JUMPS[n] > n ? "↑" : "↓"}${JUMPS[n]}` : ""}
            <div className="tokens">
              {pos.map((p, k) => p === n && <span key={k} className={`tok p${k + 1}`}>{k + 1}</span>)}
            </div>
          </div>
        ))}
      </div>
      <div className="row">
        <span className="muted">Waiting at start: {pos.map((p, k) => (p === 0 ? `P${k + 1}` : null)).filter(Boolean).join(", ") || "nobody"}</span>
        <button className="small" onClick={() => setCount(0)}>New game</button>
      </div>
    </>
  );
}
