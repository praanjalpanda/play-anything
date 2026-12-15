"use client";

import { useState } from "react";

export default function PassReveal({ cards, onDone }: { cards: string[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);

  const next = () => {
    setShown(false);
    if (i + 1 < cards.length) setI(i + 1);
    else onDone();
  };

  if (shown)
    return (
      <div className="box">
        <p className="muted">Player {i + 1}</p>
        <p className="big">{cards[i]}</p>
        <button className="primary" onClick={next}>Hide and pass on</button>
      </div>
    );

  return (
    <div className="box">
      <p className="big">Player {i + 1}</p>
      <p className="muted">Take the phone. Make sure nobody else can see the screen.</p>
      <button className="primary" onClick={() => setShown(true)}>Show my card</button>
    </div>
  );
}
