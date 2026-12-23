"use client";

import { useState } from "react";
import { Bot, useRival } from "@/components/Rivals";
import { farkleBanks, farklePick, generalaBox, generalaHold, liarMove, pigHolds } from "@/lib/bot/cards";
import { feedback, finish, sfx } from "@/lib/arcade";

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const d6 = () => 1 + Math.floor(Math.random() * 6);
const rollN = (n: number) => Array.from({ length: n }, d6);

export function Die({ v, on, held, label }: { v: number; on?: () => void; held?: boolean; label?: string }) {
  return (
    <button className={`die sm ${held ? "held" : ""}`} onClick={on} disabled={!on} aria-label={label ?? `Die showing ${v}${held ? ", held" : ""}`} aria-pressed={held}>
      <span key={v} className="die-face">{Array.from({ length: 9 }, (_, k) => <i key={k} className={PIPS[v]?.includes(k) ? "on" : ""} />)}</span>
    </button>
  );
}

function PlayerCount({ options, pick }: { options: number[]; pick: (n: number) => void }) {
  return (
    <div className="box" style={{ textAlign: "center" }}>
      <p className="huge">HOW MANY PLAYERS?</p>
      <div className="row">{options.map((n) => <button key={n} className="primary xl" onClick={() => pick(n)}>{n}</button>)}</div>
    </div>
  );
}

const Scores = ({ scores, turn, label = "P" }: { scores: number[]; turn: number; label?: string }) => (
  <div className="teams">{scores.map((s, k) => <div key={k} className={`team ${turn === k ? "on" : ""}`}>{label}{k + 1}<b>{s}</b></div>)}</div>
);

export function Pig() {
  const [scores, setScores] = useState<number[]>([]);
  const [turn, setTurn] = useState(0);
  const [pot, setPot] = useState(0);
  const [die, setDie] = useState(1), { level } = useRival("pig"), bot = level > 0 && turn > 0;
  const winner = scores.findIndex((s) => s >= 100);
  if (!scores.length) return <PlayerCount options={[2, 3, 4, 5, 6]} pick={(n) => setScores(Array(n).fill(0))} />;

  const roll = () => {
    const v = d6();
    setDie(v);
    if (v === 1) {
      setPot(0);
      setTurn((turn + 1) % scores.length);
      feedback("medium", sfx.down, "PIG!");
    } else {
      setPot(pot + v);
      feedback("small", sfx.tick);
    }
  };
  const hold = () => {
    const next = [...scores];
    next[turn] += pot;
    setScores(next);
    setPot(0);
    if (next[turn] >= 100) finish("pig", bot ? "loss" : "win");
    else {
      setTurn((turn + 1) % scores.length);
      feedback("small", sfx.score);
    }
  };

  return (
    <>
      <Scores scores={scores} turn={winner < 0 ? turn : -1} />
      <div className="box" style={{ textAlign: "center" }}>
        {winner >= 0 ? (
          <>
            <p className="huge">PLAYER {winner + 1} WINS!</p>
            <div className="row"><button className="primary xl" onClick={() => { setScores([]); setTurn(0); }}>Play again</button></div>
          </>
        ) : (
          <>
            <p className="kicker">Player {turn + 1} · this turn: {pot}</p>
            <div className="dice-row"><Die v={die} /></div>
            <div className="row">
              <button className="primary xl" onClick={roll} disabled={bot}>Roll</button>
              <button className="xl" onClick={hold} disabled={!pot || bot}>Hold (+{pot})</button>
            </div>
            <Bot on={bot} step={`${turn} ${pot} ${scores}`} act={() => (pot && pigHolds(pot, scores[turn], Math.max(...scores)) ? hold() : roll())} />
          </>
        )}
      </div>
    </>
  );
}

