"use client";

import { useState, type ReactNode } from "react";
import { shuffle } from "@/lib/timer";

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

export function CardView({ c, on, live, picked, back, label }: { c?: Card; on?: () => void; live?: boolean; picked?: boolean; back?: boolean; label?: string }) {
  if (back || !c)
    return <button className={`pcard back ${live ? "live" : ""}`} onClick={on} disabled={!on} aria-label={label ?? "Face-down card"} />;
  const red = c.s === 1 || c.s === 2;
  return (
    <button className={`pcard ${red ? "red" : ""} ${live ? "live" : ""} ${picked ? "picked" : ""}`} onClick={on} disabled={!on}
      aria-label={label ?? `${RANKS[c.r]} of ${["spades", "hearts", "diamonds", "clubs"][c.s]}`} aria-pressed={picked}>
      <span>{RANKS[c.r]}</span><span>{SUITS[c.s]}</span>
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
export function Gate({ who, note, children }: { who: string; note?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  if (open) return <>{children}</>;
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
