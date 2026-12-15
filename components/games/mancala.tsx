"use client";

import { useState } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";

// pits are numbered counter-clockwise: player 1 owns 0..n-1 (bottom, left to right), player 2 owns n..2n-1 (top, right to left)
type S = { pits: number[]; store: [number, number]; turn: 1 | 2; over: boolean; note: string };
type Rules = { id: string; n: number; seeds: number; stores: boolean; move: (s: S, pit: number) => S };

const own = (n: number, p: 1 | 2, i: number) => (p === 1 ? i < n : i >= n);
const other = (p: 1 | 2): 1 | 2 => (p === 1 ? 2 : 1);
const sideSum = (s: S, n: number, p: 1 | 2) => s.pits.reduce((a, v, i) => (own(n, p, i) ? a + v : a), 0);

function sweep(s: S, n: number): S {
  const store: [number, number] = [s.store[0] + sideSum(s, n, 1), s.store[1] + sideSum(s, n, 2)];
  return { ...s, pits: s.pits.map(() => 0), store, over: true };
}

// Kalah: stores sit between the rows, last seed in your store = extra turn, last seed in your own empty pit captures the opposite pit
function kalahMove(s: S, pit: number): S {
  const n = 6, me = s.turn;
  const pits = [...s.pits], store: [number, number] = [...s.store];
  let seeds = pits[pit];
  pits[pit] = 0;
  // ring positions: 0..5 P1 pits, 6 = P1 store, 7..12 P2 pits, 13 = P2 store
  const toRing = (i: number) => (i < n ? i : i + 1);
  let pos = toRing(pit);
  while (seeds > 0) {
    pos = (pos + 1) % 14;
    if ((me === 1 && pos === 13) || (me === 2 && pos === 6)) continue;
    if (pos === 6) store[0]++;
    else if (pos === 13) store[1]++;
    else pits[pos < 6 ? pos : pos - 1]++;
    seeds--;
  }
  let note = "";
  let turn: 1 | 2 = other(me);
  if ((me === 1 && pos === 6) || (me === 2 && pos === 13)) {
    turn = me;
    note = "Landed in your store. Go again!";
  } else if (pos !== 6 && pos !== 13) {
    const i = pos < 6 ? pos : pos - 1;
    const opposite = 2 * n - 1 - i;
    if (own(n, me, i) && pits[i] === 1 && pits[opposite] > 0) {
      store[me - 1] += pits[opposite] + 1;
      note = `Captured ${pits[opposite] + 1}!`;
      pits[i] = 0;
      pits[opposite] = 0;
    }
  }
  let next: S = { pits, store, turn, over: false, note };
  if (sideSum(next, n, 1) === 0 || sideSum(next, n, 2) === 0) next = sweep(next, n);
  return next;
}

// Oware: no stores on the board, skip the origin pit, capture 2s and 3s backwards on the opponent's side, never take all their seeds
function owareMove(s: S, pit: number): S {
  const n = 6, me = s.turn, them = other(me);
  const pits = [...s.pits], store: [number, number] = [...s.store];
  let seeds = pits[pit];
  pits[pit] = 0;
  let pos = pit;
  while (seeds > 0) {
    pos = (pos + 1) % 12;
    if (pos === pit) continue;
    pits[pos]++;
    seeds--;
  }
  const trial = [...pits];
  let taken = 0, i = pos;
  while (own(n, them, i) && (trial[i] === 2 || trial[i] === 3)) {
    taken += trial[i];
    trial[i] = 0;
    i = (i + 11) % 12;
  }
  let note = "";
  const grandSlam = taken > 0 && trial.every((v, k) => !own(n, them, k) || v === 0);
  if (taken && !grandSlam) {
    store[me - 1] += taken;
    pits.splice(0, 12, ...trial);
    note = `Captured ${taken}!`;
  } else if (grandSlam) note = "Grand slam: capturing everything is not allowed, so nothing is taken.";
  let next: S = { pits, store, turn: them, over: false, note };
  if (store[0] > 24 || store[1] > 24) return { ...next, over: true };
  if (owareLegal(next).length === 0) next = sweep(next, n);
  return next;
}

function owareLegal(s: S) {
  const n = 6, me = s.turn, them = other(me);
  const mine = s.pits.flatMap((v, i) => (own(n, me, i) && v > 0 ? [i] : []));
  if (sideSum(s, n, them) > 0) return mine;
  // opponent is empty: you must play a pit that reaches them
  return mine.filter((i) => (me === 1 ? s.pits[i] >= n - i : s.pits[i] >= 2 * n - i));
}

