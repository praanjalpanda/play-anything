"use client";

import { useState } from "react";
import { Bot, useRival } from "@/components/Rivals";
import { dominoMove } from "@/lib/bot/cards";
import { shuffle } from "@/lib/timer";
import { feedback, finish, sfx } from "@/lib/arcade";

type Tile = [number, number];
type St = { hands: Tile[][]; yard: Tile[]; line: Tile[]; turn: number; shown: boolean; passes: number; winner: number; note: string };

const SET: Tile[] = Array.from({ length: 7 }, (_, a) => Array.from({ length: 7 - a }, (_, k) => [a, a + k] as Tile)).flat();
const pips = (h: Tile[]) => h.reduce((s, [a, b]) => s + a + b, 0);

function deal(): St {
  const all = shuffle(SET);
  return { hands: [all.slice(0, 7), all.slice(7, 14)], yard: all.slice(14), line: [], turn: 0, shown: false, passes: 0, winner: -1, note: "" };
}

const Half = ({ n }: { n: number }) => (
  <span className="dom-half">{Array.from({ length: 9 }, (_, k) => <i key={k} className={[[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][n].includes(k) ? "on" : ""} />)}</span>
);

export default function Dominoes() {
  const [s, setS] = useState<St | null>(null), { level } = useRival("dominoes");
  if (!s)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="muted">Double-six block dominoes for two. Hands stay secret: pass the screen between turns.</p>
        <div className="row"><button className="primary xl" onClick={() => setS(deal())}>Deal ▶</button></div>
      </div>
    );

  const ends: Tile | null = s.line.length ? [s.line[0][0], s.line[s.line.length - 1][1]] : null, bot = level > 0 && s.turn === 1 && s.winner === -1;
  const fits = (t: Tile) => !ends || t.includes(ends[0]) || t.includes(ends[1]);
  const hand = s.hands[s.turn];

  const place = (i: number, side: "L" | "R") => {
    const t = hand[i];
    const line = [...s.line];
    if (!ends) line.push(t);
    else if (side === "L") line.unshift(t[1] === ends[0] ? t : [t[1], t[0]]);
    else line.push(t[0] === ends[1] ? t : [t[1], t[0]]);
    const hands = s.hands.map((h, p) => (p === s.turn ? h.filter((_, k) => k !== i) : h));
    if (!hands[s.turn].length) {
      finish("dominoes", bot ? "loss" : "win");
      return setS({ ...s, hands, line, winner: s.turn });
    }
    feedback("small", sfx.place);
    setS({ ...s, hands, line, turn: 1 - s.turn, shown: false, passes: 0, note: "" });
  };

  const play = (i: number) => {
    const t = hand[i];
    if (!fits(t)) return;
    if (!ends) return place(i, "R");
    const l = t.includes(ends[0]), r = t.includes(ends[1]);
    if (l && r && ends[0] !== ends[1]) return setS({ ...s, note: `pick:${i}` });
    place(i, l ? "L" : "R");
  };

  const draw = () => {
    if (!s.yard.length) {
      const passes = s.passes + 1;
      if (passes >= 2) {
        const [a, b] = s.hands.map(pips);
        const winner = a === b ? -2 : a < b ? 0 : 1;
        finish("dominoes", winner === -2 ? "draw" : level && winner ? "loss" : "win");
        return setS({ ...s, passes, winner });
      }
      return setS({ ...s, passes, turn: 1 - s.turn, shown: false, note: `Player ${s.turn + 1} passed.` });
    }
    const hands = s.hands.map((h, p) => (p === s.turn ? [...h, s.yard[0]] : h));
    feedback("small", sfx.tick);
    setS({ ...s, hands, yard: s.yard.slice(1), note: "" });
  };

  const picking = s.note.startsWith("pick:") ? +s.note.slice(5) : -1;

  return (
    <>
      <div className="teams">
        {s.hands.map((h, p) => <div key={p} className={`team ${s.winner === -1 && s.turn === p ? "on" : ""}`}>P{p + 1}<b>{h.length}</b></div>)}
      </div>
      <p className="status">
        {s.winner >= 0 ? `PLAYER ${s.winner + 1} WINS!` : s.winner === -2 ? "BLOCKED · DRAW" : `PLAYER ${s.turn + 1}'S TURN · boneyard ${s.yard.length}`}
      </p>
      <div className="dom-line">
        {s.line.length ? s.line.map(([a, b], k) => <span key={k} className={`dom ${a === b ? "double" : ""}`}><Half n={a} /><Half n={b} /></span>) : <p className="muted">Play any tile to start the line.</p>}
      </div>
      {s.winner !== -1 ? (
        <div className="row"><button className="primary xl" onClick={() => setS(deal())}>Deal again</button></div>
      ) : bot ? (
        <div className="box" style={{ textAlign: "center" }}>
          <p className="kicker">Player 2 is playing…</p>
          <div className="dom-hand">{s.hands[0].map((t) => <span key={t.join("-")} className="dom"><Half n={t[0]} /><Half n={t[1]} /></span>)}</div>
          <Bot on step={s} act={() => { const m = dominoMove(hand, ends); if (m) place(m.i, m.side); else draw(); }} />
        </div>
      ) : !s.shown && !level ? (
        <div className="box" style={{ textAlign: "center" }}>
          <p className="huge">PASS TO PLAYER {s.turn + 1}</p>
          {s.note && !s.note.startsWith("pick:") && <p className="muted">{s.note}</p>}
          <div className="row"><button className="primary xl" onClick={() => setS({ ...s, shown: true })}>Show my hand</button></div>
        </div>
      ) : (
        <div className="box" style={{ textAlign: "center" }}>
          <p className="kicker">Your hand · tap a glowing tile</p>
          <div className="dom-hand">
            {hand.map((t, i) => (
              <button key={`${t[0]}-${t[1]}`} className={`dom ${fits(t) ? "live" : ""}`} onClick={() => play(i)} disabled={!fits(t)} aria-label={`Tile ${t[0]} and ${t[1]}`}>
                <Half n={t[0]} /><Half n={t[1]} />
              </button>
            ))}
          </div>
          {picking >= 0 && (
            <div className="row">
              <button onClick={() => place(picking, "L")}>Play on left ({ends![0]})</button>
              <button onClick={() => place(picking, "R")}>Play on right ({ends![1]})</button>
            </div>
          )}
          {!hand.some(fits) && <div className="row"><button className="primary xl" onClick={draw}>{s.yard.length ? "Draw a tile" : "Pass"}</button></div>}
        </div>
      )}
    </>
  );
}
