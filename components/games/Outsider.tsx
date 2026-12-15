"use client";

import { useState } from "react";
import PassReveal, { type SecretCard } from "@/components/PassReveal";
import { clock, useCountdown } from "@/lib/timer";
import { finish } from "@/lib/arcade";

const PLACES = [
  "Beach", "Hospital", "Airport", "Movie theatre", "School", "Space station", "Submarine", "Railway station",
  "Hostel mess", "Wedding", "Bank", "Zoo", "Circus", "Police station", "Pirate ship", "Mall",
  "Temple", "Gym", "Library", "Cricket stadium", "Hotel", "Restaurant kitchen", "Army camp", "Casino",
];

type Round = { id: number; place: string; outsider: number; cards: SecretCard[] };

export default function Outsider() {
  const [players, setPlayers] = useState(5);
  const [round, setRound] = useState<Round | null>(null);
  const [talking, setTalking] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const { left, start, stop } = useCountdown();

  const deal = () => {
    const place = PLACES[Math.floor(Math.random() * PLACES.length)];
    const outsider = Math.floor(Math.random() * players);
    const cards: SecretCard[] = Array.from({ length: players }, (_, i) =>
      i === outsider ? { icon: "outsider", label: "YOU ARE THE OUTSIDER" } : { icon: "pin", label: place.toUpperCase() },
    );
    setRound({ id: (round?.id ?? 0) + 1, place, outsider, cards });
    setTalking(false);
    setRevealed(false);
    stop();
  };

  const reveal = () => {
    if (revealed) return;
    setRevealed(true);
    stop();
    finish("outsider", "done");
  };

  if (!round)
    return (
      <div className="box">
        <p>Everyone sees the same secret place, except one player: <b className="pk">the Outsider</b>. Take turns asking each other questions about it. The Outsider bluffs and tries to work out the place. Everyone else tries to catch them.</p>
        <div className="row">
          <span>Players</span>
          <input type="number" min={3} max={12} value={players} onChange={(e) => setPlayers(Math.min(12, Math.max(3, +e.target.value)))} />
          <button className="primary" onClick={deal}>DEAL CARDS ▶</button>
        </div>
      </div>
    );

  if (!talking) return <PassReveal key={round.id} cards={round.cards} onDone={() => setTalking(true)} />;

  return (
    <div className="box" style={{ textAlign: "center" }}>
      <p className={`huge ${left > 0 && left <= 30 ? "urgent" : ""}`}>{left ? clock(left) : "ASK AWAY"}</p>
      <p className="muted">When time runs out or someone calls a vote, everyone points at who they think the Outsider is. If caught, the Outsider gets one guess at the place to steal the win.</p>
      <div className="row">
        <button onClick={() => start(480)}>Start 8:00 timer</button>
        <button className="primary" onClick={reveal}>REVEAL ▶</button>
        <button onClick={() => setRound(null)}>New round</button>
      </div>
      {revealed && <p className="status">PLACE: <span className="gd">{round.place.toUpperCase()}</span> · OUTSIDER: <span className="pk">PLAYER {round.outsider + 1}</span></p>}
    </div>
  );
}
