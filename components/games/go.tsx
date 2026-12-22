"use client";

import { useState } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";

const N = 9, KOMI = 6.5;
const nb = (i: number) => {
  const r = Math.floor(i / N), c = i % N;
  return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && a < N && b >= 0 && b < N).map(([a, b]) => a * N + b);
};
function group(b: number[], i: number) {
  const color = b[i], stones = new Set([i]), libs = new Set<number>(), stack = [i];
  while (stack.length) for (const k of nb(stack.pop()!)) {
    if (!b[k]) libs.add(k);
    else if (b[k] === color && !stones.has(k)) { stones.add(k); stack.push(k); }
  }
  return { stones, libs };
}
function score(b: number[]) {
  const s = [0, 0, 0];
  b.forEach((v) => v && s[v]++);
  const seen = new Set<number>();
  b.forEach((v, i) => {
    if (v || seen.has(i)) return;
    const region = [i], borders = new Set<number>();
    seen.add(i);
    for (let k = 0; k < region.length; k++) for (const n of nb(region[k])) {
      if (b[n]) borders.add(b[n]);
      else if (!seen.has(n)) { seen.add(n); region.push(n); }
    }
    if (borders.size === 1) s[[...borders][0]] += region.length;
  });
  return { black: s[1], white: s[2] + KOMI };
}

export default function Go() {
  const fresh = () => ({ board: Array<number>(N * N).fill(0), prev: "", turn: 1, passes: 0, caps: [0, 0], note: "", over: false });
  const [g, setG] = useState(fresh);
  const name = g.turn === 1 ? "BLACK" : "WHITE";

  const play = (i: number) => {
    if (g.over || g.board[i]) return;
    const b = [...g.board];
    b[i] = g.turn;
    let taken = 0;
    for (const k of nb(i)) if (b[k] === 3 - g.turn) {
      const grp = group(b, k);
      if (!grp.libs.size) grp.stones.forEach((s) => { b[s] = 0; taken++; });
    }
    if (!group(b, i).libs.size) return setG({ ...g, note: "Suicide isn't allowed." });
    if (b.join() === g.prev) return setG({ ...g, note: "Ko: you can't recreate the last position yet." });
    const caps = [...g.caps];
    caps[g.turn - 1] += taken;
    feedback(taken ? "medium" : "small", taken ? sfx.score : sfx.place, taken ? `+${taken}` : undefined);
    setG({ board: b, prev: g.board.join(), turn: 3 - g.turn, passes: 0, caps, note: "", over: false });
  };
  const pass = () => {
    if (g.passes + 1 >= 2) {
      finish("go", "win");
      return setG({ ...g, passes: 2, over: true });
    }
    setG({ ...g, turn: 3 - g.turn, passes: g.passes + 1, prev: g.board.join(), note: `${name} passed.` });
  };

  const sc = score(g.board);
  return (
    <>
      <p className="status">
        {g.over ? `${sc.black > sc.white ? "BLACK" : "WHITE"} WINS ${Math.max(sc.black, sc.white)}–${Math.min(sc.black, sc.white)}` : `${name} TO PLAY · captures B${g.caps[0]} W${g.caps[1]}`}
      </p>
      {g.note && <p className="muted" style={{ textAlign: "center" }}>{g.note}</p>}
      <div className="go-board" style={{ gridTemplateColumns: `repeat(${N}, 1fr)`, width: "min(100%, 520px)" }}>
        {g.board.map((v, i) => (
          <button key={i} className="go-pt" onClick={() => play(i)} aria-label={`Row ${Math.floor(i / N) + 1}, column ${(i % N) + 1}`}>
            {v > 0 && <span className={`stone-dom ${v === 1 ? "go-black" : "go-white"}`} />}
          </button>
        ))}
      </div>
      <div className="row">
        <button className="primary" onClick={pass} disabled={g.over}>Pass</button>
        <button onClick={() => setG(fresh())}>↻ New game</button>
      </div>
      <p className="muted" style={{ textAlign: "center" }}>Area scoring: stones plus surrounded empty points. White gets {KOMI} komi. Capture dead stones before you pass, every stone left on the board counts.</p>
    </>
  );
}
