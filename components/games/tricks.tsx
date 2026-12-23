"use client";

import { useState, useSyncExternalStore } from "react";
import { Bot, useRival } from "@/components/Rivals";
import { Gate, type Card, CardFace } from "@/components/kit/cards";
import { shuffle } from "@/lib/timer";
import { feedback, finish, sfx } from "@/lib/arcade";

type St = {
  hands: Card[][]; trick: { p: number; c: Card }[]; leader: number; turn: number; taken: Card[][]; tricks: number[];
  scores: number[]; broken: boolean; bids: number[]; trump: number; phase: "bid" | "trump" | "play" | "end"; act: number; log: string; reserve: Card[][];
};
type Cfg = {
  id: string; suits: string[]; red: number[]; label: (r: number) => string; makeDeck: () => Card[]; hand: number; deal2?: number;
  power: (c: Card) => number; teams?: boolean; trump?: number; bid?: "spades" | "29"; noLeadSuit?: number; firstCard?: Card;
  points?: (c: Card) => number; round: (st: St) => number[]; target: number; lowWins?: boolean; single?: boolean; rules: string;
};

const ace = (c: Card) => (c.r === 1 ? 14 : c.r);
const team = (p: number) => p % 2;

const never = () => () => {};
const shy = (cfg: Cfg) => cfg.noLeadSuit ?? (cfg.bid === "spades" ? 0 : -1);
const strength = (cfg: Cfg, s: St, c: Card, lead: number) => (c.s === s.trump ? 200 : c.s === lead ? 100 : 0) + cfg.power(c);

function allowed(cfg: Cfg, s: St, c: Card): boolean {
  const hand = s.hands[s.turn], led = s.trick[0]?.c.s;
  if (s.phase !== "play") return false;
  if (led !== undefined) return c.s === led || !hand.some((x) => x.s === led);
  if (cfg.firstCard && s.tricks.every((t) => t === 0)) return c.s === cfg.firstCard.s && c.r === cfg.firstCard.r;
  return c.s !== shy(cfg) || s.broken || hand.every((x) => x.s === shy(cfg));
}
// lays one card; the fourth one settles the trick, and the winner leads next
function lay(cfg: Cfg, s: St, i: number): St {
  const c = s.hands[s.turn][i], hands = s.hands.map((h, p) => (p === s.turn ? h.filter((_, k) => k !== i) : h)), trick = [...s.trick, { p: s.turn, c }], broken = s.broken || c.s === shy(cfg) || c.s === s.trump, act = s.act + 1;
  if (trick.length < 4) return { ...s, hands, trick, broken, turn: (s.turn + 1) % 4, act };
  const lead = trick[0].c.s, win = trick.reduce((a, b) => (strength(cfg, s, b.c, lead) > strength(cfg, s, a.c, lead) ? b : a)).p;
  return { ...s, hands, trick: [], broken, act, leader: win, turn: win, taken: s.taken.map((t, p) => (p === win ? [...t, ...trick.map((x) => x.c)] : t)), tricks: s.tricks.map((t, p) => (p === win ? t + 1 : t)) };
}

