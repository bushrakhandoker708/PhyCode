import * as THREE from "three";
import { CRUSH_FORCE, RUN_UP } from "../../physics.ts";
import { Arrow, CORAL, dress, GOLD, materialsOf, PALE, painted, placed, repeat, shade, SAGE } from "../props.ts";
import type { Shot } from "../stage.ts";
import type { Label, Look, MakeWorld } from "../world.ts";
import { Debris } from "./debris.ts";
import { hall } from "./hall.ts";

/**
 * The crash laboratory. The cart rolls along +X on rails and its nose meets the absorber at x = 0.
 * The absorber pushes back with one steady force, so the crushed depth measures the energy: the scale beside it is in joules.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const RAIL = 0.9;
const SCALE = { y: 1.075, z: 0.235 };
const COMB = 2.2;
const depth = (joule: number) => joule / CRUSH_FORCE;

export const kineticEnergy: MakeWorld = async (stage, tell) => {
  const { scene } = stage;
  const [rig] = await Promise.all([stage.model("/labs/crash.glb"), hall(stage, { set: "workshop", floor: "crash-floor", from: -54, bays: 11, width: 72, start: -56 })]);
  await dress(stage, rig);
  for (const m of materialsOf(rig)) {
    // Brushed bar, not floor plate.
    if (m.name === "aluminium" || m.name === "steel") Object.assign(m, { roughnessMap: null, roughness: m.name === "steel" ? 0.34 : 0.44 });
  }

  const part = (name: string) => rig.getObjectByName(name)!;
  const [track, cart, comb, crumple, five, one] = ["track", "cart", "absorber", "crumple", "plate_5", "plate_1"].map(part);
  scene.add(repeat(stage, track, Array.from({ length: 18 }, (_, i) => placed(-2 * i, 0, 0)), { shadow: true }));
  track.removeFromParent();
  scene.add(rig);
  const gate = part("gate");
  gate.position.x = -0.75;
  cart.position.y = RAIL;

  // The dark under the cart, on the bed between the rails.
  const under = shade(stage, 0.62, 0.36, 0.75);
  under.position.y = RAIL - 0.078;
  scene.add(under);

  // Weights on the deck, at their true size.
  const pile = { five: [] as THREE.Object3D[], one: [] as THREE.Object3D[] };
  for (let i = 0; i < 9; i++) pile.five.push(five.clone());
  for (let i = 0; i < 4; i++) pile.one.push(one.clone());
  for (const plate of [...pile.five, ...pile.one]) cart.add(plate);
  five.visible = one.visible = false;

  // The honeycomb disappears where it is folded.
  stage.renderer.localClippingEnabled = true;
  const cut = new THREE.Plane(V(1, 0, 0), 0);
  comb.traverse((item) => {
    const mesh = item as THREE.Mesh;
    if (!mesh.isMesh) return;
    const paint = stage.keep((mesh.material as THREE.MeshStandardMaterial).clone());
    paint.color.set(0xb9bcbd);
    paint.metalness = 0.55;
    paint.roughness = 0.45;
    paint.roughnessMap = null;
    paint.side = THREE.DoubleSide;
    paint.clippingPlanes = [cut];
    mesh.material = paint;
  });

  // The energy scale: one centimetre of crushed absorber is 50 J.
  const board = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.075, 0.006), stage.keep(new THREE.MeshStandardMaterial({ color: 0x202016, roughness: 0.55 })));
  plate.position.set(1.06, 0, 0);
  plate.castShadow = true;
  board.add(plate);
  const white = stage.keep(new THREE.MeshStandardMaterial({ color: 0xf2efe2, roughness: 0.6 }));
  const ticks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), white, 201);
  for (let i = 0; i <= 200; i++) {
    const tall = i % 20 === 0 ? 0.03 : i % 10 === 0 ? 0.022 : 0.012;
    ticks.setMatrixAt(i, new THREE.Matrix4().makeScale(i % 10 ? 0.0012 : 0.0022, tall, 1).setPosition(i / 100, 0.036 - tall / 2, 0.0036));
  }
  board.add(stage.keep(ticks));
  for (let joule = 0; joule <= 10000; joule += joule < 2000 ? 250 : 500) {
    const words = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.02), new THREE.MeshStandardMaterial({ map: painted(stage, joule ? `${joule}` : "0 J", { size: 64, wide: 2.5 }), transparent: true, roughness: 0.6 }));
    words.position.set(depth(joule), -0.018, 0.0037);
    board.add(words);
  }
  board.position.set(0, SCALE.y - 0.14, SCALE.z);
  scene.add(board);

  const steel = stage.keep(new THREE.MeshStandardMaterial({ color: 0xc9ccce, metalness: 0.9, roughness: 0.35 }));
  const pointer = (colour: number, tall: number) => {
    const group = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, tall, 10).translate(0, tall / 2, 0), steel);
    const flag = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, tall), new THREE.Vector2(0, tall - 0.04), new THREE.Vector2(0.055, tall - 0.02)])), new THREE.MeshStandardMaterial({ color: colour, side: THREE.DoubleSide, roughness: 0.6 }));
    rod.castShadow = flag.castShadow = true;
    group.add(rod, flag);
    group.position.set(0, board.position.y + 0.037, SCALE.z);
    group.visible = false;
    scene.add(group);
    return group;
  };
  const goal = pointer(0xd0472b, 0.26);
  const band = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.075), new THREE.MeshStandardMaterial({ color: 0xd0472b, transparent: true, opacity: 0.55, roughness: 0.7 }));
  band.position.set(0, board.position.y, SCALE.z + 0.0042);
  scene.add(band);
  const guess = pointer(0xe2b943, 0.17);
  const guessGrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.12), new THREE.MeshBasicMaterial({ visible: false }));
  scene.add(guessGrip);
  const older = [0.95, 0.6, 0.35].map((opacity) => {
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.004, 0.09), new THREE.MeshBasicMaterial({ color: SAGE, transparent: true, opacity }));
    mark.position.set(0, board.position.y, SCALE.z + 0.005);
    scene.add(mark);
    return mark;
  });
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.42).translate(-0.27, 0.14, 0), new THREE.MeshBasicMaterial({ visible: false }));
  cart.add(grip);
  const arrows = { v: new Arrow(stage, GOLD, 0.012, true), f: new Arrow(stage, PALE, 0.012, true) };
  scene.add(arrows.v.group, arrows.f.group);

  // What a hit does besides the crushing: only for the eye. The depth and the energy come from the run.
  const debris = new Debris(stage, RAIL - 0.07);
  let hit = { age: -1, power: 0 };
  let last = 0;
  const plates = () => [...pile.five, ...pile.one].filter((p) => p.visible);

  let look: Look | null = null;
  let from = { m: 0, v: 0, way: "" };
  stage.handles = [
    {
      targets: () => [grip],
      cursor: "grab",
      start: () => void (from = { m: look!.values.m, v: look!.values.v, way: "" }),
      move: (dx, dy) => {
        if (!from.way && Math.hypot(dx, dy) > 7) from.way = Math.abs(dx) > Math.abs(dy) ? "v" : "m";
        // Pull the cart back for more speed, lift for more mass.
        if (from.way === "v") tell.change("v", from.v - dx * 0.04);
        if (from.way === "m") tell.change("m", from.m - dy * 0.12);
      },
    },
    {
      targets: () => (guessGrip.visible ? [guessGrip] : []),
      cursor: "ew-resize",
      move: (_x, _y, ray) => {
        const p = ray.intersectPlane(new THREE.Plane(V(0, 0, 1), -SCALE.z), V(0, 0, 0));
        if (p) tell.guess(p.x * CRUSH_FORCE);
      },
    },
  ];

  return {
    set: (next) => {
      look = next;
      const load = Math.round(next.values.m) - 1;
      const [fives, ones] = [Math.floor(load / 5), load % 5];
      pile.five.forEach((p, i) => ((p.visible = i < fives), p.position.set(-0.28, (p.userData.y = 0.101 + i * 0.01235), 0)));
      pile.one.forEach((p, i) => ((p.visible = i < ones), p.position.set(-0.28, (p.userData.y = 0.101 + fives * 0.01235 + i * 0.0086), 0)));
      goal.visible = band.visible = next.goal !== null;
      goal.position.x = band.position.x = depth(next.goal ?? 0);
      band.scale.x = Math.max(0.004, depth(next.within) * 2);
      guess.visible = guessGrip.visible = next.guess !== null;
      guess.position.x = Math.min(2.12, Math.max(-0.02, depth(next.guess ?? 0)));
      guessGrip.position.set(guess.position.x, SCALE.y, SCALE.z);
      older.forEach((mark, i) => {
        mark.visible = Boolean(next.before[i]);
        if (next.before[i]) mark.position.x = depth(next.before[i].result);
      });
    },
    frame: (t, playing, dt) => {
      if (!look) return false;
      const f = look.run.at(t);
      cart.position.x = f.x;
      under.position.x = f.x - 0.27;
      for (const wheel of ["wheel_front", "wheel_back"]) cart.getObjectByName(wheel)!.rotation.z = -f.x / 0.034;
      const folded = Math.min(f.crushed / 3, COMB - f.crushed);
      cut.constant = -(f.crushed + folded);
      crumple.visible = f.crushed > 0.0005;
      crumple.position.x = f.crushed;
      crumple.scale.x = Math.max(0.001, folded);
      if (look.arrows && t < look.run.length) {
        // The speed belongs to the middle of the cart. The absorber pushes on its nose.
        arrows.v.set(V(f.x - 0.27, RAIL + 0.08, 0), V(f.vx * 0.06, 0, 0));
        if (f.crushed > 0) arrows.f.set(V(f.x, RAIL + 0.02, 0), V(-0.4, 0, 0));
        else arrows.f.hide();
      } else Object.values(arrows).forEach((a) => a.hide());
      // The rails have joints, and a light cart rattles more than a heavy one.
      const { m, v } = look.values;
      const light = 1 / Math.sqrt(m);
      const rolling = playing && f.crushed === 0 && !stage.reduced ? Math.min(1, v / 10) * light : 0;
      const beat = f.x * 38;
      cart.position.y = RAIL + rolling * 0.0022 * Math.abs(Math.sin(beat) * Math.sin(beat * 0.37));
      cart.rotation.z = rolling * 0.0035 * Math.sin(beat * 0.61);
      // From the touch on, the effects have a time of their own: true speed at first, slow in the replay.
      const touched = f.crushed > 0;
      if (!touched || t < last - 1e-6) {
        if (hit.age >= 0) debris.clear();
        hit = { age: -1, power: 0 };
      }
      if (touched && hit.age < 0) {
        hit = { age: 0, power: Math.min(1, Math.sqrt(look.run.result / 3000)) };
        if (playing && !stage.reduced) {
          debris.burst(hit.power, v);
          stage.jolt = hit.power;
        } else hit.age = 9;
      }
      last = t;
      let busy = false;
      if (hit.age >= 0 && hit.age < 4) {
        const rate = playing && t < look.run.length && look.run.short ? Math.max(0.12, Math.min(1, look.run.short.rate * 8)) : 1;
        hit.age += dt * rate;
        busy = debris.step(dt * rate, f.crushed) || hit.age < 1.4;
        // The tail lifts and drops back, a little each time.
        const lift = hit.power * 0.055 * light * 2;
        cart.rotation.z -= Math.max(0, lift * Math.exp(-hit.age * 5) * Math.abs(Math.sin(hit.age * 13)));
      }
      // Loose plates hop and land again, the top ones higher.
      const loose = plates();
      loose.forEach((p, i) => {
        const up = hit.age < 0 || hit.age >= 4 ? 0 : hit.power * (0.25 + (0.75 * (i + 1)) / loose.length) * 0.85;
        const flight = (2 * up) / 9.81;
        const first = Math.max(0, up * hit.age - 4.905 * hit.age ** 2);
        const second = hit.age - flight > 0 ? Math.max(0, up * 0.3 * (hit.age - flight) - 4.905 * (hit.age - flight) ** 2) : 0;
        p.position.y = p.userData.y + (hit.age < 0 ? rolling * 0.0012 * Math.abs(Math.sin(beat * 0.9 + i)) : first + second);
        p.rotation.x = flight > 0 && hit.age < flight ? 0.05 * hit.power * Math.sin((hit.age / flight) * Math.PI) * (i % 2 ? 1 : -1) : 0;
      });
      // The folded sheet buckles in waves as it is pushed together.
      crumple.scale.y = 1 + 0.035 * Math.sin(f.crushed * 210) * Math.min(1, f.crushed * 40);
      crumple.scale.z = 1 + 0.03 * Math.sin(f.crushed * 170 + 1) * Math.min(1, f.crushed * 40);
      const near = stage.camera.position.x < -3;
      stage.aimSun(V(-0.45, 1, 0.62).normalize(), V(near ? f.x : 0.2, 0.8, 0), near ? 3.4 : 2.4);
      return playing || busy;
    },
    shot: (t, playing): Shot => {
      const { run, values, goal: aim, guess: expected, before } = look!;
      const f = run.at(t);
      const upright = stage.upright;
      const done = t >= run.length;
      const start = -values.v * RUN_UP;
      const id = look!.camera === "auto" ? (t === 0 || (t < 0.12 && playing) ? "aim" : done || f.x > -0.9 ? "crash" : "follow") : look!.camera;
      // The whole cart in front, and the absorber it will hit at the end of the rail.
      if (id === "aim") return upright ? { from: V(start - 2.7, 1.95, 0.75), to: V(start + 1.2, 0.95, 0.1), fov: 44, grip: 4 } : { from: V(start - 2.9, 1.75, 1.3), to: V(start + 1, 1.05, 0.22), fov: THREE.MathUtils.clamp(40 - (stage.room - 1) * 10, 30, 40), grip: 4 };
      if (id === "follow") return { from: V(f.x - 1.15, 1.3, upright ? 1.7 : 1.3), to: V(f.x + 0.35, 1.08, 0), fov: upright ? 56 : 46, grip: 14 };
      // Close to the scale, and only as wide as what is known already.
      const wide = Math.max(0.34, f.crushed, ...[aim, expected, ...before.map((r) => r.result)].map((e) => (e ? depth(e) : 0)));
      const back = Math.max(0.95, stage.fit(wide + 0.5, 0.5, 40));
      const middle = wide / 2 - 0.1;
      return { from: V(middle - back * 0.35, 1.02 + back * 0.42, back * 0.92), to: V(middle, 1.0, 0.08), fov: 40, soft: 3, grip: 5 };
    },
    labels: (t) => {
      const { run, goal: aim, guess: expected, open, names } = look!;
      const list: Label[] = [];
      // From far away the two marks are one spot, so they share one label.
      const far = aim !== null && expected !== null && stage.camera.position.distanceTo(V(depth(aim), board.position.y, SCALE.z)) > 3;
      if (far) return [{ id: "goal", text: names ? `${names.goal}. ${names.guess}` : `Target ${aim} J, your guess ${Number(expected!.toFixed(1))} J`, at: V(depth(aim!), board.position.y + 0.32, SCALE.z) }];
      if (aim !== null) list.push({ id: "goal", text: names?.goal ?? `Target ${aim} J`, at: V(depth(aim), board.position.y + 0.32, SCALE.z) });
      if (expected !== null) list.push({ id: "guess", text: names?.guess ?? `Your guess ${Number(expected.toFixed(1))} J`, at: V(guess.position.x, board.position.y + 0.22, SCALE.z), tone: "gold" });
      if (look!.arrows && hit.age >= 0 && hit.age < 4) list.push({ id: "bits", text: "Dust and bits: only for the look", at: V(run.at(t).crushed ?? 0, RAIL + 0.5, 0), tone: "faint" });
      if (open && !names && t >= run.length && run.result > 0) list.push({ id: "end", text: `${Number(run.result.toFixed(1))} J`, at: V(depth(run.result), board.position.y - 0.045, SCALE.z), tone: "gold" });
      return list;
    },
  };
};
