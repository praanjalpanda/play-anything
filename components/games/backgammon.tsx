"use client";

import { useState } from "react";
import { Die } from "./dice";
import { feedback, finish, sfx } from "@/lib/arcade";

// points[i] > 0 = pink checkers, < 0 = cyan. Pink moves 23 → 0 and bears off below 0, cyan moves 0 → 23 and bears off above 23.
type S = { pts: number[]; bar: [number, number]; off: [number, number]; turn: 1 | 2; dice: number[]; sel: number | "bar" | null; winner: number };
const start = (): S => {
  const pts = Array(24).fill(0);
  pts[23] = 2; pts[12] = 5; pts[7] = 3; pts[5] = 5;
  pts[0] = -2; pts[11] = -5; pts[16] = -3; pts[18] = -5;
  return { pts, bar: [0, 0], off: [0, 0], turn: 1, dice: [], sel: null, winner: 0 };
};
const mine = (s: S, i: number) => (s.turn === 1 ? s.pts[i] > 0 : s.pts[i] < 0);
const count = (s: S, i: number) => Math.abs(s.pts[i]);
const home = (s: S) => {
  const onBoard = s.pts.reduce((a, v, i) => a + ((s.turn === 1 ? v > 0 && i > 5 : v < 0 && i < 18) ? Math.abs(v) : 0), 0);
  return onBoard === 0 && s.bar[s.turn - 1] === 0;
};

function dest(s: S, from: number | "bar", d: number): number | "off" | null {
  const dir = s.turn === 1 ? -1 : 1;
  const src = from === "bar" ? (s.turn === 1 ? 24 : -1) : from;
  const to = src + dir * d;
  if (to < 0 || to > 23) {
    if (from === "bar" || !home(s)) return null;
    const exact = s.turn === 1 ? to === -1 : to === 24;
    const furthest = s.turn === 1 ? !s.pts.some((v, i) => v > 0 && i > (src as number)) : !s.pts.some((v, i) => v < 0 && i < (src as number));
    return exact || furthest ? "off" : null;
  }
  const v = s.pts[to];
  return (s.turn === 1 ? v >= -1 : v <= 1) ? to : null;
}
function options(s: S, from: number | "bar") {
  if (s.bar[s.turn - 1] && from !== "bar") return [];
  return [...new Set(s.dice)].flatMap((d) => { const t = dest(s, from, d); return t === null ? [] : [{ d, t }]; });
}
const anyMove = (s: S) => (s.bar[s.turn - 1] ? options(s, "bar").length > 0 : s.pts.some((_, i) => mine(s, i) && options(s, i).length > 0));

export default function Backgammon() {
  const [s, setS] = useState(start);
  const roll = () => {
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
    const st = { ...s, dice: a === b ? [a, a, a, a] : [a, b], sel: null };
    feedback("small", sfx.tick);
    setS(anyMove(st) ? st : { ...st, dice: [] , turn: s.turn === 1 ? 2 : 1 });
  };
  const move = (to: number | "off", d: number) => {
    const pts = [...s.pts], bar: [number, number] = [...s.bar], off: [number, number] = [...s.off], sign = s.turn === 1 ? 1 : -1;
    if (s.sel === "bar") bar[s.turn - 1]--; else pts[s.sel as number] -= sign;
    let hit = false;
    if (to === "off") off[s.turn - 1]++;
    else {
      if (pts[to] === -sign) { pts[to] = 0; bar[2 - s.turn]++; hit = true; }
      pts[to] += sign;
    }
    const dice = [...s.dice];
    dice.splice(dice.indexOf(d), 1);
    if (off[s.turn - 1] === 15) { finish("backgammon", "win"); return setS({ ...s, pts, bar, off, dice: [], sel: null, winner: s.turn }); }
    feedback(hit ? "medium" : "small", hit ? sfx.down : sfx.place, hit ? "HIT!" : to === "off" ? "OFF" : undefined);
    const st: S = { ...s, pts, bar, off, dice, sel: null };
    setS(dice.length && anyMove(st) ? st : { ...st, dice: [], turn: s.turn === 1 ? 2 : 1 });
  };
  const opts = s.sel !== null ? options(s, s.sel) : [];
  const target = (i: number | "off") => opts.find((o) => o.t === i);
  const pick = (i: number) => {
    const t = target(i);
    if (t) return move(i, t.d);
    if (s.dice.length && mine(s, i) && !s.bar[s.turn - 1]) setS({ ...s, sel: i });
  };
  const point = (i: number) => (
    <button key={i} className={`bg-point ${i % 2 ? "odd" : ""} ${s.sel === i ? "sel" : ""} ${target(i) ? "live" : ""}`} onClick={() => pick(i)} aria-label={`Point ${24 - i}: ${count(s, i) ? `${count(s, i)} ${s.pts[i] > 0 ? "pink" : "cyan"}` : "empty"}`}>
      {Array.from({ length: Math.min(count(s, i), 5) }, (_, k) => <span key={k} className={`disc ${s.pts[i] > 0 ? "p1" : "p2"}`}>{k === 4 && count(s, i) > 5 ? count(s, i) : ""}</span>)}
    </button>
  );
  const name = s.turn === 1 ? <span className="pk">PINK</span> : <span className="cy">CYAN</span>;

  return (
    <>
      <p className="status">{s.winner ? <>{s.winner === 1 ? <span className="pk">PINK</span> : <span className="cy">CYAN</span>} WINS!</> : <>{name} {s.dice.length ? `· moves left ${s.dice.join(", ")}` : "TO ROLL"}</>}</p>
      <div className="bg-board">
        <div className="bg-row top">{Array.from({ length: 12 }, (_, k) => point(12 + k))}</div>
        <div className="bg-mid">
          <button className={`bg-bar ${s.sel === "bar" ? "sel" : ""}`} onClick={() => s.bar[s.turn - 1] && s.dice.length && setS({ ...s, sel: "bar" })}>Bar · pink {s.bar[0]} · cyan {s.bar[1]}</button>
          <button className={`bg-off ${target("off") ? "live" : ""}`} onClick={() => { const t = target("off"); if (t) move("off", t.d); }}>Off · pink {s.off[0]} · cyan {s.off[1]}</button>
        </div>
        <div className="bg-row">{Array.from({ length: 12 }, (_, k) => point(11 - k))}</div>
      </div>
      <div className="row">
        {s.dice.map((d, k) => <Die key={k} v={d} />)}
        <button className="primary xl" onClick={roll} disabled={!!s.dice.length || !!s.winner}>Roll</button>
        <button onClick={() => setS(start())}>↻ New game</button>
      </div>
      <p className="muted" style={{ textAlign: "center" }}>Pink moves right-to-left along the bottom, cyan the other way. Tap a checker, then a glowing point.</p>
    </>
  );
}
