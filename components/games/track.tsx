"use client";

import { useState } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";
import { beginTrack, GEESE, goose, HAZARDS, JUMPS, snakes, type Track } from "@/lib/table/track";
import Field, { Heads, Roster, SEATS, useThrow, type Pt, type Relief } from "@/components/table/Field";
import { ANIMALS } from "@/components/table/Figure";
import { LOOKS } from "@/components/table/looks";
import Rivals, { useRival, useTurn } from "@/components/Rivals";

type Setup = { id: string; look: keyof typeof LOOKS; w: number; h: number; dice: number; goal: number; at: (n: number, p: number) => Pt; art: React.ReactNode; relief?: Relief; slide?: (from: number) => Pt[]; play: (s: Track, dice: number[], names: string[]) => Track };
const NAMES = SEATS.map((s) => s[0]);

function TrackGame({ g }: { g: Setup }) {
  const [s, setS] = useState<Track | null>(null);
  const [dice, setDice] = useState({ kind: "d6" as const, values: Array(g.dice).fill(6) as number[], roll: 0 });
  const [rolling, cast] = useThrow(), rival = useRival(g.id), bot = !!rival.level && !!s && s.winner < 0 && s.turn > 0, trip = Math.max(0, ...Object.values(s?.trail ?? {}).map((t) => t.length));
  const roll = () => {
    const values = dice.values.map(() => 1 + Math.floor(Math.random() * 6)), now = s!;
    setDice({ ...dice, values, roll: dice.roll + 1 });
    cast(() => {
      const q = g.play(now, values, NAMES), me = now.turn, moved = q.pos[me] - now.pos[me];
      setS(q);
      if (q.winner >= 0) finish(g.id, bot ? "loss" : "win");
      else if (q.slid[me]) feedback("medium", moved > 0 ? sfx.up : sfx.down);
      else feedback("small", sfx.place);
    });
  };
  useTurn(bot && !rolling, s, roll, 800 + trip * 140);
  if (!s) return <><Field look={LOOKS[g.look]} w={g.w} h={g.h} art={g.art} relief={g.relief} dice={dice} tokens={[]} /><Heads options={[2, 3, 4]} pick={(n) => setS(beginTrack(n))}><Rivals id={g.id} /></Heads></>;

  const crowd = (p: number): Pt => {
    const [x, y] = g.at(s.pos[p], p), here = s.pos.flatMap((q, i) => (q === s.pos[p] ? [i] : [])), k = here.indexOf(p);
    return !s.pos[p] || here.length < 2 ? [x, y] : [x + (k % 2 ? 2.2 : -2.2), y + (k > 1 ? 2.2 : here.length > 2 ? -2.2 : 0)];
  };
  return (
    <>
      <Field look={LOOKS[g.look]} w={g.w} h={g.h} art={g.art} relief={g.relief} dice={dice} tokens={s.pos.map((n, p) => {
        const hops = (s.trail[p] ?? []).map((q) => g.at(q, p)), ride = s.slid[p] ? g.slide!(s.slid[p]) : [];
        return { id: String(p), at: crowd(p), color: SEATS[p][1], shape: "pawn" as const, r: 2.7, path: [...hops, ...ride], glide: ride.length ? hops.length : undefined };
      })} />
      <Roster onNew={() => setS(null)} over={s.winner >= 0} note={s.winner >= 0 ? `${NAMES[s.winner]} wins!` : rolling ? "Rolling…" : s.note}
        rows={s.pos.map((n, p) => ({ name: NAMES[p], color: SEATS[p][1], on: s.winner < 0 && s.turn === p, won: s.winner === p, say: bot ? "Computer" : "Your roll", info: n ? `On ${n}, ${g.goal - n} to go` : "At the start" }))}>
        <div className="row">
          <button className="primary xl" onClick={roll} disabled={rolling || bot || s.winner >= 0}>Roll</button>
        </div>
        <Rivals id={g.id} />
      </Roster>
    </>
  );
}

const square = (n: number): Pt => { const r = Math.floor((n - 1) / 10), k = (n - 1) % 10; return [(r % 2 ? 9 - k : k) * 10 + 5, 95 - r * 10]; };
const body = (head: number, tail: number): Pt[] => {
  const [x1, y1] = square(head), [x2, y2] = square(tail), len = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / len, ny = (x2 - x1) / len, waves = Math.max(1, Math.round(len / 24)), n = Math.round(len / 2.4);
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, w = Math.sin(t * Math.PI * 2 * waves) * 3.6 * Math.min(1, t * 5, (1 - t) * 5); return [+(x1 + (x2 - x1) * t + nx * w).toFixed(2), +(y1 + (y2 - y1) * t + ny * w).toFixed(2)]; });
};
const HIDES = ["#2f9e4f", "#d8443a", "#7a4fc4", "#e08a1e", "#1d8fa8", "#c93b83", "#6f9a1f", "#3566c9"], TINTS = ["#fdf3d8", "#f8d27c", "#f2a889", "#a5d6bb"];
const links = Object.entries(JUMPS).map(([a, b]): Pt => [+a, b]);
const JUNGLE: Relief = { ladders: links.filter(([a, b]) => b > a).map(([a, b]) => [square(a), square(b)]), snakes: links.filter(([a, b]) => b < a).map(([a, b], i) => ({ pts: body(a, b), color: HIDES[i] })) };
const JUNGLE_ART = Array.from({ length: 100 }, (_, i) => {
  const n = i + 1, [x, y] = square(n), tint = n === 100 ? "#d8443a" : TINTS[(Math.floor(i / 10) + ((x - 5) / 10)) % 4];
  return (
    <g key={n}>
      <rect x={x - 5} y={y - 5} width={10} height={10} fill={tint} stroke="#7a3b1c" strokeWidth={0.35} />
      {n === 100 && <path transform={`translate(${x + 1} ${y + 1}) scale(1.5)`} d="M0-2.2.6-.7 2.2-.7.9.3 1.4 1.9 0 1-1.4 1.9-.9.3-2.2-.7-.6-.7z" fill="#ffd34d" />}
      <text x={x - 4.3} y={y - 1.7} fontSize={n === 100 ? 3 : 3.1} fontWeight={800} fontFamily="Trebuchet MS, Verdana, sans-serif" fill={n === 100 ? "#fff" : "#4a2412"}>{n}</text>
    </g>
  );
});
const waiting = (p: number): Pt => [-4.6, 94 - p * 8];
const SNAKES: Setup = { id: "snakes-and-ladders", look: "jungle", w: 100, h: 100, dice: 1, goal: 100, at: (n, p) => (n ? square(n) : waiting(p)), art: JUNGLE_ART, relief: JUNGLE, slide: (n) => (JUMPS[n] < n ? body(n, JUMPS[n]) : [square(JUMPS[n])]), play: snakes };

