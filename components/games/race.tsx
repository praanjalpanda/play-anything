"use client";

import { useState, type CSSProperties } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";

type Cell = [number, number];
type Roll = { value: number; text: string; again: boolean; grace: boolean };
type Race = {
  id: string;
  size: [number, number];
  players: number[];
  pieces: number;
  paths: (players: number) => Cell[][];
  safe: Cell[];
  roll: () => Roll;
  needGrace?: boolean;
  enterBy?: boolean;
  start?: (p: number, k: number) => number;
  noStack?: boolean;
  swap?: boolean;
  againOnCapture?: boolean;
  againOn?: Cell[];
  captureBefore?: number;
  blocks?: { at: [number, number, number, number]; p: number }[];
  water?: [number, number];
};

const COLORS = ["#FF3D8B", "#22d3ee", "#ffc93c", "#a3e635"];
const NAMES = ["PINK", "CYAN", "GOLD", "LIME"];
const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const rotate = (path: Cell[], n: number, times: number): Cell[] =>
  path.map(([r, c]) => {
    let rr = r, cc = c;
    for (let t = 0; t < times; t++) [rr, cc] = [cc, n - 1 - rr];
    return [rr, cc];
  });
const d6 = () => 1 + Math.floor(Math.random() * 6);
const coins = (n: number) => Array.from({ length: n }, () => Math.random() < 0.5).filter(Boolean).length;

function ludoPaths(players: number) {
  const seg = (r0: number, c0: number, dr: number, dc: number, len: number): Cell[] => Array.from({ length: len }, (_, i) => [r0 + dr * i, c0 + dc * i]);
  const arm: Cell[] = [...seg(6, 1, 0, 1, 5), ...seg(5, 6, -1, 0, 6), [0, 7], [0, 8]];
  const track = [0, 1, 2, 3].flatMap((t) => rotate(arm, 15, t));
  const red: Cell[] = [...track.slice(0, 51), ...seg(7, 1, 0, 1, 6)];
  const seats = players === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, players);
  return seats.map((s) => rotate(red, 15, s));
}

function pachisiPaths(players: number) {
  const col = (c: number, r0: number, r1: number): Cell[] => Array.from({ length: Math.abs(r1 - r0) + 1 }, (_, i) => [r0 + Math.sign(r1 - r0) * i, c]);
  const row = (r: number, c0: number, c1: number): Cell[] => Array.from({ length: Math.abs(c1 - c0) + 1 }, (_, i) => [r, c0 + Math.sign(c1 - c0) * i]);
  const south: Cell[] = [
    ...col(9, 11, 18), ...col(10, 18, 11), ...row(10, 11, 18), [9, 18], ...row(8, 18, 11), ...col(10, 7, 0), [0, 9],
    ...col(8, 0, 7), ...row(8, 7, 0), [9, 0], ...row(10, 0, 7), ...col(8, 11, 18), ...col(9, 18, 11), [9, 9],
  ];
  const seats = players === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, players);
  return seats.map((s) => rotate(south, 19, s));
}

function chowkaPaths(players: number) {
  const south: Cell[] = [[4, 2], [4, 3], [4, 4], [3, 4], [2, 4], [1, 4], [0, 4], [0, 3], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1],
    [3, 1], [2, 1], [1, 1], [1, 2], [1, 3], [2, 3], [3, 3], [3, 2], [2, 2]];
  const seats = players === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, players);
  return seats.map((s) => rotate(south, 5, s));
}

const SENET: Cell[] = Array.from({ length: 30 }, (_, i) => [Math.floor(i / 10), Math.floor(i / 10) === 1 ? 9 - (i % 10) : i % 10]);
const UR = (row: number): Cell[] => [[row, 3], [row, 2], [row, 1], [row, 0], ...Array.from({ length: 8 }, (_, c) => [1, c] as Cell), [row, 7], [row, 6]];

