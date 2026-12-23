import * as THREE from "three";
import { CRUSH_FORCE, RUN_UP } from "../../physics.ts";
import { Arrow, CORAL, dress, GOLD, materialsOf, painted, placed, randomFrom, repeat, SAGE, varied } from "../props.ts";
import type { Shot } from "../stage.ts";
import type { Label, Look, MakeWorld } from "../world.ts";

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
  const [rig, hall, floor, box, shelves, crate, barrier] = await Promise.all([stage.model("/labs/crash.glb"), stage.model("/labs/hall.glb"), stage.surface("floor", 0.28, { metalness: 0, roughness: 0.62 }), stage.model("/labs/box.glb"), stage.model("/labs/shelves.glb"), stage.model("/labs/crate.glb"), stage.model("/labs/barrier.glb"), stage.light("/labs/hall.hdr", 0.5, 0.6)]);
  await Promise.all([dress(stage, rig), dress(stage, hall)]);
  scene.background = new THREE.Color(0x15160f);
  scene.fog = new THREE.Fog(0x4b4a3c, 25, 90);
  stage.exposure = 1.25;
  stage.sun.intensity = 3.4;
  stage.sun.color.set(0xffedd2);

  floor.color.setRGB(0.56, 0.6, 0.64);
  varied(floor, { patches: 0.2 });
  await Promise.all([stage.baked(floor, "/labs/crash-floor.webp", 22), ...materialsOf(hall).map((m) => stage.baked(m, "/labs/hall-light.webp", 0.4 * 22, true))]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(72, 19).rotateX(-Math.PI / 2).translate(-20, 0, 0), floor);
  ground.geometry.setAttribute("uv1", ground.geometry.attributes.uv.clone());
  ground.geometry.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 72, 0, 0, 19, 72, 19], 2));
  ground.receiveShadow = true;
  scene.add(ground, repeat(stage, hall, Array.from({ length: 11 }, (_, i) => placed(-54 + i * 6, 0, 0))));
  const wall = stage.keep(new THREE.MeshStandardMaterial({ color: 0xa3a292, roughness: 0.7 }));
  for (const x of [-54, 12]) {
    const end = new THREE.Mesh(new THREE.BoxGeometry(0.2, 8, 19), wall);
    end.position.set(x, 4, 0);
    end.receiveShadow = true;
    scene.add(end);
  }
  const yellow = stage.keep(new THREE.MeshStandardMaterial({ color: 0xd3a02a, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  for (const side of [-1, 1]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(60, 0.09).rotateX(-Math.PI / 2), yellow);
    line.position.set(-20, 0.004, side * 1.15);
    line.receiveShadow = true;
    scene.add(line);
  }

  // Stores along the walls: shelves with boxes, crates and barriers. They stand still, so each kind is one draw.
  const sized = (model: THREE.Object3D, height: number) => {
    const bounds = new THREE.Box3().setFromObject(model);
    const size = height / (bounds.max.y - bounds.min.y);
    const middle = bounds.getCenter(V(0, 0, 0));
    const holder = new THREE.Group();
    model.scale.multiplyScalar(size);
    model.position.set(-middle.x * size, -bounds.min.y * size, -middle.z * size);
    holder.add(model);
    return holder;
  };
  const random = randomFrom(21);
  const spots = { shelf: [] as THREE.Matrix4[], box: [] as THREE.Matrix4[], crate: [] as THREE.Matrix4[], barrier: [] as THREE.Matrix4[] };
  for (let x = -46; x < 9; x += 3.1) {
    if (random() < 0.62) spots.shelf.push(placed(x, 0, -8.1, 0));
    else {
      spots.crate.push(placed(x, 0, -7.6 + random() * 0.4, random() * 0.6));
      if (random() < 0.6) spots.crate.push(placed(x + 0.1, 0.8, -7.6, random() * 0.6));
      spots.box.push(placed(x + 1.15, 0, -7.5, random()), placed(x + 1.2, 0.42, -7.55, random()));
    }
    if (random() < 0.35) spots.box.push(placed(x + 0.4, 0, -6.6 + random() * 0.5, random() * 2));
    if (random() < 0.4) spots.crate.push(placed(x, 0, 7.4 + random() * 0.6, random() * 0.5));
  }
  for (let i = 0; i < 4; i++) spots.barrier.push(placed(4.4, 0, -3.3 + i * 2.1, Math.PI / 2));
  scene.add(repeat(stage, sized(shelves, 2.3), spots.shelf), repeat(stage, sized(box, 0.42), spots.box), repeat(stage, sized(crate, 0.8), spots.crate), repeat(stage, sized(barrier, 0.85), spots.barrier));

  const part = (name: string) => rig.getObjectByName(name)!;
  const [track, cart, comb, crumple, five, one] = ["track", "cart", "absorber", "crumple", "plate_5", "plate_1"].map(part);
  scene.add(repeat(stage, track, Array.from({ length: 18 }, (_, i) => placed(-2 * i, 0, 0)), { shadow: true }));
  track.removeFromParent();
  scene.add(rig);
  const gate = part("gate");
  gate.position.x = -0.75;
  cart.position.y = RAIL;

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
  const arrows = { v: new Arrow(stage, CORAL, 0.012), f: new Arrow(stage, GOLD, 0.012) };
  scene.add(arrows.v.group, arrows.f.group);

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
      pile.five.forEach((p, i) => ((p.visible = i < fives), p.position.set(-0.28, 0.101 + i * 0.01235, 0)));
      pile.one.forEach((p, i) => ((p.visible = i < ones), p.position.set(-0.28, 0.101 + fives * 0.01235 + i * 0.0086, 0)));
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
    frame: (t, playing) => {
      if (!look) return false;
      const f = look.run.at(t);
      cart.position.x = f.x;
      for (const wheel of ["wheel_front", "wheel_back"]) cart.getObjectByName(wheel)!.rotation.z = -f.x / 0.034;
      const folded = Math.min(f.crushed / 3, COMB - f.crushed);
      cut.constant = -(f.crushed + folded);
      crumple.visible = f.crushed > 0.0005;
      crumple.position.x = f.crushed;
      crumple.scale.x = Math.max(0.001, folded);
      if (look.arrows && t < look.run.length) {
        arrows.v.set(V(f.x - 0.27, RAIL + 0.42, 0), V(f.vx * 0.06, 0, 0));
        if (f.crushed > 0) arrows.f.set(V(f.x, RAIL + 0.24, 0), V(-0.4, 0, 0));
        else arrows.f.hide();
      } else Object.values(arrows).forEach((a) => a.hide());
      const near = stage.camera.position.x < -3;
      stage.aimSun(V(-0.45, 1, 0.62).normalize(), V(near ? f.x : 0.2, 0.8, 0), near ? 3.4 : 2.4);
      return playing;
    },
    shot: (t, playing): Shot => {
      const { run, values, goal: aim, guess: expected, before } = look!;
      const f = run.at(t);
      const upright = stage.upright;
      const done = t >= run.length;
      const start = -values.v * RUN_UP;
      const id = look!.camera === "auto" ? (t === 0 || (t < 0.12 && playing) ? "aim" : done || f.x > -0.9 ? "crash" : "follow") : look!.camera;
      if (id === "aim") return { from: V(start - (upright ? 1.9 : 1.6), 1.42, upright ? 0.7 : 1.05), to: V(start + 0.7, upright ? 1.0 : 1.12, -0.05), fov: upright ? 58 : 46, grip: 4 };
      if (id === "follow") return { from: V(f.x - 1.15, 1.3, upright ? 1.7 : 1.3), to: V(f.x + 0.35, 1.08, 0), fov: upright ? 56 : 46, grip: 14 };
      // Close to the scale, and only as wide as what is known already.
      const wide = Math.max(0.34, f.crushed, ...[aim, expected, ...before.map((r) => r.result)].map((e) => (e ? depth(e) : 0)));
      const back = Math.max(0.95, stage.fit(wide + 0.5, 0.5, 40));
      const middle = wide / 2 - 0.1;
      return { from: V(middle - back * 0.35, 1.02 + back * 0.42, back * 0.92), to: V(middle, 1.0, 0.08), fov: 40, soft: 3, grip: 5 };
    },
    labels: (t) => {
      const { run, goal: aim, guess: expected, open } = look!;
      const list: Label[] = [];
      // From far away the two marks are one spot, so they share one label.
      const far = aim !== null && expected !== null && stage.camera.position.distanceTo(V(depth(aim), board.position.y, SCALE.z)) > 3;
      if (far) return [{ id: "goal", text: `Target ${aim} J, your guess ${Number(expected!.toFixed(1))} J`, at: V(depth(aim!), board.position.y + 0.32, SCALE.z) }];
      if (aim !== null) list.push({ id: "goal", text: `Target ${aim} J`, at: V(depth(aim), board.position.y + 0.32, SCALE.z) });
      if (expected !== null) list.push({ id: "guess", text: `Your guess ${Number(expected.toFixed(1))} J`, at: V(guess.position.x, board.position.y + 0.22, SCALE.z), tone: "gold" });
      if (open && t >= run.length && run.result > 0) list.push({ id: "end", text: `${Number(run.result.toFixed(1))} J`, at: V(depth(run.result), board.position.y - 0.045, SCALE.z), tone: "gold" });
      return list;
    },
  };
};
