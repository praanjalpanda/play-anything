"use client";

import { useState, type ReactNode } from "react";
import { shuffle } from "@/lib/timer";
import { useSave } from "@/lib/arcade";
import { MEN } from "@/components/table/Figure";

export type Card = { s: number; r: number };
export const SUITS = ["♠", "♥", "♦", "♣"];
export const RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
export const key = (c: Card) => `${c.r}${SUITS[c.s]}`;
export const same = (a: Card, b: Card) => a.s === b.s && a.r === b.r;
export const deck = (ranks: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]) => shuffle([0, 1, 2, 3].flatMap((s) => ranks.map((r) => ({ s, r }))));
export const deal = <T,>(cards: T[], players: number, n: number) => ({
  hands: Array.from({ length: players }, (_, p) => cards.slice(p * n, p * n + n)),
  rest: cards.slice(players * n),
});
export const bySuit = (a: Card, b: Card) => a.s - b.s || a.r - b.r;

const PIP = ["M0-4.6C2-2 4.6-.4 4.6 1.8 4.6 4 1.8 4.4.7 2.8.8 4 1.3 4.7 2 5.2H-2C-1.3 4.7-.8 4-.7 2.8-1.8 4.4-4.6 4-4.6 1.8-4.6-.4-2-2 0-4.6z", "M0 4.8C-1.6 2.6-4.7 1-4.7-1.7-4.7-4.6-1-4.9 0-2.2 1-4.9 4.7-4.6 4.7-1.7 4.7 1 1.6 2.6 0 4.8z", "M0-5 3.7 0 0 5-3.7 0z", "M0-4.9A2.3 2.3 0 0 1 1.7-1.1 2.3 2.3 0 1 1 .7 2.4C.8 3.8 1.3 4.7 2 5.2H-2C-1.3 4.7-.8 3.8-.7 2.4A2.3 2.3 0 1 1-1.7-1.1 2.3 2.3 0 0 1 0-4.9z"];
const L = 32, M = 46, R = 60;
const LAYOUT: Record<number, [number, number][]> = {
  2: [[M, 30], [M, 100]], 3: [[M, 30], [M, 65], [M, 100]], 4: [[L, 30], [R, 30], [L, 100], [R, 100]], 5: [[L, 30], [R, 30], [M, 65], [L, 100], [R, 100]], 6: [[L, 30], [R, 30], [L, 65], [R, 65], [L, 100], [R, 100]],
  7: [[L, 30], [R, 30], [M, 47], [L, 65], [R, 65], [L, 100], [R, 100]], 8: [[L, 30], [R, 30], [M, 47], [L, 65], [R, 65], [M, 83], [L, 100], [R, 100]],
  9: [[L, 28], [R, 28], [L, 52], [R, 52], [M, 65], [L, 78], [R, 78], [L, 102], [R, 102]], 10: [[L, 28], [R, 28], [M, 40], [L, 52], [R, 52], [L, 78], [R, 78], [M, 90], [L, 102], [R, 102]],
};
const COURT: Record<number, string> = { 11: MEN.N, 12: MEN.Q, 13: MEN.K };

// Real pip layouts; the court cards are the matching chessmen, printed both ways up
export function CardFace({ s, r }: Card) {
  const corner = <><text x={11} y={19} textAnchor="middle" fontSize={17} fontWeight={800} letterSpacing={r === 10 ? -1.5 : 0}>{RANKS[r]}</text><path d={PIP[s]} transform="translate(11 28)" /></>;
  return (
    <svg viewBox="0 0 92 130" fill="currentColor" aria-hidden>
      {corner}<g transform="rotate(180 46 65)">{corner}</g>
      {r === 1 ? <path d={PIP[s]} transform="translate(46 65) scale(4)" /> : LAYOUT[r]?.map(([x, y]) => <path key={`${x}${y}`} d={PIP[s]} transform={`translate(${x} ${y}) scale(${y > 65 ? -1.5 : 1.5})`} />)}
      {COURT[r] && <><rect x={22} y={14} width={48} height={102} rx={3} fill="#f6e2ad" stroke="currentColor" strokeWidth={1.2} /><path d="M22 65h48" stroke="currentColor" strokeWidth={1.2} />{[0, 180].map((a) => <g key={a} transform={`rotate(${a} 46 65)`}><path d={COURT[r]} transform="translate(46 44) scale(2.1)" stroke="#fffdf6" strokeWidth={0.6} /><path d={PIP[s]} transform="translate(29 22) scale(.9)" /></g>)}</>}
    </svg>
  );
}
const BACK = <svg viewBox="0 0 92 130" aria-hidden><rect x={5} y={5} width={82} height={120} rx={5} fill="#8f1f36" />{Array.from({ length: 28 }, (_, i) => <path key={i} transform={`translate(${16 + (i % 4) * 20} ${17 + Math.floor(i / 4) * 16})`} d="M0-7 9 0 0 7-9 0zM0-3.4 4.4 0 0 3.4-4.4 0z" fill="#f0c75e" fillRule="evenodd" fillOpacity={0.75} />)}<rect x={8} y={8} width={76} height={114} rx={3} fill="none" stroke="#fffdf6" strokeWidth={1.4} /></svg>;

