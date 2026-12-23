"use client";

import { useState } from "react";
import { Gate } from "@/components/kit/cards";
import { Bot, useRival } from "@/components/Rivals";
import { LENGTHS as SHIPS, seaShot } from "@/lib/bot/cards";
import { feedback, finish, sfx } from "@/lib/arcade";

const N = 10;

function fleet(): number[] {
  const grid = Array(N * N).fill(-1);
  SHIPS.forEach((len, id) => {
    for (;;) {
      const across = Math.random() < 0.5, r = Math.floor(Math.random() * (across ? N : N - len + 1)), c = Math.floor(Math.random() * (across ? N - len + 1 : N));
      const cells = Array.from({ length: len }, (_, k) => (across ? r * N + c + k : (r + k) * N + c));
      if (cells.every((k) => grid[k] < 0)) { cells.forEach((k) => (grid[k] = id)); return; }
    }
  });
  return grid;
}

export default function SeaBattle() {
  const fresh = () => ({ fleets: [fleet(), fleet()], shots: [new Set<number>(), new Set<number>()], turn: 0, ready: [false, false], act: 0, last: "", winner: -1 });
  const [g, setG] = useState(fresh), { level } = useRival("sea-battle"), bot = level > 0 && g.turn === 1;
  const enemy = 1 - g.turn;
  const sunk = (p: number, id: number) => g.fleets[p].every((v, k) => v !== id || g.shots[1 - p].has(k));

  const fire = (k: number) => {
    if (g.shots[g.turn].has(k) || g.winner >= 0) return;
    const shots = g.shots.map((s, p) => (p === g.turn ? new Set([...s, k]) : s));
    const hit = g.fleets[enemy][k] >= 0;
    const allSunk = g.fleets[enemy].every((v, i) => v < 0 || shots[g.turn].has(i));
    if (allSunk) { finish("sea-battle", bot ? "loss" : "win"); return setG({ ...g, shots, winner: g.turn }); }
    const id = g.fleets[enemy][k];
    const sank = hit && g.fleets[enemy].every((v, i) => v !== id || shots[g.turn].has(i));
    feedback(hit ? "medium" : "small", hit ? sfx.down : sfx.tick, sank ? "SUNK!" : hit ? "HIT!" : undefined);
    setG({ ...g, shots, turn: enemy, act: g.act + 1, last: `Player ${g.turn + 1} fired: ${sank ? "sunk a ship!" : hit ? "hit!" : "miss."}` });
  };

  const grid = (p: number, shooting: boolean) => (
    <div className={`bs-grid ${shooting ? "aim" : "own"}`}>
      {Array.from({ length: N * N }, (_, k) => {
        const shot = g.shots[shooting ? g.turn : 1 - p].has(k), ship = g.fleets[p][k] >= 0;
        const cls = shot ? (ship ? (sunk(p, g.fleets[p][k]) ? "sunk" : "hit") : "miss") : !shooting && ship ? "ship" : "";
        return <button key={k} className={`bs-cell ${cls}`} onClick={shooting ? () => fire(k) : undefined} disabled={!shooting || shot} aria-label={`${"ABCDEFGHIJ"[Math.floor(k / N)]}${(k % N) + 1}${cls ? `: ${cls}` : ""}`} />;
      })}
    </div>
  );

  if (g.winner >= 0)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="huge">PLAYER {g.winner + 1} WINS!</p>
        <div className="row"><button className="primary xl" onClick={() => setG(fresh())}>Play again</button></div>
      </div>
    );

  const settled = () => setG({ ...g, ready: g.ready.map((r, p) => r || p === g.turn), turn: g.ready[enemy] ? 0 : enemy, act: g.act + 1 });
  if (!g.ready[g.turn])
    return (
      <Gate key={`setup${g.turn}`} who={`Player ${g.turn + 1}`} note="Place your fleet in secret." seat={g.turn} mine={<Bot on={bot} step={g} act={settled} wait={300} />}>
        <div className="box" style={{ textAlign: "center" }}>
          <p className="kicker">Your fleet: carrier 5, battleship 4, two cruisers 3, destroyer 2</p>
          {grid(g.turn, false)}
          <div className="row">
            <button onClick={() => setG({ ...g, fleets: g.fleets.map((f, p) => (p === g.turn ? fleet() : f)) })}>Shuffle ships</button>
            <button className="primary xl" onClick={settled}>Ready ▶</button>
          </div>
        </div>
      </Gate>
    );

  return (
    <div className="box" style={{ textAlign: "center" }}>
      {g.last && <p className="muted">{g.last}</p>}
      <Bot on={bot} step={g} act={() => fire(seaShot(g.fleets[0], g.shots[1], level))} />
      <Gate key={g.act} who={`Player ${g.turn + 1}`} seat={g.turn} mine={grid(0, false)}>
        <p className="kicker">Fire at Player {enemy + 1}&apos;s waters</p>
        {grid(enemy, true)}
        <p className="kicker">Your fleet</p>
        <div className="bs-small">{grid(g.turn, false)}</div>
      </Gate>
    </div>
  );
}
