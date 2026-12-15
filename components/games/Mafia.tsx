"use client";

import { useState } from "react";
import PassReveal, { type SecretCard } from "@/components/PassReveal";
import { shuffle } from "@/lib/timer";
import { finish } from "@/lib/arcade";
import type { SpriteName } from "@/lib/sprites";

type Role = "Mafia" | "Doctor" | "Detective" | "Villager";
const ICON: Record<Role, SpriteName> = { Mafia: "mafia", Doctor: "doctor", Detective: "outsider", Villager: "villager" };

export default function Mafia() {
  const [players, setPlayers] = useState(8);
  const [mafia, setMafia] = useState(2);
  const [doctor, setDoctor] = useState(true);
  const [detective, setDetective] = useState(true);
  const [roles, setRoles] = useState<Role[] | null>(null);
  const [dealt, setDealt] = useState(false);
  const [showRoles, setShowRoles] = useState(false);

  const specials: Role[] = [...Array<Role>(mafia).fill("Mafia"), ...(doctor ? ["Doctor" as const] : []), ...(detective ? ["Detective" as const] : [])];
  const valid = specials.length < players && mafia * 2 < players;

  const deal = () => {
    setRoles(shuffle([...specials, ...Array<Role>(players - specials.length).fill("Villager")]));
    setDealt(false);
    setShowRoles(false);
  };

  if (!roles)
    return (
      <div className="box">
        <p>One person is the <b className="gd">moderator</b> and doesn&apos;t play. Pass the phone around so everyone sees their role in secret, then hand it to the moderator.</p>
        <div className="row" style={{ justifyContent: "flex-start" }}>
          <span>Players</span>
          <input type="number" min={5} max={20} value={players} onChange={(e) => setPlayers(Math.min(20, Math.max(5, +e.target.value)))} />
          <span>Mafia</span>
          <input type="number" min={1} max={6} value={mafia} onChange={(e) => setMafia(Math.min(6, Math.max(1, +e.target.value)))} />
        </div>
        <label><input type="checkbox" checked={doctor} onChange={(e) => setDoctor(e.target.checked)} /> Doctor: saves one person each night</label>
        <label style={{ marginTop: 10 }}><input type="checkbox" checked={detective} onChange={(e) => setDetective(e.target.checked)} /> Detective: checks one person each night</label>
        {!valid && <p className="pk">Mafia must be fewer than half the players.</p>}
        <div className="row"><button className="primary xl" disabled={!valid} onClick={deal}>DEAL ROLES ▶</button></div>
      </div>
    );

  if (!dealt) {
    const cards: SecretCard[] = roles.map((r) => ({ icon: ICON[r], label: r.toUpperCase() }));
    return <PassReveal cards={cards} onDone={() => { setDealt(true); finish("mafia", "done"); }} />;
  }

  return (
    <div className="box">
      <p className="status">MODERATOR SCRIPT</p>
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
      {showRoles && <ul className="plain">{roles.map((r, i) => <li key={i}>Player {i + 1}: <b className={r === "Mafia" ? "pk" : ""}>{r}</b></li>)}</ul>}
    </div>
  );
}