// Deals the cards it can't see at random many times over, plays each deal out, and keeps the card that does best
function botCard(cfg: Cfg, s: St): number {
  const me = s.turn, can = s.hands[me].flatMap((c, i) => (allowed(cfg, s, c) ? [i] : []));
  if (can.length === 1) return can[0];
  const known = [...s.hands[me], ...s.taken.flat(), ...s.trick.map((x) => x.c)].map((c) => c.s * 20 + c.r), hidden = cfg.makeDeck().filter((c) => !known.includes(c.s * 20 + c.r));
  const total = new Map(can.map((i) => [i, 0])), end = performance.now() + 160;
  for (let g = 0; g < 60 && (g < 6 || performance.now() < end); g++) {
    let k = 0;
    const deal = shuffle(hidden), hands = s.hands.map((h, p) => (p === me ? h : deal.slice(k, (k += h.length))));
    for (const i of can) {
      let q = lay(cfg, { ...s, hands }, i);
      while (q.hands.some((h) => h.length)) {
        const hand = q.hands[q.turn], open = hand.flatMap((c, j) => (allowed(cfg, q, c) ? [j] : [])), lead = q.trick[0]?.c.s, pick = open[Math.floor(Math.random() * open.length)];
        // mostly sensible: the last to play wins cheaply or throws its lowest
        if (lead === undefined || Math.random() < 0.4) { q = lay(cfg, q, pick); continue; }
        const high = Math.max(...q.trick.map((x) => strength(cfg, q, x.c, lead))), sorted = open.sort((a, b) => strength(cfg, q, hand[a], lead) - strength(cfg, q, hand[b], lead)), over = sorted.find((j) => strength(cfg, q, hand[j], lead) > high);
        q = lay(cfg, q, cfg.lowWins ? [...sorted].reverse().find((j) => strength(cfg, q, hand[j], lead) < high) ?? sorted[0] : over !== undefined && !(cfg.teams && q.trick.length > 1 && strength(cfg, q, q.trick[q.trick.length - 2].c, lead) === high) ? over : sorted[0]);
      }
      const out = cfg.round(q), v = cfg.teams ? out[team(me)] - out[1 - team(me)] + (cfg.bid === "29" ? 0.02 * [me, (me + 2) % 4].reduce((a, p) => a + q.taken[p].reduce((b, c) => b + (V29[c.r] ?? 0), 0), 0) : 0) : (out[me] * 4 - out.reduce((a, b) => a + b, 0)) * (cfg.lowWins ? -1 : 1);
      total.set(i, total.get(i)! + v);
    }
  }
  return can.reduce((a, b) => (total.get(b)! > total.get(a)! ? b : a));
}
const suitOf = (hand: Card[], t: number) => hand.filter((c) => c.s === t);
const trumpPick = (cfg: Cfg, hand: Card[]) => [0, 1, 2, 3].reduce((a, b) => { const v = (t: number) => suitOf(hand, t).length * 10 + suitOf(hand, t).reduce((n, c) => n + cfg.power(c), 0); return v(b) > v(a) ? b : a; });
const spadesBid = (hand: Card[]) => {
  const n = [0, 1, 2, 3].reduce((v, t) => { const l = suitOf(hand, t), has = (r: number) => l.some((c) => c.r === r); return v + (has(1) ? 1 : 0) + (has(13) && l.length > 1 ? 0.75 : 0) + (has(12) && l.length > 2 ? 0.35 : 0) + (t ? (l.length < 2 && suitOf(hand, 0).length > 2 ? 0.6 : 0) : Math.max(0, l.length - 3) * 0.8); }, 0);
  return Math.max(1, Math.round(n));
};
const twentyNineBid = (hand: Card[], top: number) => {
  const worth = 14 + Math.max(...[0, 1, 2, 3].map((t) => { const l = suitOf(hand, t); return l.length * 1.3 + (l.some((c) => c.r === 11) ? 2 : 0) + (l.some((c) => c.r === 9) ? 1 : 0); })) + hand.reduce((a, c) => a + (V29[c.r] ?? 0) * 0.3, 0) - 2.5;
  return worth > top ? Math.max(16, top + 1) : 0;
};

