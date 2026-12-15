"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties, type PointerEvent } from "react";
import { filters, games, playersLabel } from "@/lib/games";
import { BADGES, sfx, useSave } from "@/lib/arcade";
import Sprite from "@/components/Sprite";

function tilt(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  const s = e.currentTarget.style;
  s.setProperty("--rx", `${(0.5 - y) * 14}deg`);
  s.setProperty("--ry", `${(x - 0.5) * 14}deg`);
  s.setProperty("--mx", `${x * 100}%`);
  s.setProperty("--my", `${y * 100}%`);
}

function untilt(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty("--rx", "0deg");
  e.currentTarget.style.setProperty("--ry", "0deg");
}

export default function Home() {
  const router = useRouter();
  const save = useSave();
  const [mode, setMode] = useState("all");
  const [lit, setLit] = useState<string | null>(null);
  const filter = filters.find((f) => f.id === mode)!;
  const shown = games.filter(filter.fits);

  const surprise = () => {
    const target = Math.floor(Math.random() * shown.length);
    const last = shown.length * 2 + target;
    const spin = (k: number) => {
      setLit(shown[k % shown.length].id);
      if (k === last) {
        sfx.win();
        setTimeout(() => router.push(`/play/${shown[target].id}`), 700);
        return;
      }
      sfx.tick();
      setTimeout(() => spin(k + 1), 50 + k * k * 0.6);
    };
    spin(0);
  };

  return (
    <main>
      <section className="hero">
        <h1 className="title">PLAY<br /><span>ANYTHING</span></h1>
        <p>Pick a game. Grab your squad. Stack XP.</p>
        <button className="primary xl" onClick={surprise} disabled={!!lit}>
          <Sprite name="dice" size={28} className={lit ? "rolling" : ""} /> {lit ? "ROLLING..." : "SURPRISE ME"}
        </button>
      </section>

      <nav className="modes">
        {filters.map((f) => (
          <button key={f.id} className={f.id === mode ? "on" : ""} onClick={() => setMode(f.id)}>
            {f.label} <span className="count">{games.filter(f.fits).length}</span>
          </button>
        ))}
      </nav>

      <div className="cards">
        {shown.map((g, i) => (
          <Link
            key={g.id}
            href={`/play/${g.id}`}
            className={`game-card ${lit === g.id ? "lit" : ""}`}
            style={{ "--c": g.color, "--i": i } as CSSProperties}
            onPointerMove={tilt}
            onPointerLeave={untilt}
          >
            <span className="shine" />
            <span className="card-icon"><Sprite name={g.icon} size={64} /></span>
            <b>{g.name}</b>
            <small>{g.blurb}</small>
            <span className="chips">
              <span className="chip">{playersLabel(g)} P</span>
              <span className="chip">{g.vibe}</span>
            </span>
            <span className="card-foot">
              {save.played[g.id] ? <span>Played ×{save.played[g.id]}</span> : <span className="new">NEW!</span>}
              <span className="play-btn">PLAY ▶</span>
            </span>
          </Link>
        ))}
      </div>

      <section className="shelf">
        <h2 className="section-title"><Sprite name="trophy" size={24} /> TROPHY ROOM <small>{save.badges.length}/{BADGES.length}</small></h2>
        <div className="badges">
          {BADGES.map((b) => {
            const got = save.badges.includes(b.id);
            return (
              <div key={b.id} className={`badge ${got ? "got" : ""}`}>
                <Sprite name={got ? b.icon : "lock"} size={44} />
                <b>{got ? b.name : "???"}</b>
                <small>{b.hint}</small>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
