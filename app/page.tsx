"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties, type PointerEvent } from "react";
import { games, playersLabel, type Category } from "@/lib/games";
import { BADGES, sfx, useSave } from "@/lib/arcade";
import Sprite from "@/components/Sprite";
import type { SpriteName } from "@/lib/sprites";

const TABS: { id: "all" | Category; label: string }[] = [
  { id: "all", label: "All" },
  { id: "strategy", label: "Strategy" },
  { id: "race", label: "Race & dice" },
  { id: "cards", label: "Cards" },
  { id: "party", label: "Party" },
  { id: "words", label: "Words" },
];
const inTab = (tab: string) => games.filter((g) => tab === "all" || g.cat === tab);

// x/y in % of the hero, depth scales how far each sprite drifts with the mouse
const FLOAT: { icon: SpriteName; x: number; y: number; size: number; depth: number }[] = [
  { icon: "tic-tac-toe", x: 8, y: 18, size: 64, depth: 30 },
  { icon: "four-in-a-row", x: 80, y: 12, size: 80, depth: -40 },
  { icon: "snakes-and-ladders", x: 88, y: 62, size: 72, depth: 50 },
  { icon: "charades", x: 4, y: 70, size: 76, depth: -30 },
  { icon: "flip", x: 66, y: 80, size: 52, depth: 20 },
  { icon: "outsider", x: 22, y: 86, size: 48, depth: -55 },
  { icon: "mafia", x: 92, y: 32, size: 50, depth: 65 },
  { icon: "dots-and-boxes", x: 30, y: 6, size: 44, depth: -20 },
];

const STEPS: { icon: SpriteName; title: string; text: string }[] = [
  { icon: "dice", title: "Pick a game", text: `${games.length} games from quick duels to full party nights. Or hit Surprise me.` },
  { icon: "pin", title: "Share one screen", text: "Take turns on the same device. Secret roles are revealed one player at a time." },
  { icon: "trophy", title: "Stack XP", text: "Every finished game earns XP, levels you up and unlocks trophies." },
];

function tilt(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  const s = e.currentTarget.style;
  s.setProperty("--rx", `${(0.5 - y) * 10}deg`);
  s.setProperty("--ry", `${(x - 0.5) * 10}deg`);
  s.setProperty("--mx", `${x * 100}%`);
  s.setProperty("--my", `${y * 100}%`);
}

function untilt(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty("--rx", "0deg");
  e.currentTarget.style.setProperty("--ry", "0deg");
}

function parallax(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--px", `${(e.clientX - r.left) / r.width - 0.5}`);
  e.currentTarget.style.setProperty("--py", `${(e.clientY - r.top) / r.height - 0.5}`);
}

export default function Home() {
  const router = useRouter();
  const save = useSave();
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [lit, setLit] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const shown = inTab(tab).filter((g) => !q || `${g.name} ${g.blurb} ${g.vibe}`.toLowerCase().includes(q));
  const featured = tab === "all" && !q;
  const played = Object.keys(save.played).length;

  const surprise = () => {
    document.getElementById("games")?.scrollIntoView({ behavior: "smooth" });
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
      setTimeout(() => spin(k + 1), 60 + k * k * 0.6);
    };
    setTimeout(() => spin(0), 400);
  };

  return (
    <main className="site">
      <section className="hero" onPointerMove={parallax}>
        {FLOAT.map((f) => (
          <span
            key={f.icon}
            className="floater"
            style={{ left: `${f.x}%`, top: `${f.y}%`, "--depth": f.depth } as CSSProperties}
            aria-hidden
          >
            <Sprite name={f.icon} size={f.size} />
          </span>
        ))}
        <div className="hero-copy">
          <span className="kicker">{games.length} games · 1 screen · 0 downloads</span>
          <h1>Play anything.<br /><span>Together.</span></h1>
          <p>Board games, bluffing games and party games for everyone in the room, right in the browser. Pick one and pass the screen around.</p>
          <div className="hero-actions">
            <a href="#games" className="btn primary xl">Browse games</a>
            <button className="xl" onClick={surprise} disabled={!!lit}>
              <Sprite name="dice" size={22} className={lit ? "rolling" : ""} /> {lit ? "Rolling…" : "Surprise me"}
            </button>
          </div>
          <dl className="hero-stats">
            <div><dt>Games</dt><dd>{games.length}</dd></div>
            <div><dt>You&apos;ve tried</dt><dd>{played}/{games.length}</dd></div>
            <div><dt>Trophies</dt><dd>{save.badges.length}/{BADGES.length}</dd></div>
          </dl>
        </div>
      </section>

      <section id="games" className="section reveal">
        <div className="section-head">
          <h2>Pick your game</h2>
          <div className="tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>
                {t.label} <span className="count">{inTab(t.id).length}</span>
              </button>
            ))}
          </div>
          <label className="search">
            <span className="sr-only">Search games</span>
            <input type="search" placeholder="Search games…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>
        {!shown.length && <p className="muted">No games match &ldquo;{query}&rdquo;.</p>}
        <div className="bento">
          {shown.map((g, i) => (
            <Link
              key={g.id}
              href={`/play/${g.id}`}
              className={`tile ${featured && i === 0 ? "feature" : ""} ${lit === g.id ? "lit" : ""}`}
              style={{ "--c": g.color, "--c2": g.color2, "--i": i } as CSSProperties}
              onPointerMove={tilt}
              onPointerLeave={untilt}
            >
              <span className="tile-art">
                <span className="plate"><Sprite name={g.icon} size={featured && i === 0 ? 110 : 72} /></span>
                {!save.played[g.id] && <span className="badge-new">NEW</span>}
                <span className="shine" />
              </span>
              <span className="tile-body">
                <span className="tile-meta">{playersLabel(g)} players · {g.vibe}</span>
                <b>{g.name}</b>
                <span className="tile-blurb">{g.blurb}</span>
                <span className="tile-cta">{save.played[g.id] ? `Play again · ×${save.played[g.id]}` : "Play now"} <span aria-hidden>→</span></span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section id="how" className="section reveal">
        <div className="section-head"><h2>How it works</h2></div>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.title} className="step" style={{ "--i": i } as CSSProperties}>
              <span className="step-num">0{i + 1}</span>
              <Sprite name={s.icon} size={48} />
              <b>{s.title}</b>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="trophies" className="section reveal">
        <div className="section-head">
          <h2>Trophy room</h2>
          <span className="muted">{save.badges.length} of {BADGES.length} unlocked</span>
        </div>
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