export const RACES: Record<string, Race> = {
  ludo: {
    id: "ludo", size: [15, 15], players: [2, 3, 4], pieces: 4, paths: ludoPaths,
    safe: [[6, 1], [1, 8], [8, 13], [13, 6], [8, 2], [2, 6], [6, 12], [12, 8]],
    roll: () => { const v = d6(); return { value: v, text: `${v}`, again: v === 6, grace: v === 6 }; },
    needGrace: true, againOnCapture: true,
    blocks: [{ at: [0, 0, 6, 6], p: 0 }, { at: [0, 9, 6, 6], p: 1 }, { at: [9, 9, 6, 6], p: 2 }, { at: [9, 0, 6, 6], p: 3 }],
  },
  pachisi: {
    id: "pachisi", size: [19, 19], players: [2, 3, 4], pieces: 4, paths: pachisiPaths,
    safe: [[14, 8], [14, 10], [10, 14], [8, 14], [4, 8], [4, 10], [8, 4], [10, 4]],
    roll: () => {
      const up = coins(6);
      const v = [25, 10, 2, 3, 4, 5, 6][up];
      return { value: v, text: `${up} cowries up → ${v}`, again: [6, 10, 25].includes(v), grace: [6, 10, 25].includes(v) };
    },
    needGrace: true,
  },
  chaupar: {
    id: "chaupar", size: [19, 19], players: [2, 3, 4], pieces: 4, paths: pachisiPaths,
    safe: [[14, 8], [14, 10], [10, 14], [8, 14], [4, 8], [4, 10], [8, 4], [10, 4]],
    roll: () => {
      const faces = [1, 2, 5, 6];
      const dice = Array.from({ length: 3 }, () => faces[Math.floor(Math.random() * 4)]);
      const v = dice.reduce((a, b) => a + b, 0);
      return { value: v, text: `${dice.join(" + ")} = ${v}`, again: dice.every((d) => d === dice[0]), grace: dice.includes(1) };
    },
    needGrace: true,
  },
  "chowka-bhara": {
    id: "chowka-bhara", size: [5, 5], players: [2, 3, 4], pieces: 4, paths: chowkaPaths,
    safe: [[4, 2], [2, 0], [0, 2], [2, 4], [2, 2]],
    roll: () => {
      const up = coins(4);
      const v = up === 0 ? 8 : up;
      return { value: v, text: `${up} shells up → ${v}`, again: v === 4 || v === 8, grace: v === 4 || v === 8 };
    },
    needGrace: true, captureBefore: 16,
  },
  senet: {
    id: "senet", size: [3, 10], players: [2], pieces: 5, paths: () => [SENET, SENET],
    safe: [[1, 5], [2, 5], [2, 7], [2, 8]],
    roll: () => {
      const up = coins(4);
      const v = up === 0 ? 5 : up;
      return { value: v, text: `${up} sticks light side up → ${v}`, again: [1, 4, 5].includes(v), grace: true };
    },
    start: (p, k) => k * 2 + p, noStack: true, swap: true, water: [26, 14],
  },
  "royal-game-of-ur": {
    id: "royal-game-of-ur", size: [3, 8], players: [2], pieces: 7, paths: () => [UR(2), UR(0)],
    safe: [[1, 3]],
    roll: () => { const v = coins(4); return { value: v, text: `${v} marked tips up`, again: false, grace: true }; },
    noStack: true, enterBy: true, againOn: [[0, 0], [2, 0], [1, 3], [0, 6], [2, 6]],
  },
};

type St = { pos: number[][]; turn: number; roll: Roll | null; captured: boolean[]; note: string; winner: number };

