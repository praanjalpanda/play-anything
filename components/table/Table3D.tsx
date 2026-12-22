"use client";

import gsap from "gsap";
import { useEffect, useId, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import Figure, { MEN, type Cast } from "./Figure";
import type { Look } from "./looks";
import { BoardArt, boardBox, crowded, type TableProps } from "./Table";

const PX = 1536;

const picture = (svg: SVGSVGElement, w: number, h: number, under?: string) => new Promise<THREE.CanvasTexture>((done) => {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(w));
  copy.setAttribute("height", String(h));
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    if (under) { ctx.fillStyle = under; ctx.fillRect(0, 0, w, h); }
    ctx.drawImage(img, 0, 0, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    done(tex);
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
});

const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40);

// Shapes are built for a radius of 1 and scaled to the board
function shapes(cast: Cast) {
  const chip = lathe([[0, 0], [0.94, 0], [1, 0.07], [1, 0.4], [0.94, 0.47], [0.8, 0.47], [0.76, 0.43], [0.56, 0.43], [0.52, 0.47], [0, 0.47]]);
  const puck = lathe([[0, 0], [0.95, 0], [1.02, 0.08], [1.02, 0.34], [0.95, 0.42], [0, 0.42]]);
  const pebble = new THREE.SphereGeometry(1, 36, 20);
  pebble.scale(1, 0.52, 1).translate(0, 0.46, 0);
  const stand = lathe([[0, 0], [0.86, 0], [0.9, 0.08], [0.82, 0.2], [0.6, 0.26], [0, 0.26]]);
  const flat = (d: string, depth: number, scale: number) => {
    const g = new THREE.ExtrudeGeometry(new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths.flatMap((p) => SVGLoader.createShapes(p)), { depth, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 2, curveSegments: 10 });
    return g.scale(scale, scale, scale).rotateX(Math.PI).translate(0, 0, depth * scale); // SVG y points down
  };
  const men = new Map<string, THREE.BufferGeometry>();
  const man = (k: string) => {
    if (!men.has(k)) men.set(k, flat(MEN[k] ?? MEN.P, 3.4, 0.14).translate(0, 1.16, -0.24).rotateX(-0.42).translate(0, 0.16, 0.22));
    return men.get(k)!;
  };
  const wedge = cast.style === "shogi" ? flat("M0-8.8 6-6.2 7.8 9H-7.8L-6-6.2z", 2.2, 0.115).rotateX(-Math.PI / 2).translate(0, 0.06, 0) : chip;
  const stick = new THREE.CapsuleGeometry(0.3, 1, 6, 16), shell = new THREE.SphereGeometry(1, 28, 16).scale(0.74, 0.42, 0.92).translate(0, 0.4, 0);
  const bar = new THREE.CapsuleGeometry(0.2, 1.5, 6, 16).rotateZ(Math.PI / 2), hoop = new THREE.TorusGeometry(0.72, 0.2, 16, 40).rotateX(Math.PI / 2), tile = new THREE.BoxGeometry(2.04, 0.62, 2.04).translate(0, 0.31, 0);
  const peg = lathe([[0, 0], [0.26, 0], [0.24, 0.7], [0.4, 0.86], [0.56, 1.12], [0.6, 1.36], [0.5, 1.66], [0.3, 1.86], [0, 1.94]]);
  const splint = new THREE.BoxGeometry(0.36, 0.36, 2.9).translate(0, 0.2, 0.1), tip = new THREE.SphereGeometry(0.36, 18, 12).scale(1, 0.9, 1.5).translate(0, 0.28, -1.4);
  const crown = flat("M-5.4 4.4-6.4-3.4-2.9-.6 0-5.4 2.9-.6 6.4-3.4 5.4 4.4z", 2, 0.085);
  const face = new THREE.CircleGeometry(0.99, 40).rotateX(-Math.PI / 2), square = new THREE.PlaneGeometry(1.92, 2.1).rotateX(-Math.PI / 2);
  return { splint, tip, bar, hoop, tile, peg, chip, puck, pebble, stand, man, wedge, stick, shell, crown, face, square, all: () => [splint, tip, bar, hoop, tile, peg, chip, puck, pebble, stand, wedge, stick, shell, crown, face, square, ...men.values()] };
}

