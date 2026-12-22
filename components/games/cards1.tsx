"use client";

import { useEffect, useState } from "react";
import { CardView, Count, Gate, Hand, RANKS, SUITS, bySuit, deal, deck, same, type Card } from "@/components/kit/cards";
import { shuffle } from "@/lib/timer";
import { feedback, finish, sfx } from "@/lib/arcade";

const hi = (r: number) => (r === 1 ? 14 : r);
const Seats = ({ counts, turn, label = "P", unit = "" }: { counts: number[]; turn: number; label?: string; unit?: string }) => (
  <div className="teams">{counts.map((c, k) => <div key={k} className={`team ${turn === k ? "on" : ""}`}>{label}{k + 1}<b>{c}{unit}</b></div>)}</div>
);

export function War() {
  type S = { a: Card[]; b: Card[]; last: Card[]; flips: number; note: string; over: boolean };
  const [s, setS] = useState<S | null>(null);
  const start = () => { const d = deck(); setS({ a: d.slice(0, 26), b: d.slice(26), last: [], flips: 0, note: "", over: false }); };
  if (!s) return <div className="box" style={{ textAlign: "center" }}><p className="muted">Split the deck. Higher card takes both. Ties mean war.</p><div className="row"><button className="primary xl" onClick={start}>Deal ▶</button></div></div>;

  const flip = (times: number) => {
    let { a, b, flips } = s;
    a = [...a]; b = [...b];
    let last: Card[] = [], note = "";
    for (let t = 0; t < times && a.length && b.length; t++) {
      let table: Card[] = [];
      flips++;
      for (;;) {
        if (!a.length || !b.length) break;
        const ca = a.shift()!, cb = b.shift()!;
        table.push(ca, cb);
        last = [ca, cb];
        if (hi(ca.r) !== hi(cb.r)) { (hi(ca.r) > hi(cb.r) ? a : b).push(...shuffle(table)); table = []; break; }
        note = "WAR!";
        table.push(...a.splice(0, Math.min(3, a.length - 1)), ...b.splice(0, Math.min(3, b.length - 1)));
      }
    }
    const over = !a.length || !b.length || flips >= 600;
    if (over) finish("war", "win");
    else feedback(note ? "medium" : "small", note ? sfx.score : sfx.flip, note || undefined);
    setS({ a, b, last, flips, note, over });
  };

  const winner = s.a.length === s.b.length ? 0 : s.a.length > s.b.length ? 1 : 2;
  return (
    <>
      <Seats counts={[s.a.length, s.b.length]} turn={-1} unit=" cards" />
      <div className="box" style={{ textAlign: "center" }}>
        <div className="row">{s.last.length ? s.last.map((c, i) => <CardView key={i} c={c} />) : [0, 1].map((i) => <CardView key={i} back />)}</div>
        <p className="status">{s.over ? (winner ? `PLAYER ${winner} WINS!` : "DRAW!") : s.note || `Flip ${s.flips}`}</p>
        <div className="row">
          {s.over ? <button className="primary xl" onClick={start}>Deal again</button> : <>
            <button className="primary xl" onClick={() => flip(1)}>Flip</button>
            <button className="xl" onClick={() => flip(10)}>Flip ×10</button>
          </>}
        </div>
      </div>
    </>
  );
}