// returns 0 when any chosen die doesn't score
export function farkleScore(vals: number[]): number {
  if (!vals.length) return 0;
  const c = [0, 0, 0, 0, 0, 0, 0];
  vals.forEach((v) => c[v]++);
  if (vals.length === 6 && c.slice(1).every((n) => n === 1)) return 1500;
  if (vals.length === 6 && c.slice(1).filter((n) => n === 2).length === 3) return 750;
  let score = 0;
  for (let f = 1; f <= 6; f++) {
    let n = c[f];
    if (n >= 3) {
      score += (f === 1 ? 1000 : f * 100) * 2 ** (n - 3);
      n = 0;
    }
    if (f === 1) score += n * 100;
    else if (f === 5) score += n * 50;
    else if (n > 0) return 0;
  }
  return score;
}
const canScore = (vals: number[]) => vals.includes(1) || vals.includes(5) || [1, 2, 3, 4, 5, 6].some((f) => vals.filter((v) => v === f).length >= 3) || farkleScore(vals) > 0;

export function Farkle() {
  const GOAL = 5000;
  const [scores, setScores] = useState<number[]>([]);
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState<number[]>([]);
  const [locked, setLocked] = useState<boolean[]>([]);
  const [picked, setPicked] = useState<boolean[]>([]);
  const [pot, setPot] = useState(0);
  const [note, setNote] = useState(""), { level } = useRival("farkle"), bot = level > 0 && turn > 0;
  const winner = scores.findIndex((s) => s >= GOAL);
  if (!scores.length) return <PlayerCount options={[2, 3, 4, 5, 6]} pick={(n) => setScores(Array(n).fill(0))} />;

  const free = dice.map((_, i) => !locked[i]);
  const choice = dice.filter((_, i) => picked[i]);
  const choiceScore = farkleScore(choice);

  const endTurn = (msg: string) => {
    setDice([]);
    setLocked([]);
    setPicked([]);
    setPot(0);
    setNote(msg);
    setTurn((turn + 1) % scores.length);
  };

  const autoplay = () => {
    if (!dice.length) return roll();
    if (!choice.length) { const kept = farklePick(dice.flatMap((v, i) => (free[i] ? [{ v, i }] : [])), farkleScore); return setPicked(dice.map((_, i) => kept.includes(i))); }
    if (farkleBanks(pot + choiceScore, free.filter(Boolean).length - choice.length, scores[turn], GOAL)) bank(); else roll();
  };
  const roll = () => {
    let lockedNow = locked, potNow = pot;
    if (dice.length) {
      if (!choiceScore) return setNote("Pick scoring dice to keep first.");
      potNow = pot + choiceScore;
      lockedNow = dice.map((_, i) => locked[i] || picked[i]);
      if (lockedNow.every(Boolean)) {
        lockedNow = Array(6).fill(false);
        setNote("Hot dice! All six back in play.");
      }
    }
    const next = dice.length ? dice.map((v, i) => (lockedNow[i] ? v : d6())) : rollN(6);
    const fresh = next.filter((_, i) => !lockedNow[i]);
    setDice(next);
    setLocked(dice.length ? lockedNow : Array(6).fill(false));
    setPicked(Array(6).fill(false));
    setPot(potNow);
    if (!canScore(fresh)) {
      feedback("medium", sfx.down, "FARKLE!");
      setTimeout(() => endTurn(`Player ${turn + 1} farkled and lost ${potNow}.`), 900);
    } else feedback("small", sfx.tick);
  };

  const bank = () => {
    const total = pot + choiceScore;
    const next = [...scores];
    next[turn] += total;
    setScores(next);
    if (next[turn] >= GOAL) {
      finish("farkle", bot ? "loss" : "win");
      return;
    }
    feedback("small", sfx.score, `+${total}`);
    endTurn(`Player ${turn + 1} banked ${total}.`);
  };

  return (
    <>
      <Scores scores={scores} turn={winner < 0 ? turn : -1} />
      <div className="box" style={{ textAlign: "center" }}>
        {winner >= 0 ? (
          <>
            <p className="huge">PLAYER {winner + 1} WINS!</p>
            <div className="row"><button className="primary xl" onClick={() => { setScores([]); setTurn(0); }}>Play again</button></div>
          </>
        ) : (
          <>
            <p className="kicker">Player {turn + 1} · turn total {pot}{choiceScore ? ` + ${choiceScore} picked` : ""}</p>
            <div className="dice-row">
              {dice.length ? dice.map((v, i) => (
                <Die key={i} v={v} held={locked[i] || picked[i]} on={free[i] && !bot ? () => setPicked(picked.map((p, k) => (k === i ? !p : p))) : undefined} />
              )) : <p className="muted">Roll all six dice to start your turn.</p>}
            </div>
            <div className="row">
              <button className="primary xl" onClick={roll} disabled={bot}>{dice.length ? "Keep & roll" : "Roll"}</button>
              <button className="xl" onClick={bank} disabled={bot || !dice.length || pot + choiceScore === 0 || (!!choice.length && !choiceScore)}>Bank {pot + choiceScore}</button>
            </div>
            <Bot on={bot && (!dice.length || canScore(dice.filter((_, i) => free[i])))} step={`${turn} ${dice} ${picked} ${pot}`} act={autoplay} />
          </>
        )}
        {note && <p className="muted">{note}</p>}
        <p className="muted">1 = 100 · 5 = 50 · three of a kind = face × 100 (three 1s = 1000), doubling for each extra · straight 1500 · three pairs 750 · first to {GOAL}</p>
      </div>
    </>
  );
}

