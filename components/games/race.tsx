"use client";

import { useState, type ReactNode } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";
import { beginRace, HOUNDS, raceRules, RACES, seatsFor, type Cell, type RaceState } from "@/lib/table/race";
import Field, { Heads, Roster, SEATS, useThrow, type Pt, type Shape } from "@/components/table/Field";
import { LOOKS, type LookName } from "@/components/table/looks";
import Rivals, { useRival, useTurn } from "@/components/Rivals";
import { raceMove } from "@/lib/bot/dice";

const NAMES = SEATS.map((s) => s[0]);
type Skin = { look: LookName; shape: Shape; r: number; cell?: (key: string, x: number, y: number, tint?: string) => ReactNode; under?: (at: (c: Cell) => Pt, seat: (s: number) => string) => ReactNode; over?: (at: (c: Cell) => Pt) => ReactNode; names?: string[]; tint?: boolean };

const box = (x: number, y: number, fill: string, line: string, w = 0.4, s = 10) => <rect x={x - s / 2} y={y - s / 2} width={s} height={s} fill={fill} stroke={line} strokeWidth={w} />;
const STAR = "M0-3.3.9-1.05 3.3-1.05 1.35.45 2.1 2.85 0 1.5-2.1 2.85-1.35.45-3.3-1.05-.9-1.05z";
const cross = (x: number, y: number, c: string, w = 0.9, s = 4) => <path d={`M${x - s} ${y - s}l${2 * s} ${2 * s}M${x + s} ${y - s}l${-2 * s} ${2 * s}`} stroke={c} strokeWidth={w} />;
const petals = (x: number, y: number) => <g transform={`translate(${x} ${y})`}>{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <ellipse key={a} cy={-2.6} rx={1.05} ry={2} fill={a % 90 ? "#b8322a" : "#1c4fa0"} transform={`rotate(${a})`} />)}<circle r={1} fill="#e8b23a" /></g>;

function cloth(tones: [string, string, string], key: string, x: number, y: number, tint?: string) {
  const [r, c] = key.split(",").map(Number), castle = RACES.pachisi.safe.some((s) => s.join() === key);
  return <g key={key}>{box(x, y, tint ?? ((r + c) % 2 ? tones[0] : tones[1]), tones[2], 0.5)}{castle ? cross(x, y, tones[2], 1.1, 3.6) : <circle cx={x} cy={y} r={0.8} fill={tones[2]} fillOpacity={0.55} />}</g>;
}
function crossCentre([x, y]: Pt, fill: string, gem: string) { return <g transform={`translate(${x} ${y})`}><rect x={-15} y={-15} width={30} height={30} fill={fill} stroke={gem} strokeWidth={1} />{[0, 45].map((a) => <rect key={a} x={-9} y={-9} width={18} height={18} fill="none" stroke={gem} strokeWidth={1} transform={`rotate(${a})`} />)}<circle r={3} fill={gem} /></g>;
}
const HOUSE: Record<number, ReactNode> = {
  14: <path d="M0-3.6a1.7 2 0 1 1-.1 0M0 .2V3.8M-2.4 1.2h4.8" fill="none" stroke="#1d4c80" strokeWidth={0.9} />,
  25: <path d="M0-3.8V1M-1.6-2h3.2M0 1a1.6 1.5 0 1 0 .1 0" fill="none" stroke="#a3311f" strokeWidth={0.9} />,
  26: <path d="M-4-1.8l1.3-1.4L-1.4-1.8-.1-3.2 1.2-1.8 2.5-3.2 3.8-1.8M-4 .8l1.3-1.4L-1.4.8-.1-.6 1.2.8 2.5-.6 3.8.8M-4 3.4l1.3-1.4 1.3 1.4 1.3-1.4 1.3 1.4 1.3-1.4 1.3 1.4" fill="none" stroke="#1d6fa8" strokeWidth={0.8} />,
  27: <path d="M-2.4-3v6M0-3v6M2.4-3v6" stroke="#a3311f" strokeWidth={0.9} />, 28: <path d="M-1.3-3v6M1.3-3v6" stroke="#a3311f" strokeWidth={0.9} />, 29: <circle r={2.6} fill="#e0a12c" stroke="#a3311f" strokeWidth={0.6} />,
};

