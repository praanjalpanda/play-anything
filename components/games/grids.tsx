"use client";

import { useState } from "react";
import { useBot } from "@/components/Rivals";
import { feedback, finish, sfx } from "@/lib/arcade";
import { EDGES, nine, six, type Nine, type Six } from "@/lib/paper";

const who = (p: number) => (p === 1 ? <span className="pk">PINK</span> : <span className="cy">CYAN</span>);
const MARK = ["", "X", "O"];

export function UltimateTicTacToe() {
  const [g, setG] = useState<Nine>(nine.start);
  const play = (i: number) => {
    const q = nine.play(g, i), won = q.boards[Math.floor(i / 9)];
    setG(q);
    if (q.win) finish("ultimate-tic-tac-toe", q.win === 3 ? "draw" : bot.level && q.win !== bot.me ? "loss" : "win");
    else if (won === 1 || won === 2) feedback("medium", sfx.score, "BOARD!");
    else feedback("small", sfx.place);
  };
  const bot = useBot<Nine, number>({ id: "ultimate-tic-tac-toe", state: g, side: g.turn, over: !!g.win, act: (i) => play(i!) }), open = bot.mine ? [] : nine.moves(g);

  return (
    <>
      <p className="status">
        {g.win ? (g.win === 3 ? "DRAW!" : `${MARK[g.win]} WINS!`) : bot.mine ? `${MARK[g.turn]} IS THINKING…` : `${MARK[g.turn]} TO MOVE · ${g.next < 0 ? "any board" : `board ${g.next + 1}`}`}
      </p>
      <div className="uttt">
        {g.boards.map((won, b) => (
          <div key={b} className={`uttt-board ${!g.win && !won && (g.next < 0 || g.next === b) ? "live" : ""}`}>
            {won === 1 || won === 2 ? (
              <span className={`mark big ${MARK[won].toLowerCase()}`}>{MARK[won]}</span>
            ) : (
              Array.from({ length: 9 }, (_, c) => {
                const i = b * 9 + c, v = MARK[g.cells[i]];
                return (
                  <button key={c} className="cell" onClick={() => open.includes(i) && play(i)} aria-label={`Board ${b + 1}, cell ${c + 1}: ${v || "empty"}`}>
                    {v && <span className={`mark ${v.toLowerCase()}`}>{v}</span>}
                  </button>
                );
              })
            )}
          </div>
        ))}
      </div>
      <div className="row"><button onClick={() => setG(nine.start())}>↻ Rematch</button></div>
    </>
  );
}

const P = Array.from({ length: 6 }, (_, k) => [50 + 40 * Math.cos((Math.PI / 3) * k - Math.PI / 2), 50 + 40 * Math.sin((Math.PI / 3) * k - Math.PI / 2)]);

export function Sim() {
  const [g, setG] = useState<Six>(six.start);
  const play = (e: number) => {
    const q = six.play(g, e);
    setG(q);
    if (q.win) finish("sim", bot.level && q.win !== bot.me ? "loss" : "win");
    else feedback("small", sfx.place);
  };
  const bot = useBot<Six, number>({ id: "sim", state: g, side: g.turn, over: !!g.win, act: (e) => play(e!) }), open = bot.mine ? [] : six.moves(g);

  return (
    <>
      <p className="status">{g.win ? <>{who(3 - g.win)} MADE A TRIANGLE · {who(g.win)} WINS!</> : bot.mine ? <>{who(g.turn)} IS THINKING…</> : <>{who(g.turn)} TO MOVE · don&apos;t make a triangle</>}</p>
      <svg className="sim-board" viewBox="0 0 100 100">
        {EDGES.map(([a, b], e) => (
          <g key={e} onClick={() => open.includes(e) && play(e)} role="button" aria-label={`Line ${a + 1} to ${b + 1}`}>
            <line x1={P[a][0]} y1={P[a][1]} x2={P[b][0]} y2={P[b][1]} className="sim-hit" />
            <line x1={P[a][0]} y1={P[a][1]} x2={P[b][0]} y2={P[b][1]} className={`sim-edge s${g.owner[e]} ${g.tri.includes(e) ? "tri" : ""}`} />
          </g>
        ))}
        {P.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={3.2} className="sim-dot" />)}
      </svg>
      <div className="row"><button onClick={() => setG(six.start())}>↻ Rematch</button></div>
    </>
  );
}
