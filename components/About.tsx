"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Props = { name: string; place?: string; rules: string[]; history: string; children?: ReactNode };

export default function About({ name, place, rules, history, children }: Props) {
  const box = useRef<HTMLDialogElement>(null), opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    box.current!.showModal();
    // The gamepad's back button arrives as a synthetic Escape, which a native dialog ignores
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    const back = opener.current;
    return () => { document.removeEventListener("keydown", onKey); back?.focus(); };
  }, [open]);

  return (
    <>
      <button ref={opener} type="button" className="info-btn" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`Rules and history of ${name}`} title="Rules and history">i</button>
      {open && (
        <dialog ref={box} className="about" aria-labelledby="about-name" data-modal onClose={() => setOpen(false)} onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div>
            <header>
              <h2 id="about-name">{name}</h2>
              <button type="button" className="info-btn" onClick={() => setOpen(false)} aria-label="Close">✕</button>
            </header>
            <h3>How to play</h3>
            <ol>{rules.map((r) => <li key={r}>{r}</li>)}</ol>
            {children}
            <h3>History</h3>
            {place && <p className="where">{place}</p>}
            <p>{history}</p>
          </div>
        </dialog>
      )}
    </>
  );
}