// Pallanguzhi: keep sowing from the pit after your last seed; an empty pit there means you capture the pit beyond it; any pit hitting 4 goes to its owner
function pallanguzhiMove(s: S, pit: number): S {
  const n = 7, me = s.turn, L = 14;
  const pits = [...s.pits], store: [number, number] = [...s.store];
  let seeds = pits[pit];
  pits[pit] = 0;
  let pos = pit, captured = 0, pasu = 0;
  for (let guard = 0; guard < 200; guard++) {
    while (seeds > 0) {
      pos = (pos + 1) % L;
      pits[pos]++;
      seeds--;
      if (pits[pos] === 4) {
        store[own(n, 1, pos) ? 0 : 1] += 4;
        pits[pos] = 0;
        pasu++;
      }
    }
    const nxt = (pos + 1) % L;
    if (pits[nxt] > 0) {
      seeds = pits[nxt];
      pits[nxt] = 0;
      pos = nxt;
      continue;
    }
    const beyond = (nxt + 1) % L;
    captured = pits[beyond];
    store[me - 1] += captured;
    pits[beyond] = 0;
    break;
  }
  let next: S = { pits, store, turn: other(me), over: false, note: [captured ? `Captured ${captured}!` : "", pasu ? `${pasu} pasu (4s) taken.` : ""].join(" ").trim() };
  if (sideSum(next, n, next.turn) === 0) next = sweep(next, n);
  return next;
}

const RULES: Record<string, Rules> = {
  kalah: { id: "kalah", n: 6, seeds: 4, stores: true, move: kalahMove },
  oware: { id: "oware", n: 6, seeds: 4, stores: false, move: owareMove },
  pallanguzhi: { id: "pallanguzhi", n: 7, seeds: 5, stores: false, move: pallanguzhiMove },
};

function Mancala({ rules }: { rules: Rules }) {
  const { n } = rules;
  const fresh = (): S => ({ pits: Array(2 * n).fill(rules.seeds), store: [0, 0], turn: 1, over: false, note: "" });
  const [s, setS] = useState(fresh);
  const legal = rules.id === "oware" ? owareLegal(s) : s.pits.flatMap((v, i) => (own(n, s.turn, i) && v > 0 ? [i] : []));

  const play = (i: number) => {
    if (s.over || !legal.includes(i)) return;
    const next = rules.move(s, i);
    setS(next);
    if (next.over) finish(rules.id, next.store[0] === next.store[1] ? "draw" : "win");
    else if (next.note) feedback("medium", sfx.score, next.note.startsWith("Captured") ? `+${next.note.match(/\d+/)?.[0]}` : undefined);
    else feedback("small", sfx.place);
  };

  const pit = (i: number) => (
    <button key={i} className={`pit ${legal.includes(i) && !s.over ? "live" : ""}`} onClick={() => play(i)} aria-label={`Pit with ${s.pits[i]} seeds`}>
      <span className="seeds">{Array.from({ length: Math.min(s.pits[i], 12) }, (_, k) => <i key={k} style={{ ["--k" as string]: k }} />)}</span>
      <b>{s.pits[i]}</b>
    </button>
  );

  const top = Array.from({ length: n }, (_, k) => 2 * n - 1 - k);
  const bottom = Array.from({ length: n }, (_, k) => k);
  const status = s.over
    ? s.store[0] === s.store[1] ? "DRAW!" : <>{s.store[0] > s.store[1] ? <span className="pk">PINK</span> : <span className="cy">CYAN</span>} WINS {Math.max(...s.store)}–{Math.min(...s.store)}</>
    : <>{s.turn === 1 ? <span className="pk">PINK</span> : <span className="cy">CYAN</span>} TO MOVE · {s.turn === 1 ? "bottom row" : "top row"}</>;

  return (
    <>
      <div className="teams">
        <div className={`team ${!s.over && s.turn === 1 ? "on" : ""}`}><span className="pk">PINK</span><b>{s.store[0]}</b></div>
        <div className={`team ${!s.over && s.turn === 2 ? "on" : ""}`}><span className="cy">CYAN</span><b>{s.store[1]}</b></div>
      </div>
      <p className="status">{status}</p>
      {s.note && <p className="muted" style={{ textAlign: "center" }}>{s.note}</p>}
      <div className={`mancala ${rules.stores ? "with-stores" : ""}`} style={{ ["--n" as string]: n }}>
        {rules.stores && <div className="store s2">{s.store[1]}</div>}
        <div className="pit-row">{top.map(pit)}</div>
        <div className="pit-row">{bottom.map(pit)}</div>
        {rules.stores && <div className="store s1">{s.store[0]}</div>}
      </div>
      <div className="row"><button onClick={() => setS(fresh())}>↻ Rematch</button></div>
    </>
  );
}

export const Kalah = () => <Mancala rules={RULES.kalah} />;
export const Oware = () => <Mancala rules={RULES.oware} />;
export const Pallanguzhi = () => <Mancala rules={RULES.pallanguzhi} />;
