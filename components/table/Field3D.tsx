"use client";

import gsap from "gsap";
import { useEffect, useId, useRef, type CSSProperties } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { blank, buttonsOf, PIPS, type DiceKind, type FieldProps, type Pt, type Relief, type Shape, type Token } from "./Field";
import { openStage } from "./stage";
import { BoardArt, boardBox } from "./Table";
import { useTall } from "./Views";

const TAU = Math.PI * 2;
const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 36);
const SHAPES: Record<Shape, () => THREE.BufferGeometry> = {
  pawn: () => lathe([[0, 0], [0.88, 0], [0.94, 0.1], [0.86, 0.26], [0.56, 0.42], [0.36, 0.8], [0.28, 1.28], [0.48, 1.36], [0.48, 1.46], [0.3, 1.52], ...Array.from({ length: 11 }, (_, i): [number, number] => { const a = -1 + (i / 10) * (Math.PI / 2 + 1); return [Math.cos(a) * 0.54, 1.96 + Math.sin(a) * 0.54]; })]),
  disc: () => lathe([[0, 0], [0.94, 0], [1, 0.07], [1, 0.4], [0.94, 0.47], [0.8, 0.47], [0.76, 0.43], [0.56, 0.43], [0.52, 0.47], [0, 0.47]]),
  seed: () => new THREE.SphereGeometry(1, 20, 14).scale(1, 0.86, 1).translate(0, 0.86, 0),
  peg: () => lathe([[0, 0], [0.26, 0], [0.24, 0.9], [0.4, 1.06], [0.56, 1.32], [0.6, 1.56], [0.5, 1.86], [0.3, 2.06], [0, 2.14]]),
};

function pipFace(v: number, w = 1, h = 1) {
  const c = document.createElement("canvas"), u = 128;
  c.width = u * w;
  c.height = u * h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fdf6e6";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = v === 1 ? "#c8301f" : "#22181a";
  for (const k of PIPS[v]) {
    const a = ((k % 3) - 1) * 0.27, b = (Math.floor(k / 3) - 1) * 0.27, span = Math.max(w, h) * 0.7;
    ctx.beginPath();
    ctx.arc(c.width / 2 + (w > h ? b * span : a) * u, c.height / 2 + (h > w ? b * span : w > h ? a : b) * u, u * (v === 1 ? 0.15 : 0.095), 0, TAU);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Which way each result has to face once the piece has stopped tumbling
const POSE: Record<DiceKind, (v: number) => [number, number, number]> = {
  d6: (v) => [[0, 0, 0], [0, 0, 0], [-Math.PI / 2, 0, 0], [0, 0, Math.PI / 2], [0, 0, -Math.PI / 2], [Math.PI / 2, 0, 0], [Math.PI, 0, 0]][v] as [number, number, number],
  long: (v) => [0, 0, v === 2 ? Math.PI / 2 : v === 5 ? -Math.PI / 2 : v === 6 ? Math.PI : 0],
  stick: (v) => [0, 0, v ? 0 : Math.PI], cowrie: (v) => [0, 0, v ? 0 : Math.PI], pyramid: () => [0, 0, 0],
};
const REST: Record<DiceKind, number> = { d6: 0.5, long: 0.23, stick: 0.11, cowrie: 0.27, pyramid: 0 };

function diceKit(kind: DiceKind, trash: { dispose: () => void }[]) {
  const mat = (o: THREE.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.42, ...o }); trash.push(m); return m; };
  const geo = <T extends THREE.BufferGeometry>(g: T) => { trash.push(g); return g; };
  const pips = (v: number, w?: number, h?: number) => { const map = pipFace(v, w, h); trash.push(map); return mat({ map }); };
  if (kind === "d6") { const g = geo(new RoundedBoxGeometry(1, 1, 1, 4, 0.13)), m = [3, 4, 1, 6, 2, 5].map((v) => pips(v)); return () => [new THREE.Mesh(g, m)]; }
  if (kind === "long") { const g = geo(new THREE.BoxGeometry(0.46, 0.46, 2.3)), end = mat({ color: "#e9dcc0" }), m = [pips(2, 5), pips(5, 5), pips(1, 1, 5), pips(6, 1, 5), end, end]; return () => [new THREE.Mesh(g, m)]; }
  if (kind === "stick") { const g = geo(new THREE.BoxGeometry(0.42, 0.22, 2.5)), dark = mat({ color: "#54301b" }), m = [dark, dark, mat({ color: "#f8e6b8" }), dark, dark, dark]; return () => [new THREE.Mesh(g, m)]; }
  if (kind === "cowrie") {
    const g = geo(new THREE.SphereGeometry(1, 28, 18).scale(0.44, 0.27, 0.62)), slit = geo(new THREE.CapsuleGeometry(0.07, 0.62, 4, 10).rotateX(Math.PI / 2).translate(0, 0.235, 0)), shell = mat({ color: "#fbeed6", roughness: 0.2 }), dark = mat({ color: "#5b2f1b" });
    return () => [new THREE.Mesh(g, shell), new THREE.Mesh(slit, dark)];
  }
  const g = geo(new THREE.ConeGeometry(0.66, 0.96, 3).translate(0, 0.48, 0)), tip = geo(new THREE.SphereGeometry(0.15, 16, 12).translate(0, 0.94, 0)), dark = mat({ color: "#2b2126" }), white = mat({ color: "#ffffff" });
  return (v: number) => [new THREE.Mesh(g, dark), new THREE.Mesh(tip, v ? white : dark)];
}

