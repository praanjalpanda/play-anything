"use client";

import { useState } from "react";
import PassReveal, { type SecretCard } from "@/components/PassReveal";
import { shuffle } from "@/lib/timer";
import { finish } from "@/lib/arcade";
import type { SpriteName } from "@/lib/sprites";

export type Role = { name: string; icon: SpriteName; desc: string; optional?: boolean };

export default function RoleDealer({ gameId, intro, min, max, evil, evilMax, specials, filler, script }: {
  gameId: string; intro: string; min: number; max: number;
  evil: Role & { default: number }; evilMax: number;
  specials: Role[]; filler: Role;
  script: (on: (name: string) => boolean) => string[];
}) {
  const [players, setPlayers] = useState(Math.max(min, 8));
  const [evilCount, setEvilCount] = useState(evil.default);
  const [enabled, setEnabled] = useState(() => new Set(specials.map((s) => s.name)));
  const [roles, setRoles] = useState<Role[] | null>(null);
  const [dealt, setDealt] = useState(false);
  const [showRoles, setShowRoles] = useState(false);

  const active = specials.filter((s) => !s.optional || enabled.has(s.name));
  const valid = evilCount * 2 < players && evilCount + active.length < players;

  const deal = () => {
    const picked = [...Array<Role>(evilCount).fill(evil), ...active];
    setRoles(shuffle([...picked, ...Array<Role>(players - picked.length).fill(filler)]));
    setDealt(false);
    setShowRoles(false);
  };

  const toggle = (name: string, on: boolean) => {
    const next = new Set(enabled);
    if (on) next.add(name);
    else next.delete(name);
    setEnabled(next);
  };

  if (!roles)
    return (
      <div className="box">
        <p>{intro}</p>
        <div className="row" style={{ justifyContent: "flex-start" }}>
          <label>Players <input type="number" min={min} max={max} value={players} onChange={(e) => setPlayers(Math.min(max, Math.max(min, +e.target.value)))} /></label>
          {evilMax > 1 && (
            <label>{evil.name} <input type="number" min={1} max={evilMax} value={evilCount} onChange={(e) => setEvilCount(Math.min(evilMax, Math.max(1, +e.target.value)))} /></label>
          )}
        </div>
        {specials.filter((s) => s.optional).map((s) => (
          <label key={s.name}><input type="checkbox" checked={enabled.has(s.name)} onChange={(e) => toggle(s.name, e.target.checked)} /> {s.name}: {s.desc}</label>
        ))}
        {!valid && <p className="pk">{evil.name} must be fewer than half the players.</p>}
        <div className="row"><button className="primary xl" disabled={!valid} onClick={deal}>Deal roles ▶</button></div>
      </div>
    );

  if (!dealt) {
    const cards: SecretCard[] = roles.map((r) => ({ icon: r.icon, label: r.name.toUpperCase() }));
    return <PassReveal cards={cards} onDone={() => { setDealt(true); finish(gameId, "done"); }} />;
  }

  return (
    <div className="box">
      <p className="status">MODERATOR SCRIPT</p>
      <ul className="plain">{script((name) => active.some((s) => s.name === name)).map((line) => <li key={line}>{line}</li>)}</ul>
      <div className="row">
        <button onClick={() => setShowRoles(!showRoles)}>{showRoles ? "Hide" : "Show"} all roles</button>
        <button onClick={() => setRoles(null)}>New game</button>
      </div>
      {showRoles && (
        <ul className="plain">{roles.map((r, i) => <li key={i}>Player {i + 1}: <b className={r === evil ? "pk" : ""}>{r.name}</b></li>)}</ul>
      )}
    </div>
  );
}