export function CrazyEights() {
  type S = { hands: Card[][]; stock: Card[]; top: Card; suit: number; turn: number; drew: boolean; choosing: number; winner: number; round: number };
  const [s, setS] = useState<S | null>(null);
  const start = (n: number) => {
    let d = deck();
    while (d[0].r === 8) d = shuffle(d);
    const { hands, rest } = deal(d.slice(1), n, n === 2 ? 7 : 5);
    setS({ hands, stock: rest, top: d[0], suit: d[0].s, turn: 0, drew: false, choosing: -1, winner: -1, round: 0 });
  };
  if (!s) return <Count options={[2, 3, 4, 5]} pick={start} />;
  const n = s.hands.length, hand = s.hands[s.turn];
  const ok = (c: Card) => c.r === 8 || c.s === s.suit || c.r === s.top.r;
  const next = (st: S): S => ({ ...st, turn: (st.turn + 1) % n, drew: false, choosing: -1, round: st.round + 1 });

  const play = (i: number, suit?: number) => {
    const c = hand[i];
    if (c.r === 8 && suit === undefined) return setS({ ...s, choosing: i });
    const hands = s.hands.map((h, p) => (p === s.turn ? h.filter((_, k) => k !== i) : h));
    if (!hands[s.turn].length) { finish("crazy-eights", "win"); return setS({ ...s, hands, top: c, winner: s.turn }); }
    feedback("small", sfx.place);
    setS(next({ ...s, hands, top: c, suit: suit ?? c.s }));
  };
  const draw = () => {
    if (!s.stock.length) return setS(next(s));
    const hands = s.hands.map((h, p) => (p === s.turn ? [...h, s.stock[0]] : h));
    setS({ ...s, hands, stock: s.stock.slice(1), drew: true });
  };

  return (
    <>
      <Seats counts={s.hands.map((h) => h.length)} turn={s.winner < 0 ? s.turn : -1} unit=" cards" />
      <div className="box" style={{ textAlign: "center" }}>
        <p className="kicker">Pile · suit to follow: {SUITS[s.suit]} · stock {s.stock.length}</p>
        <div className="row"><CardView c={s.top} /></div>
        {s.winner >= 0 ? (
          <><p className="huge">PLAYER {s.winner + 1} WINS!</p><div className="row"><button className="primary xl" onClick={() => setS(null)}>Play again</button></div></>
        ) : (
          <Gate key={s.round} who={`Player ${s.turn + 1}`}>
            <Hand cards={hand} live={ok} on={(_, i) => play(i)} />
            {s.choosing >= 0 && <div className="row">{SUITS.map((x, k) => <button key={x} className="xl" onClick={() => play(s.choosing, k)}>{x}</button>)}</div>}
            <div className="row">
              {!s.drew && <button onClick={draw}>{s.stock.length ? "Draw" : "Pass"}</button>}
              {s.drew && <button onClick={() => setS(next(s))}>Pass</button>}
            </div>
          </Gate>
        )}
      </div>
    </>
  );
}

export function GoFish() {
  type S = { hands: Card[][]; stock: Card[]; books: number[]; turn: number; target: number; log: string; round: number };
  const [s, setS] = useState<S | null>(null);
  const books = (st: S): S => {
    const hands = st.hands.map((h) => [...h]), bk = [...st.books];
    hands.forEach((h, p) => {
      for (let r = 1; r <= 13; r++) if (h.filter((c) => c.r === r).length === 4) { hands[p] = hands[p].filter((c) => c.r !== r); bk[p]++; }
    });
    return { ...st, hands, books: bk };
  };
  const start = (n: number) => { const { hands, rest } = deal(deck(), n, n <= 3 ? 7 : 5); setS(books({ hands, stock: rest, books: Array(n).fill(0), turn: 0, target: n === 2 ? 1 : -1, log: "", round: 0 })); };
  if (!s) return <Count options={[2, 3, 4, 5]} pick={start} />;
  const n = s.hands.length, done = s.books.reduce((a, b) => a + b, 0) === 13;

  const advance = (st: S): S => {
    let t = st.turn;
    for (let k = 1; k <= n; k++) { t = (st.turn + k) % n; if (st.hands[t].length || st.stock.length) break; }
    const hands = st.hands.map((h) => [...h]);
    let stock = st.stock;
    if (!hands[t].length && stock.length) { hands[t].push(stock[0]); stock = stock.slice(1); }
    return { ...st, hands, stock, turn: t, target: n === 2 ? (t + 1) % 2 : -1, round: st.round + 1 };
  };
  const ask = (rank: number) => {
    const from = s.target, me = s.turn;
    const got = s.hands[from].filter((c) => c.r === rank);
    const hands = s.hands.map((h) => [...h]);
    if (got.length) {
      hands[from] = hands[from].filter((c) => c.r !== rank);
      hands[me].push(...got);
      feedback("medium", sfx.score, `+${got.length}`);
      const st = books({ ...s, hands, log: `P${from + 1} handed over ${got.length} × ${RANKS[rank]}. Go again!` });
      if (st.books.reduce((a, b) => a + b, 0) === 13) finish("go-fish", "win");
      return setS(st.hands[me].length ? st : advance(st));
    }
    let stock = s.stock, log = `Go fish! P${from + 1} has no ${RANKS[rank]}s.`;
    if (stock.length) { hands[me].push(stock[0]); log += stock[0].r === rank ? " You fished it, go again!" : ""; stock = stock.slice(1); }
    const st = books({ ...s, hands, stock, log });
    if (st.books.reduce((a, b) => a + b, 0) === 13) finish("go-fish", "win");
    setS(hands[me].at(-1)?.r === rank && s.stock.length ? st : advance(st));
  };

  const ranks = [...new Set(s.hands[s.turn].map((c) => c.r))].sort((a, b) => a - b);
  const best = Math.max(...s.books);
  return (
    <>
      <Seats counts={s.books} turn={done ? -1 : s.turn} unit=" books" />
      <div className="box" style={{ textAlign: "center" }}>
        {s.log && <p className="muted">{s.log}</p>}
        {done ? (
          <><p className="huge">{s.books.filter((b) => b === best).length > 1 ? "TIE!" : `PLAYER ${s.books.indexOf(best) + 1} WINS!`}</p><div className="row"><button className="primary xl" onClick={() => setS(null)}>Play again</button></div></>
        ) : (
          <Gate key={s.round} who={`Player ${s.turn + 1}`}>
            <Hand cards={[...s.hands[s.turn]].sort(bySuit)} />
            {n > 2 && <div className="row">Ask {s.hands.map((h, p) => p !== s.turn && <button key={p} className={s.target === p ? "primary" : ""} onClick={() => setS({ ...s, target: p })}>P{p + 1} ({h.length})</button>)}</div>}
            {s.target >= 0 && <div className="row">for {ranks.map((r) => <button key={r} onClick={() => ask(r)}>{RANKS[r]}s</button>)}</div>}
          </Gate>
        )}
        <p className="muted">Stock: {s.stock.length}</p>
      </div>
    </>
  );
}