export function CardView({ c, on, live, picked, back, label }: { c?: Card; on?: () => void; live?: boolean; picked?: boolean; back?: boolean; label?: string }) {
  if (back || !c)
    return <button className={`pcard back ${live ? "live" : ""}`} onClick={on} disabled={!on} aria-label={label ?? "Face-down card"}>{BACK}</button>;
  const red = c.s === 1 || c.s === 2;
  return (
    <button className={`pcard ${red ? "red" : ""} ${live ? "live" : ""} ${picked ? "picked" : ""}`} onClick={on} disabled={!on}
      aria-label={label ?? `${RANKS[c.r]} of ${["spades", "hearts", "diamonds", "clubs"][c.s]}`} aria-pressed={picked}>
      <CardFace {...c} />
    </button>
  );
}

export function Hand({ cards, live, picked, on }: { cards: Card[]; live?: (c: Card, i: number) => boolean; picked?: (i: number) => boolean; on?: (c: Card, i: number) => void }) {
  return (
    <div className="phand">
      {cards.map((c, i) => (
        <CardView key={key(c) + i} c={c} live={live?.(c, i)} picked={picked?.(i)} on={on && (!live || live(c, i)) ? () => on(c, i) : undefined} />
      ))}
    </div>
  );
}

// Hides a player's hand until they take the screen; remount with a new key each turn.
// Against the computer there is nobody to hide from: seat 0 is the person, and mine stays on show while the others play.
export function Gate({ who, note, seat, mine, children }: { who: string; note?: string; seat?: number; mine?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false), solo = useSave().rival > 0 && seat !== undefined;
  if (solo && seat) return <><p className="status">{who.toUpperCase()} IS PLAYING…</p>{mine}</>;
  if (open || solo) return <>{children}</>;
  return (
    <div className="box" style={{ textAlign: "center" }}>
      <p className="huge">PASS TO {who.toUpperCase()}</p>
      {note && <p className="muted">{note}</p>}
      <div className="row"><button className="primary xl" onClick={() => setOpen(true)}>Show my cards</button></div>
    </div>
  );
}

export function Count({ options, pick, label = "HOW MANY PLAYERS?" }: { options: number[]; pick: (n: number) => void; label?: string }) {
  return (
    <div className="box" style={{ textAlign: "center" }}>
      <p className="huge">{label}</p>
      <div className="row">{options.map((n) => <button key={n} className="primary xl" onClick={() => pick(n)}>{n}</button>)}</div>
    </div>
  );
}

// ace-high value 2..14
const hi = (r: number) => (r === 1 ? 14 : r);

// 5-card poker score, compare arrays lexicographically
export function poker5(cs: Card[]): number[] {
  const v = cs.map((c) => hi(c.r)).sort((a, b) => b - a);
  const flush = cs.every((c) => c.s === cs[0].s);
  const uniq = [...new Set(v)];
  let straightTop = 0;
  if (uniq.length === 5 && v[0] - v[4] === 4) straightTop = v[0];
  if (uniq.join() === "14,5,4,3,2") straightTop = 5;
  const groups = uniq.map((x) => [v.filter((y) => y === x).length, x]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const shape = groups.map((g) => g[0]).join("");
  const kick = groups.map((g) => g[1]);
  if (straightTop && flush) return [8, straightTop];
  if (shape === "41") return [7, ...kick];
  if (shape === "32") return [6, ...kick];
  if (flush) return [5, ...v];
  if (straightTop) return [4, straightTop];
  if (shape === "311") return [3, ...kick];
  if (shape === "221") return [2, ...kick];
  if (shape === "2111") return [1, ...kick];
  return [0, ...v];
}
export const cmp = (a: number[], b: number[]) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0);
  return 0;
};
export function bestPoker(cs: Card[]): number[] {
  let best: number[] = [-1];
  const n = cs.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    const five = cs.filter((_, i) => i !== a && i !== b);
    if (n === 7) { const s = poker5(five); if (cmp(s, best) > 0) best = s; }
  }
  return n === 5 ? poker5(cs) : best;
}
export const POKER_NAMES = ["High card", "Pair", "Two pair", "Three of a kind", "Straight", "Flush", "Full house", "Four of a kind", "Straight flush"];

// Teen Patti: trail > pure sequence > sequence > colour > pair > high card
export function teenPatti(cs: Card[]): number[] {
  const v = cs.map((c) => hi(c.r)).sort((a, b) => b - a);
  const flush = cs.every((c) => c.s === cs[0].s);
  let seq = 0;
  if (v[0] - v[1] === 1 && v[1] - v[2] === 1) seq = v[0];
  // A-2-3 ranks just below A-K-Q
  if (v.join() === "14,3,2") seq = 13.5;
  if (v[0] === v[2]) return [5, v[0]];
  if (seq && flush) return [4, seq];
  if (seq) return [3, seq];
  if (flush) return [2, ...v];
  if (v[0] === v[1] || v[1] === v[2]) { const pair = v[1]; return [1, pair, v[0] === v[1] ? v[2] : v[0]]; }
  return [0, ...v];
}
export const TEEN_NAMES = ["High card", "Pair", "Colour", "Sequence", "Pure sequence", "Trail"];
