"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

type Dir = "up" | "down" | "left" | "right";
const FOCUSABLE = "button:not([disabled]), a[href], input:not([disabled])";

// An open [data-modal] owns navigation, so focus can't wander to the page behind it.
const scope = (): ParentNode => document.querySelector("[data-modal]") ?? document;

function focusables() {
  return [...scope().querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
}

function move(dir: Dir) {
  const list = focusables();
  const cur = document.activeElement as HTMLElement | null;
  if (!cur || !list.includes(cur)) return list[0]?.focus();
  const a = cur.getBoundingClientRect();
  const ax = a.x + a.width / 2, ay = a.y + a.height / 2;
  let best: HTMLElement | null = null, bestScore = Infinity;
  for (const el of list) {
    if (el === cur) continue;
    const b = el.getBoundingClientRect();
    const dx = b.x + b.width / 2 - ax, dy = b.y + b.height / 2 - ay;
    const along = dir === "left" ? -dx : dir === "right" ? dx : dir === "up" ? -dy : dy;
    if (along <= 1) continue;
    const score = along + 2 * (dir === "left" || dir === "right" ? Math.abs(dy) : Math.abs(dx));
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  best?.focus();
}

function nudge(el: HTMLInputElement, up: boolean) {
  if (up) el.stepUp();
  else el.stepDown();
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

export default function Navigator() {
  const pathname = usePathname();
  const router = useRouter();

  // Game boards stream in behind Suspense, so the first control may not exist yet on route change.
  useEffect(() => {
    if (matchMedia("(hover: none)").matches) return; // a finger has no use for a starting focus
    let tries = 0;
    let timer = 0;
    const land = () => {
      // Next keeps visited routes mounted but hidden, so skip controls that aren't rendered.
      const target = [...document.querySelectorAll<HTMLElement>("main button:not([disabled], .game-head *), main a[href]:not(.game-head *)")].find((el) => el.getClientRects().length > 0);
      if (target) target.focus({ preventScroll: true });
      else if (++tries < 40) timer = window.setTimeout(land, 50);
    };
    land();
    return () => clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    const back = () => {
      if (document.querySelector("[data-modal]")) document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      else if (location.pathname !== "/") router.push("/");
    };

    const onKey = (e: KeyboardEvent) => {
      const dir = ({ ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" } as const)[e.key as string];
      if (!dir || (e.target as Element).closest?.("input, textarea, select")) return;
      e.preventDefault();
      move(dir);
    };
    document.addEventListener("keydown", onKey);

    // Gamepad API has no button events, so poll only while a pad is connected.
    let raf = 0;
    const held: Record<string, number> = {};
    const fire = (action: string) => {
      const el = document.activeElement as HTMLElement | null;
      const slider = el instanceof HTMLInputElement && (el.type === "range" || el.type === "number") ? el : null;
      if (action === "a") el?.click();
      else if (action === "b") back();
      else if (slider && (action === "left" || action === "right")) nudge(slider, action === "right");
      else move(action as Dir);
    };
    const poll = (now: number) => {
      const pad = navigator.getGamepads().find(Boolean);
      if (!pad) {
        raf = 0;
        return;
      }
      const btn = (i: number) => !!pad.buttons[i]?.pressed;
      const state: Record<string, boolean> = {
        up: btn(12) || pad.axes[1] < -0.5, down: btn(13) || pad.axes[1] > 0.5,
        left: btn(14) || pad.axes[0] < -0.5, right: btn(15) || pad.axes[0] > 0.5,
        a: btn(0), b: btn(1),
      };
      for (const [action, down] of Object.entries(state)) {
        if (!down) delete held[action];
        else if (held[action] === undefined) {
          fire(action);
          held[action] = now + 350;
        } else if (now >= held[action] && action !== "a" && action !== "b") {
          fire(action);
          held[action] = now + 110;
        }
      }
      raf = requestAnimationFrame(poll);
    };
    const connect = () => {
      if (!raf) raf = requestAnimationFrame(poll);
      if (!document.activeElement || document.activeElement === document.body) move("down");
    };
    window.addEventListener("gamepadconnected", connect);
    if (navigator.getGamepads().some(Boolean)) connect();

    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("gamepadconnected", connect);
      cancelAnimationFrame(raf);
    };
  }, [router]);

  return null;
}