type Stage = { show: (p: TableProps) => void; end: () => void };

function build(host: HTMLDivElement, art: SVGSVGElement, faces: HTMLDivElement, props: TableProps, calm: boolean): Stage {
  const { geo, look, cast } = props, R = props.r ?? geo.r, { B, W, H } = boardBox(geo), THICK = B * 0.56, S = shapes(cast);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.domElement.className = "gl";
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 2000), world = new THREE.Group();
  scene.add(world, new THREE.HemisphereLight("#fff8ec", look.table, 1.5));
  const span = Math.max(W, H), sun = new THREE.DirectionalLight("#fff1d8", 2.6);
  sun.position.set(-span * 0.55, span * 1.15, span * 0.35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.4;
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: span * 4 });
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(span * 8, span * 8).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.34 }));
  floor.position.y = -THICK;
  floor.receiveShadow = true;
  scene.add(floor);

  const at = (i: number) => new THREE.Vector3(geo.pts[i][0] - geo.w / 2, 0, geo.pts[i][1] - geo.h / 2);
  const side = new THREE.MeshStandardMaterial({ color: look.edge, roughness: 0.7 }), top = new THREE.MeshStandardMaterial({ color: look.board, roughness: 0.62 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(W, THICK, H), [side, side, top, side, side, side]);
  board.position.y = -THICK / 2;
  board.receiveShadow = board.castShadow = true;
  world.add(board);
  const tilt = geo.upright ? 1.02 : 0; // a rack stands up and faces the players
  world.rotation.x = tilt;
  world.position.y = (H / 2) * Math.sin(tilt);
  const onScreen = (p: THREE.Vector3) => world.localToWorld(p).project(camera);

  const trash: { dispose: () => void }[] = [renderer, side, top, board.geometry, floor.geometry, floor.material];
  const paints = new Map<string, THREE.Material>();
  const paint = (key: string, make: () => THREE.Material) => {
    if (!paints.has(key)) paints.set(key, make());
    return paints.get(key)!;
  };
  const body = (s: number) => paint(`body${s}`, () => new THREE.MeshStandardMaterial({ color: s === 1 ? look.a : s === 2 ? look.b : look.edge, roughness: cast.style === "stone" ? 0.22 : 0.5, metalness: 0.02 }));
  const wood = () => paint("wood", () => new THREE.MeshStandardMaterial({ color: "#dcae67", roughness: 0.6 }));
  const goldLeaf = () => paint("gold", () => new THREE.MeshStandardMaterial({ color: "#f0b429", roughness: 0.3, metalness: 0.45 }));

  let dirty = true, dead = false;
  const poke = () => { dirty = true; };
  picture(art, Math.round(PX * Math.min(1, W / H)), Math.round(PX * Math.min(1, H / W)), look.edge).then((t) => {
    if (dead) return t.dispose();
    top.map = t;
    top.color.set("#fff");
    top.needsUpdate = true;
    trash.push(t);
    poke();
  });
  const face = (code: string) => paint(`face${code}`, () => {
    const m = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 });
    const svg = faces.querySelector<SVGSVGElement>(`[data-code="${code}"]`);
    if (svg) picture(svg, 256, 256).then((t) => { if (dead) return t.dispose(); m.map = t; m.needsUpdate = true; trash.push(t); poke(); });
    return m;
  });

  const make = (code: string) => {
    const s = +code[0], k = code.slice(1), g = new THREE.Group(), add = (geom: THREE.BufferGeometry, mat: THREE.Material, y = 0, scale = 1) => {
      const m = new THREE.Mesh(geom, mat);
      m.position.y = y;
      m.scale.setScalar(scale);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      return m;
    };
    const animal = cast.as?.[code] ?? cast.as?.[k];
    if (s === 3 || cast.style === "tile") add(S.tile, body(s));
    else if (cast.style === "mark") { if (s === 1) for (const a of [1, -1]) add(S.bar, body(s), 0.2).rotation.y = (a * Math.PI) / 4; else add(S.hoop, body(s), 0.2); }
    else if (cast.style === "peg") add(S.peg, body(s));
    else if (cast.style === "match") { add(S.splint, body(1)); add(S.tip, body(2)); }
    else if (cast.style === "men") { add(S.stand, body(s)); const m = add(S.man(k), body(s)); if (k === "N") m.rotation.y = 0.35; }
    else if (cast.style === "shogi") { add(S.wedge, wood()); const f = add(S.square, face(code), 0.42); f.castShadow = false; if (s === 2) g.rotation.y = Math.PI; }
    else if (cast.style === "xiangqi" || cast.style === "shield" || animal) {
      add(S.puck, cast.style === "xiangqi" ? wood() : body(s));
      add(S.face, face(code), 0.425).castShadow = false;
      if (k === "K" && cast.style === "shield") add(S.crown, goldLeaf(), 0.95);
    } else if (cast.style === "stick") { const m = add(S.stick, body(s), s === 1 ? 0.72 : 0.42); m.scale.y = s === 1 ? 1 : 0.62; }
    else if (cast.style === "shell") add(S.shell, body(s));
    else if (cast.style === "stone") { add(S.pebble, body(s)); if (k === "K") add(S.crown, goldLeaf(), 1.35); }
    else { add(S.chip, body(s)); if (k === "K") { add(S.chip, body(s), 0.47); add(S.crown, goldLeaf(), 1.4); } }
    g.scale.setScalar(R);
    return g;
  };

  const pieces = new Map<number, { code: string; mesh: THREE.Group }>();
  const glow = new THREE.MeshBasicMaterial({ color: look.mark, transparent: true, opacity: 0.95 }), danger = new THREE.MeshBasicMaterial({ color: "#ff3b2e", transparent: true, opacity: 0.95 }), trace = new THREE.MeshBasicMaterial({ color: look.mark, transparent: true, opacity: 0.42 });
  const dot = new THREE.CylinderGeometry(R * 0.34, R * 0.34, 0.5, 24), ring = new THREE.TorusGeometry(R * 1.16, 0.42, 10, 48).rotateX(Math.PI / 2), pad = new THREE.CircleGeometry(R * 1.22, 40).rotateX(-Math.PI / 2);
  trash.push(glow, danger, trace, dot, ring, pad);
  const hints = new THREE.Group(), trail = new THREE.Group(), halo = new THREE.Mesh(ring, glow);
  halo.visible = false;
  world.add(hints, trail, halo);

  // Real buttons are moved over the projected points, so clicks, keys and gamepads work exactly as they do in 2D
  const spots = [...host.querySelectorAll<HTMLButtonElement>(".spot")], v = new THREE.Vector3(), look0 = new THREE.Vector3(0, world.position.y, tilt ? 0 : H * 0.045), eye = { x: 0, y: 0 };
  let dist = span * 3, w = 1, h = 1;
  const aim = () => {
    const a = 0.9 + eye.y * 0.1, b = eye.x * 0.16;
    camera.position.set(Math.sin(b) * Math.cos(a) * dist, Math.sin(a) * dist, Math.cos(b) * Math.cos(a) * dist).add(look0);
    camera.lookAt(look0);
    camera.updateMatrixWorld();
  };
  const place = () => spots.forEach((s, i) => {
    onScreen(v.copy(at(i)));
    const x = ((v.x + 1) / 2) * w, y = ((1 - v.y) / 2) * h;
    onScreen(v.copy(at(i)).add(new THREE.Vector3(R * 1.15, 0, 0)));
    const d = Math.max(16, Math.abs(((v.x + 1) / 2) * w - x) * 2);
    s.style.cssText = `left:${x}px;top:${y}px;width:${d}px;height:${d * 0.92}px`;
  });
  const fit = () => {
    w = host.clientWidth;
    h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    world.updateMatrixWorld();
    const keep = { ...eye };
    eye.x = eye.y = 0;
    for (dist = span * 1.2; dist < span * 8; dist *= 1.03) {
      aim();
      const fits = [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([x, z]) => { onScreen(v.set((x * W) / 2, z < 0 ? R * 2 : 0, (z * H) / 2)); return Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.95; });
      if (fits) break;
    }
    Object.assign(eye, keep);
    aim();
    place();
    poke();
  };
  const ro = new ResizeObserver(fit);
  ro.observe(host);

  const tick = () => {
    if (!dirty && !gsap.globalTimeline.getChildren(true, true, false).some((t) => t.isActive() && t.data === host)) return;
    dirty = false;
    renderer.render(scene, camera);
  };
  gsap.ticker.add(tick);
  const tw = { data: host };
  const pan = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    gsap.to(eye, { x: ((e.clientX - r.left) / r.width - 0.5) * 2, y: ((e.clientY - r.top) / r.height - 0.5) * -1.4, duration: 0.7, ease: "power2.out", overwrite: true, onUpdate: () => { aim(); place(); }, ...tw });
  };
  if (!calm) host.addEventListener("pointermove", pan);
  const pulse = calm ? null : gsap.to(glow, { opacity: 0.45, duration: 0.7, repeat: -1, yoyo: true, ease: "sine.inOut", paused: true, ...tw });

  const land = (i: number, mesh: THREE.Group, delay = 0, high = 26) => {
    const p = at(i);
    mesh.position.copy(p);
    if (calm) return;
    if (geo.upright) return void gsap.from(mesh.position, { z: -H / 2 - R, duration: 0.2 + (p.z + H / 2) / 190, delay, ease: "bounce.out", ...tw });
    gsap.from(mesh.position, { y: high, duration: 0.42, delay, ease: "bounce.out", ...tw });
    gsap.from(mesh.scale, { x: 0, y: 0, z: 0, duration: 0.16, delay, ...tw });
  };
  const leave = (mesh: THREE.Group, delay: number) => {
    if (calm) { world.remove(mesh); return poke(); }
    const away = Math.sign(mesh.position.x || 1);
    gsap.timeline({ delay, onComplete: () => { world.remove(mesh); poke(); }, ...tw })
      .to(mesh.position, { y: 22, x: `+=${away * 14}`, duration: 0.34, ease: "power2.out", ...tw })
      .to(mesh.rotation, { z: -away * 1.6, duration: 0.34, ...tw }, 0)
      .to(mesh.scale, { x: 0, y: 0, z: 0, duration: 0.2, ease: "power1.in", ...tw }, 0.18);
  };

  let first = true, cheered = false;
  const show = (p: TableProps) => {
    const { b, last, sel = -1, win = [] } = p, to = cast.style === "tile" || crowded(p.to ?? [], p.from ?? []) ? [] : p.to ?? [], moved = last && last.from >= 0 ? pieces.get(last.from) : undefined;
    let hit = 0;
    if (moved && b[last!.to] && !b[last!.from] && b[last!.to][0] === moved.code[0]) {
      const prey = pieces.get(last!.to), dest = at(last!.to), far = moved.mesh.position.distanceTo(dest);
      pieces.delete(last!.from);
      if (prey) leave(prey.mesh, 0.2);
      pieces.set(last!.to, moved);
      hit = calm ? 0 : Math.min(0.5, 0.24 + far / 260);
      if (calm) moved.mesh.position.copy(dest);
      else {
        gsap.killTweensOf(moved.mesh.position);
        gsap.to(moved.mesh.position, { x: dest.x, z: dest.z, duration: hit, ease: "power2.inOut", ...tw });
        gsap.to(moved.mesh.position, { keyframes: { y: [moved.mesh.position.y, Math.min(16, 5 + far * 0.22), 0] }, duration: hit, ease: "none", ...tw });
        gsap.fromTo(moved.mesh.scale, { y: R }, { keyframes: { y: [R, R * 0.72, R] }, duration: 0.2, delay: hit, ...tw });
      }
    }
    for (const [i, x] of pieces) if (!b[i]) { pieces.delete(i); leave(x.mesh, hit * 0.6); }
    let n = 0;
    b.forEach((code, i) => {
      const x = pieces.get(i);
      if (!code || x?.code === code) return;
      const mesh = make(code);
      world.add(mesh);
      if (x) { world.remove(x.mesh); mesh.position.copy(at(i)); if (!calm) gsap.from(mesh.rotation, { x: Math.PI, duration: 0.45, delay: hit, ...tw }); }
      else land(i, mesh, first ? 0.15 + n++ * 0.018 : 0);
      pieces.set(i, { code, mesh });
    });
    for (const [i, x] of pieces) if (p.dead?.includes(i)) x.mesh.scale.setScalar(R * 0.6);

    hints.clear();
    for (const i of to) {
      const m = b[i] ? new THREE.Mesh(ring, danger) : new THREE.Mesh(dot, glow);
      m.position.copy(at(i)).setY(b[i] ? 0.6 : 0.3);
      hints.add(m);
    }
    if (pulse) { if (to.length) pulse.play(); else pulse.pause(0); }
    trail.clear();
    for (const i of last ? [last.from, last.to] : []) if (i >= 0) { const m = new THREE.Mesh(pad, trace); m.position.copy(at(i)).setY(0.12); trail.add(m); }
    halo.visible = sel >= 0;
    if (sel >= 0) halo.position.copy(at(sel)).setY(0.5);
    const cheer = win.length ? win : [];
    if (cheer.length && !cheered && !calm) cheer.forEach((i, k) => { const x = pieces.get(i); if (x) gsap.to(x.mesh.position, { y: 9, duration: 0.24, delay: hit + 0.1 + k * 0.05, repeat: 3, yoyo: true, ease: "power2.out", ...tw }); });
    cheered = cheer.length > 0;
    first = false;
    poke();
  };
  fit();
  if (!calm && !tilt) gsap.from(world.rotation, { y: -0.5, duration: 0.9, ease: "power3.out", onUpdate: () => { world.updateMatrixWorld(); place(); }, ...tw });
  show(props);

  return { show, end: () => {
    dead = true;
    ro.disconnect();
    gsap.ticker.remove(tick);
    host.removeEventListener("pointermove", pan);
    gsap.globalTimeline.getChildren(true, true, true).filter((t) => t.data === host).forEach((t) => t.kill());
    [...trash, ...paints.values(), ...S.all()].forEach((d) => d.dispose());
    renderer.domElement.remove();
    spots.forEach((s) => s.removeAttribute("style"));
  } };
}

