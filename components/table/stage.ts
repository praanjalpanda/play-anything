import gsap from "gsap";
import * as THREE from "three";
import type { Look } from "./looks";

const PX = 1536;

export const picture = (svg: SVGSVGElement, w: number, h: number, under?: string) => new Promise<THREE.CanvasTexture>((done) => {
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

export type Spot = { el: HTMLElement; p: THREE.Vector3; r: number };
export type Well = { x: number; y: number; rx: number; ry: number };
type Opts = { host: HTMLDivElement; art: SVGSVGElement; W: number; H: number; B: number; look: Look; calm: boolean; head: number; upright?: boolean; apron?: number; wells?: Well[]; deep?: number; tall?: boolean };

// A board with holes cut through it, so the bowls below are really below the surface
function drilled(W: number, H: number, thick: number, wells: Well[]) {
  const shape = new THREE.Shape([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const o of wells) shape.holes.push(new THREE.Path().absellipse(o.x, -o.y, o.rx, o.ry, 0, Math.PI * 2, true));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 32 }), uv = g.getAttribute("uv"), pos = g.getAttribute("position");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / W + 0.5, pos.getY(i) / H + 0.5);
  return g.rotateX(-Math.PI / 2).translate(0, -thick / 2, 0);
}

// Renderer, light, board and camera. Every 3D table in the app is one of these with pieces on it.
export function openStage({ host, art, W, H, B, look, calm, head, upright, apron = 0, wells, deep = 0, tall }: Opts) {
  const thick = Math.max(B * 0.56, deep), base = tall ? Math.PI / 2 : 0, near = (tall ? W : H) / 2, span = Math.max(W, H) + apron;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.domElement.className = "gl";
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 2000), world = new THREE.Group();
  scene.add(world, new THREE.HemisphereLight("#fff8ec", look.table, 1.5));
  const sun = new THREE.DirectionalLight("#fff1d8", 2.6);
  sun.position.set(-span * 0.55, span * 1.15, span * 0.35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.4;
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: span * 4 });
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(span * 8, span * 8).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.34 }));
  floor.position.y = -thick;
  floor.receiveShadow = true;
  scene.add(floor);

  const side = new THREE.MeshStandardMaterial({ color: look.edge, roughness: 0.7 }), top = new THREE.MeshStandardMaterial({ color: look.board, roughness: 0.62 });
  const board = new THREE.Mesh<THREE.BufferGeometry, THREE.Material[]>(wells ? drilled(W, H, thick, wells) : new THREE.BoxGeometry(W, thick, H), wells ? [top, side] : [side, side, top, side, side, side]);
  board.position.y = -thick / 2;
  board.receiveShadow = board.castShadow = true;
  world.add(board);
  const trash: { dispose: () => void }[] = [renderer, side, top, board.geometry, floor.geometry, floor.material];
  if (wells) {
    const bowl = new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), inside = new THREE.MeshStandardMaterial({ color: look.alt, roughness: 0.8, side: THREE.DoubleSide });
    trash.push(bowl, inside);
    for (const o of wells) {
      const m = new THREE.Mesh(bowl, inside);
      m.scale.set(o.rx, thick * 0.94, o.ry);
      m.position.set(o.x, 0, o.y);
      m.receiveShadow = true;
      world.add(m);
    }
  }
  const tilt = upright ? 1.02 : 0; // a rack stands up and faces the players
  world.rotation.x = tilt;
  world.position.y = (H / 2) * Math.sin(tilt);

  let dirty = true, dead = false;
  const poke = () => { dirty = true; }, gone = () => dead;
  picture(art, Math.round(PX * Math.min(1, W / H)), Math.round(PX * Math.min(1, H / W)), look.edge).then((t) => {
    if (dead) return t.dispose();
    top.map = t;
    top.color.set("#fff");
    top.needsUpdate = true;
    trash.push(t);
    poke();
  });
  const paints = new Map<string, THREE.Material>();
  const paint = (key: string, make: () => THREE.Material) => {
    if (!paints.has(key)) paints.set(key, make());
    return paints.get(key)!;
  };

  // Real buttons are moved over the projected points, so clicks, keys and gamepads work exactly as they do in 2D
  const v = new THREE.Vector3(), look0 = new THREE.Vector3(0, world.position.y, tilt ? 0 : near * 0.09 + apron / 2), eye = { x: 0, y: 0 };
  const onScreen = (p: THREE.Vector3) => world.localToWorld(p).project(camera);
  let spots: Spot[] = [], dist = span * 3, w = 1, h = 1;
  const aim = () => {
    // Step back while the board swings round, or its corners leave the frame
    // A tall screen has height to spare, so look down more steeply and let the board fill it
    const a = (w < h ? 1.16 : 0.9) + eye.y * 0.1, b = eye.x * 0.16, d = dist * (1 + 0.2 * Math.abs(Math.sin(world.rotation.y - base)));
    camera.position.set(Math.sin(b) * Math.cos(a) * d, Math.sin(a) * d, Math.cos(b) * Math.cos(a) * d).add(look0);
    camera.lookAt(look0);
    camera.updateMatrixWorld();
  };
  const place = () => {
    world.updateMatrixWorld();
    for (const { el, p, r } of spots) {
      onScreen(v.copy(p));
      const x = ((v.x + 1) / 2) * w, y = ((1 - v.y) / 2) * h;
      onScreen(v.copy(p).setX(p.x + r));
      const d = Math.max(16, Math.abs(((v.x + 1) / 2) * w - x) * 2);
      el.style.cssText = `left:${x}px;top:${y}px;width:${d}px;height:${d * 0.92}px`;
    }
  };
  const corners = [[-W / 2, -H / 2], [W / 2, -H / 2], [-W / 2, H / 2], [W / 2, H / 2]];
  const fit = () => {
    w = host.clientWidth;
    h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const keep = { ...eye }, swing = world.rotation.y;
    eye.x = eye.y = 0;
    world.rotation.y = base;
    world.updateMatrixWorld();
    // Closest distance at which the board fits, then slide the picture so equal space is left above and below
    for (dist = span * 1.2; dist < span * 8; dist *= 1.02) {
      aim();
      const edge = corners.map(([x, z]) => { world.localToWorld(v.set(x, 0, z)); return v.setY(v.y + (v.z < 0 ? head : -thick)).project(camera).clone(); });
      if (apron) edge.push(new THREE.Vector3(0, -thick, near + apron).project(camera));
      const top = Math.max(...edge.map((p) => p.y)), low = Math.min(...edge.map((p) => p.y));
      if (Math.max(...edge.map((p) => Math.abs(p.x))) > 0.97 || top - low > 1.9) continue;
      camera.projectionMatrix.elements[9] = (top + low) / 2;
      break;
    }
    Object.assign(eye, keep);
    world.rotation.y = swing;
    aim();
    place();
    poke();
  };
  const ro = new ResizeObserver(fit);
  ro.observe(host);

  const tw = { data: host };
  const tick = () => {
    if (!dirty && !gsap.globalTimeline.getChildren(true, true, false).some((t) => t.isActive() && t.data === host)) return;
    dirty = false;
    renderer.render(scene, camera);
  };
  gsap.ticker.add(tick);
  const pan = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    gsap.to(eye, { x: ((e.clientX - r.left) / r.width - 0.5) * 2, y: ((e.clientY - r.top) / r.height - 0.5) * -1.4, duration: 0.7, ease: "power2.out", overwrite: true, onUpdate: () => { aim(); place(); }, ...tw });
  };
  if (!calm) host.addEventListener("pointermove", pan);

  const aimAt = (list: Spot[]) => { spots = list; place(); };
  let opened = false, facing = base;
  world.rotation.y = base;
  const open = () => { opened = true; fit(); if (!calm && !tilt) gsap.from(world.rotation, { y: "-=0.5", duration: 0.9, ease: "power3.out", onUpdate: () => { aim(); place(); }, ...tw }); };
  const turn = (far: boolean, each?: (y: number) => void) => {
    const y = base + (far ? Math.PI : 0), step = () => { aim(); place(); each?.(world.rotation.y); };
    if (y === facing) return;
    facing = y;
    if (opened && !calm) return void gsap.to(world.rotation, { y, duration: 0.8, ease: "power2.inOut", overwrite: true, onUpdate: step, ...tw });
    world.rotation.y = y;
    step();
    poke();
  };
  const end = () => {
    dead = true;
    ro.disconnect();
    gsap.ticker.remove(tick);
    host.removeEventListener("pointermove", pan);
    gsap.globalTimeline.getChildren(true, true, true).filter((t) => t.data === host).forEach((t) => t.kill());
    [...trash, ...paints.values()].forEach((d) => d.dispose());
    renderer.domElement.remove();
    spots.forEach((s) => s.el.removeAttribute("style"));
  };
  return { world, thick, near, trash, paint, poke, gone, tw, aimAt, open, turn, facing: () => facing, end };
}