function TrickGame({ cfg }: { cfg: Cfg }) {
  const fresh = (scores = [0, 0, 0, 0]): St => {
    const d = cfg.makeDeck();
    const first = cfg.deal2 ?? cfg.hand;
    const hands = [0, 1, 2, 3].map((p) => d.slice(p * cfg.hand, p * cfg.hand + first).sort((a, b) => a.s - b.s || cfg.power(b) - cfg.power(a)));
    const reserve = [0, 1, 2, 3].map((p) => d.slice(p * cfg.hand + first, (p + 1) * cfg.hand));
    const leader = cfg.firstCard ? hands.findIndex((h) => h.some((c) => c.s === cfg.firstCard!.s && c.r === cfg.firstCard!.r)) : 0;
    return { hands, trick: [], leader, turn: cfg.bid ? 0 : leader, taken: [[], [], [], []], tricks: [0, 0, 0, 0], scores, broken: false, bids: [-1, -1, -1, -1], trump: cfg.trump ?? -1, phase: cfg.bid ? "bid" : "play", act: 0, log: "", reserve };
  };
  const [s, setS] = useState<St>(fresh), { level } = useRival(cfg.id), bot = level > 0 && s.turn > 0 && s.phase !== "end";
  // Hearts shows who holds the 2♣, and that random deal can't match the prerendered page
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  const hand = s.hands[s.turn];
  const legal = (c: Card) => allowed(cfg, s, c);
  const play = (i: number) => {
    const c = hand[i];
    if (!legal(c)) return;
    const st = lay(cfg, s, i);
    if (st.trick.length) { feedback("small", sfx.place); return setS({ ...st, log: "" }); }
    const log = `Player ${st.turn + 1} took the trick: ${[...s.trick, { p: s.turn, c }].map((x) => `${cfg.label(x.c.r)}${cfg.suits[x.c.s]}`).join(" ")}`;
    feedback("medium", sfx.score, `P${st.turn + 1}`);
    if (st.hands.some((h) => h.length)) return setS({ ...st, log });
    const delta = cfg.round(st), scores = st.scores.map((v, k) => v + delta[k]);
    if (cfg.single || scores.some((v) => (cfg.lowWins ? v >= cfg.target : Math.abs(v) >= cfg.target))) {
      const l = cfg.teams ? scores.slice(0, 2) : scores;
      finish(cfg.id, level && l[0] !== (cfg.lowWins ? Math.min(...l) : Math.max(...l)) ? "loss" : "win");
    }
    setS({ ...st, scores, phase: "end", log: `${log}. Round over: ${labels.map((l, k) => `${l} ${delta[k] >= 0 ? "+" : ""}${delta[k]}`).join(", ")}.` });
  };

  const bid = (v: number) => {
    const bids = s.bids.map((b, p) => (p === s.turn ? v : b));
    const next = (s.turn + 1) % 4;
    if (cfg.bid === "spades") {
      if (bids.every((b) => b >= 0)) return setS({ ...s, bids, phase: "play", turn: s.leader, act: s.act + 1 });
      return setS({ ...s, bids, turn: next, act: s.act + 1 });
    }
    // 29: one bid each, 0 = pass, highest bidder picks trump
    if (bids.every((b) => b >= 0)) {
      const top = Math.max(...bids);
      const winner = top ? bids.indexOf(top) : 3;
      return setS({ ...s, bids: bids.map((b, p) => (p === winner ? Math.max(top, 16) : 0)), phase: "trump", turn: winner, act: s.act + 1 });
    }
    setS({ ...s, bids, turn: next, act: s.act + 1 });
  };
  const chooseTrump = (t: number) => {
    const hands = s.hands.map((h, p) => [...h, ...s.reserve[p]].sort((a, b) => a.s - b.s || cfg.power(b) - cfg.power(a)));
    setS({ ...s, hands, reserve: [[], [], [], []], trump: t, phase: "play", turn: s.leader, act: s.act + 1, log: `Trump is ${cfg.suits[t]}.` });
  };

  const face = (c: Card, on?: () => void, live?: boolean) => (
    <button key={`${c.s}-${c.r}`} className={`pcard ${cfg.id === "ganjifa" ? "round" : ""} ${cfg.red.includes(c.s) ? "red" : ""} ${live ? "live" : ""}`} onClick={on} disabled={!on}
      aria-label={`${cfg.label(c.r)} of ${cfg.suits[c.s]}`}>
      {cfg.id === "ganjifa" ? <><span>{cfg.label(c.r)}</span><span>{cfg.suits[c.s]}</span></> : <CardFace {...c} />}
    </button>
  );
  const topBid = Math.max(...s.bids, 15);
  const labels = cfg.teams ? ["Team 1+3", "Team 2+4"] : ["P1", "P2", "P3", "P4"];
  const shown = cfg.teams ? [s.scores[0], s.scores[1]] : s.scores;
  const over = s.phase === "end" && (cfg.single || s.scores.some((v) => (cfg.lowWins ? v >= cfg.target : Math.abs(v) >= cfg.target)));
  const best = cfg.lowWins ? Math.min(...shown) : Math.max(...shown);
  const winners = labels.filter((_, k) => shown[k] === best);
  if (!inBrowser) return null;

  return (
    <>
      <div className="teams">{shown.map((v, k) => <div key={k} className={`team ${(cfg.teams ? team(s.turn) : s.turn) === k && s.phase !== "end" ? "on" : ""}`}>{labels[k]}<b>{v}</b></div>)}</div>
      <div className="box" style={{ textAlign: "center" }}>
        <p className="kicker">
          Tricks {s.tricks.map((t, k) => `P${k + 1}:${t}`).join(" ")}
          {s.trump >= 0 ? ` · trump ${cfg.suits[s.trump]}` : ""}{s.bids.some((b) => b > 0) && cfg.bid === "spades" ? ` · bids ${s.bids.join("/")}` : ""}
        </p>
        <div className="trick">{s.trick.map((x) => <div key={x.p}><span className="kicker">P{x.p + 1}</span>{face(x.c)}</div>)}</div>
        {s.log && <p className="muted">{s.log}</p>}
        {over && <p className="huge">{winners.join(" & ").toUpperCase()} {winners.length > 1 ? "TIE" : "WINS"}!</p>}
        {s.phase === "end" ? (
          <div className="row">
            {over
              ? <button className="primary xl" onClick={() => setS(fresh())}>New game</button>
              : <button className="primary xl" onClick={() => setS(fresh(s.scores))}>Next round ▶</button>}
          </div>
        ) : (
          <Gate key={s.act} who={`Player ${s.turn + 1}`} seat={s.turn} mine={<div className="phand">{s.hands[0].map((c) => face(c))}</div>}>
            <div className="phand">{hand.map((c, i) => face(c, legal(c) ? () => play(i) : undefined, legal(c)))}</div>
            {s.phase === "bid" && cfg.bid === "spades" && (
              <div className="letters">{Array.from({ length: 14 }, (_, v) => <button key={v} onClick={() => bid(v)}>{v}</button>)}</div>
            )}
            {s.phase === "bid" && cfg.bid === "29" && (
              <div className="row">
                <button onClick={() => bid(0)}>Pass</button>
                {Array.from({ length: 28 - topBid }, (_, k) => topBid + 1 + k).slice(0, 6).map((v) => <button key={v} onClick={() => bid(v)}>Bid {v}</button>)}
              </div>
            )}
            {s.phase === "trump" && <div className="row">{cfg.suits.map((x, k) => <button key={x} className="xl" onClick={() => chooseTrump(k)}>{x}</button>)}</div>}
          </Gate>
        )}
        <Bot on={bot} step={s} wait={s.trick.length ? 700 : 1300} act={() => {
          if (s.phase === "play") return play(botCard(cfg, s));
          if (s.phase === "trump") return chooseTrump(trumpPick(cfg, hand));
          bid(cfg.bid === "spades" ? spadesBid(hand) : twentyNineBid(hand, topBid));
        }} />
        <p className="muted">{cfg.rules}</p>
      </div>
    </>
  );
}