const SKINS: Record<string, Skin> = {
  ludo: {
    look: "mela", shape: "pawn", r: 3.1, tint: true,
    under: (at, seat) => ([[0, 0], [0, 9], [9, 9], [9, 0]] as Cell[]).map(([r, c], s) => {
      const [x, y] = at([r, c]);
      return <g key={s} transform={`translate(${x - 5} ${y - 5})`}><rect width={60} height={60} fill={seat(s)} /><rect x={9} y={9} width={42} height={42} rx={7} fill="#fffaf0" />{[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => <circle key={`${a}${b}`} cx={30 + a * 10} cy={30 + b * 10} r={6.6} fill={seat(s)} fillOpacity={0.35} stroke={seat(s)} strokeWidth={1} />)}</g>;
    }),
    cell: (key, x, y, tint) => {
      const safe = RACES.ludo.safe.findIndex((s) => s.join() === key);
      return <g key={key}>{box(x, y, tint ?? "#fffaf0", "#3b2c35", 0.35)}{safe > 3 && <path d={STAR} transform={`translate(${x} ${y})`} fill="#3b2c35" fillOpacity={0.35} />}{safe >= 0 && safe < 4 && <circle cx={x} cy={y} r={3} fill="none" stroke="#fff" strokeWidth={0.9} />}</g>;
    },
  },
  pachisi: { look: "mughal", shape: "pawn", r: 3, tint: true, cell: (...c) => cloth(["#f6e6c4", "#fbf2dc", "#8e1f2f"], ...c), over: (at) => crossCentre(at([9, 9]), "#8e1f2f", "#f0c75e") },
  chaupar: { look: "rajput", shape: "pawn", r: 3, tint: true, cell: (...c) => cloth(["#e8edf0", "#f8f5ec", "#1d3f73"], ...c), over: (at) => crossCentre(at([9, 9]), "#1d3f73", "#f3b04a") },
  "chowka-bhara": {
    look: "mysore", shape: "pawn", r: 2.6,
    cell: (key, x, y) => { const safe = key === "2,2" || RACES["chowka-bhara"].safe.some((s) => s.join() === key), [r, c] = key.split(",").map(Number); return <g key={key}>{box(x, y, r % 4 && c % 4 ? "#e7b06a" : "#d8934a", "#fdf0d2", 0.6)}{safe && cross(x, y, "#fdf0d2", 0.7, 4.6)}</g>; },
    over: (at) => { const [x, y] = at([2, 2]); return <g>{box(x, y, "#b5432b", "#fdf0d2", 0.6)}{cross(x, y, "#fdf0d2", 0.7, 4.6)}</g>; },
  },
  senet: {
    look: "nile", shape: "disc", r: 3.4, names: ["Red", "Blue"],
    cell: (key, x, y) => { const [r, c] = key.split(",").map(Number), i = r * 10 + (r === 1 ? 9 - c : c); return <g key={key}>{box(x, y, "#f3e3b5", "#8a5a24", 0.7, 9.6)}{HOUSE[i] && <g transform={`translate(${x} ${y})`}>{HOUSE[i]}</g>}</g>; },
  },
  "royal-game-of-ur": {
    look: "lapis", shape: "disc", r: 3.3, names: ["Red", "Blue"],
    cell: (key, x, y) => {
      const [r, c] = key.split(",").map(Number), rosette = RACES["royal-game-of-ur"].againOn!.some((s) => s.join() === key), eyes = (r + c) % 2 === 0;
      return <g key={key}>{box(x, y, "#f4ead2", "#153a7a", 1, 9.4)}{rosette ? petals(x, y) : eyes ? [[-2, -2], [2, -2], [-2, 2], [2, 2]].map(([a, b]) => <g key={`${a}${b}`}><circle cx={x + a} cy={y + b} r={1.4} fill="#1c4fa0" /><circle cx={x + a} cy={y + b} r={0.6} fill="#f4ead2" /></g>) : <>{[[-2.4, -2.4], [2.4, -2.4], [0, 0], [-2.4, 2.4], [2.4, 2.4]].map(([a, b]) => <circle key={`${a}${b}`} cx={x + a} cy={y + b} r={0.9} fill="#b8322a" />)}</>}</g>;
    },
  },
  "yut-nori": {
    look: "joseon", shape: "disc", r: 3.4,
    under: (at) => { const p = ([[8, 8], [0, 8], [0, 0], [8, 0]] as Cell[]).map(at); return <g fill="none" stroke="#2b2f45" strokeWidth={1}><polygon points={p.join(" ")} /><path d={`M${p[1]}L${p[3]}M${p[2]}L${p[0]}`} /></g>; },
    cell: (key, x, y) => { const [r, c] = key.split(",").map(Number), corner = (r % 8 === 0 && c % 8 === 0) || (r === 4 && c === 4); return <g key={key}><circle cx={x} cy={y} r={corner ? 6 : 3.9} fill="#fffaf0" stroke="#2b2f45" strokeWidth={0.9} />{corner && <circle cx={x} cy={y} r={4.3} fill="none" stroke="#b8352f" strokeWidth={0.8} />}</g>; },
    over: (at) => { const [x, y] = at([8, 8]); return <path d={`M${x - 2} ${y}h4m-1.6-1.6L${x + 2} ${y}l-1.6 1.6`} transform={`rotate(-90 ${x} ${y})`} fill="none" stroke="#b8352f" strokeWidth={0.9} />; },
  },
  "hounds-and-jackals": {
    look: "thebes", shape: "peg", r: 2.5, names: ["Hounds", "Jackals"],
    under: (at) => {
      const [tx, ty] = at([5.6, 3.5]);
      return <g><path d={`M${tx} ${ty + 34}V${ty - 32}M${tx} ${ty - 14}c-14-4-16-14-10-20M${tx} ${ty - 14}c14-4 16-14 10-20M${tx} ${ty - 22}c-6-4-7-10-3-13M${tx} ${ty - 22}c6-4 7-10 3-13`} fill="none" stroke="#5f8a3c" strokeWidth={1.3} strokeOpacity={0.55} />
        {[0, 1].flatMap((side) => [[5, 19], [7, 9]].map(([a, b]) => { const p = at(HOUNDS(side)[a]), q = at(HOUNDS(side)[b]), bend = b === 9 ? (side ? 5 : -5) : 0; return <path key={`${side}${a}`} d={`M${p}Q${(p[0] + q[0]) / 2 + bend} ${(p[1] + q[1]) / 2} ${q}`} fill="none" stroke="#a3311f" strokeWidth={0.8} />; }))}</g>;
    },
    cell: (key, x, y) => { const extra = RACES["hounds-and-jackals"].againOn!.some((s) => s.join() === key); return <g key={key}><circle cx={x} cy={y} r={extra ? 3 : 2.2} fill={extra ? "#e0a12c" : "#c79a55"} stroke="#6b3f1a" strokeWidth={0.6} /><circle cx={x} cy={y} r={1.1} fill="#3a2010" /></g>; },
    over: (at) => { const [x, y] = at([0.2, 3.5]); return <circle cx={x} cy={y} r={5} fill="none" stroke="#a3311f" strokeWidth={1} />; },
  },
};

