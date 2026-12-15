"use client";

import Link from "next/link";
import Sprite from "@/components/Sprite";
import { BADGES, XP_PER_LEVEL, levelOf, rankOf, toggleMute, useSave } from "@/lib/arcade";

export default function Hud() {
  const save = useSave();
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
      </div>
    </header>
  );
}
