"use client";

import { useState } from "react";

const N = 4;
const fresh = () => ({ lines: {} as Record<string, number>, boxes: {} as Record<string, number>, turn: 1 });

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
    let scored = false;
    for (const [br, bc] of neighbours) {
      if (!boxes[`${br},${bc}`] && closed(lines, br, bc)) {
        boxes[`${br},${bc}`] = g.turn;
        scored = true;
      }
    }
    setG({ lines, boxes, turn: scored ? g.turn : 3 - g.turn });
  };

  const score = [1, 2].map((p) => Object.values(g.boxes).filter((v) => v === p).length);
  const done = score[0] + score[1] === N * N;
  const track = Array.from({ length: 2 * N + 1 }, (_, i) => (i % 2 ? "1fr" : "10px")).join(" ");

  const cells = [];
  for (let i = 0; i <= 2 * N; i++) {
    for (let j = 0; j <= 2 * N; j++) {
      const r = Math.floor(i / 2), c = Math.floor(j / 2);
      if (i % 2 === 0 && j % 2 === 0) cells.push(<span key={`${i}-${j}`} className="dot" />);
      else if (i % 2 === 0) {
        const key = `h${r},${c}`;
        cells.push(<button key={key} className={`line p${g.lines[key] ?? 0}`} onClick={() => take(key, r, c, true)} />);
      } else if (j % 2 === 0) {
        const key = `v${r},${c}`;
        cells.push(<button key={key} className={`line p${g.lines[key] ?? 0}`} onClick={() => take(key, r, c, false)} />);
      } else cells.push(<span key={`${i}-${j}`} className={`box-cell p${g.boxes[`${r},${c}`] ?? 0}`} />);
    }
  }

  return (
    <>
      <p className="status">
        Red {score[0]} · Yellow {score[1]} —{" "}
        {done ? (score[0] === score[1] ? "Draw" : `${score[0] > score[1] ? "Red" : "Yellow"} wins!`) : `${g.turn === 1 ? "Red" : "Yellow"} to move`}
      </p>
      <div className="dots" style={{ gridTemplateColumns: track, gridTemplateRows: track }}>{cells}</div>
      <div className="row"><button onClick={() => setG(fresh())}>Restart</button></div>
    </>
  );
}