const shadowed = (o: THREE.Object3D) => o.traverse((m) => { m.castShadow = m.receiveShadow = true; });

function buildRelief({ snakes, ladders }: Relief, world: THREE.Group, trash: { dispose: () => void }[], put: (p: Pt, y?: number) => THREE.Vector3) {
  const keep = <T extends { dispose: () => void }>(d: T) => { trash.push(d); return d; };
  const wood = keep(new THREE.MeshStandardMaterial({ color: "#a8672c", roughness: 0.6 })), pole = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
    const m = new THREE.Mesh(keep(new THREE.CapsuleGeometry(r, a.distanceTo(b), 4, 10)), wood);
    m.position.lerpVectors(a, b, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    world.add(m);
    shadowed(m);
  };
  for (const [from, to] of ladders) {
    const a = put(from, 1.1), b = put(to, 1.9), across = b.clone().sub(a).cross(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(2), n = Math.round(a.distanceTo(b) / 3.8);
    for (const s of [1, -1]) pole(a.clone().addScaledVector(across, s), b.clone().addScaledVector(across, s), 0.5);
    for (let i = 0; i < n; i++) { const c = a.clone().lerp(b, (i + 0.5) / n); pole(c.clone().add(across), c.clone().sub(across), 0.34); }
  }
  const white = keep(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.2 })), black = keep(new THREE.MeshStandardMaterial({ color: "#15110f", roughness: 0.2 })), red = keep(new THREE.MeshStandardMaterial({ color: "#d3243c" }));
  const ball = keep(new THREE.SphereGeometry(1, 28, 18)), fork = keep(new THREE.BoxGeometry(0.28, 0.12, 2.4));
  for (const { pts, color } of snakes) {
    const fat = 1.75, n = 150, sides = 14, curve = new THREE.CatmullRomCurve3(pts.map((p, i) => put(p, fat + 0.9 * Math.sin((i / pts.length) * Math.PI * 5) ** 2)));
    const g = keep(new THREE.TubeGeometry(curve, n, fat, sides)), pos = g.getAttribute("position"), hue = new THREE.Color(color), pale = hue.clone().lerp(new THREE.Color("#fff3c9"), 0.72), dark = hue.clone().multiplyScalar(0.55), tint = new Float32Array(pos.count * 3), c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      const t = i / n, slim = t < 0.08 ? 0.62 + t * 4.75 : Math.max(0.12, 1 - Math.max(0, t - 0.55) * 1.95);
      curve.getPointAt(t, c);
      for (let j = 0; j <= sides; j++) {
        const k = i * (sides + 1) + j;
        v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(slim).add(c);
        pos.setXYZ(k, v.x, v.y, v.z);
        (i % 13 < 3 ? pale : i % 13 === 3 || i % 13 === 12 ? dark : hue).toArray(tint, k * 3);
      }
    }
    g.setAttribute("color", new THREE.BufferAttribute(tint, 3));
    g.computeVertexNormals();
    const skin = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 })), plain = keep(new THREE.MeshStandardMaterial({ color, roughness: 0.38 }));
    const head = new THREE.Group(), part = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, s: [number, number, number]) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(...s); head.add(m); };
    part(ball, plain, 0, 0, 0.5, [2.15, 1.55, 2.7]);
    for (const s of [1, -1]) { part(ball, white, s * 1.1, 1.05, 1.1, [0.72, 0.72, 0.72]); part(ball, black, s * 1.22, 1.32, 1.5, [0.38, 0.38, 0.38]); }
    part(fork, red, 0, -0.3, 3.9, [1, 1, 1]);
    head.position.copy(curve.getPointAt(0)).setY(2.3);
    const away = curve.getPointAt(0).sub(curve.getPointAt(0.03));
    head.rotation.y = Math.atan2(away.x, away.z);
    world.add(new THREE.Mesh(g, skin), head);
  }
  shadowed(world);
}

