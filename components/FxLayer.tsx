"use client";

import { useEffect, useRef, useState } from "react";
import Sprite from "@/components/Sprite";
import { onFx, sfx } from "@/lib/arcade";
import type { SpriteName } from "@/lib/sprites";

type Bit = { x: number; y: number; vx: number; vy: number; rot: number; vr: number; life: number; color: string };
const COLORS = ["#ff3d8b", "#22d3ee", "#ffc93c", "#a3e635", "#c084fc", "#ffffff"];

export default function FxLayer() {
  const [toasts, setToasts] = useState<{ id: number; icon: SpriteName; text: string }[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    let bits: Bit[] = [];
    let raf = 0;
    let nextId = 0;

    const step = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      bits = bits.filter((b) => b.life > 0 && b.y < cv.height + 20);
      for (const b of bits) {
        b.vy += 0.3;
        b.vx *= 0.99;
        b.x += b.vx;
        b.y += b.vy;
        b.rot += b.vr;
        b.life--;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.globalAlpha = Math.min(1, b.life / 30);
        ctx.fillStyle = b.color;
        ctx.fillRect(-5, -3, 10, 6);
        ctx.restore();
      }
      raf = bits.length ? requestAnimationFrame(step) : 0;
    };

    const burst = (power: number) => {
      cv.width = innerWidth;
      cv.height = innerHeight;
      for (let i = 0; i < 110 * power; i++) {
        const left = i % 2 === 0;
        bits.push({
          x: left ? 0 : cv.width,
          y: cv.height * 0.85,
          vx: (left ? 1 : -1) * (3 + Math.random() * 9),
          vy: -(9 + Math.random() * 13),
          rot: Math.random() * 6,
          vr: (Math.random() - 0.5) * 0.4,
          life: 120 + Math.random() * 60,
          color: COLORS[i % COLORS.length],
        });
      }
      if (!raf) raf = requestAnimationFrame(step);
    };

    const off = onFx((e) => {
      if (e.kind === "confetti") return burst(e.power);
      const t = { id: ++nextId, icon: e.icon, text: e.text };
      setToasts((ts) => [...ts, t]);
      setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== t.id)), 2600);
    });

    const click = (ev: PointerEvent) => {
      if ((ev.target as Element).closest("button, a")) sfx.tick();
    };
    document.addEventListener("pointerdown", click);

    return () => {
      off();
      document.removeEventListener("pointerdown", click);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <canvas ref={canvas} className="confetti" />
      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className="toast"><Sprite name={t.icon} size={24} />{t.text}</div>
        ))}
      </div>
    </>
  );
}