const dropPairs = (h: Card[]) => {
  const out: Card[] = [];
  for (const c of h) { const i = out.findIndex((o) => o.r === c.r); if (i >= 0) out.splice(i, 1); else out.push(c); }
  return out;
};

export function OldMaid() {
  type S = { hands: Card[][]; turn: number; round: number; loser: number };
  const [s, setS] = useState<S | null>(null);
  const start = (n: number) => {
    const d = deck().filter((c) => !(c.s === 3 && c.r === 12));
    const hands = Array.from({ length: n }, (_, p) => dropPairs(d.filter((_, i) => i % n === p)));
    setS({ hands, turn: 0, round: 0, loser: -1 });
  };
  if (!s) return <Count options={[2, 3, 4, 5, 6]} pick={start} />;
  const n = s.hands.length;
  const nextWith = (from: number, hands: Card[][]) => { for (let k = 1; k <= n; k++) if (hands[(from + k) % n].length) return (from + k) % n; return from; };
  const victim = nextWith(s.turn, s.hands);

  const take = (i: number) => {
    const hands = s.hands.map((h) => [...h]);
    const [c] = hands[victim].splice(i, 1);
    hands[s.turn] = dropPairs(shuffle([...hands[s.turn], c]));
    const left = hands.filter((h) => h.length).length;
    if (left <= 1) { finish("old-maid", "done"); return setS({ ...s, hands, loser: hands.findIndex((h) => h.length) }); }
    feedback("small", sfx.flip);
    setS({ hands, turn: nextWith(s.turn, hands), round: s.round + 1, loser: -1 });
  };

  return (
    <>
      <Seats counts={s.hands.map((h) => h.length)} turn={s.loser < 0 ? s.turn : -1} unit=" cards" />
      <div className="box" style={{ textAlign: "center" }}>
        {s.loser >= 0 ? (
          <><p className="huge">PLAYER {s.loser + 1} IS THE OLD MAID!</p><div className="row"><button className="primary xl" onClick={() => setS(null)}>Play again</button></div></>
        ) : (
          <Gate key={s.round} who={`Player ${s.turn + 1}`}>
            <p className="kicker">Your hand</p>
            <Hand cards={s.hands[s.turn]} />
            <p className="kicker">Take one from Player {victim + 1}</p>
            <div className="phand">{s.hands[victim].map((_, i) => <CardView key={i} back live on={() => take(i)} label={`Player ${victim + 1}'s card ${i + 1}`} />)}</div>
          </Gate>
        )}
      </div>
    </>
  );
}

