"use client";

import { useState } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";

const N = 4;
const fresh = () => ({ lines: {} as Record<string, number>, boxes: {} as Record<string, number>, turn: 1 });
const tally = (boxes: Record<string, number>) => [1, 2].map((p) => Object.values(boxes).filter((v) => v === p).length);

export default function DotsAndBoxes() {
  const [g, setG] = useState(fresh);

  const closed = (lines: Record<string, number>, r: number, c: number) =>
    r >= 0 && c >= 0 && r < N && c < N &&
    lines[`h${r},${c}`] && lines[`h${r + 1},${c}`] && lines[`v${r},${c}`] && lines[`v${r},${c + 1}`];

  const take = (key: string, r: number, c: number, horizontal: boolean) => {
    if (g.lines[key]) return;
    const lines = { ...g.lines, [key]: g.turn };
    const boxes = { ...g.boxes };
    const neighbours = horizontal ? [[r - 1, c], [r, c]] : [[r, c - 1], [r, c]];
    let scored = 0;
    for (const [br, bc] of neighbours) {
      if (!boxes[`${br},${bc}`] && closed(lines, br, bc)) {
        boxes[`${br},${bc}`] = g.turn;
        scored++;
      }
    }
    setG({ lines, boxes, turn: scored > 0 ? g.turn : 3 - g.turn });
    const [a, b] = tally(boxes);
    if (a + b === N * N) finish("dots-and-boxes", a === b ? "draw" : "win");
    else if (scored) feedback("medium", sfx.score, `+${scored}`);
    else feedback("small", sfx.place);
  };

  const [a, b] = tally(g.boxes);
  const done = a + b === N * N;
  const track = Array.from({ length: 2 * N + 1 }, (_, i) => (i % 2 ? "1fr" : "12px")).join(" ");

  const owner = (key: string) => (g.lines[key] ? `, taken by ${g.lines[key] === 1 ? "pink" : "gold"}` : "");
  const cells = [];
  for (let i = 0; i <= 2 * N; i++) {
    for (let j = 0; j <= 2 * N; j++) {
      const r = Math.floor(i / 2), c = Math.floor(j / 2);
      if (i % 2 === 0 && j % 2 === 0) cells.push(<span key={`${i}-${j}`} className="dot" />);
      else if (i % 2 === 0) {
        const key = `h${r},${c}`;
        cells.push(<button key={key} className={`line p${g.lines[key] ?? 0}`} onClick={() => take(key, r, c, true)} aria-label={`Horizontal line ${r + 1}, segment ${c + 1}${owner(key)}`} />);
      } else if (j % 2 === 0) {
        const key = `v${r},${c}`;
        cells.push(<button key={key} className={`line p${g.lines[key] ?? 0}`} onClick={() => take(key, r, c, false)} aria-label={`Vertical line ${c + 1}, segment ${r + 1}${owner(key)}`} />);
      } else {
        const owner = g.boxes[`${r},${c}`] ?? 0;
        cells.push(<span key={`${i}-${j}`} className={`box-cell p${owner}`}>{owner ? (owner === 1 ? "P" : "G") : ""}</span>);
      }
    }
  }

  return (
    <>
      <div className="teams">
        <div className={`team ${!done && g.turn === 1 ? "on" : ""}`}><span className="pk">PINK</span><b>{a}</b></div>
        <div className={`team ${!done && g.turn === 2 ? "on" : ""}`}><span className="gd">GOLD</span><b>{b}</b></div>
      </div>
      {done && <p className="status">{a === b ? "DRAW!" : a > b ? <><span className="pk">PINK</span> WINS!</> : <><span className="gd">GOLD</span> WINS!</>}</p>}
      <div className="dots" style={{ gridTemplateColumns: track, gridTemplateRows: track }}>{cells}</div>
      <div className="row"><button onClick={() => setG(fresh())}>↻ Rematch</button></div>
    </>
  );
}
