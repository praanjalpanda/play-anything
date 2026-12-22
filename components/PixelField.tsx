"use client";

import { useEffect, useRef } from "react";

const CELL = 28;
const RAMP = ["#0d0e14", "#1d0d18", "#3d0f22", "#74142f", "#b81f38", "#f2452f", "#ff7a1f", "#ffab1f", "#ffd23f"];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// One canvas pixel per block, scaled up by CSS, so the dithered gradient costs a few thousand fillRects.
export default function PixelField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!, ctx = canvas.getContext("2d")!, hero = canvas.parentElement!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let mx = -99, my = -99, heat = 0, raf = 0, last = 0, visible = true;

    const paint = (now: number) => {
      const { width: w, height: h } = canvas;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const wave = Math.sin(x * 0.22 + now / 1700) * 0.05 + Math.sin(x * 0.09 - now / 2600) * 0.06;
        const base = Math.max(0, (y / h - 0.5) * 1.9 + wave);
        const glow = Math.max(0, 1 - Math.hypot(x - mx, y - my) / 6) * 0.55 * heat;
        const level = (base + glow) * (RAMP.length - 1) + BAYER[(y % 4) * 4 + (x % 4)] / 16 - 0.5;
        ctx.fillStyle = RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.round(level)))];
        ctx.fillRect(x, y, 1, 1);
      }
    };
    const size = () => {
      canvas.width = Math.ceil(hero.clientWidth / CELL);
      canvas.height = Math.ceil(hero.clientHeight / CELL);
      paint(last);
    };
    const loop = (now: number) => {
      raf = visible ? requestAnimationFrame(loop) : 0;
      if (now - last < 80) return;
      last = now;
      heat *= 0.94;
      paint(now);
    };
    const track = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mx = (e.clientX - r.left) / CELL;
      my = (e.clientY - r.top) / CELL;
      heat = 1;
    };

    const ro = new ResizeObserver(size);
    ro.observe(hero);
    if (still) return () => ro.disconnect();
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(hero);
    hero.addEventListener("pointermove", track);
    return () => {
      ro.disconnect();
      io.disconnect();
      hero.removeEventListener("pointermove", track);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={ref} className="pixel-field" aria-hidden />;
}
