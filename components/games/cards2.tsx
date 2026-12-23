"use client";

import { useState } from "react";
import { CardView, Count, Gate, Hand, POKER_NAMES, TEEN_NAMES, bestPoker, bySuit, cmp, deck, teenPatti, type Card } from "@/components/kit/cards";
import { Bot, useRival } from "@/components/Rivals";
import { holdemOdds, teenOdds } from "@/lib/bot/cards";
import { feedback, finish, sfx } from "@/lib/arcade";

const Chips = ({ chips, turn, out }: { chips: number[]; turn: number; out?: boolean[] }) => (
  <div className="teams">{chips.map((c, k) => <div key={k} className={`team ${turn === k ? "on" : ""}`} style={{ opacity: out?.[k] ? 0.4 : 1 }}>P{k + 1}<b>{c}</b></div>)}</div>
);

export function TeenPatti() {
  type S = { chips: number[]; hands: Card[][]; seen: boolean[]; folded: boolean[]; stake: number; pot: number; turn: number; act: number; result: string };
  const [s, setS] = useState<S | null>(null), { level } = useRival("teen-patti");
  const hand = (chips: number[], result = ""): S => {
    const d = deck(), live = chips.map((c) => c > 0);
    return {
      chips: chips.map((c, p) => (live[p] ? c - 1 : c)), hands: chips.map((_, p) => d.slice(p * 3, p * 3 + 3)),
      seen: chips.map(() => false), folded: live.map((l) => !l), stake: 1, pot: live.filter(Boolean).length, turn: live.indexOf(true), act: 0, result,
    };
  };
  if (!s) return <Count options={[3, 4, 5, 6]} pick={(n) => setS(hand(Array(n).fill(100)))} />;
  const n = s.chips.length;
  const active = s.folded.flatMap((f, p) => (f ? [] : [p]));
  const nextActive = (from: number, folded: boolean[]) => { for (let k = 1; k <= n; k++) if (!folded[(from + k) % n]) return (from + k) % n; return from; };
  const cost = (mult = 1) => s.stake * mult * (s.seen[s.turn] ? 2 : 1);

  const win = (st: S, p: number, why: string) => {
    const chips = [...st.chips];
    chips[p] += st.pot;
    finish("teen-patti", level && p ? "loss" : "win");
    setS({ ...st, chips, pot: 0, turn: -1, result: `Player ${p + 1} wins ${st.pot} chips. ${why}` });
  };
  const pay = (amount: number, stake: number) => {
    const chips = [...s.chips];
    const paid = Math.min(amount, chips[s.turn]);
    chips[s.turn] -= paid;
    feedback("small", sfx.place);
    setS({ ...s, chips, pot: s.pot + paid, stake, turn: nextActive(s.turn, s.folded), act: s.act + 1 });
  };
  const pack = () => {
    const folded = s.folded.map((f, p) => f || p === s.turn);
    const left = folded.flatMap((f, p) => (f ? [] : [p]));
    if (left.length === 1) return win({ ...s, folded }, left[0], "Everyone else packed.");
    setS({ ...s, folded, turn: nextActive(s.turn, folded), act: s.act + 1 });
  };
  const show = () => {
    const other = active.find((p) => p !== s.turn)!;
    const chips = [...s.chips];
    const paid = Math.min(cost(), chips[s.turn]);
    chips[s.turn] -= paid;
    const st = { ...s, chips, pot: s.pot + paid };
    const a = teenPatti(s.hands[s.turn]), b = teenPatti(s.hands[other]);
    const winner = cmp(a, b) > 0 ? s.turn : other;
    win(st, winner, `Show: P${s.turn + 1} ${TEEN_NAMES[a[0]]} vs P${other + 1} ${TEEN_NAMES[b[0]]}.`);
  };

  if (s.turn < 0)
    return (
      <>
        <Chips chips={s.chips} turn={-1} />
        <div className="box" style={{ textAlign: "center" }}>
          <p className="prompt">{s.result}</p>
          {s.hands.map((h, p) => !s.folded[p] && <div key={p} className="row"><span className="kicker">P{p + 1}</span>{h.map((c, i) => <CardView key={i} c={c} />)}</div>)}
          <div className="row">{level > 0 && s.chips[0] <= 0 ? <><p className="huge">OUT OF CHIPS!</p><button className="primary xl" onClick={() => setS(null)}>New game</button></> : s.chips.filter((c) => c > 0).length === 1
              ? <><p className="huge">PLAYER {s.chips.findIndex((c) => c > 0) + 1} WINS THE TABLE!</p><button className="primary xl" onClick={() => setS(null)}>New game</button></>
              : <button className="primary xl" onClick={() => setS(hand(s.chips))}>Next hand ▶</button>}</div>
        </div>
      </>
    );

  return (
    <>
      <Chips chips={s.chips} turn={s.turn} out={s.folded} />
      <div className="box" style={{ textAlign: "center" }}>
        <p className="kicker">Pot {s.pot} · blind stake {s.stake} · {active.length} still in</p>
        <Gate key={s.act} who={`Player ${s.turn + 1}`} note={s.seen[s.turn] ? "You've seen your cards." : "You're playing blind. Seeing your cards doubles your bets."}
          seat={s.turn} mine={<div className="phand">{s.hands[0].map((c, i) => <CardView key={i} c={c} back={!s.seen[0]} />)}</div>}>
          <div className="phand">{s.hands[s.turn].map((c, i) => <CardView key={i} c={c} back={!s.seen[s.turn]} />)}</div>
          {s.seen[s.turn] && <p className="muted">{TEEN_NAMES[teenPatti(s.hands[s.turn])[0]]}</p>}
          <div className="row">
            {!s.seen[s.turn] && <button onClick={() => setS({ ...s, seen: s.seen.map((v, p) => v || p === s.turn) })}>See cards</button>}
            <button className="primary" onClick={() => pay(cost(), s.stake)}>Chaal ({cost()})</button>
            <button onClick={() => pay(cost(2), s.stake * 2)}>Raise ({cost(2)})</button>
            {active.length === 2 && <button onClick={show}>Show ({cost()})</button>}
            <button onClick={pack}>Pack</button>
          </div>
        </Gate>
        <Bot on={level > 0 && s.turn > 0} step={s} act={() => {
          if (!s.seen[s.turn] && (s.act >= n || Math.random() < 0.5)) return setS({ ...s, seen: s.seen.map((v, p) => v || p === s.turn) });
          const blind = !s.seen[s.turn], odds = blind ? 0.5 ** (active.length - 1) : teenOdds(s.hands[s.turn], active.length - 1), fair = 1 / active.length, short = s.chips[s.turn] <= cost(2);
          if (active.length === 2 && (s.act > n * 4 || s.stake > 7 || short || (!blind && odds > 0.35 && Math.random() < 0.35))) return show();
          if (!blind && odds < Math.min(0.9, fair * 0.5 + s.act / (n * 12)) && Math.random() < 0.85) return pack();
          if (!short && s.stake < 8 && odds > fair * (blind ? 2 : 1.5) && Math.random() < 0.35) return pay(cost(2), s.stake * 2);
          pay(cost(), s.stake);
        }} />
        <p className="muted">Trail · pure sequence · sequence · colour · pair · high card. Play with chips only.</p>
      </div>
    </>
  );
}