function RaceGame({ cfg }: { cfg: Race }) {
  const [count, setCount] = useState(cfg.players.length === 1 ? cfg.players[0] : 0);
  const [s, setS] = useState<St | null>(null);
  const paths = count ? cfg.paths(count) : [];
  const seats = count === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, count);
  const L = (p: number) => paths[p].length;

  const begin = (n: number) => {
    setCount(n);
    setS({ pos: Array.from({ length: n }, (_, p) => Array.from({ length: cfg.pieces }, (_, k) => (cfg.start ? cfg.start(p, k) : -1))), turn: 0, roll: null, captured: Array(n).fill(false), note: "", winner: -1 });
  };
  if (!count || !s)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="huge">HOW MANY PLAYERS?</p>
        <div className="row">{cfg.players.map((n) => <button key={n} className="primary xl" onClick={() => begin(n)}>{n}</button>)}</div>
      </div>
    );

  const cellOf = (p: number, i: number) => paths[p][i];
  const isSafe = (c: Cell) => cfg.safe.some((x) => same(x, c));
  const occupants = (pos: number[][], c: Cell) =>
    pos.flatMap((pp, p) => pp.flatMap((i, k) => (i >= 0 && i < L(p) && same(cellOf(p, i), c) ? [{ p, k }] : [])));

  const target = (st: St, k: number, roll: Roll) => {
    const p = st.turn, at = st.pos[p][k];
    if (at >= L(p)) return null;
    let to: number;
    if (at < 0) {
      if (cfg.needGrace && !roll.grace) return null;
      to = cfg.enterBy ? roll.value - 1 : 0;
      if (to < 0) return null;
    } else to = at + roll.value;
    if (to > L(p)) return null;
    if (cfg.captureBefore !== undefined && to >= cfg.captureBefore && at < cfg.captureBefore && !st.captured[p]) return null;
    if (to === L(p)) return to;
    const here = occupants(st.pos, cellOf(p, to));
    if (cfg.noStack && here.some((o) => o.p === p)) return null;
    const foes = here.filter((o) => o.p !== p);
    if (foes.length && isSafe(cellOf(p, to))) return cfg.noStack ? null : to;
    // senet: a piece guarded by a neighbour of its own colour can't be taken
    if (cfg.swap && foes.length) {
      const guarded = [-1, 1].some((d) => occupants(st.pos, cellOf(p, to + d) ?? [-9, -9]).some((o) => o.p === foes[0].p));
      if (guarded) return null;
    }
    return to;
  };

  const movable = s.roll ? s.pos[s.turn].map((_, k) => target(s, k, s.roll!)).flatMap((t, k) => (t === null ? [] : [k])) : [];

  const nextTurn = (st: St, again: boolean): St => ({ ...st, roll: null, turn: again ? st.turn : (st.turn + 1) % count });

  const doRoll = () => {
    const roll = cfg.roll();
    const st = { ...s, roll, note: "" };
    const any = st.pos[st.turn].some((_, k) => target(st, k, roll) !== null);
    if (!any) {
      feedback("small", sfx.down);
      setS({ ...nextTurn(st, false), note: `${NAMES[st.turn]} rolled ${roll.text}: no moves.` });
    } else {
      feedback("small", sfx.tick);
      setS(st);
    }
  };

  const move = (k: number) => {
    if (!s.roll || !movable.includes(k)) return;
    const p = s.turn, to = target(s, k, s.roll)!;
    const pos = s.pos.map((pp) => [...pp]);
    const from = pos[p][k];
    pos[p][k] = to;
    let note = "", capturedNow = false;
    if (to < L(p)) {
      for (const o of occupants(s.pos, cellOf(p, to)).filter((o) => o.p !== p)) {
        pos[o.p][o.k] = cfg.swap ? from : -1;
        capturedNow = true;
      }
      if (cfg.water && to === cfg.water[0]) {
        let back = cfg.water[1];
        while (pos.some((pp) => pp.includes(back))) back--;
        pos[p][k] = back;
        note = "Into the waters! Back to the House of Rebirth.";
      }
    }
    const captured = [...s.captured];
    if (capturedNow) captured[p] = true;
    const won = pos[p].every((i) => i >= L(p));
    if (won) {
      finish(cfg.id, "win");
      return setS({ ...s, pos, captured, roll: null, winner: p, note: "" });
    }
    const again = s.roll.again || (capturedNow && !!cfg.againOnCapture) || (to < L(p) && !!cfg.againOn?.some((c) => same(c, cellOf(p, to))));
    if (capturedNow) feedback("medium", sfx.down, "CAPTURED!");
    else if (to >= L(p)) feedback("medium", sfx.score, "HOME!");
    else feedback("small", sfx.place);
    setS({ ...nextTurn({ ...s, pos, captured, note }, again), note: note || (again ? `${NAMES[p]} goes again!` : "") });
  };

  const [R, C] = cfg.size;
  const pathCells = new Map<string, number[]>();
  paths.forEach((path, p) => path.forEach(([r, c]) => {
    const key = `${r},${c}`;
    pathCells.set(key, [...(pathCells.get(key) ?? []), p]);
  }));
  const tokensAt = (r: number, c: number) => occupants(s.pos, [r, c]);

  return (
    <>
      <div className="teams">
        {Array.from({ length: count }, (_, p) => (
          <div key={p} className={`team ${s.winner < 0 && s.turn === p ? "on" : ""}`} style={{ color: COLORS[p] }}>
            {NAMES[p]}<b>{s.pos[p].filter((i) => i >= L(p)).length}/{cfg.pieces}</b>
          </div>
        ))}
      </div>
      <p className="status">
        {s.winner >= 0 ? <><span style={{ color: COLORS[s.winner] }}>{NAMES[s.winner]}</span> WINS!</>
          : s.roll ? <><span style={{ color: COLORS[s.turn] }}>{NAMES[s.turn]}</span> rolled {s.roll.text} · pick a piece</>
          : <><span style={{ color: COLORS[s.turn] }}>{NAMES[s.turn]}</span> to roll</>}
      </p>
      {s.note && <p className="muted" style={{ textAlign: "center" }}>{s.note}</p>}
      <div className="row">
        <button className="primary xl" onClick={doRoll} disabled={!!s.roll || s.winner >= 0}>Roll ▶</button>
        <button onClick={() => setS(null)}>New game</button>
      </div>
      <div className="race-board" style={{ gridTemplateColumns: `repeat(${C}, 1fr)`, gridTemplateRows: `repeat(${R}, 1fr)`, aspectRatio: `${C} / ${R}` }}>
        {cfg.blocks?.filter((b) => seats.includes(b.p)).map((b, i) => (
          <div key={`b${i}`} className="race-block" style={{ gridArea: `${b.at[0] + 1} / ${b.at[1] + 1} / span ${b.at[2]} / span ${b.at[3]}`, ["--pc" as string]: COLORS[seats.indexOf(b.p)] }} />
        ))}
        {[...pathCells.entries()].map(([key, owners]) => {
          const [r, c] = key.split(",").map(Number);
          const solo = owners.length === 1 && count > 1 && cfg.id !== "senet";
          return (
            <div key={key} className={`race-cell ${isSafe([r, c]) ? "safe" : ""} ${cfg.againOn?.some((x) => same(x, [r, c])) ? "rosette" : ""}`}
              style={{ gridRow: r + 1, gridColumn: c + 1, ...(solo ? { ["--pc" as string]: COLORS[owners[0]] } : {}) } as CSSProperties}
              data-solo={solo || undefined}>
              {tokensAt(r, c).map(({ p, k }) => (
                <button key={`${p}-${k}`} className={`race-tok ${p === s.turn && movable.includes(k) ? "live" : ""}`}
                  style={{ background: COLORS[p] }} onClick={() => p === s.turn && move(k)} aria-label={`${NAMES[p]} piece ${k + 1}`} />
              ))}
            </div>
          );
        })}
      </div>
      <div className="race-trays">
        {Array.from({ length: count }, (_, p) => (
          <div key={p} className="race-tray">
            <span style={{ color: COLORS[p] }}>{NAMES[p]} start</span>
            {s.pos[p].map((i, k) => i < 0 && (
              <button key={k} className={`race-tok ${p === s.turn && movable.includes(k) ? "live" : ""}`} style={{ background: COLORS[p] }}
                onClick={() => p === s.turn && move(k)} aria-label={`${NAMES[p]} piece ${k + 1} at start`} />
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

export const Ludo = () => <RaceGame cfg={RACES.ludo} />;
export const Pachisi = () => <RaceGame cfg={RACES.pachisi} />;
export const Chaupar = () => <RaceGame cfg={RACES.chaupar} />;
export const ChowkaBhara = () => <RaceGame cfg={RACES["chowka-bhara"]} />;
export const Senet = () => <RaceGame cfg={RACES.senet} />;
export const RoyalGameOfUr = () => <RaceGame cfg={RACES["royal-game-of-ur"]} />;
