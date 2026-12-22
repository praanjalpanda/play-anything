"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Sprite from "@/components/Sprite";
import { BADGES, XP_PER_LEVEL, feedback, levelOf, rankOf, setSettings, sfx, shakeStrength, toggleMute, useSave } from "@/lib/arcade";

export function Settings() {
  const save = useSave();
  return (
    <>
      <label>
        Screen shake
        <input type="range" min={0} max={100} step={10} value={Math.round(shakeStrength(save) * 100)} onChange={(e) => setSettings({ shake: +e.target.value / 100 })} />
        <span className="pct">{Math.round(shakeStrength(save) * 100)}%</span>
      </label>
      <label>
        <input type="checkbox" checked={save.reduceFlash} onChange={(e) => setSettings({ reduceFlash: e.target.checked })} />
        Reduce flashing
      </label>
    </>
  );
}

export default function Hud() {
  const save = useSave();
  const [open, setOpen] = useState(false);
  const gear = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>("input")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        gear.current?.focus();
      } else if (e.key === "Tab") {
        const items = [...panel.current!.querySelectorAll<HTMLElement>("input, button")];
        const i = items.indexOf(document.activeElement as HTMLElement);
        const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : (i + 1) % items.length;
        e.preventDefault();
        items[next].focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  const level = levelOf(save.xp);
  const into = save.xp % XP_PER_LEVEL;

  return (
    <header className="hud">
      <Link href="/" className="logo">▶ PLAY<span>ANYTHING</span></Link>
      <nav className="site-links" aria-label="Sections">
        <Link href="/#games">Games</Link>
        <Link href="/#how">How it works</Link>
        <Link href="/#trophies">Trophies</Link>
      </nav>
      <div className="hud-stats">
        <div className="lvl" title={rankOf(level)}><small>LV</small>{level}</div>
        <div className="xp" title={`${save.xp} XP total`}>
          <div className="xp-fill" style={{ width: `${(into / XP_PER_LEVEL) * 100}%` }} />
          <span>{into}/{XP_PER_LEVEL}<span className="xp-unit"> XP</span></span>
        </div>
        <div className="trophies" title="Badges"><Sprite name="trophy" size={20} />{save.badges.length}/{BADGES.length}</div>
        <button className="icon-btn" onClick={toggleMute} aria-label={save.muted ? "Unmute" : "Mute"}>
          <Sprite name={save.muted ? "mute" : "sound"} size={22} />
        </button>
        <button ref={gear} className="icon-btn" onClick={() => setOpen(!open)} aria-label="Settings" aria-expanded={open}>
          <Sprite name="gear" size={18} />
        </button>
      </div>
      {open && (
        <div ref={panel} className="settings" role="dialog" aria-label="Settings" data-modal>
          <p className="section-title">SETTINGS</p>
          <Settings />
          <button className="small" onClick={() => feedback("large", sfx.win, "+50")}>Test effects</button>
        </div>
      )}
    </header>
  );
}