export function Holdem() {
  type S = { chips: number[]; holes: Card[][]; board: Card[]; stock: Card[]; folded: boolean[]; bets: number[]; acted: boolean[]; pot: number; turn: number; dealer: number; act: number; result: string };
  const [s, setS] = useState<S | null>(null), { level } = useRival("texas-holdem");
  const SB = 1, BB = 2;
  const hand = (chips: number[], dealer: number, result = ""): S => {
    const d = deck(), n = chips.length, folded = chips.map((c) => c <= 0);
    const seat = (from: number) => { for (let k = 1; k <= n; k++) if (!folded[(from + k) % n]) return (from + k) % n; return from; };
    const sb = seat(dealer), bb = seat(sb);
    const bets = chips.map(() => 0), left = [...chips];
    bets[sb] = Math.min(SB, left[sb]); left[sb] -= bets[sb];
    bets[bb] = Math.min(BB, left[bb]); left[bb] -= bets[bb];
    return { chips: left, holes: chips.map((_, p) => d.slice(p * 2, p * 2 + 2)), board: [], stock: d.slice(n * 2), folded, bets, acted: chips.map(() => false), pot: 0, turn: seat(bb), dealer, act: 0, result };
  };
  if (!s) return <Count options={[2, 3, 4, 5, 6]} pick={(n) => setS(hand(Array(n).fill(200), 0))} />;
  const n = s.chips.length;
  const live = (st: S) => st.folded.flatMap((f, p) => (f ? [] : [p]));
  const next = (st: S, from: number) => { for (let k = 1; k <= n; k++) { const p = (from + k) % n; if (!st.folded[p] && st.chips[p] > 0) return p; } return -1; };
  const top = Math.max(...s.bets);

  const showdown = (st: S): S => {
    let board = st.board, stock = st.stock;
    while (board.length < 5) { board = [...board, stock[0]]; stock = stock.slice(1); }
    const contenders = live(st);
    const scores = contenders.map((p) => bestPoker([...st.holes[p], ...board]));
    const best = scores.reduce((a, b) => (cmp(a, b) >= 0 ? a : b));
    const winners = contenders.filter((_, i) => cmp(scores[i], best) === 0);
    const pot = st.pot + st.bets.reduce((a, b) => a + b, 0);
    const chips = [...st.chips];
    winners.forEach((p) => (chips[p] += Math.floor(pot / winners.length)));
    finish("texas-holdem", level && !winners.includes(0) ? "loss" : "win");
    return { ...st, board, stock, chips, bets: st.bets.map(() => 0), pot: 0, turn: -1,
      result: contenders.length === 1 ? `Player ${winners[0] + 1} takes ${pot}.` : `${winners.map((p) => `P${p + 1}`).join(" & ")} win ${pot} with ${POKER_NAMES[best[0]]}.` };
  };
  const after = (st: S): S => {
    if (live(st).length === 1) return showdown(st);
    const t = Math.max(...st.bets);
    const pending = live(st).filter((p) => st.chips[p] > 0 && (!st.acted[p] || st.bets[p] < t));
    if (pending.length) return { ...st, turn: next(st, st.turn), act: st.act + 1 };
    const pot = st.pot + st.bets.reduce((a, b) => a + b, 0);
    const base = { ...st, pot, bets: st.bets.map(() => 0), acted: st.acted.map(() => false), act: st.act + 1 };
    // shortcut: no side pots, an all-in player stays eligible for the whole pot
    if (st.board.length === 5 || live(st).filter((p) => st.chips[p] > 0).length < 2) return showdown(base);
    const k = st.board.length ? 1 : 3;
    return { ...base, board: [...st.board, ...st.stock.slice(0, k)], stock: st.stock.slice(k), turn: next(base, st.dealer) };
  };
  const bet = (to: number) => {
    const chips = [...s.chips], bets = [...s.bets], acted = [...s.acted];
    const add = Math.min(to - bets[s.turn], chips[s.turn]);
    chips[s.turn] -= add; bets[s.turn] += add; acted[s.turn] = true;
    feedback("small", add ? sfx.place : sfx.tick);
    setS(after({ ...s, chips, bets, acted }));
  };
  const fold = () => setS(after({ ...s, folded: s.folded.map((f, p) => f || p === s.turn) }));

  return (
    <>
      <Chips chips={s.chips} turn={s.turn} out={s.folded} />
      <div className="box" style={{ textAlign: "center" }}>
        <p className="kicker">Pot {s.pot + s.bets.reduce((a, b) => a + b, 0)} · dealer P{s.dealer + 1}</p>
        <div className="phand">{Array.from({ length: 5 }, (_, i) => <CardView key={i} c={s.board[i]} back={!s.board[i]} />)}</div>
        {s.turn < 0 ? (
          <>
            <p className="prompt">{s.result}</p>
            {s.holes.map((h, p) => !s.folded[p] && <div key={p} className="row"><span className="kicker">P{p + 1}</span>{h.map((c, i) => <CardView key={i} c={c} />)}</div>)}
            <div className="row">{level > 0 && s.chips[0] <= 0 ? <><p className="huge">OUT OF CHIPS!</p><button className="primary xl" onClick={() => setS(null)}>New game</button></> : s.chips.filter((c) => c > 0).length === 1
              ? <><p className="huge">PLAYER {s.chips.findIndex((c) => c > 0) + 1} WINS THE TABLE!</p><button className="primary xl" onClick={() => setS(null)}>New game</button></>
              : <button className="primary xl" onClick={() => setS(hand(s.chips, (s.dealer + 1) % n))}>Next hand ▶</button>}</div>
          </>
        ) : (
          <Gate key={s.act} who={`Player ${s.turn + 1}`} seat={s.turn} mine={<Hand cards={s.holes[0]} />}>
            <Hand cards={s.holes[s.turn]} />
            <p className="muted">To call: {top - s.bets[s.turn]} · your stack {s.chips[s.turn]}</p>
            <div className="row">
              <button className="primary" onClick={() => bet(top)}>{top > s.bets[s.turn] ? `Call ${top - s.bets[s.turn]}` : "Check"}</button>
              <button onClick={() => bet(top + Math.max(BB, top))}>Raise to {top + Math.max(BB, top)}</button>
              <button onClick={() => bet(s.bets[s.turn] + s.chips[s.turn])}>All in</button>
              <button onClick={fold}>Fold</button>
            </div>
          </Gate>
        )}
        <Bot on={level > 0 && s.turn > 0} step={s} act={() => {
          const owe = top - s.bets[s.turn], pot = s.pot + s.bets.reduce((a, b) => a + b, 0), foes = live(s).length - 1, odds = holdemOdds(s.holes[s.turn], s.board, foes), fair = 1 / (foes + 1), price = owe / (pot + owe);
          const keen = odds > Math.min(0.8, fair * 1.5) && Math.random() < 0.6, bluffing = !owe && Math.random() < 0.08;
          if ((keen || bluffing) && (top < BB * 20 || odds > 0.8)) return bet(top + Math.max(BB, top));
          if (owe && odds < price + 0.04 + Math.min(0.12, owe / 400)) return fold();
          bet(top);
        }} />
        <p className="muted">Blinds 1/2. Play chips only.</p>
      </div>
    </>
  );
}

