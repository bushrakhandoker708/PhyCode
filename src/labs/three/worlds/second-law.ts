import * as THREE from "three";
import { PULL_ROOM } from "../../physics.ts";
import { Arrow, CORAL, materialsOf, PALE, SAGE, shade } from "../props.ts";
import { Quill } from "../quill.ts";
import type { Shot } from "../stage.ts";
import type { Look, MakeWorld } from "../world.ts";
import { hall } from "./hall.ts";

/**
 * The cargo hall. A winch pulls a light platform along +X with one steady force, and the force meter in the cable shows it.
 * The platform is 1 kg and the boxes carry their mass, so what you see is the mass in the equation. Friction is left out.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DECK = 0.2;
const PULL = 0.17;
const WINCH = 16.4;
/** Where the track ends: two rubber pads, with the rope between them. */
const STOP = PULL_ROOM;
const BLINK = 0.25;
/** The camera cannot stand further from the platform than this without leaving the hall. */
const ROOM = 7.8;

/** Places on the deck: four stacks of large boxes, then the 5 kg box and the small ones on what is left. */
const load = (mass: number) => {
  let left = Math.round(mass) - 1;
  const tens = Math.floor(left / 10);
  left -= tens * 10;
  return { tens, fives: Math.floor(left / 5), ones: left % 5 };
};