export default function Table3D(props: TableProps & { codes: string[]; children?: ReactNode }) {
  const { geo, look, cast, onPick, name, codes, from = [], to = [] } = props, id = useId().replace(/:/g, "");
  const host = useRef<HTMLDivElement>(null), art = useRef<SVGSVGElement>(null), faces = useRef<HTMLDivElement>(null), stage = useRef<Stage>(null), latest = useRef(props);
  const { B, W, H } = boardBox(geo);

  useEffect(() => {
    latest.current = props;
    stage.current?.show(props);
  });
  useEffect(() => {
    stage.current = build(host.current!, art.current!, faces.current!, latest.current, matchMedia("(prefers-reduced-motion: reduce)").matches);
    return () => { stage.current?.end(); stage.current = null; };
  }, [geo, look, cast]);

  return (
    <div ref={host} className="tbl tbl3">
      <div hidden>
        <svg ref={art} viewBox={`${-B} ${-B} ${W} ${H}`}><BoardArt geo={geo} look={look} id={id} r={props.r} /></svg>
        <div ref={faces}>{codes.map((c) => <svg key={c} data-code={c} viewBox="-10.4 -10.4 20.8 20.8"><Face code={c} look={look} cast={cast} /></svg>)}</div>
      </div>
      {geo.pts.map((_, i) => (
        <button key={i} type="button" className={`spot ${from.includes(i) || to.includes(i) ? "live" : ""}`} disabled={!onPick} onClick={() => onPick?.(i)} aria-label={name?.(i) ?? `Point ${i + 1}`} />
      ))}
    </div>
  );
}

const Face = ({ code, look, cast }: { code: string; look: Look; cast: Cast }) => <Figure top side={+code[0] as 1 | 2} kind={code.slice(1)} color={code[0] === "1" ? look.a : look.b} r={10} cast={cast} />;