const pts = (c: Card) => Math.min(c.r, 10);
const isRun = (cs: Card[]) => {
  if (cs.length < 3 || cs.some((c) => c.s !== cs[0].s)) return false;
  const low = cs.map((c) => c.r).sort((a, b) => a - b);
  const high = cs.map((c) => (c.r === 1 ? 14 : c.r)).sort((a, b) => a - b);
  return [low, high].some((v) => v.every((r, i) => i === 0 || r === v[i - 1] + 1));
};
const isSet = (cs: Card[]) => cs.length >= 3 && cs.length <= 4 && cs.every((c) => c.r === cs[0].r) && new Set(cs.map((c) => c.s)).size === cs.length;
export const validMeld = (cs: Card[]) => isRun(cs) || isSet(cs);

export function Rummy() {
  type S = { hands: Card[][]; stock: Card[]; discard: Card[]; melds: Card[][]; turn: number; drew: boolean; picked: number[]; act: number; winner: number; note: string };
  const [s, setS] = useState<S | null>(null), { level } = useRival("rummy");
  const start = (n: number) => {
    const d = deck(), size = n === 2 ? 10 : 7;
    setS({ hands: Array.from({ length: n }, (_, p) => d.slice(p * size, p * size + size).sort(bySuit)), stock: d.slice(n * size + 1), discard: [d[n * size]], melds: [], turn: 0, drew: false, picked: [], act: 0, winner: -1, note: "" });
  };
  if (!s) return <Count options={[2, 3, 4]} pick={start} />;
  const n = s.hands.length, hand = s.hands[s.turn];
  const setHand = (h: Card[], extra: Partial<S> = {}) => {
    const hands = s.hands.map((x, p) => (p === s.turn ? h.sort(bySuit) : x));
    if (!h.length) {
      const score = hands.reduce((a, x) => a + x.reduce((b, c) => b + pts(c), 0), 0);
      finish("rummy", level && s.turn ? "loss" : "win");
      return setS({ ...s, ...extra, hands, picked: [], winner: s.turn, note: `Player ${s.turn + 1} went out and scores ${score}.` });
    }
    setS({ ...s, ...extra, hands, picked: [] });
  };
  const draw = (fromDiscard: boolean) => {
    if (fromDiscard) setHand([...hand, s.discard.at(-1)!], { discard: s.discard.slice(0, -1), drew: true });
    else {
      const stock = s.stock.length ? s.stock : s.discard.slice(0, -1).reverse();
      setHand([...hand, stock[0]], { stock: stock.slice(1), discard: s.stock.length ? s.discard : s.discard.slice(-1), drew: true });
    }
  };
  const meld = (picked = s.picked) => {
    const chosen = picked.map((i) => hand[i]);
    if (!validMeld(chosen)) return setS({ ...s, note: "That's not a set or a run." });
    feedback("medium", sfx.score, "MELD!");
    setHand(hand.filter((_, i) => !picked.includes(i)), { melds: [...s.melds, chosen], note: "" });
  };
  const layOff = (m: number, picked = s.picked) => {
    const chosen = picked.map((i) => hand[i]), grown = [...s.melds[m], ...chosen];
    if (!chosen.length || !validMeld(grown)) return setS({ ...s, note: "Those cards don't fit that meld." });
    setHand(hand.filter((_, i) => !picked.includes(i)), { melds: s.melds.map((x, k) => (k === m ? grown.sort(bySuit) : x)), note: "" });
  };
  const discard = (at = s.picked[0]) => {
    const c = hand[at];
    const rest = hand.filter((_, i) => i !== at);
    if (!rest.length) return setHand(rest, { discard: [...s.discard, c] });
    feedback("small", sfx.place);
    setS({ ...s, hands: s.hands.map((x, p) => (p === s.turn ? rest : x)), discard: [...s.discard, c], turn: (s.turn + 1) % n, drew: false, picked: [], act: s.act + 1, note: "" });
  };
  const autoplay = () => {
    const top = s.discard.at(-1), fits = (c: Card) => s.melds.findIndex((m) => validMeld([...m, c]));
    if (!s.drew) return draw(!!top && (fits(top) >= 0 || deadwood([...hand, top]) < deadwood(hand)));
    const ready = meldsIn(hand).sort((a, b) => b.length - a.length)[0];
    if (ready) return meld(ready);
    const spare = hand.findIndex((c) => fits(c) >= 0);
    if (spare >= 0) return layOff(fits(hand[spare]), [spare]);
    // keep pairs and near neighbours, throw the dearest loner
    const kin = (c: Card) => hand.filter((x) => x !== c && (x.r === c.r || (x.s === c.s && Math.abs(x.r - c.r) < 3))).length;
    discard(hand.map((c, i) => ({ i, v: pts(c) - kin(c) * 6 })).reduce((a, b) => (b.v > a.v ? b : a)).i);
  };

  return (
    <>
      <div className="teams">{s.hands.map((h, p) => <div key={p} className={`team ${s.winner < 0 && s.turn === p ? "on" : ""}`}>P{p + 1}<b>{h.length}</b></div>)}</div>
      <div className="box" style={{ textAlign: "center" }}>
        <div className="row"><CardView back label={`Stock, ${s.stock.length} cards`} /> {s.discard.length > 0 && <CardView c={s.discard.at(-1)} />}</div>
        {s.melds.length > 0 && <div className="melds">{s.melds.map((m, k) => <div key={k} className="meld">{m.map((c, i) => <CardView key={i} c={c} />)}<button onClick={() => layOff(k)} disabled={!s.drew || !s.picked.length || s.winner >= 0 || (level > 0 && s.turn > 0)}>Lay off here</button></div>)}</div>}
        {s.note && <p className="muted">{s.note}</p>}
        {s.winner >= 0 ? <div className="row"><button className="primary xl" onClick={() => setS(null)}>Play again</button></div> : (
          <Gate key={s.act} who={`Player ${s.turn + 1}`} seat={s.turn} mine={<Hand cards={s.hands[0]} />}>
            <Hand cards={hand} picked={(i) => s.picked.includes(i)} on={(_, i) => setS({ ...s, picked: s.picked.includes(i) ? s.picked.filter((x) => x !== i) : [...s.picked, i] })} />
            {!s.drew ? (
              <div className="row"><button className="primary" onClick={() => draw(false)}>Draw from stock</button><button onClick={() => draw(true)} disabled={!s.discard.length}>Take discard</button></div>
            ) : (
              <div className="row">
                <button onClick={() => meld()} disabled={s.picked.length < 3}>Meld selected</button>
                <span className="muted">Select cards to meld, lay off or discard.</span>
                <button className="primary" onClick={() => discard()} disabled={s.picked.length !== 1}>Discard selected</button>
              </div>
            )}
          </Gate>
        )}
        <Bot on={level > 0 && s.turn > 0 && s.winner < 0} step={s} act={autoplay} />
      </div>
    </>
  );
}

