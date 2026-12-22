"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { games, playersLabel, shelfOf, type Shelf } from "@/lib/games";
import { BADGES, sfx, useSave } from "@/lib/arcade";
import FourInARow from "@/components/games/FourInARow";
import PixelField from "@/components/PixelField";
import Sprite from "@/components/Sprite";
import { looks } from "@/components/table/casts";
import type { SpriteName } from "@/lib/sprites";

const SHELVES: { id: Shelf; label: string; icon: SpriteName; color: string }[] = [
  { id: "strategy", label: "Strategy", icon: "flip", color: "#4ba3ff" },
  { id: "rows", label: "Rows & mills", icon: "tic-tac-toe", color: "#b69cff" },
  { id: "chess", label: "Chess family", icon: "knight", color: "#f2ead8" },
  { id: "draughts", label: "Draughts", icon: "crown", color: "#ff9a4d" },
  { id: "hunt", label: "Hunts & sieges", icon: "eye", color: "#9bd14b" },
  { id: "sow", label: "Mancala", icon: "pebbles", color: "#45cfc0" },
  { id: "race", label: "Race & dice", icon: "dice", color: "#ffc93c" },
  { id: "cards", label: "Cards", icon: "cards", color: "#ff6257" },
  { id: "party", label: "Party", icon: "charades", color: "#ff8cc6" },
  { id: "words", label: "Words", icon: "pencil", color: "#5fdc8c" },
];

const STEPS: { icon: SpriteName; title: string; text: string }[] = [
  { icon: "dice", title: "Pick a game", text: "Quick duels for two, or a full party night for twenty." },
  { icon: "pin", title: "Share one screen", text: "Take turns on the same device. Secret roles are shown to one player at a time." },
  { icon: "trophy", title: "Stack XP", text: "Every finished game earns XP, levels you up and unlocks trophies." },
];

export default function Home() {
  const router = useRouter();
  const save = useSave();
  const [tab, setTab] = useState<"all" | Shelf>("all");
  const [query, setQuery] = useState("");
  const [lit, setLit] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const shown = games.filter((g) => (tab === "all" || shelfOf(g) === tab) && (!q || `${g.name} ${g.blurb} ${g.vibe} ${g.place ?? ""}`.toLowerCase().includes(q)));

  const surprise = () => {
    const target = shown[Math.floor(Math.random() * shown.length)].id;
    setLit(target);
    document.getElementById(`pick-${target}`)!.scrollIntoView({ block: "center", behavior: "smooth" });
    setTimeout(() => {
      const near = [...document.querySelectorAll(".pick")].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.top > 120 && r.bottom < innerHeight;
      }).map((el) => el.id.slice(5));
      const hop = (k: number) => {
        if (k === 14) {
          setLit(target);
          sfx.win();
          setTimeout(() => {
            setLit(null);
            router.push(`/play/${target}`);
          }, 800);
          return;
        }
        setLit(near[Math.floor(Math.random() * near.length)] ?? target);
        sfx.tick();
        setTimeout(() => hop(k + 1), 60 + k * k * 1.4);
      };
      hop(0);
    }, 900);
  };

  return (
    <main className="site">
      <section className="hero">
        <PixelField />
        <div className="hero-copy">
          <h1 aria-label="Play anything together">
            <span aria-hidden>Play <Sprite name="dice" size={100} /></span>
            <span aria-hidden>anything</span>
            <span aria-hidden><Sprite name="crown" size={100} /> together</span>
          </h1>
          <p>{games.length} board, card and party games for everyone in the room. One screen, no downloads.</p>
          <div className="hero-actions">
            <a href="#games" className="btn primary xl">Browse games</a>
            <button className="xl" onClick={surprise} disabled={!!lit || !shown.length}>
              <Sprite name="dice" size={22} className={lit ? "rolling" : ""} /> {lit ? "Rolling…" : "Surprise me"}
            </button>
          </div>
        </div>
        <div className="cabinet" style={{ "--c": "#4ba3ff" } as CSSProperties}>
          <h2>Start with this one</h2>
          <FourInARow />
        </div>
      </section>

      <div className="ticker" aria-hidden>
        <div>{[0, 1].map((k) => <span key={k}>{games.filter((_, i) => i % 4 === 0).map((g) => <i key={g.id}>{g.name}</i>)}</span>)}</div>
      </div>

      <section id="games" className="games">
        <div className="toolbar">
          <div className="tabs" role="group" aria-label="Filter by type">
            <button aria-pressed={tab === "all"} onClick={() => setTab("all")}>All {games.length}</button>
            {SHELVES.map((s) => (
              <button key={s.id} aria-pressed={tab === s.id} style={{ "--shelf": s.color } as CSSProperties} onClick={() => setTab(s.id)}>{s.label}</button>
            ))}
          </div>
          <label className="search">
            <span className="sr-only">Search games</span>
            <input type="search" placeholder="Game or country" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>

        {!shown.length && <p className="no-match">No games match &ldquo;{query}&rdquo;.</p>}
        {SHELVES.map((s) => {
          const list = shown.filter((g) => shelfOf(g) === s.id);
          if (!list.length) return null;
          const all = games.filter((g) => shelfOf(g) === s.id), tried = all.filter((g) => save.played[g.id]).length;
          return (
            <section key={s.id} className="shelf" style={{ "--shelf": s.color } as CSSProperties} aria-labelledby={`shelf-${s.id}`}>
              <header>
                <Sprite name={s.icon} size={88} />
                <h2 id={`shelf-${s.id}`}>{s.label}</h2>
                <p>{tried} of {all.length} played</p>
                <div className="pips" aria-hidden>{all.map((g) => <i key={g.id} className={save.played[g.id] ? "on" : ""} />)}</div>
              </header>
              <div className="picks">
                {list.map((g) => (
                  <Link key={g.id} id={`pick-${g.id}`} href={`/play/${g.id}`} className={`pick ${looks[g.id] ? "has-board" : ""} ${lit === g.id ? "lit" : ""}`}>
                    <b>{g.name}</b>
                    <span className="pick-blurb">{g.blurb}</span>
                    <span className="pick-meta">{g.place && <>{g.place}<br /></>}{playersLabel(g)} player{g.max > 1 ? "s" : ""}{save.played[g.id] ? <><br />Played {save.played[g.id]}×</> : null}</span>
                    {looks[g.id] ? <Image src={`/boards/${g.id}.webp`} alt="" width={190} height={128} unoptimized /> : <Sprite name={g.icon} size={52} />}
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </section>

      <section id="how" className="plain">
        <h2>How it works</h2>
        <ol className="steps">
          {STEPS.map((s) => (
            <li key={s.title}>
              <Sprite name={s.icon} size={64} />
              <b>{s.title}</b>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="trophies" className="plain">
        <h2>Trophy room <span>{save.badges.length}/{BADGES.length}</span></h2>
        <div className="badges">
          {BADGES.map((b) => {
            const got = save.badges.includes(b.id);
            return (
              <div key={b.id} className={`badge ${got ? "got" : ""}`}>
                <Sprite name={got ? b.icon : "lock"} size={56} />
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
