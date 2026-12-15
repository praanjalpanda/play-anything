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

// Board is a 10x10 unit SVG laid over the grid; (x, y) is a square's centre.
function centre(n: number): [number, number] {
  const row = Math.floor((n - 1) / 10), col = row % 2 === 0 ? (n - 1) % 10 : 9 - ((n - 1) % 10);
  return [col + 0.5, 9.5 - row];
}

const SNAKE_COLORS = ["#22c55e", "#f43f5e", "#a855f7", "#f59e0b", "#06b6d4", "#ec4899", "#84cc16", "#3b82f6"];

function Ladder({ from, to }: { from: number; to: number }) {
  const [x1, y1] = centre(from), [x2, y2] = centre(to);
  const len = Math.hypot(x2 - x1, y2 - y1);
  const nx = (-(y2 - y1) / len) * 0.2, ny = ((x2 - x1) / len) * 0.2;
  const rungs = Array.from({ length: Math.floor(len / 0.42) }, (_, i) => (i + 0.7) / Math.floor(len / 0.42 + 0.4));
  const at = (t: number, side: number) => [x1 + (x2 - x1) * t + nx * side, y1 + (y2 - y1) * t + ny * side];
  return (
    <g>
      {[-1, 1].map((side) => (
        <g key={side}>
          <line x1={x1 + nx * side} y1={y1 + ny * side} x2={x2 + nx * side} y2={y2 + ny * side} stroke="#5a3a12" strokeWidth={0.15} strokeLinecap="round" />
          <line x1={x1 + nx * side} y1={y1 + ny * side} x2={x2 + nx * side} y2={y2 + ny * side} stroke="#e0a85a" strokeWidth={0.08} strokeLinecap="round" />
        </g>
      ))}
      {rungs.map((t) => {
        const [ax, ay] = at(t, -1), [bx, by] = at(t, 1);
        return <line key={t} x1={ax} y1={ay} x2={bx} y2={by} stroke="#c98d3f" strokeWidth={0.07} strokeLinecap="round" />;
      })}
    </g>
  );
}

function Snake({ head, tail, color }: { head: number; tail: number; color: string }) {
  const [x1, y1] = centre(head), [x2, y2] = centre(tail);
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  const nx = -dy / len, ny = dx / len;
  const waves = Math.max(1.5, len / 1.8);
  const pts = Array.from({ length: 49 }, (_, i) => {
    const t = i / 48;
    const w = Math.sin(t * Math.PI * 2 * waves) * 0.3 * Math.min(1, t * 6);
    return `${(x1 + dx * t + nx * w).toFixed(3)} ${(y1 + dy * t + ny * w).toFixed(3)}`;
  });
  const d = `M${pts.join(" L")}`;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <g>
      <path d={d} fill="none" stroke="#0008" strokeWidth={0.36} strokeLinecap="round" strokeLinejoin="round" transform="translate(0.04 0.06)" />
      <path d={d} fill="none" stroke={color} strokeWidth={0.3} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#ffffff55" strokeWidth={0.1} strokeDasharray="0.12 0.16" strokeLinecap="round" />
      <g transform={`translate(${x1} ${y1}) rotate(${angle + 180})`}>
        <path d="M0.26 0 l0.14 -0.05 M0.26 0 l0.14 0.05" stroke="#ef4444" strokeWidth={0.035} strokeLinecap="round" />
        <ellipse cx={0} cy={0} rx={0.3} ry={0.22} fill={color} stroke="#0006" strokeWidth={0.03} />
        <circle cx={0.1} cy={-0.1} r={0.065} fill="#fff" />
        <circle cx={0.1} cy={0.1} r={0.065} fill="#fff" />
        <circle cx={0.12} cy={-0.1} r={0.032} fill="#000" />
        <circle cx={0.12} cy={0.1} r={0.032} fill="#000" />
      </g>
    </g>
  );
}

function BoardArt() {
  const jumps = Object.entries(JUMPS).map(([a, b]) => [+a, b]);
  return (
    <svg className="board-art" viewBox="0 0 10 10" aria-hidden>
      {jumps.filter(([a, b]) => b > a).map(([a, b]) => <Ladder key={a} from={a} to={b} />)}
      {jumps.filter(([a, b]) => b < a).map(([a, b], i) => <Snake key={a} head={a} tail={b} color={SNAKE_COLORS[i % SNAKE_COLORS.length]} />)}
    </svg>
  );
}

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
          <div key={n} className="sq">
            <span className="sq-num">{n}</span>
            <div className="tokens">
              {pos.map((p, k) => p === n && <span key={k} className={`tok p${k + 1}`}>{k + 1}</span>)}
            </div>
          </div>
        ))}
        <BoardArt />
      </div>
      <div className="row">
        <span className="muted">Waiting at start: {pos.map((p, k) => (p === 0 ? `P${k + 1}` : null)).filter(Boolean).join(", ") || "nobody"}</span>
        <button className="small" onClick={() => setCount(0)}>New game</button>
      </div>
    </>
  );
}
