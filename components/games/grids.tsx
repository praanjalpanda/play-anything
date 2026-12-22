"use client";

import { useState } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";

const who = (p: number) => (p === 1 ? <span className="pk">PINK</span> : <span className="cy">CYAN</span>);

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winOf = (b: (string | number)[]) => {
  const l = LINES.find(([x, y, z]) => b[x] && b[x] !== "D" && b[x] === b[y] && b[x] === b[z]);
  return l ? b[l[0]] : "";
};

export function UltimateTicTacToe() {
  const fresh = () => ({ cells: Array<string>(81).fill(""), boards: Array<string>(9).fill(""), turn: "X", next: -1, winner: "" });
  const [g, setG] = useState(fresh);

  const play = (b: number, c: number) => {
    if (g.winner || g.boards[b] || g.cells[b * 9 + c] || (g.next >= 0 && g.next !== b)) return;
    const cells = [...g.cells];
    cells[b * 9 + c] = g.turn;
    const boards = [...g.boards];
    const small = cells.slice(b * 9, b * 9 + 9);
    boards[b] = winOf(small) as string || (small.every(Boolean) ? "D" : "");
    const winner = (winOf(boards) as string) || (boards.every(Boolean) ? "D" : "");
    setG({ cells, boards, turn: g.turn === "X" ? "O" : "X", next: boards[c] ? -1 : c, winner });
    if (winner) finish("ultimate-tic-tac-toe", winner === "D" ? "draw" : "win");
    else if (boards[b] && boards[b] !== "D") feedback("medium", sfx.score, "BOARD!");
    else feedback("small", sfx.place);
  };

  return (
    <>
      <p className="status">
        {g.winner ? (g.winner === "D" ? "DRAW!" : `${g.winner} WINS!`) : `${g.turn} TO MOVE · ${g.next < 0 ? "any board" : `board ${g.next + 1}`}`}
      </p>
      <div className="uttt">
        {g.boards.map((won, b) => (
          <div key={b} className={`uttt-board ${!g.winner && !won && (g.next < 0 || g.next === b) ? "live" : ""}`}>
            {won && won !== "D" ? (
              <span className={`mark big ${won.toLowerCase()}`}>{won}</span>
            ) : (
              Array.from({ length: 9 }, (_, c) => {
                const v = g.cells[b * 9 + c];
                return (
                  <button key={c} className="cell" onClick={() => play(b, c)} aria-label={`Board ${b + 1}, cell ${c + 1}: ${v || "empty"}`}>
                    {v && <span className={`mark ${v.toLowerCase()}`}>{v}</span>}
                  </button>
                );
              })
            )}
          </div>
        ))}
      </div>
      <div className="row"><button onClick={() => setG(fresh())}>↻ Rematch</button></div>
    </>
  );
}

export function Sim() {
  const P = Array.from({ length: 6 }, (_, k) => [50 + 40 * Math.cos((Math.PI / 3) * k - Math.PI / 2), 50 + 40 * Math.sin((Math.PI / 3) * k - Math.PI / 2)]);
  const EDGES = P.flatMap((_, a) => P.map((__, b) => [a, b]).filter(([x, y]) => x < y));
  const fresh = () => ({ owner: Array<number>(EDGES.length).fill(0), turn: 1, loser: 0, tri: [] as number[] });
  const [g, setG] = useState(fresh);
  const edgeIdx = (a: number, b: number) => EDGES.findIndex(([x, y]) => x === Math.min(a, b) && y === Math.max(a, b));

  const play = (e: number) => {
    if (g.owner[e] || g.loser) return;
    const owner = [...g.owner];
    owner[e] = g.turn;
    const [a, b] = EDGES[e];
    const third = P.map((_, c) => c).find((c) => c !== a && c !== b && owner[edgeIdx(a, c)] === g.turn && owner[edgeIdx(b, c)] === g.turn);
    if (third !== undefined) {
      setG({ owner, turn: g.turn, loser: g.turn, tri: [e, edgeIdx(a, third), edgeIdx(b, third)] });
      finish("sim", "win");
    } else {
      setG({ owner, turn: 3 - g.turn, loser: 0, tri: [] });
      feedback("small", sfx.place);
    }
  };

  return (
    <>
      <p className="status">{g.loser ? <>{who(g.loser)} MADE A TRIANGLE · {who(3 - g.loser)} WINS!</> : <>{who(g.turn)} TO MOVE · don&apos;t make a triangle</>}</p>
      <svg className="sim-board" viewBox="0 0 100 100">
        {EDGES.map(([a, b], e) => (
          <g key={e} onClick={() => play(e)} role="button" aria-label={`Line ${a + 1} to ${b + 1}`}>
            <line x1={P[a][0]} y1={P[a][1]} x2={P[b][0]} y2={P[b][1]} className="sim-hit" />
            <line x1={P[a][0]} y1={P[a][1]} x2={P[b][0]} y2={P[b][1]} className={`sim-edge s${g.owner[e]} ${g.tri.includes(e) ? "tri" : ""}`} />
          </g>
        ))}
        {P.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={3.2} className="sim-dot" />)}
      </svg>
      <div className="row"><button onClick={() => setG(fresh())}>↻ Rematch</button></div>
    </>
  );
}
