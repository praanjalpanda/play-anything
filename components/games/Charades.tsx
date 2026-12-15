"use client";

import { useState } from "react";
import { clock, shuffle, useCountdown } from "@/lib/timer";
import { feedback, finish, sfx } from "@/lib/arcade";

const WORDS = [
  "brushing teeth", "riding a bike", "elephant", "lost wifi", "cricket", "selfie", "dentist", "zombie",
  "pizza delivery", "monkey", "parachute", "exam hall", "traffic jam", "wedding dance", "ghost", "magician",
  "swimming", "flat tyre", "chef", "kangaroo", "haircut", "thunderstorm", "photographer", "boxing",
  "gym bro", "rocket launch", "fishing", "auto rickshaw", "snake charmer", "astronaut", "sneezing", "karaoke",
  "penguin", "surgeon", "yoga", "mosquito", "lifting a car", "waiter", "rollercoaster", "first date",
  "volcano", "detective", "skateboard", "power cut", "juggling", "robot", "online class", "bodyguard",
];
const ROUND = 60;

export default function Charades() {
  const { left, start } = useCountdown();
  const [scores, setScores] = useState([0, 0]);
  const [team, setTeam] = useState(0);
  const [deck, setDeck] = useState<string[]>([]);
  const [got, setGot] = useState(0);
  const [playing, setPlaying] = useState(false);

  const begin = () => {
    setDeck(shuffle(WORDS));
    setGot(0);
    setPlaying(true);
    start(ROUND);
  };

  const nextTeam = () => {
    const next = [...scores];
    next[team] += got;
    setScores(next);
    setTeam(1 - team);
    setPlaying(false);
    finish("charades", "done");
  };

  const board = (
    <div className="teams">
      {["TEAM A", "TEAM B"].map((t, k) => (
        <div key={t} className={`team ${team === k ? "on" : ""}`}>{t}<b>{scores[k]}</b></div>
      ))}
    </div>
  );

  if (!playing)
    return (
      <>
        {board}
        <div className="box" style={{ textAlign: "center" }}>
          <p className="huge">TEAM {team ? "B" : "A"} UP</p>
          <p className="muted">Pick one actor. Everyone else on the team guesses. No talking, no pointing at objects.</p>
          <div className="row"><button className="primary xl" onClick={begin}>START {ROUND}s ▶</button></div>
        </div>
      </>
    );

  if (left === 0)
    return (
      <>
        {board}
        <div className="box" style={{ textAlign: "center" }}>
          <p className="huge">TIME&apos;S UP!</p>
          <p className="word">{got} correct</p>
          <div className="row"><button className="primary xl" onClick={nextTeam}>BANK IT ▶</button></div>
        </div>
      </>
    );

  return (
    <>
      {board}
      <div className="box">
        <div className="timer"><div style={{ width: `${(left / ROUND) * 100}%` }} /></div>
        <p className={`status ${left <= 10 ? "urgent" : ""}`}>{clock(left)} · {got} CORRECT</p>
        <p key={deck[0] + got} className="word">{deck[0]}</p>
        <div className="row">
          <button className="primary xl" onClick={() => { feedback("medium", sfx.score, "+1"); setGot(got + 1); setDeck(deck.length > 1 ? deck.slice(1) : shuffle(WORDS)); }}>GOT IT ✓</button>
          <button className="xl" onClick={() => setDeck(deck.length > 1 ? [...deck.slice(1), deck[0]] : deck)}>SKIP ✗</button>
        </div>
      </div>
    </>
  );
}
