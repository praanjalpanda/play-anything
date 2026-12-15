"use client";

import { useState } from "react";
import { clock, shuffle, useCountdown } from "@/lib/timer";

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

  const finish = () => {
    const next = [...scores];
    next[team] += got;
    setScores(next);
    setTeam(1 - team);
    setPlaying(false);
  };

  const label = (t: number) => (t ? "Team B" : "Team A");
  const board = <p className="status">Team A {scores[0]} · Team B {scores[1]}</p>;

  if (!playing)
    return (
      <>
        {board}
        <div className="box">
          <p>{label(team)}: pick one actor. Everyone else on the team guesses. No talking, no pointing at objects.</p>
          <button className="primary" onClick={begin}>Start {ROUND}s round</button>
        </div>
      </>
    );

  if (left === 0)
    return (
      <>
        {board}
        <div className="box">
          <p className="big">Time&apos;s up! {got} correct</p>
          <button className="primary" onClick={finish}>Next team</button>
        </div>
      </>
    );

  return (
    <>
      {board}
      <div className="box">
        <p className="muted">{label(team)} · {clock(left)} · {got} correct</p>
        <p className="big">{deck[0]}</p>
        <div className="row">
          <button className="primary" onClick={() => { setGot(got + 1); setDeck(deck.length > 1 ? deck.slice(1) : shuffle(WORDS)); }}>Got it</button>
          <button onClick={() => setDeck(deck.length > 1 ? [...deck.slice(1), deck[0]] : deck)}>Skip</button>
        </div>
      </div>
    </>
  );
}