export function Bluff() {
  type S = { hands: Card[][]; pile: Card[]; claim: number; last: { p: number; cards: Card[] } | null; turn: number; picked: number[]; round: number; log: string; winner: number };
  const [s, setS] = useState<S | null>(null);
  const start = (n: number) => { const d = deck(); setS({ hands: Array.from({ length: n }, (_, p) => d.filter((_, i) => i % n === p)), pile: [], claim: 1, last: null, turn: 0, picked: [], round: 0, log: "", winner: -1 }); };
  if (!s) return <Count options={[3, 4, 5, 6]} pick={start} />;
  const n = s.hands.length;

  const play = () => {
    const cards = s.picked.map((i) => s.hands[s.turn][i]);
    const hands = s.hands.map((h, p) => (p === s.turn ? h.filter((_, i) => !s.picked.includes(i)) : h));
    feedback("small", sfx.place);
    setS({ ...s, hands, pile: [...s.pile, ...cards], last: { p: s.turn, cards }, picked: [], log: "" });
  };
  const resolve = (caller: number) => {
    const { p, cards } = s.last!;
    const hands = s.hands.map((h) => [...h]);
    let log = "No one called.";
    if (caller >= 0) {
      const lied = cards.some((c) => c.r !== s.claim);
      const loser = lied ? p : caller;
      hands[loser].push(...s.pile);
      log = `${lied ? "Bluff!" : "Honest!"} Player ${loser + 1} picks up ${s.pile.length} cards.`;
      feedback("medium", sfx.down, lied ? "BLUFF!" : "HONEST!");
    }
    const pile = caller >= 0 ? [] : s.pile;
    if (!hands[p].length) { finish("bluff", "win"); return setS({ ...s, hands, pile, last: null, winner: p, log }); }
    setS({ ...s, hands, pile, last: null, turn: (p + 1) % n, claim: (s.claim % 13) + 1, round: s.round + 1, log });
  };

  return (
    <>
      <Seats counts={s.hands.map((h) => h.length)} turn={s.winner < 0 ? s.turn : -1} unit=" cards" />
      <div className="box" style={{ textAlign: "center" }}>
        <p className="kicker">Pile: {s.pile.length} cards · this turn&apos;s rank: {RANKS[s.claim]}</p>
        {s.log && <p className="muted">{s.log}</p>}
        {s.winner >= 0 ? (
          <><p className="huge">PLAYER {s.winner + 1} WINS!</p><div className="row"><button className="primary xl" onClick={() => setS(null)}>Play again</button></div></>
        ) : s.last ? (
          <>
            <p className="huge">P{s.last.p + 1} CLAIMS {s.last.cards.length} × {RANKS[s.claim]}</p>
            <div className="row">{s.hands.map((_, k) => k !== s.last!.p && <button key={k} onClick={() => resolve(k)}>P{k + 1} calls bluff</button>)}</div>
            <div className="row"><button className="primary xl" onClick={() => resolve(-1)}>No one calls ▶</button></div>
          </>
        ) : (
          <Gate key={s.round} who={`Player ${s.turn + 1}`} note={`Play 1 to 4 cards face down and claim they're ${RANKS[s.claim]}s.`}>
            <Hand cards={s.hands[s.turn]} picked={(i) => s.picked.includes(i)}
              on={(_, i) => setS({ ...s, picked: s.picked.includes(i) ? s.picked.filter((x) => x !== i) : s.picked.length < 4 ? [...s.picked, i] : s.picked })} />
            <div className="row"><button className="primary xl" disabled={!s.picked.length} onClick={play}>Play {s.picked.length} as {RANKS[s.claim]}s</button></div>
          </Gate>
        )}
      </div>
    </>
  );
}

