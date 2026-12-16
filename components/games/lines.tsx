"use client";

import { useState } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";

const who = (p: number) => (p === 1 ? <span className="pk">PINK</span> : <span className="cy">CYAN</span>);
const DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// points with even r+c carry diagonals, the rest only orthogonal lines
function dirsAt(r: number, c: number) { return (r + c) % 2 === 0 ? DIRS : DIRS.slice(0, 4); }

function LineBoard({ W, H, board, sel, marks, onClick }: { W: number; H: number; board: number[]; sel: number; marks: number[]; onClick: (i: number) => void }) {
  const x = (c: number) => 6 + (c * 88) / (W - 1);
  const sy = (r: number) => 6 + r * (88 / (W - 1));
  const lines: [number, number, number, number][] = [];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++)
    for (const [dr, dc] of dirsAt(r, c)) {
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < H && cc >= 0 && cc < W && (dr > 0 || (dr === 0 && dc > 0))) lines.push([c, r, cc, rr]);
    }
  return (
    <svg className="mill-board" viewBox={`0 0 100 ${12 + (H - 1) * (88 / (W - 1))}`}>
      {lines.map(([c1, r1, c2, r2], k) => <line key={k} x1={x(c1)} y1={sy(r1)} x2={x(c2)} y2={sy(r2)} />)}
      {board.map((v, i) => {
        const r = Math.floor(i / W), c = i % W;
        return (
          <g key={i} className="mill-pt" onClick={() => onClick(i)} role="button" aria-label={`Point ${r + 1}, ${c + 1}: ${v === 1 ? "pink" : v === 2 ? "cyan" : "empty"}`}>
            <circle cx={x(c)} cy={sy(r)} r={5} className="hit" />
            <circle cx={x(c)} cy={sy(r)} r={1.4} className="dot" />
            {marks.includes(i) && <circle cx={x(c)} cy={sy(r)} r={2.4} className="hint-dot" />}
            {v > 0 && <circle cx={x(c)} cy={sy(r)} r={3.6} className={`stone s${v} ${sel === i ? "sel" : ""}`} />}
          </g>
        );
      })}
    </svg>
  );
}

export function Alquerque() {
  const W = 5, H = 5;
  const fresh = () => ({ board: Array.from({ length: 25 }, (_, i): number => { const r = Math.floor(i / 5), c = i % 5; return r > 2 || (r === 2 && c > 2) ? 1 : r < 2 || (r === 2 && c < 2) ? 2 : 0; }), turn: 1, sel: -1, chain: -1, winner: 0 });
  const [g, setG] = useState(fresh);
  const opts = (b: number[], i: number, p: number, onlyJumps: boolean) => {
    const r = Math.floor(i / W), c = i % W, steps: number[] = [], jumps: number[][] = [];
    for (const [dr, dc] of dirsAt(r, c)) {
      const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
      if (r1 < 0 || r1 >= H || c1 < 0 || c1 >= W) continue;
      const forward = p === 1 ? dr <= 0 : dr >= 0;
      if (!b[r1 * W + c1] && forward && !onlyJumps) steps.push(r1 * W + c1);
      else if (b[r1 * W + c1] === 3 - p && r2 >= 0 && r2 < H && c2 >= 0 && c2 < W && !b[r2 * W + c2]) jumps.push([r2 * W + c2, r1 * W + c1]);
    }
    return { steps, jumps };
  };
  const targets = (i: number) => { const o = opts(g.board, i, g.turn, g.chain >= 0); return [...o.steps, ...o.jumps.map((j) => j[0])]; };
  const endTurn = (b: number[], p: number) => {
    const q = 3 - p;
    const stuck = !b.some((v, i) => v === q && (opts(b, i, q, false).steps.length || opts(b, i, q, false).jumps.length));
    if (stuck) { finish("alquerque", "win"); return setG({ board: b, turn: p, sel: -1, chain: -1, winner: p }); }
    setG({ board: b, turn: q, sel: -1, chain: -1, winner: 0 });
  };
  const click = (i: number) => {
    if (g.winner) return;
    if (g.board[i] === g.turn && g.chain < 0) return setG({ ...g, sel: i });
    if (g.sel < 0 || !targets(g.sel).includes(i)) return;
    const b = [...g.board];
    const jump = opts(b, g.sel, g.turn, false).jumps.find((j) => j[0] === i);
    b[i] = g.turn; b[g.sel] = 0;
    if (jump) {
      b[jump[1]] = 0;
      feedback("medium", sfx.score, "JUMP!");
      if (opts(b, i, g.turn, true).jumps.length) return setG({ ...g, board: b, sel: i, chain: i });
    } else feedback("small", sfx.place);
    endTurn(b, g.turn);
  };
  return (
    <>
      <p className="status">{g.winner ? <>{who(g.winner)} WINS!</> : <>{who(g.turn)} TO MOVE{g.chain >= 0 ? " · keep jumping or stop" : ""}</>}</p>
      <LineBoard W={W} H={H} board={g.board} sel={g.sel} marks={g.sel >= 0 ? targets(g.sel) : []} onClick={click} />
      <div className="row">
        {g.chain >= 0 && <button className="primary" onClick={() => endTurn(g.board, g.turn)}>End turn</button>}
        <button onClick={() => setG(fresh())}>↻ Rematch</button>
      </div>
    </>
  );
}