type Stage = { show: (p: FieldProps) => void; end: () => void };

function build(host: HTMLDivElement, art: SVGSVGElement, first: FieldProps, calm: boolean, tall: boolean): Stage {
  const { look, w, h, wells, relief } = first, box = boardBox(blank(w, h)), big = Math.max(w, h), die = big * (first.dice?.kind === "d6" ? 0.072 : 0.068);
  const stage = openStage({ host, art, ...box, look, calm, tall, head: big * 0.05, apron: first.dice ? die * 2.9 : 0, deep: wells ? big * 0.075 : 0, wells: wells?.map((o) => ({ ...o, x: o.x - w / 2, y: o.y - h / 2 })) });
  const { world, trash, paint, poke, tw, thick, near } = stage, put = ([x, y]: Pt, up = 0) => new THREE.Vector3(x - w / 2, up, y - h / 2);
  if (relief) buildRelief(relief, world, trash, put);

  const geos = new Map<Shape, THREE.BufferGeometry>(), ring = new THREE.TorusGeometry(1.26, 0.13, 10, 40).rotateX(Math.PI / 2), glow = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true });
  trash.push(ring, glow, { dispose: () => geos.forEach((g) => g.dispose()) });
  const make = (t: Token) => {
    if (!geos.has(t.shape)) geos.set(t.shape, SHAPES[t.shape]());
    const m = new THREE.Mesh(geos.get(t.shape)!, paint(t.color, () => new THREE.MeshStandardMaterial({ color: t.color, roughness: t.shape === "seed" ? 0.25 : 0.4 }))), halo = new THREE.Mesh(ring, glow), g = new THREE.Group();
    m.castShadow = m.receiveShadow = true;
    halo.position.y = 0.16;
    g.add(m, halo);
    g.scale.setScalar(t.r);
    world.add(g);
    return { g, halo, at: t.at, y: t.y ?? 0 };
  };
  const live = new Map<string, ReturnType<typeof make>>();
  const pulse = calm ? null : gsap.to(glow, { opacity: 0.35, duration: 0.6, repeat: -1, yoyo: true, ease: "sine.inOut", paused: true, ...tw });

  const kit = first.dice && diceKit(first.dice.kind, trash), hands = new THREE.Group();
  let thrown = -1;
  world.parent!.add(hands); // the dice stay in front of the players when the board turns
  const showDice = ({ kind, values, roll, spent = 0 }: NonNullable<FieldProps["dice"]>) => {
    hands.children.forEach((d, i) => d.scale.setScalar(die * (i < spent ? 0.6 : 1)));
    if (roll === thrown) return;
    const still = thrown < 0 || calm;
    thrown = roll;
    hands.clear();
    values.forEach((v, i) => {
      const spot = new THREE.Group(), body = new THREE.Group(), gap = kind === "d6" || kind === "pyramid" || kind === "cowrie" ? 1.7 : 1.35;
      body.add(...kit!(v));
      shadowed(body);
      body.rotation.set(...POSE[kind](v));
      spot.add(body);
      spot.scale.setScalar(die);
      spot.position.set((i - (values.length - 1) / 2) * gap * die, -thick + REST[kind] * die, near + die * 1.55 + Math.sin(i * 2.4 + roll) * die * 0.12);
      spot.rotation.y = Math.sin(i * 7.1 + roll * 3.3) * (kind === "d6" ? 0.5 : 0.28);
      hands.add(spot);
      if (still) return;
      const go = { duration: 0.8 + i * 0.03, ...tw }, y = spot.position.y;
      gsap.from(spot.position, { x: spot.position.x - box.W * 0.55, z: spot.position.z - die * 2, ease: "power2.out", ...go });
      gsap.fromTo(spot.position, { y: y + die * 5 }, { keyframes: { y: [y + die * 5, y, y + die * 1.3, y, y + die * 0.35, y] }, ease: "none", ...go });
      gsap.from(body.rotation, { x: body.rotation.x + TAU * 2, z: body.rotation.z - TAU * 2, y: 4, ease: "power2.out", ...go });
    });
  };

  const travel = (o: ReturnType<typeof make>, t: Token) => {
    const g = o.g, stops = [...(t.path ?? []), ...(t.path?.length && t.path.at(-1)!.join() === t.at.join() ? [] : [t.at])].map((p) => put(p)), end = put(t.at, t.y ?? 0), hop = Math.min(0.17, 1.5 / stops.length);
    gsap.killTweensOf(g.position);
    let clock = 0;
    stops.forEach((p, i) => {
      const last = i === stops.length - 1, slide = t.glide !== undefined && i >= t.glide, dur = t.when ? 0.2 : slide ? 0.035 : stops.length === 1 ? 0.34 : hop, start = t.when ? t.when[Math.min(i, t.when.length - 1)] : clock;
      gsap.to(g.position, { x: last ? end.x : p.x, z: last ? end.z : p.z, duration: dur, delay: start, ease: slide ? "none" : "power1.inOut", ...tw });
      if (slide) gsap.to(g.position, { y: last ? end.y : 3, duration: dur, delay: start, ...tw });
      else { const up = t.r * (t.when ? 5 : 1.7), down = last ? end.y : 0; gsap.to(g.position, { keyframes: { y: [i ? 0 : o.y, Math.max(up, down + t.r), down] }, duration: dur, delay: start, ease: "none", ...tw }); }
      clock += dur;
    });
  };

  let opening = true;
  const show = (p: FieldProps) => {
    const ids = new Set(p.tokens.map((t) => t.id));
    for (const [id, o] of live) if (!ids.has(id)) { live.delete(id); if (calm) world.remove(o.g); else gsap.to(o.g.scale, { x: 0, y: 0, z: 0, duration: 0.25, onComplete: () => { world.remove(o.g); poke(); }, ...tw }); }
    p.tokens.forEach((t, k) => {
      let o = live.get(t.id);
      if (!o) {
        o = make(t);
        live.set(t.id, o);
        o.g.position.copy(put(t.at, o.y));
        if (!calm) gsap.from(o.g.position, { y: big * 0.4, duration: 0.45, delay: opening ? 0.2 + k * 0.016 : 0, ease: "bounce.out", ...tw });
      } else if (o.at.join() !== t.at.join() || o.y !== (t.y ?? 0)) {
        if (calm) { gsap.killTweensOf(o.g.position); o.g.position.copy(put(t.at, t.y ?? 0)); } else travel(o, t);
        o.at = t.at;
        o.y = t.y ?? 0;
      }
      o.halo.visible = !!t.live;
    });
    if (pulse) { if (p.tokens.some((t) => t.live)) pulse.play(); else pulse.pause(0); }
    if (p.dice) showDice(p.dice);
    stage.turn(!!p.turned);
    const els = [...host.querySelectorAll<HTMLElement>(".spot")];
    stage.aimAt(buttonsOf(p).map((b, i) => ({ el: els[i], p: put(b.at), r: b.r })));
    opening = false;
    poke();
  };
  stage.turn(!!first.turned);
  stage.open();
  show(first);
  return { show, end: stage.end };
}

export default function Field3D(p: FieldProps) {
  const { look, w, h, art, wells, relief } = p, id = useId().replace(/:/g, ""), host = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), stage = useRef<Stage>(null), latest = useRef(p), geo = blank(w, h), { B, W, H } = boardBox(geo), tall = useTall(w, h);
  useEffect(() => {
    latest.current = p;
    stage.current?.show(p);
  });
  useEffect(() => {
    stage.current = build(host.current!, svg.current!, latest.current, matchMedia("(prefers-reduced-motion: reduce)").matches, tall);
    return () => { stage.current?.end(); stage.current = null; };
  }, [look, w, h, wells, relief, tall]);
  return (
    <div ref={host} className="tbl tbl3" style={{ "--ar": W / (p.dice ? H * 1.2 : H) } as CSSProperties}>
      <div hidden><svg ref={svg} viewBox={`${-B} ${-B} ${W} ${H}`}><BoardArt geo={geo} look={look} id={id} />{art}</svg></div>
      {buttonsOf(p).map((b) => <button key={b.id} type="button" className={`spot ${b.live ? "live" : ""}`} disabled={!b.live} onClick={b.pick} aria-label={b.label}>{b.text}</button>)}
    </div>
  );
}