const bjTotal = (h: Card[]) => {
  let t = h.reduce((a, c) => a + Math.min(c.r, 10) + (c.r === 1 ? 10 : 0), 0), aces = h.filter((c) => c.r === 1).length;
  while (t > 21 && aces--) t -= 10;
  return t;
};

export function Blackjack() {
  type S = { chips: number[]; shoe: Card[]; hands: Card[][]; bets: number[]; dealer: Card[]; turn: number; done: boolean; log: string };
  const [s, setS] = useState<S | null>(null);
  const round = (chips: number[], log = ""): S => {
    const shoe = deck().concat(deck());
    const live = chips.map((c) => c >= 10);
    const hands = chips.map((_, p) => (live[p] ? [shoe.pop()!, shoe.pop()!] : []));
    const first = live.indexOf(true);
    return { chips, shoe, hands, bets: live.map((l) => (l ? 10 : 0)), dealer: [shoe.pop()!, shoe.pop()!], turn: first, done: first < 0, log };
  };
  if (!s) return <Count options={[1, 2, 3, 4, 5]} pick={(n) => setS(round(Array(n).fill(100)))} />;

  const settle = (st: S): S => {
    const dealer = [...st.dealer], shoe = [...st.shoe];
    while (bjTotal(dealer) < 17) dealer.push(shoe.pop()!);
    const d = bjTotal(dealer), dbj = d === 21 && dealer.length === 2;
    const chips = st.chips.map((c, p) => {
      const h = st.hands[p], t = bjTotal(h), bet = st.bets[p];
      if (!h.length) return c;
      if (t > 21) return c - bet;
      if (t === 21 && h.length === 2 && !dbj) return c + bet * 1.5;
      if (d > 21 || t > d) return c + bet;
      return t === d ? c : c - bet;
    });
    finish("blackjack", "done");
    return { ...st, dealer, shoe, chips, done: true, turn: -1 };
  };
  const advance = (st: S): S => {
    for (let p = st.turn + 1; p < st.hands.length; p++) if (st.hands[p].length) return { ...st, turn: p };
    return settle(st);
  };
  const hit = (double = false) => {
    const hands = s.hands.map((h) => [...h]), bets = [...s.bets], shoe = [...s.shoe];
    hands[s.turn].push(shoe.pop()!);
    if (double) bets[s.turn] *= 2;
    feedback("small", sfx.flip);
    const st = { ...s, hands, bets, shoe };
    setS(double || bjTotal(hands[s.turn]) >= 21 ? advance(st) : st);
  };

  return (
    <>
      <Seats counts={s.chips} turn={s.turn} unit=" chips" />
      <div className="box" style={{ textAlign: "center" }}>
        <p className="kicker">Dealer {s.done ? bjTotal(s.dealer) : ""}</p>
        <div className="phand">{s.dealer.map((c, i) => <CardView key={i} c={c} back={!s.done && i === 1} />)}</div>
        {s.hands.map((h, p) => h.length > 0 && (
          <div key={p} className={`bj-seat ${s.turn === p ? "on" : ""}`}>
            <span className="kicker">P{p + 1} · {bjTotal(h)}{bjTotal(h) > 21 ? " BUST" : ""} · bet {s.bets[p]}</span>
            <div className="phand">{h.map((c, i) => <CardView key={i} c={c} />)}</div>
          </div>
        ))}
        <div className="row">
          {s.done ? <button className="primary xl" onClick={() => setS(round(s.chips))}>Next hand ▶</button> : <>
            <button className="primary xl" onClick={() => hit()}>Hit</button>
            <button className="xl" onClick={() => setS(advance(s))}>Stand</button>
            {s.hands[s.turn].length === 2 && s.chips[s.turn] >= s.bets[s.turn] * 2 && <button className="xl" onClick={() => hit(true)}>Double</button>}
          </>}
        </div>
        <p className="muted">Bet 10 a hand · dealer draws to 17 · blackjack pays 3:2</p>
      </div>
    </>
  );
}

