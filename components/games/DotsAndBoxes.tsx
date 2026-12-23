"use client";

import { useState } from "react";
import { useBot } from "@/components/Rivals";
import { feedback, finish, sfx } from "@/lib/arcade";
import { across, dots, down, N, tally, type Dots } from "@/lib/paper";

const TRACK = Array.from({ length: 2 * N + 1 }, (_, i) => (i % 2 ? "1fr" : "12px")).join(" ");

export default function DotsAndBoxes() {
  const [g, setG] = useState<Dots>(dots.start);
  const take = (l: number) => {
    const q = dots.play(g, l), scored = q.boxes.filter(Boolean).length - g.boxes.filter(Boolean).length;
    setG(q);
    if (q.win) finish("dots-and-boxes", q.win === 3 ? "draw" : bot.level && q.win !== bot.me ? "loss" : "win");
    else if (scored) feedback("medium", sfx.score, `+${scored}`);
    else feedback("small", sfx.place);
  };
  const bot = useBot<Dots, number>({ id: "dots-and-boxes", state: g, side: g.turn, over: !!g.win, wait: 480, act: (l) => take(l!) });

  const [a, b] = tally(g);
  const line = (key: string, l: number, name: string) => (
    <button key={key} className={`line p${g.lines[l]}`} onClick={() => !g.lines[l] && !bot.mine && take(l)} aria-label={`${name}${g.lines[l] ? `, taken by ${g.lines[l] === 1 ? "pink" : "gold"}` : ""}`} />
  );
  const cells = Array.from({ length: (2 * N + 1) ** 2 }, (_, k) => {
    const i = Math.floor(k / (2 * N + 1)), j = k % (2 * N + 1), r = Math.floor(i / 2), c = Math.floor(j / 2), key = `${i}-${j}`;
    if (i % 2 === 0 && j % 2 === 0) return <span key={key} className="dot" />;
    if (i % 2 === 0) return line(key, across(r, c), `Horizontal line ${r + 1}, segment ${c + 1}`);
    if (j % 2 === 0) return line(key, down(r, c), `Vertical line ${c + 1}, segment ${r + 1}`);
    const owner = g.boxes[r * N + c];
    return <span key={key} className={`box-cell p${owner}`}>{owner ? (owner === 1 ? "P" : "G") : ""}</span>;
  });

  return (
    <>
      <div className="teams">
        <div className={`team ${!g.win && g.turn === 1 ? "on" : ""}`}><span className="pk">PINK</span><b>{a}</b></div>
        <div className={`team ${!g.win && g.turn === 2 ? "on" : ""}`}><span className="gd">GOLD</span><b>{b}</b></div>
      </div>
      {g.win > 0 && <p className="status">{g.win === 3 ? "DRAW!" : g.win === 1 ? <><span className="pk">PINK</span> WINS!</> : <><span className="gd">GOLD</span> WINS!</>}</p>}
      <div className="dots" style={{ gridTemplateColumns: TRACK, gridTemplateRows: TRACK }}>{cells}</div>
      <div className="row"><button onClick={() => setG(dots.start())}>↻ Rematch</button></div>
    </>
  );
}