export function Fanorona() {
  const W = 9, H = 5;
  const MID = [1, 2, 1, 2, 0, 1, 2, 1, 2];
  const fresh = () => ({ board: Array.from({ length: 45 }, (_, i) => { const r = Math.floor(i / W); return r > 2 ? 1 : r < 2 ? 2 : MID[i % W]; }), turn: 1, sel: -1, chain: -1, lastDir: [0, 0], visited: [] as number[], choice: null as null | { to: number; dir: number[] }, winner: 0 });
  const [g, setG] = useState(fresh);
  const at = (r: number, c: number) => (r >= 0 && r < H && c >= 0 && c < W ? r * W + c : -1);
  const line = (b: number[], r: number, c: number, dr: number, dc: number, foe: number) => {
    const out: number[] = [];
    let k = at(r, c);
    while (k >= 0 && b[k] === foe) { out.push(k); r += dr; c += dc; k = at(r, c); }
    return out;
  };
  const moves = (b: number[], i: number, p: number, st = g) => {
    const r = Math.floor(i / W), c = i % W, foe = 3 - p, out: { to: number; dir: number[]; app: number[]; wd: number[] }[] = [];
    for (const [dr, dc] of dirsAt(r, c)) {
      const to = at(r + dr, c + dc);
      if (to < 0 || b[to]) continue;
      if (st.chain >= 0 && (st.visited.includes(to) || (dr === st.lastDir[0] && dc === st.lastDir[1]))) continue;
      out.push({ to, dir: [dr, dc], app: line(b, r + 2 * dr, c + 2 * dc, dr, dc, foe), wd: line(b, r - dr, c - dc, -dr, -dc, foe) });
    }
    return out;
  };
  const captureExists = (b: number[], p: number) => b.some((v, i) => v === p && moves(b, i, p, { ...g, chain: -1 }).some((m) => m.app.length || m.wd.length));
  const legal = (i: number) => {
    const ms = moves(g.board, i, g.turn);
    return g.chain >= 0 || captureExists(g.board, g.turn) ? ms.filter((m) => m.app.length || m.wd.length) : ms;
  };
  const endTurn = (b: number[]) => {
    const q = 3 - g.turn;
    if (!b.includes(q)) { finish("fanorona", "win"); return setG({ ...fresh(), board: b, turn: g.turn, winner: g.turn }); }
    setG({ ...fresh(), board: b, turn: q });
  };
  const apply = (to: number, dir: number[], take: number[]) => {
    const b = [...g.board];
    b[to] = g.turn; b[g.sel] = 0;
    take.forEach((k) => (b[k] = 0));
    if (!take.length) { feedback("small", sfx.place); return endTurn(b); }
    feedback("medium", sfx.score, `+${take.length}`);
    const next = { ...g, board: b, sel: to, chain: to, lastDir: dir, visited: [...g.visited, g.sel], choice: null };
    if (!b.includes(3 - g.turn)) return endTurn(b);
    const more = moves(b, to, g.turn, next).some((m) => m.app.length || m.wd.length);
    if (more) return setG(next);
    endTurn(b);
  };
  const click = (i: number) => {
    if (g.winner || g.choice) return;
    if (g.board[i] === g.turn && g.chain < 0) return setG({ ...g, sel: i });
    const m = g.sel >= 0 ? legal(g.sel).find((x) => x.to === i) : undefined;
    if (!m) return;
    if (m.app.length && m.wd.length) return setG({ ...g, choice: { to: i, dir: m.dir } });
    apply(i, m.dir, m.app.length ? m.app : m.wd);
  };
  const pending = g.choice ? legal(g.sel).find((x) => x.to === g.choice!.to) : undefined;
  return (
    <>
      <p className="status">{g.winner ? <>{who(g.winner)} WINS!</> : <>{who(g.turn)} TO MOVE{captureExists(g.board, g.turn) && g.chain < 0 ? " · must capture" : g.chain >= 0 ? " · keep capturing or stop" : ""}</>}</p>
      <LineBoard W={W} H={H} board={g.board} sel={g.sel} marks={g.sel >= 0 ? legal(g.sel).map((m) => m.to) : []} onClick={click} />
      <div className="row">
        {pending && <>
          <button className="primary" onClick={() => apply(pending.to, pending.dir, pending.app)}>Capture by approach ({pending.app.length})</button>
          <button className="primary" onClick={() => apply(pending.to, pending.dir, pending.wd)}>Capture by withdrawal ({pending.wd.length})</button>
        </>}
        {g.chain >= 0 && <button onClick={() => endTurn(g.board)}>End turn</button>}
        <button onClick={() => setG(fresh())}>↻ Rematch</button>
      </div>
    </>
  );
}
