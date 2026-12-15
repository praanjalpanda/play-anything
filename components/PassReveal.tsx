"use client";

import { useState } from "react";
import Sprite from "@/components/Sprite";
import { feedback, sfx } from "@/lib/arcade";
import type { SpriteName } from "@/lib/sprites";

export type SecretCard = { icon: SpriteName; label: string };

export default function PassReveal({ cards, onDone }: { cards: SecretCard[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);

  const next = () => {
    setShown(false);
    if (i + 1 < cards.length) setI(i + 1);
    else onDone();
  };

  return (
    <div className="pass">
      <p className="pass-who">PLAYER {i + 1}<small>{i + 1} of {cards.length} · don&apos;t let anyone peek</small></p>
      {/* key remounts the card so the next player's face never shows during the flip back */}
      <button
        key={i}
        className={`flip-card ${shown ? "flipped" : ""}`}
        onClick={() => {
          if (shown) return;
          feedback("small", sfx.flip);
          setShown(true);
        }}
      >
        <span className="face front">
          <span className="q">?</span>
          <span>TAP TO REVEAL</span>
        </span>
        <span className="face back">
          <Sprite name={cards[i].icon} size={96} />
          <b>{cards[i].label}</b>
        </span>
      </button>
      <button className="primary" disabled={!shown} onClick={next}>
        {i + 1 < cards.length ? "HIDE + PASS ▶" : "DONE ▶"}
      </button>
    </div>
  );
}
