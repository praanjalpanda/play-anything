"use client";

import Link from "next/link";
import { useState } from "react";
import Sprite from "@/components/Sprite";
import { BADGES, XP_PER_LEVEL, feedback, levelOf, rankOf, setSettings, sfx, shakeStrength, toggleMute, useSave } from "@/lib/arcade";

export default function Hud() {
  const save = useSave();
  const [open, setOpen] = useState(false);
  const level = levelOf(save.xp);
  const into = save.xp % XP_PER_LEVEL;

  return (
    <header className="hud">
      <Link href="/" className="logo">▶ PLAY<span>ANYTHING</span></Link>
      <div className="hud-stats">
        <div className="lvl" title={rankOf(level)}><small>LV</small>{level}</div>
        <div className="xp" title={`${save.xp} XP total`}>
          <div className="xp-fill" style={{ width: `${(into / XP_PER_LEVEL) * 100}%` }} />
          <span>{into} / {XP_PER_LEVEL} XP</span>
        </div>
        <div className="trophies" title="Badges"><Sprite name="trophy" size={20} />{save.badges.length}/{BADGES.length}</div>
        <button className="icon-btn" onClick={toggleMute} aria-label={save.muted ? "Unmute" : "Mute"}>
          <Sprite name={save.muted ? "mute" : "sound"} size={22} />
        </button>
        <button className="icon-btn" onClick={() => setOpen(!open)} aria-label="Settings" aria-expanded={open}>
          <Sprite name="gear" size={18} />
        </button>
      </div>
      {open && (
        <div className="settings">
          <p className="section-title">SETTINGS</p>
          <label>
            Screen shake
            <input type="range" min={0} max={100} step={10} value={Math.round(shakeStrength(save) * 100)} onChange={(e) => setSettings({ shake: +e.target.value / 100 })} />
            <span className="pct">{Math.round(shakeStrength(save) * 100)}%</span>
          </label>
          <label>
            <input type="checkbox" checked={save.reduceFlash} onChange={(e) => setSettings({ reduceFlash: e.target.checked })} />
            Reduce flashing
          </label>
          <button className="small" onClick={() => feedback("large", sfx.win, "+50")}>Test effects</button>
        </div>
      )}
    </header>
  );
}