function RaceBoard({ id }: { id: string }) {
  const cfg = RACES[id], skin = SKINS[id], names = skin.names ?? NAMES;
  const [s, setS] = useState<RaceState | null>(cfg.players.length === 1 ? beginRace(cfg, cfg.players[0]) : null);
  const [dice, setDice] = useState({ kind: cfg.dice, values: cfg.idle, roll: 0 });
  const [rolling, cast] = useThrow();
  const count = s?.pos.length ?? 4, seats = seatsFor(count), R = raceRules(cfg, count, names);
  const rival = useRival(id), bot = !!rival.level && !!s && s.winner < 0 && s.turn > 0, trip = Math.max(0, ...Object.values(s?.trail ?? {}).map((t) => t.length));
  const at = ([r, c]: Cell): Pt => [(c + cfg.pad + 0.5) * 10, (r + cfg.pad + 0.5) * 10], w = (cfg.size[1] + 2 * cfg.pad) * 10, h = (cfg.size[0] + 2 * cfg.pad) * 10;

  // empty seats borrow the colours nobody is using
  const spare = SEATS.map((_, i) => i).slice(count), hue = (seat: number) => SEATS[seats.includes(seat) ? seats.indexOf(seat) : spare[[0, 1, 2, 3].filter((x) => !seats.includes(x)).indexOf(seat)]][1];
  const [art] = useState(() => {
    const owners = new Map<string, Set<number>>(), full = cfg.players.includes(4) ? 4 : 2;
    cfg.paths(full).forEach((path, p) => path.forEach((c, i) => { const key = c.join(), start = id === "ludo" && i === 0, set = owners.get(key) ?? new Set(); if (!start) set.add(p); else set.add(p + 10); owners.set(key, set); }));
    return { owners };
  });
  const cells = [...art.owners].map(([key, who]) => {
    const [x, y] = at(key.split(",").map(Number) as Cell), list = [...who], home = list.length === 1 ? list[0] : list.find((p) => p > 9);
    return skin.cell!(key, x, y, skin.tint && home !== undefined ? hue(home % 10) : undefined);
  });
  const picture = <>{skin.under?.(at, hue)}{cells}{skin.over?.(at)}</>;

  const doRoll = () => {
    const roll = cfg.roll(), now = s!;
    setDice({ ...dice, values: roll.faces, roll: dice.roll + 1 });
    cast(() => { const q = R.throwIt(now, roll); feedback("small", q.roll ? sfx.place : sfx.down); setS(q); });
  };
  const move = (k: number) => {
    const { hit, ...q } = R.move(s!, k), me = s!.turn;
    setS(q);
    if (q.winner >= 0) return finish(id, bot ? "loss" : "win");
    const home = q.pos[me].filter((i) => i >= R.L).length > s!.pos[me].filter((i) => i >= R.L).length;
    feedback(hit || home ? "medium" : "small", hit ? sfx.down : home ? sfx.score : sfx.place, home ? "Home" : undefined);
  };
  useTurn(bot && !rolling, s, () => (s!.roll ? move(raceMove(cfg, R, s!)) : doRoll()), 700 + trip * 140);

  if (!s) return <><Field key={s ? count : 0} look={LOOKS[skin.look]} w={w} h={h} art={picture} dice={dice} tokens={[]} /><Heads options={cfg.players} pick={(n) => setS(beginRace(cfg, n))}><Rivals id={id} /></Heads></>;

  const can = rolling ? [] : R.movable(s);
  const crowd = new Map<string, string[]>();
  s.pos.forEach((pp, p) => pp.forEach((i, k) => { if (i >= 0 && i < R.L) { const key = R.paths[p][i].join(); crowd.set(key, [...(crowd.get(key) ?? []), `${p}-${k}`]); } }));
  const tokens = s.pos.flatMap((pp, p) => pp.map((i, k) => {
    const tid = `${p}-${k}`, here = i >= 0 && i < R.L ? crowd.get(R.paths[p][i].join())! : [], n = here.indexOf(tid), live = !bot && p === s.turn && can.includes(k);
    let [x, y] = at(i < 0 ? cfg.yard!(seats[p], k) : i >= R.L ? cfg.done(seats[p], k) : R.paths[p][i]), tall = 0;
    if (here.length > 1) { if (cfg.together) tall = n * 1.5; else { const a = (n / here.length) * Math.PI * 2 + 0.6; x += Math.cos(a) * 2.2; y += Math.sin(a) * 2.2; } }
    return { id: tid, at: [x, y] as Pt, y: tall, color: SEATS[p][1], shape: skin.shape, r: here.length > 1 && !cfg.together ? skin.r * 0.72 : skin.r, live, pick: () => move(k), label: `${names[p]} piece ${k + 1}`, path: s.trail[tid]?.filter((j) => j < R.L).map((j) => at(R.paths[p][j])) };
  }));
  const say = s.roll && !rolling ? `Threw ${s.roll.text}` : bot ? "Computer" : "Your throw";
  return (
    <>
      <Field key={s ? count : 0} look={LOOKS[skin.look]} w={w} h={h} art={picture} dice={dice} tokens={tokens} />
      <Roster onNew={() => setS(cfg.players.length === 1 ? beginRace(cfg, cfg.players[0]) : null)} over={s.winner >= 0} note={s.winner >= 0 ? `${names[s.winner]} win${/s$/.test(names[s.winner]) ? "" : "s"}!` : rolling ? "Throwing…" : s.note || (s.roll && !bot ? "Pick a glowing piece." : "")}
        rows={s.pos.map((pp, p) => ({ name: names[p], color: SEATS[p][1], on: s.winner < 0 && s.turn === p, won: s.winner === p, say, info: `${pp.filter((i) => i >= R.L).length} of ${cfg.pieces} home` }))}>
        <div className="row">
          <button className="primary xl" onClick={doRoll} disabled={rolling || bot || !!s.roll || s.winner >= 0}>Throw</button>
        </div>
        <Rivals id={id} />
      </Roster>
    </>
  );
}

export const Ludo = () => <RaceBoard id="ludo" />;
export const Pachisi = () => <RaceBoard id="pachisi" />;
export const Chaupar = () => <RaceBoard id="chaupar" />;
export const ChowkaBhara = () => <RaceBoard id="chowka-bhara" />;
export const Senet = () => <RaceBoard id="senet" />;
export const RoyalGameOfUr = () => <RaceBoard id="royal-game-of-ur" />;
export const YutNori = () => <RaceBoard id="yut-nori" />;
export const HoundsAndJackals = () => <RaceBoard id="hounds-and-jackals" />;
