"use client";

import { useState, type ReactNode } from "react";
import { clock, shuffle, useCountdown } from "@/lib/timer";
import { feedback, finish, sfx } from "@/lib/arcade";

export type TeamCard = { word: string; banned?: string[] };

// consume: cards leave the deck for good (Fishbowl); otherwise the deck reshuffles when it runs out.
// secret: the word stays hidden until the clue-giver holds Peek; stage renders under the card (e.g. a drawing canvas)
export default function TimedTeams({ gameId, intro, deck, seconds = 60, phases, consume = false, secret = false, stage }: {
  gameId: string; intro: string; deck: TeamCard[]; seconds?: number; phases?: string[]; consume?: boolean; secret?: boolean; stage?: (word: string) => ReactNode;
}) {
  const { left, start, stop } = useCountdown();
  const [scores, setScores] = useState([0, 0]);
  const [team, setTeam] = useState(0);
  const [queue, setQueue] = useState<TeamCard[]>([]);
  const [got, setGot] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [phase, setPhase] = useState(0);
  const [emptied, setEmptied] = useState(false);
  const [peek, setPeek] = useState(false);
  const over = !!phases && phase >= phases.length;

  const begin = () => {
    if (!consume || queue.length === 0) setQueue(shuffle(deck));
    setGot(0);
    setEmptied(false);
    setPlaying(true);
    start(seconds);
  };

  const correct = () => {
    feedback("medium", sfx.score, "+1");
    setGot(got + 1);
    const rest = queue.slice(1);
    if (rest.length) setQueue(rest);
    else if (consume) {
      setQueue([]);
      setEmptied(true);
      stop();
    } else setQueue(shuffle(deck));
  };

  const skip = () => setQueue(queue.length > 1 ? [...queue.slice(1), queue[0]] : queue);

  const bank = () => {
    const next = [...scores];
    next[team] += got;
    setScores(next);
    setTeam(1 - team);
    setPlaying(false);
    if (emptied) setPhase(phase + 1);
    finish(gameId, emptied && phases && phase + 1 >= phases.length ? "win" : "done");
  };

  const board = (
    <div className="teams">
      {["TEAM A", "TEAM B"].map((t, k) => (
        <div key={t} className={`team ${team === k && !over ? "on" : ""}`}>{t}<b>{scores[k]}</b></div>
      ))}
    </div>
  );

  if (over)
    return (
      <>
        {board}
        <div className="box" style={{ textAlign: "center" }}>
          <p className="huge">{scores[0] === scores[1] ? "DRAW!" : `TEAM ${scores[0] > scores[1] ? "A" : "B"} WINS!`}</p>
          <div className="row"><button className="primary xl" onClick={() => { setScores([0, 0]); setPhase(0); setQueue([]); }}>Play again</button></div>
        </div>
      </>
    );

  if (!playing)
    return (
      <>
        {board}
        <div className="box" style={{ textAlign: "center" }}>
          {phases && <p className="kicker">Round {phase + 1} of {phases.length}: {phases[phase]}</p>}
          <p className="huge">TEAM {team ? "B" : "A"} UP</p>
          <p className="muted">{intro}</p>
          <div className="row"><button className="primary xl" onClick={begin}>Start {seconds}s ▶</button></div>
        </div>
      </>
    );

  if (left === 0 || emptied)
    return (
      <>
        {board}
        <div className="box" style={{ textAlign: "center" }}>
          <p className="huge">{emptied ? "BOWL EMPTY!" : "TIME'S UP!"}</p>
          <p className="word">{got} correct</p>
          <div className="row"><button className="primary xl" onClick={bank}>Bank it ▶</button></div>
        </div>
      </>
    );

  const card = queue[0];
  return (
    <>
      {board}
      <div className="box">
        <div className="timer"><div style={{ width: `${(left / seconds) * 100}%` }} /></div>
        <p className={`status ${left <= 10 ? "urgent" : ""}`}>{clock(left)} · {got} CORRECT{phases ? ` · ${phases[phase]}` : ""}</p>
        <p key={card?.word + got} className="word">{secret && !peek ? "• • •" : card?.word}</p>
        {secret && (
          <div className="row">
            <button onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)}>Hold to peek (drawer only)</button>
          </div>
        )}
        {stage && card && stage(card.word + got)}
        {card?.banned && (
          <ul className="banned">{card.banned.map((b) => <li key={b}>{b}</li>)}</ul>
        )}
        <div className="row">
          <button className="primary xl" onClick={correct}>Got it ✓</button>
          <button className="xl" onClick={skip}>Skip ✗</button>
        </div>
      </div>
    </>
  );
}