export function Speed() {
  type S = { hands: Card[][]; draws: Card[][]; centre: Card[]; spares: Card[][]; sel: number[]; winner: number };
  const fresh = (): S => {
    const d = deck();
    return { hands: [d.slice(0, 5), d.slice(5, 10)], draws: [d.slice(10, 25), d.slice(25, 40)], centre: [d[40], d[41]], spares: [d.slice(42, 47), d.slice(47, 52)], sel: [-1, -1], winner: -1 };
  };
  const [s, setS] = useState<S | null>(null);
  const near = (a: Card, b: Card) => Math.abs(a.r - b.r) === 1 || Math.abs(a.r - b.r) === 12;

  const play = (p: number, pile: number) => setS((st) => {
    if (!st || st.winner >= 0 || st.sel[p] < 0) return st;
    const c = st.hands[p][st.sel[p]];
    if (!c || !near(c, st.centre[pile])) return { ...st, sel: st.sel.map((v, k) => (k === p ? -1 : v)) };
    const hands = st.hands.map((h) => [...h]), draws = st.draws.map((d) => [...d]), centre = [...st.centre];
    centre[pile] = c;
    hands[p].splice(st.sel[p], 1);
    if (draws[p].length) hands[p].push(draws[p].shift()!);
    const won = !hands[p].length;
    if (won) finish("speed", "win");
    else feedback("small", sfx.place);
    return { ...st, hands, draws, centre, sel: [-1, -1], winner: won ? p : -1 };
  });
  const pick = (p: number, i: number) => setS((st) => (st ? { ...st, sel: st.sel.map((v, k) => (k === p ? i : v)) } : st));
  const unstick = () => setS((st) => {
    if (!st) return st;
    let spares = st.spares.map((x) => [...x]);
    if (!spares[0].length) {
      const held = [...st.hands, ...st.draws].flat();
      const played = deck().filter((c) => !held.some((h) => same(h, c)));
      spares = [played.slice(0, played.length >> 1), played.slice(played.length >> 1)];
    }
    return { ...st, spares, centre: [spares[0].pop()!, spares[1].pop()!] };
  });

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const i1 = "12345".indexOf(k), i2 = "67890".indexOf(k);
      if (i1 >= 0) pick(0, i1);
      else if (i2 >= 0) pick(1, i2);
      else if (k === "a" || k === "s") play(0, k === "a" ? 0 : 1);
      else if (k === "k" || k === "l") play(1, k === "k" ? 0 : 1);
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });

  if (!s) return <div className="box" style={{ textAlign: "center" }}><p className="muted">Real time, no turns. Play a card one higher or lower than either centre pile. Mouse, touch, or keys: Player 1 uses 1–5 then A/S, Player 2 uses 6–0 then K/L.</p><div className="row"><button className="primary xl" onClick={() => setS(fresh())}>Deal ▶</button></div></div>;

  const side = (p: number) => (
    <div className={`speed-side ${p ? "top" : ""}`}>
      <span className="kicker">Player {p + 1} · {s.hands[p].length + s.draws[p].length} left</span>
      <Hand cards={s.hands[p]} picked={(i) => s.sel[p] === i} on={(_, i) => pick(p, i)} />
    </div>
  );
  return (
    <div className="box" style={{ textAlign: "center" }}>
      {side(1)}
      <div className="row">
        {s.centre.map((c, k) => <CardView key={k} c={c} live={s.sel.some((v) => v >= 0)} on={() => { if (s.sel[0] >= 0) play(0, k); if (s.sel[1] >= 0) play(1, k); }} label={`Centre pile ${k + 1}`} />)}
      </div>
      {s.winner >= 0 ? <><p className="huge">PLAYER {s.winner + 1} WINS!</p><div className="row"><button className="primary xl" onClick={() => setS(fresh())}>Deal again</button></div></>
        : <div className="row"><button onClick={unstick}>Nobody can play: flip new centre cards</button></div>}
      {side(0)}
    </div>
  );
}