// 63 spaces fill a nine by seven spiral exactly, ending in the middle
const SPIRAL = (() => {
  const out: Pt[] = [], seen = new Set<string>();
  let x = 0, y = 6, dx = 1, dy = 0;
  const free = (a: number, b: number) => a >= 0 && b >= 0 && a < 9 && b < 7 && !seen.has(`${a},${b}`);
  while (out.length < 63) {
    out.push([x * 12 + 6, y * 12 + 6]);
    seen.add(`${x},${y}`);
    if (!free(x + dx, y + dy)) [dx, dy] = [dy, -dx];
    x += dx;
    y += dy;
  }
  return out;
})();
const TROUBLE: Record<string, [string, React.ReactNode]> = {
  Bridge: ["#8fc7dd", <path key="b" d="M-4 2.4C-3-1.6 3-1.6 4 2.4M-4 0C-3-4 3-4 4 0M-2.2-1.9v3.4M0-2.8v3.2M2.2-1.9v3.4" fill="none" stroke="#5a3418" strokeWidth={0.7} />],
  Inn: ["#f3c063", <path key="i" d="M-3.6 3V-.6L0-3.6 3.6-.6V3zM-1 3V.6h2V3z" fill="#9b2f20" fillRule="evenodd" />],
  Well: ["#a9cbb0", <path key="w" d="M-3 3V.4h6V3zM-2.6.4v-3M2.6.4v-3M-3.6-2.6 0-4.4l3.6 1.8z" fill="#5c6b73" stroke="#3a454b" strokeWidth={0.6} />],
  Maze: ["#c7b2dd", <path key="m" d="M-3.4 3.2v-6.4h6.8v6.4h-4.6V-1h2.4v2" fill="none" stroke="#4b2d6b" strokeWidth={0.9} />],
  Prison: ["#b9bcc4", <path key="p" d="M-3.4-3h6.8v6h-6.8zM-1.7-3v6M0-3v6M1.7-3v6" fill="none" stroke="#2e3238" strokeWidth={0.8} />],
  Death: ["#3a3034", <path key="d" d="M-2.8-.6a2.8 2.8 0 1 1 5.6 0c0 1-.6 1.6-1 2v1.6h-3.6V1.4c-.4-.4-1-1-1-2zM-1.5-.8a.7.7 0 1 0 1.2 0 .7.7 0 1 0-1.2 0zM.3-.8a.7.7 0 1 0 1.2 0A.7.7 0 1 0 .3-.8z" fill="#f4ecdd" fillRule="evenodd" />],
};
const GOOSE_ART = (
  <>
    <rect width={108} height={84} fill="#24563b" />
    <polyline points={SPIRAL.join(" ")} fill="none" stroke="#1a3d2a" strokeWidth={11.6} strokeLinecap="square" />
    <polyline points={SPIRAL.join(" ")} fill="none" stroke="#f7ebce" strokeWidth={10.6} strokeLinecap="square" />
    {SPIRAL.map(([x, y], i) => {
      const n = i + 1, bad = TROUBLE[HAZARDS[n]], bird = GEESE.includes(n);
      return (
        <g key={n} transform={`translate(${x} ${y})`}>
          <rect x={-5.2} y={-5.2} width={10.4} height={10.4} rx={0.8} fill={n === 63 ? "#e0a92e" : bad?.[0] ?? (bird ? "#f3cf8a" : "#f7ebce")} stroke="#6b4423" strokeWidth={0.4} />
          {bird && <g transform="translate(.8 1.2) scale(.36)">{ANIMALS.goose}</g>}
          {bad && <g transform="translate(.6 1.2)">{bad[1]}</g>}
          {n === 63 && <path transform="translate(.4 1.2) scale(1.5)" d="M0-2.2.6-.7 2.2-.7.9.3 1.4 1.9 0 1-1.4 1.9-.9.3-2.2-.7-.6-.7z" fill="#8f2417" />}
          <text x={-4.5} y={-1.9} fontSize={3} fontWeight={700} fontFamily="Georgia, serif" fill={n === 58 ? "#f4ecdd" : "#4a2412"}>{n}</text>
        </g>
      );
    })}
  </>
);
const GOOSE: Setup = { id: "game-of-the-goose", look: "farm", w: 108, h: 84, dice: 2, goal: 63, at: (n, p) => (n ? SPIRAL[n - 1] : [-4.6, 79 - p * 7]), art: GOOSE_ART, play: goose };

export const SnakesAndLadders = () => <TrackGame g={SNAKES} />;
export const GameOfTheGoose = () => <TrackGame g={GOOSE} />;