const CATS = ["Ones", "Twos", "Threes", "Fours", "Fives", "Sixes", "Straight", "Full house", "Four of a kind", "Generala"];
function generalaScore(cat: number, d: number[], served: boolean) {
  const c = [0, 0, 0, 0, 0, 0, 0];
  d.forEach((v) => c[v]++);
  const counts = c.slice(1).filter(Boolean).sort();
  const bonus = served ? 5 : 0;
  if (cat < 6) return c[cat + 1] * (cat + 1);
  const sorted = [...d].sort().join("");
  if (cat === 6) return ["12345", "23456", "13456"].includes(sorted) ? 20 + bonus : 0;
  if (cat === 7) return counts.join() === "2,3" ? 30 + bonus : 0;
  if (cat === 8) return Math.max(...c) >= 4 ? 40 + bonus : 0;
  return Math.max(...c) === 5 ? 50 : 0;
}

export function Generala() {
  const [sheets, setSheets] = useState<(number | null)[][]>([]);
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState<number[]>([]);
  const [held, setHeld] = useState<boolean[]>(Array(5).fill(false));
  const [rolls, setRolls] = useState(0), { level } = useRival("generala"), bot = level > 0 && turn > 0;
  if (!sheets.length) return <PlayerCount options={[1, 2, 3, 4]} pick={(n) => setSheets(Array.from({ length: n }, () => Array(CATS.length).fill(null)))} />;

  const totals = sheets.map((s) => s.reduce<number>((a, v) => a + (v ?? 0), 0));
  const over = sheets.every((s) => s.every((v) => v !== null));

  const roll = (keep = held) => {
    if (rolls >= 3) return;
    setDice(dice.length ? dice.map((v, i) => (keep[i] ? v : d6())) : rollN(5));
    setRolls(rolls + 1);
    feedback("small", sfx.tick);
  };
  const score = (cat: number) => {
    if (!dice.length || sheets[turn][cat] !== null) return;
    const pts = generalaScore(cat, dice, rolls === 1);
    const next = sheets.map((s) => [...s]);
    next[turn][cat] = pts;
    setSheets(next);
    setDice([]);
    setHeld(Array(5).fill(false));
    setRolls(0);
    setTurn((turn + 1) % sheets.length);
    if (next.every((s) => s.every((v) => v !== null))) { const sums = next.map((s) => s.reduce<number>((a, v) => a + (v ?? 0), 0)); finish("generala", sheets.length < 2 ? "done" : level && sums[0] < Math.max(...sums) ? "loss" : "win"); }
    else feedback(pts ? "medium" : "small", pts ? sfx.score : sfx.down, pts ? `+${pts}` : undefined);
  };

  const autoplay = () => {
    if (!dice.length) return roll();
    const open = sheets[turn].flatMap((v, k) => (v === null ? [k] : [])), rate = (k: number, d: number[]) => generalaScore(k, d, false), keep = rolls < 3 ? generalaHold(dice, open, rate) : [];
    if (rolls === 3 || keep.every(Boolean)) return score(generalaBox(open, (k) => generalaScore(k, dice, rolls === 1)));
    setHeld(keep);
    roll(keep);
  };

  return (
    <>
      <Scores scores={totals} turn={over ? -1 : turn} />
      <div className="box" style={{ textAlign: "center" }}>
        {over ? (
          <>
            <p className="huge">{sheets.length > 1 ? `PLAYER ${totals.indexOf(Math.max(...totals)) + 1} WINS!` : `FINAL SCORE ${totals[0]}`}</p>
            <div className="row"><button className="primary xl" onClick={() => setSheets([])}>Play again</button></div>
          </>
        ) : (
          <>
            <p className="kicker">Player {turn + 1} · roll {rolls} of 3 · tap dice to hold</p>
            <div className="dice-row">
              {dice.length ? dice.map((v, i) => <Die key={i} v={v} held={held[i]} on={rolls < 3 && !bot ? () => setHeld(held.map((h, k) => (k === i ? !h : h))) : undefined} />)
                : <p className="muted">Roll five dice. Up to three rolls, then score a category.</p>}
            </div>
            <div className="row"><button className="primary xl" onClick={() => roll()} disabled={rolls >= 3 || bot}>Roll</button></div>
            <Bot on={bot} step={`${turn} ${rolls}`} wait={1100} act={autoplay} />
            <div className="score-sheet">
              {CATS.map((c, k) => {
                const v = sheets[turn][k];
                return (
                  <button key={c} disabled={v !== null || !dice.length || bot} onClick={() => score(k)}>
                    <span>{c}</span><b>{v !== null ? v : dice.length ? `+${generalaScore(k, dice, rolls === 1)}` : "–"}</b>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </>
  );
}

export function LiarsDice() {
  const [dice, setDice] = useState<number[][]>([]);
  const [turn, setTurn] = useState(0);
  const [peek, setPeek] = useState(-1);
  const [seen, setSeen] = useState<boolean[]>([]);
  const [bid, setBid] = useState<[number, number] | null>(null);
  const [qty, setQty] = useState(1);
  const [face, setFace] = useState(2);
  const [reveal, setReveal] = useState<string>("");
  const [pending, setPending] = useState<{ counts: number[]; starter: number } | null>(null), { level } = useRival("liars-dice"), bot = level > 0 && turn > 0;
  const alive = dice.map((d, i) => (d.length ? i : -1)).filter((i) => i >= 0);
  const total = dice.reduce((a, d) => a + d.length, 0);

  const newRound = (counts: number[], starter: number) => {
    setDice(counts.map((n) => rollN(n)));
    setSeen(counts.map((n) => n === 0));
    setBid(null);
    setQty(1);
    setFace(2);
    setReveal("");
    setTurn(starter);
  };
  if (!dice.length) return <PlayerCount options={[2, 3, 4, 5, 6]} pick={(n) => newRound(Array(n).fill(5), 0)} />;

  if (alive.length === 1 && !reveal)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="huge">PLAYER {alive[0] + 1} WINS!</p>
        <div className="row"><button className="primary xl" onClick={() => setDice([])}>Play again</button></div>
      </div>
    );

  const nextAlive = (from: number) => {
    for (let k = 1; k <= dice.length; k++) {
      const i = (from + k) % dice.length;
      if (dice[i].length) return i;
    }
    return from;
  };
  const valid = (q: number, f: number) => !bid || q > bid[0] || (q === bid[0] && f > bid[1]);
  const raise = (q = qty, f = face) => {
    if (!valid(q, f)) return;
    setBid([q, f]);
    if (level) { setQty(Math.min(total, f === 6 ? q + 1 : q)); setFace(f === 6 ? f : f + 1); }
    setTurn(nextAlive(turn));
    feedback("small", sfx.place);
  };
  const call = () => {
    if (!bid) return;
    const bidder = [...alive].reverse().find((i) => nextAlive(i) === turn) ?? turn;
    const actual = dice.flat().filter((v) => v === bid[1]).length;
    const loser = actual >= bid[0] ? turn : bidder;
    setReveal(`Player ${turn + 1} called it. There are ${actual} × ${bid[1]}. Player ${loser + 1} loses a die.`);
    feedback("medium", sfx.down, "LIAR!");
    const counts = dice.map((d, i) => d.length - (i === loser ? 1 : 0));
    if (counts.filter(Boolean).length === 1 || (level && !counts[0])) finish("liars-dice", level && !counts[0] ? "loss" : "win");
    let starter = loser;
    while (!counts[starter]) starter = (starter + 1) % counts.length;
    setPending({ counts, starter });
  };

  if (reveal)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="huge">LIAR CALLED!</p>
        <p className="prompt">{reveal}</p>
        {dice.map((d, i) => d.length > 0 && <div key={i} className="dice-row"><span className="kicker">P{i + 1}</span>{d.map((v, k) => <Die key={k} v={v} />)}</div>)}
        <div className="row">{level > 0 && !pending!.counts[0] ? <button className="primary xl" onClick={() => { setDice([]); setReveal(""); }}>You&apos;re out of dice. New game</button> : <button className="primary xl" onClick={() => newRound(pending!.counts, pending!.starter)}>Next round ▶</button>}</div>
      </div>
    );

  const unseen = level ? undefined : alive.find((i) => !seen[i]);
  if (unseen !== undefined)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="huge">PLAYER {unseen + 1}</p>
        <p className="muted">Look at your dice in secret, then pass the screen on.</p>
        {peek === unseen ? (
          <>
            <div className="dice-row">{dice[unseen].map((v, k) => <Die key={k} v={v} />)}</div>
            <div className="row"><button className="primary xl" onClick={() => { setSeen(seen.map((x, k) => (k === unseen ? true : x))); setPeek(-1); }}>Hide and pass ▶</button></div>
          </>
        ) : <div className="row"><button className="primary xl" onClick={() => setPeek(unseen)}>Show my dice</button></div>}
      </div>
    );

  return (
    <>
      <Scores scores={dice.map((d) => d.length)} turn={turn} />
      <div className="box" style={{ textAlign: "center" }}>
        <p className="kicker">{total} dice on the table · Player {turn + 1} to act</p>
        <p className="huge">{bid ? `BID: ${bid[0]} × ${bid[1]}` : "NO BID YET"}</p>
        <div className="row">
          <label>Quantity <input type="number" min={1} max={total} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(total, +e.target.value)))} /></label>
          <div className="row" style={{ margin: 0 }}>{[1, 2, 3, 4, 5, 6].map((f) => <Die key={f} v={f} held={face === f} on={() => setFace(f)} label={`Bid on ${f}s`} />)}</div>
        </div>
        <div className="row">
          <button className="primary xl" onClick={() => raise()} disabled={bot || !valid(qty, face)}>Bid {qty} × {face}</button>
          <button className="xl" onClick={call} disabled={!bid || bot}>Liar!</button>
          {!level && <button onClick={() => setPeek(peek === turn ? -1 : turn)}>{peek === turn ? "Hide" : "Peek"} my dice</button>}
        </div>
        {level > 0 && dice[0].length > 0 && <div className="dice-row"><span className="kicker">Your dice</span>{dice[0].map((v, k) => <Die key={k} v={v} />)}</div>}
        <Bot on={bot} step={`${turn} ${bid}`} wait={1500} act={() => { const m = liarMove(dice[turn], total, bid); if (m === "call") call(); else raise(...m); }} />
        {!level && peek === turn && <div className="dice-row">{dice[turn].map((v, k) => <Die key={k} v={v} />)}</div>}
      </div>
    </>
  );
}