export const secondLaw: MakeWorld = async (stage, tell) => {
  const { scene } = stage;
  const [parts] = await Promise.all([stage.model("/labs/platform.glb"), hall(stage, { set: "cargo", floor: "cargo-floor", from: -28, bays: 8, width: 48, start: -28 })]);
  for (const m of materialsOf(parts)) if (m.name === "ply") m.color.set(0x7d6142);
  const part = (name: string) => parts.getObjectByName(name)!;
  const [platform, meter, winch, drum] = ["dolly", "meter", "winch", "drum"].map(part);
  const wheels = [1, 2, 3, 4].map((i) => part(`caster_${i}`));
  scene.add(parts);
  winch.position.x = WINCH;
  const rig = new THREE.Group();
  const under = shade(stage, 1.35, 0.85, 0.72);
  under.position.set(-0.62, 0.012, 0);
  rig.add(platform, under);
  scene.add(rig, meter);

  const kinds = { ten: part("box_10"), five: part("box_5"), one: part("box_1") };
  const boxes = { ten: [] as THREE.Object3D[], five: [] as THREE.Object3D[], one: [] as THREE.Object3D[] };
  for (const [kind, count] of [["ten", 4], ["five", 1], ["one", 4]] as const) {
    for (let i = 0; i < count; i++) boxes[kind].push(kinds[kind].clone());
    rig.add(...boxes[kind]);
    kinds[kind].visible = false;
  }
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 8, 48).rotateZ(Math.PI / 2).translate(0.5, 0, 0), stage.keep(new THREE.MeshStandardMaterial({ color: 0x8d9194, metalness: 0.85, roughness: 0.4 })));
  const short = cable.clone();
  cable.castShadow = true;
  scene.add(cable, short);

  // Before the pull the rope hangs a little. This is only drawn.
  const straight = Float32Array.from(cable.geometry.attributes.position.array);
  let hangs = -1;
  const hang = (deep: number) => {
    if (deep === hangs) return;
    hangs = deep;
    const at = cable.geometry.attributes.position;
    for (let i = 0; i < at.count; i++) at.setY(i, straight[i * 3 + 1] - deep * 4 * straight[i * 3] * (1 - straight[i * 3]));
    at.needsUpdate = true;
  };
  cable.frustumCulled = false;
  // The end of the track. The run is calculated up to the pads. How they give way and how the load jolts is drawn, and more speed gives more of it.
  const [steel, rubber, warn] = [{ color: 0x8b8f92, metalness: 0.9, roughness: 0.4 }, { color: 0x1a1a1b, roughness: 0.9 }, { color: 0xd8a21f, roughness: 0.55 }].map((m) => stage.keep(new THREE.MeshStandardMaterial(m)));
  const block = (into: THREE.Object3D, w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(stage.keep(new THREE.BoxGeometry(w, h, d)), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    into.add(mesh);
  };
  const pads = [-0.27, 0.27].map((z) => {
    block(scene, 0.5, 0.02, 0.24, steel, STOP + 0.42, 0.01, z);
    block(scene, 0.09, 0.42, 0.2, warn, STOP + 0.3, 0.21, z);
    const brace = new THREE.Group();
    brace.position.set(STOP + 0.45, 0.17, z);
    brace.rotation.z = 0.85;
    block(brace, 0.06, 0.4, 0.08, steel, 0, 0, 0);
    scene.add(brace);
    // The pad gets shorter towards the post when it is pressed.
    const pad = new THREE.Group();
    pad.position.set(STOP + 0.255, 0.19, z);
    for (let i = 0; i < 3; i++) block(pad, 0.066, 0.17, 0.17, i % 2 ? steel : rubber, -0.04 - i * 0.08, 0, 0);
    scene.add(pad);
    return pad;
  });
  const puff = document.createElement("canvas");
  puff.width = puff.height = 64;
  const ink = puff.getContext("2d")!;
  const round = ink.createRadialGradient(32, 32, 2, 32, 32, 32);
  round.addColorStop(0, "rgba(255,255,255,0.5)");
  round.addColorStop(1, "rgba(255,255,255,0)");
  ink.fillStyle = round;
  ink.fillRect(0, 0, 64, 64);
  const cloud = stage.keep(new THREE.PointsMaterial({ color: 0xb9ad97, map: stage.keep(new THREE.CanvasTexture(puff)), transparent: true, depthWrite: false, size: 0.3, opacity: 0 }));
  const ways = Array.from({ length: 26 }, (_, i) => V(Math.sin(i * 2.4) * 0.45 - 0.1, 0.05 + ((i * 7) % 10) * 0.032, Math.cos(i * 2.4) * 0.5));
  const dust = new THREE.Points(stage.keep(new THREE.BufferGeometry().setFromPoints(ways)), cloud);
  dust.frustumCulled = false;
  dust.visible = false;
  scene.add(dust);
  let hitAt: number | null = null;
  const JOLT = 1.1;
  /** All that the stop moves, `s` seconds after the platform touched the pads with the speed v. Its shape is drawn. */
  const jolt = (s: number, v: number) => {
    const hard = Math.min(1, v / 13);
    const deep = 0.035 + 0.13 * hard;
    // In quickly, back slowly, and a little pressed at the end, because the winch still pulls.
    const press = s < 0.06 ? deep * Math.sin((s / 0.06) * (Math.PI / 2)) : 0.02 + (deep - 0.02) * Math.exp(-(s - 0.06) * 9);
    const rock = Math.abs(Math.sin(Math.min(s, JOLT) * 8.5)) * Math.exp(-3.6 * s) * hard;
    for (const pad of pads) pad.scale.x = 1 - press / 0.255;
    rig.position.x += press;
    rig.rotation.z = -0.24 * rock;
    [...boxes.ten, ...boxes.five, ...boxes.one].forEach((box, i) => {
      box.position.y = box.userData.y + (0.14 + (i % 3) * 0.03) * rock;
      box.rotation.z = -(0.2 + (i % 2) * 0.12) * rock;
    });
    dust.visible = s < JOLT;
    dust.position.set(STOP + 0.1, 0.03, 0);
    dust.scale.setScalar(0.5 + 1.3 * Math.sqrt(s));
    cloud.opacity = 0.75 * hard * Math.max(0, 1 - s / JOLT);
  };
  const calm = () => {
    for (const pad of pads) pad.scale.x = 1;
    for (const box of [...boxes.ten, ...boxes.five, ...boxes.one]) box.position.y = box.userData.y, (box.rotation.z = 0);
    dust.visible = false;
  };

  const quill = new Quill(stage);
  let was = 0;

  // A chalk mark every quarter of a second: the gaps grow because the speed does.
  const chalk = [0xe9e4d3, SAGE].map((color, k) => {
    const marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.035, k ? 0.16 : 0.3).rotateX(-Math.PI / 2), stage.keep(new THREE.MeshStandardMaterial({ color, roughness: 0.95, transparent: true, opacity: k ? 0.7 : 0.9, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })), 25);
    marks.frustumCulled = false;
    marks.receiveShadow = true;
    scene.add(stage.keep(marks));
    return marks;
  });
  const mark = (mesh: THREE.InstancedMesh, xs: number[], z: number) => {
    xs.forEach((x, i) => mesh.setMatrixAt(i, new THREE.Matrix4().setPosition(x, 0.006, z)));
    mesh.count = xs.length;
    mesh.instanceMatrix.needsUpdate = true;
  };
  /** 12 cm for one m/s². A very strong push would leave the picture, so its arrow ends there and the label says so. */
  const MOST = 18;
  const long = (a: number) => Math.min(MOST, a) * 0.12;
  const arrows = { f: new Arrow(stage, PALE, 0.02, true), a: new Arrow(stage, CORAL, 0.02, true) };
  scene.add(arrows.f.group, arrows.a.group);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1, 0.9).translate(-0.65, 0.5, 0), new THREE.MeshBasicMaterial({ visible: false }));
  rig.add(grip);

  /** About the middle of the platform and its load. */
  const heart = (x: number) => V(x - 0.6, load(look!.values.m).tens > 0 ? 0.36 : 0.26, 0);
  let look: Look | null = null;
  let from = { F: 0, m: 0, way: "" };
  stage.handles = [
    {
      targets: () => [grip],
      cursor: "grab",
      start: () => void (from = { F: look!.values.F, m: look!.values.m, way: "" }),
      move: (dx, dy) => {
        if (!from.way && Math.hypot(dx, dy) > 7) from.way = Math.abs(dx) > Math.abs(dy) ? "F" : "m";
        // Along the cable: the force, where it is free. Lift for more load.
        if (from.way === "F") tell.change("F", from.F + dx * 0.25);
        if (from.way === "m") tell.change("m", from.m - dy * 0.12);
      },
    },
  ];
  const times = (length: number, until: number) => Array.from({ length: 25 }, (_, i) => i * BLINK).filter((t) => t <= Math.min(length, until) + 1e-9);
  return {
    set: (next) => {
      look = next;
      quill.set(next.quill);
      const { tens, fives, ones } = load(next.values.m);
      const spots: [number, number][] = [[-0.98, -0.17], [-0.98, 0.17], [-0.58, -0.17], [-0.58, 0.17]];
      boxes.ten.forEach((b, i) => ((b.visible = i < tens), b.position.set(spots[i][0], DECK, spots[i][1])));
      boxes.five.forEach((b) => ((b.visible = fives > 0), b.position.set(-0.24, DECK, -0.17)));
      boxes.one.forEach((b, i) => ((b.visible = i < ones), b.position.set(i % 2 ? -0.16 : -0.34, DECK + (i > 1 ? 0.12 : 0), 0.19)));
      for (const box of [...boxes.ten, ...boxes.five, ...boxes.one]) box.userData.y = box.position.y;
      const last = next.before[0];
      mark(chalk[1], last ? times(last.length, 99).map((t) => last.at(t).x) : [], 0.78);
    },
    frame: (t, playing) => {
      if (!look) return false;
      const { run, values } = look;
      const f = run.at(t);
      rig.position.x = f.x;
      // The rope goes tight, and the load rocks once. Both are drawn, the way is calculated.
      hang(0.12 * Math.max(0, 1 - t / 0.12));
      rig.rotation.z = Math.min(0.014, run.result * 0.0016) * Math.exp(-5 * t) * Math.sin(16 * t);
      const there = f.x >= STOP - 1e-6;
      if (!there) hitAt = null;
      else hitAt ??= stage.reduced || was < t - 0.3 ? -Infinity : performance.now();
      const since = there ? Math.min(JOLT, (performance.now() - hitAt!) / 1000) : 0;
      if (there) jolt(since, f.vx);
      else calm();
      for (const wheel of wheels) wheel.rotation.z = -f.x / 0.062;
      drum.rotation.z = -f.x / 0.055;
      meter.position.x = f.x;
      cable.position.set(f.x + 0.3, PULL, 0);
      cable.scale.x = Math.max(0.01, WINCH + 0.2 - f.x - 0.3);
      short.position.set(f.x + 0.03, PULL, 0);
      short.scale.x = 0.08;
      mark(chalk[0], t > 0 ? times(run.length, t).map((q) => run.at(q).x) : [], 0.55);
      if (look.arrows) {
        // The pull starts where the cable holds the platform.
        arrows.f.set(V(f.x + 0.03, PULL, 0), V(values.F * 0.016, 0, 0));
        // The acceleration is the answer, so its arrow waits until the student may see it.
        if (look.open) arrows.a.set(heart(f.x), V(long(run.result), 0, 0));
        else arrows.a.hide();
      } else Object.values(arrows).forEach((a) => a.hide());
      stage.aimSun(V(-0.35, 1, 0.55).normalize(), V(f.x - 0.4, 0.3, 0), 2.6);
      const cut = was - t > 0.3;
      was = t;
      // On a phone the floor at the lower right is free.
      quill.frame({ side: stage.upright || there ? "right" : "left", low: !there, beside: V(f.x - 0.6, 0.5, there && stage.upright ? 0.7 : -0.5), eyes: V(f.x - 0.5, 0.35, 0), above: V(f.x - 1.1, 1.15, 0), ground: true, cut });
      return playing || (there && since < JOLT);
    },
    shot: (t, playing): Shot => {
      const { run } = look!;
      const f = run.at(t);
      const { upright } = stage;
      const id = look!.camera === "auto" ? (t === 0 || (t < 0.08 && playing) ? "start" : t >= run.length ? "end" : "follow") : look!.camera;
      if (id === "start") return { from: V(f.x - (upright ? 2.9 : 2.5), upright ? 1.45 : 1.05, upright ? 1.5 : 1.75), to: V(f.x + 0.35, 0.24, -0.1), fov: upright ? 56 : 44, soft: 1, grip: 4 };
      if (id === "follow") return { from: V(f.x - 1.6, 1.0, upright ? 2.9 : 2.3), to: V(f.x + 0.1, 0.26, 0), fov: upright ? 54 : 46, grip: 11 };
      // It stays close at the end too, and the winch comes into the picture.
      if (id === "end") return { from: V(f.x - 0.9, 0.95, upright ? 3 : 2.5), to: V(f.x - 0.1, 0.36, 0), fov: upright ? 54 : 46, soft: 1, grip: 3 };
      if (id === "above") return { from: V(f.x - 0.6, stage.fit(3, 2.4, 42) + 0.6, 0.5), to: V(f.x - 0.1, 0, 0), fov: 42, grip: 6 };
      // From the side, wide enough for the whole row of marks. The wall is near, so a long row gets a wider lens, and past that only its end. A phone shows the platform and the last marks.
      const wide = upright ? 2.3 : Math.max(2.4, f.x + 1.8);
      const { back, fov, share } = stage.inside(wide, 1.2, ROOM);
      const at = f.x + 0.4 - (wide / 2) * share;
      return { from: V(at - back * 0.25, 0.7 + back * 0.32, back * 0.92), to: V(at, 0.35, 0), fov, soft: 1, grip: 3 };
    },
    labels: () => {
      const { values, run, arrows: on, open } = look!;
      const x = rig.position.x;
      const middle = heart(x);
      return [
        { id: "force", text: on ? `Force ${values.F} N` : `${values.F} N`, at: on ? V(x + values.F * 0.016 + 0.24, PULL, 0) : V(x + 0.2, DECK + 0.13, 0), tone: on ? ("plain" as const) : ("gold" as const) },
        ...(on && open ? [{ id: "acceleration", text: `Acceleration ${Number(run.result.toPrecision(3))} m/s²${run.result > MOST ? ", arrow cut short" : ""}`, at: middle.add(V(long(run.result) + 0.2, 0.12, 0)) }] : []),
        { id: "mass", text: `${values.m} kg in all`, at: V(x - 1.05, 1.08, 0) },
      ];
    },
  };
};