// every set and run in a hand, as positions
function meldsIn(cs: Card[]): number[][] {
  const melds: number[][] = [];
  const idx = cs.map((_, i) => i);
  for (let r = 1; r <= 13; r++) {
    const same = idx.filter((i) => cs[i].r === r);
    if (same.length >= 3) { melds.push(same); if (same.length === 4) same.forEach((x) => melds.push(same.filter((y) => y !== x))); }
  }
  for (let su = 0; su < 4; su++) {
    const run = idx.filter((i) => cs[i].s === su).sort((a, b) => cs[a].r - cs[b].r);
    for (let a = 0; a < run.length; a++) for (let b = a + 2; b < run.length; b++) {
      const part = run.slice(a, b + 1);
      if (part.every((x, k) => k === 0 || cs[x].r === cs[part[k - 1]].r + 1)) melds.push(part);
    }
  }
  return melds;
}
// smallest deadwood over every way to split the hand into disjoint melds
export function deadwood(cs: Card[]): number {
  const total = cs.reduce((a, c) => a + pts(c), 0), melds = meldsIn(cs);
  let best = total;
  const go = (from: number, used: Set<number>, saved: number) => {
    best = Math.min(best, total - saved);
    for (let m = from; m < melds.length; m++) {
      if (melds[m].some((i) => used.has(i))) continue;
      const nu = new Set(used); melds[m].forEach((i) => nu.add(i));
      go(m + 1, nu, saved + melds[m].reduce((a, i) => a + pts(cs[i]), 0));
    }
  };
  go(0, new Set(), 0);
  return best;
}

