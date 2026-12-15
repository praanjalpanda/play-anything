"use client";

import { useEffect, useRef, useState } from "react";
import Sprite from "@/components/Sprite";
import { onFx, settings, sfx, shakeStrength, type Tier } from "@/lib/arcade";
import type { SpriteName } from "@/lib/sprites";

type Bit = { x: number; y: number; vx: number; vy: number; rot: number; vr: number; life: number; color: string; size: number; gravity: number };
const COLORS = ["#ff3d8b", "#22d3ee", "#ffc93c", "#a3e635", "#c084fc", "#ffffff"];

const TIERS: Record<Tier, { trauma: number; sparks: number; flash: number }> = {
  small: { trauma: 0.15, sparks: 3, flash: 0 },
  medium: { trauma: 0.4, sparks: 10, flash: 0.12 },
  large: { trauma: 0.85, sparks: 30, flash: 0.3 },
};
const DECAY = 1.4;
const MAX_X = 14, MAX_Y = 10, MAX_DEG = 1.5;

export default function FxLayer() {
  const [toasts, setToasts] = useState<{ id: number; icon: SpriteName; text: string }[]>([]);
  const [pops, setPops] = useState<{ id: number; x: number; y: number; text: string }[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const flash = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const shakeEl = document.getElementById("shake")!;
    let bits: Bit[] = [];
    let raf = 0;
    let nextId = 0;
    let pointer = { x: innerWidth / 2, y: innerHeight / 2 };
    let trauma = 0, phase = 0, shakeRaf = 0, lastT = 0;
    const flashes: number[] = [];

    const step = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      bits = bits.filter((b) => b.life > 0 && b.y < cv.height + 20);
      for (const b of bits) {
        b.vy += b.gravity;
        b.vx *= 0.97;
        b.x += b.vx;
        b.y += b.vy;
        b.rot += b.vr;
        b.life--;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.globalAlpha = Math.min(1, b.life / 20);
        ctx.fillStyle = b.color;
        ctx.fillRect(-b.size / 2, -b.size / 3, b.size, (b.size * 2) / 3);
        ctx.restore();
      }
      raf = bits.length ? requestAnimationFrame(step) : 0;
    };
    const run = () => {
      if (cv.width !== innerWidth || cv.height !== innerHeight) {
        cv.width = innerWidth;
        cv.height = innerHeight;
      }
      if (!raf) raf = requestAnimationFrame(step);
    };

    const confetti = (power: number) => {
      for (let i = 0; i < 110 * power; i++) {
        const left = i % 2 === 0;
        bits.push({
          x: left ? 0 : innerWidth, y: innerHeight * 0.85,
          vx: (left ? 1 : -1) * (3 + Math.random() * 9), vy: -(9 + Math.random() * 13),
          rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
          life: 120 + Math.random() * 60, color: COLORS[i % COLORS.length], size: 10, gravity: 0.3,
        });
      }
      run();
    };

    const sparks = (n: number) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
        const v = 3 + Math.random() * 5;
        bits.push({
          x: pointer.x, y: pointer.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2,
          rot: a, vr: 0.2, life: 26 + Math.random() * 16, color: COLORS[i % COLORS.length], size: 6, gravity: 0.18,
        });
      }
      run();
    };

    // Summed sines under trauma², decayed in real time, written only to a visual wrapper.
    const shakeStep = (now: number) => {
      const dt = (now - lastT) / 1000;
      lastT = now;
      trauma = Math.max(0, trauma - DECAY * dt);
      phase += dt * 30;
      const s = trauma * trauma * shakeStrength(settings());
      if (trauma > 0 && s > 0) {
        shakeEl.style.transform =
          `translate(${MAX_X * s * Math.sin(phase * 1.7)}px, ${MAX_Y * s * Math.sin(phase * 2.3)}px) rotate(${MAX_DEG * s * Math.sin(phase * 1.1)}deg)`;
        shakeRaf = requestAnimationFrame(shakeStep);
      } else {
        trauma = 0;
        shakeEl.style.transform = "";
        shakeRaf = 0;
      }
    };
    const addTrauma = (amount: number) => {
      if (shakeStrength(settings()) === 0) return;
      trauma = Math.min(1, trauma + amount);
      if (!shakeRaf) {
        lastT = performance.now();
        shakeRaf = requestAnimationFrame(shakeStep);
      }
    };

    // WCAG 2.3.1: never more than 3 flashes in any one second.
    const doFlash = (peak: number) => {
      const now = performance.now();
      while (flashes.length && now - flashes[0] > 1000) flashes.shift();
      if (!peak || flashes.length >= 3) return;
      flashes.push(now);
      const reduced = settings().reduceFlash;
      flash.current!.style.background = reduced ? "#ffc93c" : "#ffffff";
      flash.current!.animate([{ opacity: reduced ? peak / 4 : peak }, { opacity: 0 }], { duration: reduced ? 300 : 160, easing: "ease-out" });
    };

    const off = onFx((e) => {
      if (e.kind === "confetti") return confetti(e.power);
      if (e.kind === "juice") {
        const t = TIERS[e.tier];
        addTrauma(t.trauma);
        sparks(t.sparks);
        doFlash(t.flash);
        if (e.label) {
          const p = { id: ++nextId, x: pointer.x, y: pointer.y, text: e.label };
          setPops((ps) => [...ps, p]);
          setTimeout(() => setPops((ps) => ps.filter((x) => x.id !== p.id)), 900);
        }
        return;
      }
      const t = { id: ++nextId, icon: e.icon, text: e.text };
      setToasts((ts) => [...ts, t]);
      setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== t.id)), 2600);
    });

    const press = (ev: PointerEvent) => {
      pointer = { x: ev.clientX, y: ev.clientY };
      if ((ev.target as Element).closest("button, a")) sfx.tick();
    };
    document.addEventListener("pointerdown", press);

    return () => {
      off();
      document.removeEventListener("pointerdown", press);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(shakeRaf);
      shakeEl.style.transform = "";
    };
  }, []);

  return (
    <>
      <canvas ref={canvas} className="confetti" />
      <div ref={flash} className="flash" />
      {pops.map((p) => (
        <span key={p.id} className="num-pop" style={{ left: p.x, top: p.y }}>{p.text}</span>
      ))}
      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className="toast"><Sprite name={t.icon} size={24} />{t.text}</div>
        ))}
      </div>
    </>
  );
}
