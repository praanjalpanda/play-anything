"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties, type PointerEvent } from "react";
import { games, playersLabel, type GameInfo } from "@/lib/games";
import { BADGES, sfx, useSave } from "@/lib/arcade";
import Sprite from "@/components/Sprite";

function tilt(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  const s = e.currentTarget.style;
  s.setProperty("--rx", `${(0.5 - y) * 12}deg`);
  s.setProperty("--ry", `${(x - 0.5) * 12}deg`);
  s.setProperty("--mx", `${x * 100}%`);
  s.setProperty("--my", `${y * 100}%`);
}

function untilt(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty("--rx", "0deg");
  e.currentTarget.style.setProperty("--ry", "0deg");
}

const ROWS = [
  { title: "1v1 Duels", hint: "Two players, one device", fits: (g: GameInfo) => g.max === 2 },
  { title: "Party Night", hint: "Grab the squad", fits: (g: GameInfo) => g.max > 2 },
];

export default function Home() {
  const router = useRouter();
  const save = useSave();
  const [lit, setLit] = useState<string | null>(null);
  const spotlight = games.reduce((a, b) => ((save.played[b.id] ?? 0) < (save.played[a.id] ?? 0) ? b : a));
  const order = ROWS.flatMap((row) => games.filter(row.fits));

  const surprise = () => {
    const target = Math.floor(Math.random() * order.length);
    const last = order.length * 2 + target;
    const spin = (k: number) => {
      setLit(order[k % order.length].id);
      if (k === last) {
        sfx.win();
        setTimeout(() => router.push(`/play/${order[target].id}`), 700);
        return;
      }
      sfx.tick();
      setTimeout(() => spin(k + 1), 50 + k * k * 0.6);
    };
    spin(0);
  };

  return (
    <main>
      <section className="spotlight" style={{ "--c": spotlight.color, "--c2": spotlight.color2 } as CSSProperties}>
        <div className="spot-copy">
          <span className="kicker">{save.played[spotlight.id] ? "Play again" : "Spotlight · not played yet"}</span>
          <h1>{spotlight.name}</h1>
          <p>{spotlight.blurb}</p>
          <div className="chips">
            <span className="chip">{playersLabel(spotlight)} players</span>
            <span className="chip">{spotlight.vibe}</span>
          </div>
          <div className="spot-actions">
            <Link href={`/play/${spotlight.id}`} className="btn primary xl">Play now ▶</Link>
            <button className="xl" onClick={surprise} disabled={!!lit}>
              <Sprite name="dice" size={24} className={lit ? "rolling" : ""} /> {lit ? "Rolling…" : "Surprise me"}
            </button>
          </div>
        </div>
        <div className="spot-art" aria-hidden>
          <span className="plate"><Sprite name={spotlight.icon} size={150} /></span>
        </div>
      </section>

      {ROWS.map((row) => (
        <section key={row.title} className="shelf-row">
          <h2 className="row-title">{row.title} <small>{row.hint}</small></h2>
          <div className="tiles">
            {games.filter(row.fits).map((g, i) => (
              <Link
                key={g.id}
                href={`/play/${g.id}`}
                className={`tile ${lit === g.id ? "lit" : ""}`}
                style={{ "--c": g.color, "--c2": g.color2, "--i": i } as CSSProperties}
                onPointerMove={tilt}
                onPointerLeave={untilt}
              >
                <span className="tile-art">
                  <span className="plate"><Sprite name={g.icon} size={72} /></span>
                  {!save.played[g.id] && <span className="badge-new">NEW</span>}
                  <span className="shine" />
                </span>
                <span className="tile-body">
                  <b>{g.name}</b>
                  <small>{playersLabel(g)} players · {g.vibe}</small>
                  <small className="tile-blurb">{g.blurb}</small>
                </span>
                <span className="tile-foot">
                  <span>{save.played[g.id] ? `Played ×${save.played[g.id]}` : "Never played"}</span>
                  <span className="play-btn" aria-hidden>▶</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}

      <section className="shelf-row">
        <h2 className="row-title">Trophy Room <small>{save.badges.length} of {BADGES.length} unlocked</small></h2>
        <div className="badges">
          {BADGES.map((b) => {
            const got = save.badges.includes(b.id);
            return (
              <div key={b.id} className={`badge ${got ? "got" : ""}`}>
                <Sprite name={got ? b.icon : "lock"} size={44} />
                <b>{got ? b.name : "Locked"}</b>
                <small>{b.hint}</small>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