export function GinRummy() {
  type S = { hands: Card[][]; stock: Card[]; discard: Card[]; turn: number; drew: boolean; act: number; result: string };
  const [s, setS] = useState<S | null>(null), { level } = useRival("gin-rummy");
  const start = () => { const d = deck(); setS({ hands: [d.slice(0, 10).sort(bySuit), d.slice(10, 20).sort(bySuit)], stock: d.slice(21), discard: [d[20]], turn: 0, drew: false, act: 0, result: "" }); };
  if (!s) return <div className="box" style={{ textAlign: "center" }}><p className="muted">Two players, ten cards each. Knock when your unmatched cards total 10 or less.</p><div className="row"><button className="primary xl" onClick={start}>Deal ▶</button></div></div>;
  const hand = s.hands[s.turn];

  const draw = (fromDiscard: boolean) => {
    const c = fromDiscard ? s.discard.at(-1)! : s.stock[0];
    if (!c) return setS({ ...s, result: "Stock ran out. The hand is a draw." });
    setS({ ...s, hands: s.hands.map((h, p) => (p === s.turn ? [...h, c].sort(bySuit) : h)), discard: fromDiscard ? s.discard.slice(0, -1) : s.discard, stock: fromDiscard ? s.stock : s.stock.slice(1), drew: true });
  };
  const discard = (i: number, knock: boolean) => {
    const rest = hand.filter((_, k) => k !== i);
    const hands = s.hands.map((h, p) => (p === s.turn ? rest : h));
    if (knock) {
      const mine = deadwood(rest), theirs = deadwood(hands[1 - s.turn]);
      // shortcut: the defender can't lay off onto the knocker's melds
      const gin = mine === 0;
      const result = gin ? `GIN! Player ${s.turn + 1} scores ${theirs + 25}.`
        : mine < theirs ? `Player ${s.turn + 1} knocks and scores ${theirs - mine}.`
        : `Undercut! Player ${2 - s.turn} scores ${mine - theirs + 25}.`;
      finish("gin-rummy", level && (gin || mine < theirs) === (s.turn === 1) ? "loss" : "win");
      return setS({ ...s, hands, discard: [...s.discard, hand[i]], result });
    }
    feedback("small", sfx.place);
    setS({ ...s, hands, discard: [...s.discard, hand[i]], turn: 1 - s.turn, drew: false, act: s.act + 1 });
  };

  const autoplay = () => {
    const spare = (cs: Card[]) => cs.map((c, i) => ({ i, v: deadwood(cs.filter((_, k) => k !== i)) * 100 - pts(c) })).reduce((a, b) => (b.v < a.v ? b : a));
    const top = s.discard.at(-1);
    if (!s.drew) return draw(!!top && spare([...hand, top]).v < deadwood(hand) * 100 - 200);
    const { i } = spare(hand), left = deadwood(hand.filter((_, k) => k !== i));
    discard(i, left === 0 || (left <= 10 && (s.act < 14 || left < 6)));
  };

  if (s.result)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="prompt">{s.result}</p>
        {s.hands.map((h, p) => <div key={p} className="row"><span className="kicker">P{p + 1} · deadwood {deadwood(h)}</span>{h.map((c, i) => <CardView key={i} c={c} />)}</div>)}
        <div className="row"><button className="primary xl" onClick={start}>Deal again</button></div>
      </div>
    );

  return (
    <div className="box" style={{ textAlign: "center" }}>
      <div className="row"><CardView back label={`Stock, ${s.stock.length} cards`} />{s.discard.length > 0 && <CardView c={s.discard.at(-1)} />}</div>
      <Bot on={level > 0 && s.turn > 0} step={s} act={autoplay} />
      <Gate key={s.act} who={`Player ${s.turn + 1}`} seat={s.turn} mine={<Hand cards={s.hands[0]} />}>
        <Hand cards={hand} on={s.drew ? (_, i) => discard(i, false) : undefined} />
        <p className="muted">Deadwood now: {deadwood(hand)}{s.drew ? " · tap a card to discard it" : ""}</p>
        {!s.drew ? (
          <div className="row"><button className="primary" onClick={() => draw(false)}>Draw from stock</button><button onClick={() => draw(true)}>Take discard</button></div>
        ) : (
          <div className="row">{hand.map((c, i) => deadwood(hand.filter((_, k) => k !== i)) <= 10 && (
            <button key={i} onClick={() => discard(i, true)}>Knock, discarding {["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"][c.r - 1]}{"♠♥♦♣"[c.s]}</button>
          ))}</div>
        )}
      </Gate>
    </div>
  );
}