export function Spoons() {
  type S = { hands: Card[][]; stock: Card[]; queue: Card[][]; turn: number; letters: number[]; spoons: number; grabbed: number[]; act: number; loser: number };
  const [s, setS] = useState<S | null>(null);
  const round = (n: number, letters: number[]): S => {
    const d = deck(), live = letters.map((l, p) => (l < 5 ? p : -1)).filter((p) => p >= 0);
    const hands = letters.map(() => [] as Card[]);
    live.forEach((p, k) => (hands[p] = d.slice(k * 4, k * 4 + 4)));
    return { hands, stock: d.slice(live.length * 4), queue: letters.map(() => []), turn: live[0], letters, spoons: -1, grabbed: [], act: 0, loser: -1 };
  };
  if (!s) return <Count options={[3, 4, 5, 6]} pick={(n) => setS(round(n, Array(n).fill(0)))} />;
  const n = s.hands.length;
  const alive = s.letters.flatMap((l, p) => (l < 5 ? [p] : []));
  const nextAlive = (p: number) => alive[(alive.indexOf(p) + 1) % alive.length];
  const first = alive[0];
  const incoming = s.turn === first ? s.stock[0] : s.queue[s.turn][0];
  const hand = incoming ? [...s.hands[s.turn], incoming] : s.hands[s.turn];
  const quad = (h: Card[]) => [...new Set(h.map((c) => c.r))].some((r) => h.filter((c) => c.r === r).length >= 4);

  const pass = (i: number) => {
    const keep = hand.filter((_, k) => k !== i), out = hand[i];
    const hands = s.hands.map((h, p) => (p === s.turn ? keep : h));
    const queue = s.queue.map((q) => [...q]);
    let stock = s.stock;
    if (s.turn === first) stock = stock.length > 1 ? stock.slice(1) : shuffle(deck());
    else queue[s.turn].shift();
    const to = nextAlive(s.turn);
    if (to !== first) queue[to].push(out);
    feedback("small", sfx.flip);
    setS({ ...s, hands, queue, stock, turn: to, act: s.act + 1 });
  };
  const grab = (p: number) => {
    if (s.grabbed.includes(p)) return;
    const grabbed = [...s.grabbed, p], spoons = alive.length - 1;
    feedback("small", sfx.score);
    if (grabbed.length < spoons) return setS({ ...s, grabbed, spoons });
    const loser = alive.find((q) => !grabbed.includes(q))!;
    const letters = s.letters.map((l, q) => (q === loser ? l + 1 : l));
    if (letters.filter((l) => l < 5).length === 1) finish("spoons", "win");
    setS({ ...s, grabbed, spoons, letters, loser });
  };

  return (
    <>
      <div className="teams">{s.letters.map((l, p) => <div key={p} className={`team ${s.turn === p && s.spoons < 0 ? "on" : ""}`} style={{ opacity: l >= 5 ? 0.4 : 1 }}>P{p + 1}<b>{"SPOON".slice(0, l) || "–"}</b></div>)}</div>
      <div className="box" style={{ textAlign: "center" }}>
        {s.loser >= 0 ? (
          <>
            <p className="huge">P{s.loser + 1} MISSED A SPOON!</p>
            {alive.length === 1
              ? <><p className="prompt">Player {alive[0] + 1} wins!</p><div className="row"><button className="primary xl" onClick={() => setS(null)}>Play again</button></div></>
              : <div className="row"><button className="primary xl" onClick={() => setS(round(n, s.letters))}>Next round ▶</button></div>}
          </>
        ) : s.spoons >= 0 ? (
          <>
            <p className="huge">GRAB A SPOON!</p>
            <p className="muted">{alive.length - 1 - s.grabbed.length} spoons left. Everyone slam your own button.</p>
            <div className="row">{alive.map((p) => <button key={p} className={s.grabbed.includes(p) ? "" : "primary xl"} disabled={s.grabbed.includes(p)} onClick={() => grab(p)}>P{p + 1} {s.grabbed.includes(p) ? "has a spoon" : "grab"}</button>)}</div>
          </>
        ) : (
          <Gate key={s.act} who={`Player ${s.turn + 1}`} note="Keep four cards, pass one on. Four of a kind? Grab a spoon.">
            <Hand cards={hand} on={(_, i) => pass(i)} />
            <p className="muted">Tap a card to pass it to Player {nextAlive(s.turn) + 1}.</p>
            {quad(s.hands[s.turn]) && <div className="row"><button className="primary xl" onClick={() => grab(s.turn)}>Four of a kind: grab a spoon!</button></div>}
          </Gate>
        )}
      </div>
    </>
  );
}
