"use client";

import { useState } from "react";
import PassReveal from "@/components/PassReveal";
import { shuffle } from "@/lib/timer";

export default function Mafia() {
  const [players, setPlayers] = useState(8);
  const [mafia, setMafia] = useState(2);
  const [doctor, setDoctor] = useState(true);
  const [detective, setDetective] = useState(true);
  const [roles, setRoles] = useState<string[] | null>(null);
  const [dealt, setDealt] = useState(false);
  const [showRoles, setShowRoles] = useState(false);

  const specials = [...Array(mafia).fill("Mafia"), ...(doctor ? ["Doctor"] : []), ...(detective ? ["Detective"] : [])];
  const valid = specials.length < players && mafia * 2 < players;

  const deal = () => {
    setRoles(shuffle([...specials, ...Array(players - specials.length).fill("Villager")]));
    setDealt(false);
    setShowRoles(false);
  };

  if (!roles)
    return (
      <div className="box">
        <p>One person is the moderator and doesn&apos;t play. Pass the phone around so everyone sees their role, then give it to the moderator.</p>
        <div className="row">Players <input type="number" min={5} max={20} value={players} onChange={(e) => setPlayers(Math.min(20, Math.max(5, +e.target.value)))} /></div>
        <div className="row">Mafia <input type="number" min={1} max={6} value={mafia} onChange={(e) => setMafia(Math.min(6, Math.max(1, +e.target.value)))} /></div>
        <div className="row"><label><input type="checkbox" checked={doctor} onChange={(e) => setDoctor(e.target.checked)} /> Doctor (saves one person each night)</label></div>
        <div className="row"><label><input type="checkbox" checked={detective} onChange={(e) => setDetective(e.target.checked)} /> Detective (checks one person each night)</label></div>
        {!valid && <p className="muted">Mafia must be fewer than half the players.</p>}
        <button className="primary" disabled={!valid} onClick={deal}>Deal roles</button>
      </div>
    );

  if (!dealt) return <PassReveal cards={roles} onDone={() => setDealt(true)} />;

  return (
    <div className="box">
      <p className="status">Moderator script</p>
      <ul className="plain">
        <li>Night: everyone closes their eyes.</li>
        <li>Mafia, open your eyes and silently pick someone to kill. Mafia, close your eyes.</li>
        {doctor && <li>Doctor, open your eyes and pick someone to save. Doctor, close your eyes.</li>}
        {detective && <li>Detective, open your eyes and point at someone. Nod if they&apos;re mafia. Detective, close your eyes.</li>}
        <li>Day: everyone opens their eyes. Announce who died, unless the doctor saved them.</li>
        <li>Discuss and vote. The most-voted player is out and reveals their role.</li>
        <li>Villagers win when all mafia are out. Mafia win when they match the villagers in number.</li>
      </ul>
      <div className="row">
        <button onClick={() => setShowRoles(!showRoles)}>{showRoles ? "Hide" : "Show"} all roles</button>
        <button onClick={() => setRoles(null)}>New game</button>
      </div>
      {showRoles && <ul className="plain">{roles.map((r, i) => <li key={i}>Player {i + 1}: {r}</li>)}</ul>}
    </div>
  );
}
