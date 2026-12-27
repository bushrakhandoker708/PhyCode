import * as THREE from "three";
import { CELL, measure, type Way } from "../../circuit.ts";
import { Quill, type Companion } from "../quill.ts";
import type { Shot, Stage } from "../stage.ts";
import { hall } from "./hall.ts";

/**
 * A workbench in the hall: cells in a tray, a switch, lamps and a meter. The numbers come from circuit.ts.
 * Drawn, not calculated: how bright a wire looks for its power, and the speed of the beads, which only grows with the current.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const Y = 0.956;
const L = Y + 0.018;
const LAMPS: Record<Way, [number, number][]> = { one: [[0.4, -0.03]], row: [[0.29, -0.1], [0.53, -0.1]], side: [[0.4, -0.17], [0.4, 0.05]] };
const [PLUS, MINUS, S1, S2, M1, M2] = [V(-0.27, L, -0.07), V(-0.27, L, 0.07), V(-0.135, L, -0.15), V(-0.015, L, -0.15), V(-0.1, L, 0.17), V(0.1, L, 0.17)];
const ENDS = 0.036;

export interface Bench {
  set: (way: Way, cells: number, on: boolean) => void;
  phi: (wish: Companion | null) => void;
  frame: (dt: number) => boolean;
  shot: () => Shot;
}

export async function bench(stage: Stage): Promise<Bench> {
  const { scene } = stage;
  const [wood, rubber] = await Promise.all([stage.surface("parquet", 1.6, { metalness: 0 }), stage.surface("rubber", 3, { metalness: 0, roughness: 0.9 }), hall(stage, { set: "cargo", floor: "cargo-floor", from: -28, bays: 8, width: 48, start: -28 })]);
  stage.exposure = 0.92;
  stage.sun.intensity = 2;
  const std = (color: number, more: THREE.MeshStandardMaterialParameters = {}) => stage.keep(new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...more }));
  const brass = std(0xb9903f, { metalness: 0.95, roughness: 0.32 }), steel = std(0x9aa0a4, { metalness: 0.95, roughness: 0.35 }), black = std(0x17181a, { roughness: 0.55 }), red = std(0xa3261c, { roughness: 0.45 });
  const put = (into: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(stage.keep(geometry), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    into.add(mesh);
    return mesh;
  };
  const can = (r: number, h: number, r2 = r) => new THREE.CylinderGeometry(r2, r, h, 28);
  wood.color.setRGB(0.78, 0.66, 0.54);
  wood.roughness = 1.9;
  // The rubber of a running track, without its red.
  rubber.map = null;
  rubber.color.set(0x23332d);
  put(scene, new THREE.BoxGeometry(1.7, 0.05, 0.92), wood, 0.05, 0.925, 0);
  put(scene, new THREE.BoxGeometry(1.32, 0.006, 0.64), rubber, 0.05, 0.953, 0.01);
  for (const x of [-0.74, 0.84]) for (const z of [-0.4, 0.4]) put(scene, new THREE.BoxGeometry(0.05, 0.9, 0.05), steel, x, 0.45, z);

  // The tray with six places for cells.
  const tray = new THREE.Group();
  tray.position.set(-0.43, Y, 0);
  scene.add(tray);
  put(tray, new THREE.BoxGeometry(0.3, 0.012, 0.13), black, 0, 0.006, 0);
  for (const z of [-0.062, 0.062]) put(tray, new THREE.BoxGeometry(0.3, 0.032, 0.008), black, 0, 0.016, z);
  const skin = std(0x2f4a3c, { roughness: 0.35, metalness: 0.2 }), band = std(0xc79a3a, { roughness: 0.3, metalness: 0.7 });
  const cells = Array.from({ length: 6 }, (_, i) => {
    const cell = new THREE.Group();
    const turned = (r: number, h: number, m: THREE.Material, z: number) => (put(cell, can(r, h).rotateX(Math.PI / 2), m, 0, 0, z));
    turned(0.019, 0.07, skin, 0.012), turned(0.0192, 0.024, band, -0.035), turned(0.007, 0.006, steel, -0.05);
    cell.position.set(-0.115 + i * 0.046, 0.032, 0);
    // Every second cell lies the other way round, as in a real tray, so that their voltages add up.
    cell.rotation.y = i % 2 ? Math.PI : 0;
    tray.add(cell);
    return cell;
  });
  const post = (at: THREE.Vector3, cap: THREE.Material) => (put(scene, can(0.008, 0.018), brass, at.x, Y + 0.009, at.z), put(scene, can(0.0085, 0.01), cap, at.x, Y + 0.026, at.z));
  post(PLUS, red), post(MINUS, black);

  // The switch: a copper blade that closes the gap.
  put(scene, new THREE.BoxGeometry(0.16, 0.014, 0.05), std(0x5a3a24, { roughness: 0.6 }), -0.075, Y + 0.007, -0.15);
  for (const at of [S1, S2]) put(scene, new THREE.BoxGeometry(0.01, 0.026, 0.02), brass, at.x, Y + 0.025, at.z);
  const blade = new THREE.Group();
  blade.position.set(S1.x, Y + 0.032, S1.z);
  put(blade, new THREE.BoxGeometry(0.125, 0.005, 0.012), std(0xb4683c, { metalness: 0.9, roughness: 0.3 }), 0.0625, 0, 0);
  put(blade, can(0.007, 0.035).rotateZ(Math.PI / 2), black, 0.142, 0, 0);
  scene.add(blade);

  // The meter, with a display that is drawn anew when its number changes.
  const meter = new THREE.Group();
  meter.position.set(0, Y + 0.028, 0.18);
  meter.rotation.x = 0.35;
  scene.add(meter);
  put(meter, new THREE.BoxGeometry(0.19, 0.04, 0.12), std(0xc79a25, { roughness: 0.6 }));
  put(meter, new THREE.BoxGeometry(0.172, 0.006, 0.104), black, 0, 0.02, 0);
  const paper = document.createElement("canvas");
  paper.width = 512;
  paper.height = 256;
  const picture = stage.keep(new THREE.CanvasTexture(paper));
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 4;
  const face = put(meter, new THREE.PlaneGeometry(0.156, 0.078).rotateX(-Math.PI / 2), stage.keep(new THREE.MeshStandardMaterial({ map: picture, emissiveMap: picture, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.3 })), 0, 0.0236, 0);
  face.castShadow = false;
  let written = "";
  const write = (text: string) => {
    if (text === written) return;
    written = text;
    const c = paper.getContext("2d")!;
    c.fillStyle = "#aebf9c";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#12170f";
    c.font = "bold 150px ui-monospace, Consolas, monospace";
    c.textAlign = "right";
    c.textBaseline = "middle";
    c.fillText(text, 380, 136);
    c.font = "bold 96px ui-monospace, Consolas, monospace";
    c.fillText("A", 476, 150);
    picture.needsUpdate = true;
  };
  write("0.00");

  // The lamps. The wire inside is a real coil, and its light falls on the bench.
  const helix = new (class extends THREE.Curve<THREE.Vector3> {
    getPoint(t: number, to = new THREE.Vector3()) {
      const a = t * Math.PI * 2 * 9;
      return to.set((t - 0.5) * 0.032, Math.cos(a) * 0.0032 + Math.sin(t * Math.PI) * 0.006, Math.sin(a) * 0.0032);
    }
  })();
  const coil = new THREE.TubeGeometry(helix, 260, 0.0006, 6);
  const glass = stage.keep(new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.02, metalness: 0, clearcoat: 1, depthWrite: false }));
  const lamps = [0, 1].map(() => {
    const lamp = new THREE.Group();
    put(lamp, can(0.036, 0.016, 0.033), black, 0, 0.008, 0);
    put(lamp, can(0.015, 0.026), brass, 0, 0.029, 0);
    for (const x of [-ENDS, ENDS]) put(lamp, can(0.006, 0.016), brass, x, 0.012, 0);
    const bulb = put(lamp, new THREE.LatheGeometry([[0.0135, 0], [0.015, 0.012], [0.026, 0.03], [0.034, 0.05], [0.032, 0.068], [0.02, 0.082], [0.0001, 0.087]].map(([r, y]) => new THREE.Vector2(r, y)), 40), glass, 0, 0.041, 0);
    bulb.castShadow = false;
    bulb.renderOrder = 3;
    for (const x of [-0.016, 0.016]) put(lamp, can(0.0007, 0.042), steel, x, 0.062, 0);
    const wire = std(0x4a4038, { metalness: 0.7, roughness: 0.5, emissive: 0xff7a2a, emissiveIntensity: 0 });
    put(lamp, coil, wire, 0, 0.084, 0).castShadow = false;
    const light = new THREE.PointLight(0xffa860, 0, 1.6, 2);
    light.position.y = 0.09;
    lamp.add(light);
    scene.add(lamp);
    return { lamp, wire, light };
  });

  // The wires of the three circuits. `share` is the part of the current that takes this way.
  const insulated = { red: std(0xa52418, { roughness: 0.42 }), black: std(0x1c1d20, { roughness: 0.42 }) };
  const end = ([x, z]: [number, number], side: -1 | 1) => V(x + side * ENDS, L, z);
  const run = (points: THREE.Vector3[]) => new THREE.CatmullRomCurve3(points, false, "centripetal");
  const lane = 0.006;
  const low = (x: number, z: number) => V(x, Y + lane, z);
  type Line = { curve: THREE.CatmullRomCurve3; share: number; colour: "red" | "black" };
  const home: Line = { curve: run([M1, low(-0.16, 0.16), low(-0.21, 0.09), MINUS]), share: 1, colour: "black" };
  const out: Line = { curve: run([PLUS, low(-0.22, -0.1), low(-0.18, -0.145), S1]), share: 1, colour: "red" };
  const [one] = LAMPS.one, [r1, r2] = LAMPS.row, [p1, p2] = LAMPS.side;
  const [N1, N2] = [V(0.24, L, -0.06), V(0.56, L, -0.06)];
  const lines: Record<Way, Line[]> = {
    one: [out, { curve: run([S2, low(0.1, -0.13), low(0.27, -0.05), end(one, -1)]), share: 1, colour: "red" }, { curve: run([end(one, 1), low(0.52, 0.02), low(0.46, 0.14), low(0.24, 0.18), M2]), share: 1, colour: "black" }, home],
    row: [out, { curve: run([S2, low(0.08, -0.145), low(0.18, -0.11), end(r1, -1)]), share: 1, colour: "red" }, { curve: run([end(r1, 1), low(0.38, -0.085), low(0.44, -0.085), end(r2, -1)]), share: 1, colour: "red" }, { curve: run([end(r2, 1), low(0.63, -0.04), low(0.58, 0.12), low(0.32, 0.18), M2]), share: 1, colour: "black" }, home],
    side: [out, { curve: run([S2, low(0.08, -0.14), low(0.17, -0.08), N1]), share: 1, colour: "red" }, { curve: run([N1, low(0.29, -0.13), end(p1, -1)]), share: 0.5, colour: "red" }, { curve: run([N1, low(0.29, 0.01), end(p2, -1)]), share: 0.5, colour: "red" }, { curve: run([end(p1, 1), low(0.51, -0.13), N2]), share: 0.5, colour: "black" }, { curve: run([end(p2, 1), low(0.51, 0.01), N2]), share: 0.5, colour: "black" }, { curve: run([N2, low(0.6, 0.04), low(0.52, 0.16), low(0.28, 0.19), M2]), share: 1, colour: "black" }, home],
  };
  const nets = Object.fromEntries((Object.keys(lines) as Way[]).map((way) => {
    const net = new THREE.Group();
    // Through the lamp and the switch the current goes on, but only the wires carry beads.
    for (const { curve, colour } of lines[way]) put(net, new THREE.TubeGeometry(curve, 48, 0.0034, 10), insulated[colour]);
    if (way === "side") for (const at of [N1, N2]) put(net, can(0.013, 0.02), brass, at.x, Y + 0.01, at.z);
    scene.add(net);
    return [way, net];
  })) as Record<Way, THREE.Group>;
  for (const [x, cap] of [[M1, black], [M2, red]] as const) put(scene, can(0.007, 0.02), cap, x.x, Y + 0.012, x.z);
  const GAP = 0.05;
  const beads = stage.keep(new THREE.InstancedMesh(new THREE.SphereGeometry(0.0062, 12, 8), std(0xffe9a8, { emissive: 0xffc64a, emissiveIntensity: 2.4 }), 120));
  beads.frustumCulled = false;
  scene.add(beads);

  const quill = new Quill(stage);
  let now = { way: "one" as Way, cells: 3, on: false };
  let lit = 0;
  let way = 0;
  const at = new THREE.Matrix4();
  const cold = new THREE.Color(0xff3a08), hot = new THREE.Color(0xffc27a);
  return {
    set: (next, count, on) => {
      now = { way: next, cells: count, on };
      cells.forEach((cell, i) => void (cell.visible = i < count));
      (Object.keys(nets) as Way[]).forEach((w) => void (nets[w].visible = w === next));
      lamps.forEach(({ lamp }, i) => {
        const place = LAMPS[next][i];
        lamp.visible = Boolean(place);
        if (place) lamp.position.set(place[0], Y, place[1]);
      });
    },
    phi: (wish) => quill.set(wish),
    frame: (dt) => {
      const goal = now.on ? 1 : 0;
      lit = stage.reduced ? goal : Math.abs(goal - lit) < 0.01 ? goal : lit + (goal - lit) * (1 - Math.exp(-dt * 9));
      blade.rotation.z = (1 - lit) * 0.7;
      const m = measure(now.way, now.cells);
      write((now.on ? m.amps : 0).toFixed(2));
      // More power, more light. The curve is chosen so that weak lamps can still be told apart.
      const glow = lit * (m.lampWatts / 8.1) ** 0.62;
      for (const { wire, light } of lamps) {
        wire.emissive.copy(cold).lerp(hot, glow);
        wire.emissiveIntensity = glow * 34;
        light.intensity = glow * 0.55;
      }
      way += dt * m.amps * 0.16 * lit;
      let k = 0;
      if (now.on) for (const { curve, share } of lines[now.way]) {
        const long = curve.getLength();
        const count = Math.max(1, Math.round(long / GAP));
        for (let i = 0; i < count && k < 120; i++) {
          const p = curve.getPointAt((i / count + (way * share) / long) % 1);
          beads.setMatrixAt(k++, at.makeTranslation(p.x, p.y + 0.001, p.z));
        }
      }
      beads.count = k;
      beads.instanceMatrix.needsUpdate = true;
      stage.aimSun(V(-0.5, 1, 0.45).normalize(), V(0.05, 0.95, 0), 0.9);
      quill.frame({ side: "left", beside: V(-0.42, 1.12, -0.12), above: V(-0.4, 1.02, -0.1), small: true, eyes: V(now.on ? 0.4 : 0, 1, 0) });
      return (now.on && !stage.reduced) || lit !== goal;
    },
    shot: () => {
      const back = stage.fit(1.24, 0.62, 38);
      return { from: V(0.05, 1 + back * 0.55, 0.03 + back * 0.84), to: V(0.05, 1, -0.02), fov: 38, soft: 5, grip: 3 };
    },
  };
}
