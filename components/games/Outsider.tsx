"use client";

import { useState } from "react";
import PassReveal from "@/components/PassReveal";
import { clock, useCountdown } from "@/lib/timer";

const PLACES = [
  "Beach", "Hospital", "Airport", "Movie theatre", "School", "Space station", "Submarine", "Railway station",
  "Hostel mess", "Wedding", "Bank", "Zoo", "Circus", "Police station", "Pirate ship", "Mall",
  "Temple", "Gym", "Library", "Cricket stadium", "Hotel", "Restaurant kitchen", "Army camp", "Casino",
];

type Round = { place: string; outsider: number; cards: string[] };

export default function Outsider() {
  const [players, setPlayers] = useState(5);
  const [round, setRound] = useState<Round | null>(null);
  const [talking, setTalking] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const { left, start, stop } = useCountdown();

  const deal = () => {
    const place = PLACES[Math.floor(Math.random() * PLACES.length)];
    const outsider = Math.floor(Math.random() * players);
    const cards = Array.from({ length: players }, (_, i) => (i === outsider ? "You are the OUTSIDER" : place));
    setRound({ place, outsider, cards });
    setTalking(false);
    setRevealed(false);
    stop();
  };

  if (!round)
    return (
      <div className="box">
        <p>Everyone except one player sees the same place. Take turns asking each other questions about it. The outsider bluffs and tries to guess the place. Everyone else tries to spot the outsider.</p>
        <div className="row">
          Players <input type="number" min={3} max={12} value={players} onChange={(e) => setPlayers(Math.min(12, Math.max(3, +e.target.value)))} />
          <button className="primary" onClick={deal}>Deal cards</button>
        </div>
      </div>
    );

  if (!talking) return <PassReveal key={round.place + round.outsider} cards={round.cards} onDone={() => setTalking(true)} />;

  return (
    <div className="box">
      <p className="big">{left ? clock(left) : "Ask away"}</p>
      <p className="muted">When the time runs out, or someone calls a vote, everyone points at who they think is the outsider. If caught, the outsider gets one guess at the place to steal the win.</p>
      <div className="row">
        <button onClick={() => start(480)}>Start 8:00 timer</button>
        <button className="primary" onClick={() => setRevealed(true)}>Reveal</button>
        <button onClick={() => setRound(null)}>New round</button>
      </div>
      {revealed && <p className="status">Place: <b>{round.place}</b> · Outsider: <b>Player {round.outsider + 1}</b></p>}
    </div>
  );
}