const std = () => shuffle([0, 1, 2, 3].flatMap((s) => Array.from({ length: 13 }, (_, k) => ({ s, r: k + 1 }))));
const rankLabel = (r: number) => ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"][r];

const HEARTS: Cfg = {
  id: "hearts", suits: ["♠", "♥", "♦", "♣"], red: [1, 2], label: rankLabel, makeDeck: std, hand: 13, power: ace,
  noLeadSuit: 1, firstCard: { s: 3, r: 2 }, target: 100, lowWins: true,
  round: (st) => {
    const pts = st.taken.map((t) => t.filter((c) => c.s === 1).length + (t.some((c) => c.s === 0 && c.r === 12) ? 13 : 0));
    const moon = pts.indexOf(26);
    return moon >= 0 ? pts.map((_, k) => (k === moon ? 0 : 26)) : pts;
  },
  rules: "Follow suit. Each heart is 1 point, the Q♠ is 13. Take all of them to shoot the moon. Lowest score when someone hits 100 wins.",
};

const SPADES: Cfg = {
  id: "spades", suits: ["♠", "♥", "♦", "♣"], red: [1, 2], label: rankLabel, makeDeck: std, hand: 13, power: ace, teams: true, bid: "spades", trump: 0, target: 300,
  round: (st) => {
    const out = [0, 0, 0, 0];
    [0, 1].forEach((t) => {
      const bid = st.bids[t] + st.bids[t + 2], got = st.tricks[t] + st.tricks[t + 2];
      out[t] = got >= bid ? 10 * bid + (got - bid) : -10 * bid;
    });
    return out;
  },
  rules: "Partners sit across. Bid your tricks, spades always trump. Make your team's bid for 10 a trick. First team to 300.",
};

const P29: Record<number, number> = { 11: 8, 9: 7, 1: 6, 10: 5, 13: 4, 12: 3, 8: 2, 7: 1 };
const V29: Record<number, number> = { 11: 3, 9: 2, 1: 1, 10: 1 };
const TWENTY_NINE: Cfg = {
  id: "twenty-nine", suits: ["♠", "♥", "♦", "♣"], red: [1, 2], label: rankLabel, hand: 8, deal2: 4, teams: true, bid: "29", target: 6,
  makeDeck: () => shuffle([0, 1, 2, 3].flatMap((s) => [7, 8, 9, 10, 11, 12, 13, 1].map((r) => ({ s, r })))),
  power: (c) => P29[c.r],
  round: (st) => {
    const bidder = st.bids.findIndex((b) => b > 0), t = team(bidder);
    const pts = [0, 1].map((k) => [k, k + 2].reduce((a, p) => a + st.taken[p].reduce((b, c) => b + (V29[c.r] ?? 0), 0), 0));
    const out = [0, 0, 0, 0];
    out[t] = pts[t] >= st.bids[bidder] ? 1 : -1;
    return out;
  },
  rules: "32 cards, J > 9 > A > 10 > K > Q > 8 > 7. Bid 16–28 on four cards, the winner picks trump. J=3, 9=2, A and 10 = 1. Make the bid for +1. First to 6.",
};

const GANJIFA: Cfg = {
  id: "ganjifa", suits: ["☀", "☾", "♛", "⚔", "✿", "♜", "✦", "❖"], red: [0, 2, 4, 6], hand: 24, single: true, target: 0,
  label: (r) => (r === 11 ? "W" : r === 12 ? "S" : `${r}`),
  makeDeck: () => shuffle(Array.from({ length: 8 }, (_, s) => Array.from({ length: 12 }, (_, k) => ({ s, r: k + 1 }))).flat()),
  // Shah > Wazir, then numerals: 10 high in the first four suits, 1 high in the last four
  power: (c) => (c.r >= 11 ? c.r + 10 : c.s < 4 ? c.r : 11 - c.r),
  round: (st) => st.tricks,
  rules: "Mughal-era circular cards: 8 suits, Shah (S) and Wazir (W) on top. In the last four suits the low numbers beat the high ones. No trumps. Most tricks wins.",
};

export const Hearts = () => <TrickGame cfg={HEARTS} />;
export const Spades = () => <TrickGame cfg={SPADES} />;
export const TwentyNine = () => <TrickGame cfg={TWENTY_NINE} />;
export const Ganjifa = () => <TrickGame cfg={GANJIFA} />;
