import * as THREE from "three";
import type { Run } from "../../physics.ts";
import { Arrow, blades, CORAL, dress, GOLD, layer, materialsOf, openSky, painted, placed, randomFrom, repeat, SAGE, shade, treeLine, turf, varied } from "../props.ts";
import type { Shot, Stage } from "../stage.ts";
import type { Label, Look, MakeWorld, Tell, World } from "../world.ts";

/**
 * The test track for everything that drives. The nose of the car is the measured point: it stands on the start line at x = 0,
 * and the metre marks on the road are true metres.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const NOSE = 2.335;
/** The height of the centre of mass of the car, a usual value for a small car. Speed and acceleration both start there. */
export const HEART = 0.55;
export const WHEEL = 0.386;

/** The place, the car and the world that drives it. Another world can use the place and the car for itself. */
export const openTrack = async (stage: Stage, tell: Tell, carFile = "/labs/car.glb") => {
  const { scene } = stage;
  const [{ sun, dome }, grass, asphalt, car, stand, barrier, flood] = await Promise.all([
    openSky(stage, THREE.MathUtils.degToRad(62)),
    stage.surface("grass", 0.5, { metalness: 0 }),
    stage.surface("asphalt", 0.3, { metalness: 0 }),
    stage.model(carFile),
    stage.model("/labs/stand.glb"),
    stage.model("/labs/barrier.glb"),
    stage.model("/labs/flood.glb"),
  ]);
  await dress(stage, stand);
  for (const m of materialsOf(stand)) {
    if (m.name === "seat") m.color.set(0x3a4334);
    if (m.name === "seat_gold") m.color.set(0x8d7443);
  }
  stage.sun.intensity = 6.2;
  stage.sun.color.set(0xffe4c0);
  stage.exposure = 1.34;

  const flat = (width: number, depth: number, material: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
    const [uv, p] = [mesh.geometry.attributes.uv, mesh.geometry.attributes.position];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) + x, p.getY(i) - z);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  Object.assign(grass, { aoMap: null, metalnessMap: null, roughnessMap: null, roughness: 0.95 });
  flat(2400, 1600, turf(grass, [[-4, 9, 4], [12, 8.4, 3], [30, 9, 5], [60, -9, 4]], 900), 200, -0.02, 0);
  Object.assign(asphalt, { aoMap: null, metalnessMap: null });
  asphalt.color.setScalar(0.8);
  varied(asphalt, { patches: 0.3 });
  flat(900, 15, asphalt, 130, 0, 0);
  const verge = blades(stage, 34, 7, 170);
  verge.position.set(4, -0.02, 11.2);
  scene.add(verge);

  // Paint: edges, a mark for every metre near the car's path, longer ones for five and ten.
  const paint = stage.keep(new THREE.MeshStandardMaterial({ color: 0xc9c5b4, roughness: 0.8, transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const strips: THREE.Matrix4[] = [];
  const strip = (x: number, z: number, long: number, wide: number) => strips.push(new THREE.Matrix4().makeScale(long, 1, wide).setPosition(x, 0.006, z));
  strip(130, 6.9, 900, 0.14);
  strip(130, -6.9, 900, 0.14);
  strip(0, 0, 0.3, 13.6);
  for (let x = -210; x <= 410; x++) strip(x, 2.0, 0.07, x % 10 === 0 ? 1.5 : x % 5 === 0 ? 0.9 : 0.4);
  const marks = repeat(stage, new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), paint), strips);
  scene.add(marks);
  // Rubber on the road, from many hard starts and stops.
  const rubber = stage.keep(new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.7, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  const random = randomFrom(9);
  const skids = Array.from({ length: 34 }, (_, i) => {
    const long = 3 + random() * 12;
    const x = (i % 3 ? random() * 90 : 0) + long / 2 - 2;
    const z = (random() - 0.5) * 5;
    return [z - 0.8, z + 0.8].map((w) => new THREE.Matrix4().makeScale(long, 1, 0.19).setPosition(x, 0.004, w));
  }).flat();
  scene.add(repeat(stage, new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), rubber), skids));

  const steel = stage.keep(new THREE.MeshStandardMaterial({ color: 0x9ba09b, metalness: 0.7, roughness: 0.5 }));
  const boards: THREE.Matrix4[] = [];
  const legs: THREE.Matrix4[] = [];
  for (let m = -200; m <= 400; m += 10) {
    const words = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), new THREE.MeshStandardMaterial({ map: painted(stage, `${m}`), transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
    words.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    words.position.set(m + 0.1, 0.008, 3.7);
    scene.add(words);
    if (m % 20) continue;
    const place = new THREE.Matrix4().makeRotationY(-0.5).setPosition(m, 0, -8.2);
    boards.push(place.clone().multiply(new THREE.Matrix4().makeScale(1.1, 0.55, 0.04).setPosition(0, 0.95, 0)));
    for (const s of [-1, 1]) legs.push(place.clone().multiply(new THREE.Matrix4().makeScale(1, 0.95, 1).setPosition(s * 0.4, 0.47, 0)));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55).translate(0, 0.95, 0.022), new THREE.MeshStandardMaterial({ map: painted(stage, `${m} m`, { ground: "#252514", ink: "#d8cfb0" }), roughness: 0.75 }));
    sign.applyMatrix4(place);
    scene.add(sign);
  }
  scene.add(repeat(stage, new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), steel), boards, { shadow: true }), repeat(stage, new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 8), steel), legs, { shadow: true }));

  // Traffic cones, turned as one profile, with two pale bands.
  const profile = (points: [number, number][]) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 28);
  const orange = stage.keep(new THREE.MeshStandardMaterial({ color: 0xa8421a, roughness: 0.62 }));
  const pale = stage.keep(new THREE.MeshStandardMaterial({ color: 0xc8c6bd, roughness: 0.5 }));
  orange.userData.wear = pale.userData.wear = 0.8;
  const cones: THREE.Matrix4[] = [];
  for (let x = 0; x <= 200; x += 10) for (const z of [-5.6]) cones.push(placed(x + random() * 0.2, 0, z + random() * 0.2, random() * 6));
  const cone = new THREE.Group();
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.4).translate(0, 0.015, 0), orange);
  cone.add(foot, new THREE.Mesh(profile([[0.15, 0.03], [0.14, 0.05], [0.035, 0.7], [0.022, 0.715], [0, 0.715]]), orange), new THREE.Mesh(profile([[0.1155, 0.2], [0.0955, 0.33]]), pale), new THREE.Mesh(profile([[0.079, 0.43], [0.063, 0.53]]), pale));
  scene.add(repeat(stage, cone, cones, { shadow: true }));

  const box = new THREE.Box3().setFromObject(barrier);
  const size = 0.85 / (box.max.y - box.min.y);
  const long = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) * size + 0.12;
  const across = box.max.z - box.min.z > box.max.x - box.min.x;
  const walls = Array.from({ length: 46 }, (_, i) => placed(-30 + i * long, 0, -10.4 + random() * 0.06, (across ? Math.PI / 2 : 0) + (random() - 0.5) * 0.03, size));
  const wall = repeat(stage, barrier, walls);
  const stands = repeat(stage, stand, Array.from({ length: 6 }, (_, i) => placed(6 + i * 10, 0, -20, 0)));
  scene.add(wall, stands);
  const lampBox = new THREE.Box3().setFromObject(flood);
  const mast = new THREE.CylinderGeometry(0.18, 0.34, 20, 14).translate(0, 10, 0);
  const masts = new THREE.Group();
  for (const x of [-30, 90, 210]) {
    const pole = new THREE.Mesh(mast, steel);
    pole.position.set(x, 0, -17);
    const lamp = flood.clone();
    lamp.scale.setScalar(2.6 / (lampBox.max.y - lampBox.min.y));
    lamp.position.set(x, 19.8, -17);
    masts.add(pole, lamp);
  }
  scene.add(masts);
  stage.castFar(sun, V(40, 0, 0), 90, [wall, stands, masts]);
  const places: [number, number][] = [];
  for (let i = 0; i < 420; i++) places.push([-320 + random() * 900, i % 2 ? 60 + random() * 40 : -58 - random() * 40]);
  for (let i = 0; i < 160; i++) places.push([i % 2 ? 640 + random() * 60 : -360 - random() * 50, (random() - 0.5) * 220]);
  scene.add(await treeLine(stage, places));

  // The car. Glass is a dark film: real refraction would draw the whole scene twice.
  const body = car.getObjectByName("body")!;
  const wheels = [1, 2, 3, 4].map((i) => car.getObjectByName(`wheel_${i}`)!);
  // In the file the front wheels are steered by 30 degrees, and that is part of their shape. Turned back, they roll true.
  for (const wheel of wheels.slice(0, 2)) wheel.traverse((part) => void ((part as THREE.Mesh).isMesh && (part as THREE.Mesh).geometry.rotateY(Math.PI / 6)));
  // And all four stand in the middle of their arches, with as much room before the tyre as behind it, under the edge of the panel.
  for (const wheel of wheels) (wheel.position.x -= 0.025), (wheel.position.z -= 0.018 * Math.sign(wheel.position.z));
  const lights: THREE.MeshStandardMaterial[] = [];
  for (const m of materialsOf(car)) {
    m.userData.wear = 0.12;
    m.envMapIntensity = 1.15;
    if (m.name === "Glass") Object.assign(m, { transmission: 0, transparent: true, opacity: 0.55, roughness: 0.03, metalness: 0 }), m.color.set(0x0b0e0c), (m.envMapIntensity = 1.8);
    if (m.name.startsWith("Paint 1")) m.color.set(0x3c4a50), (m.metalness = 0.5), (m.roughness = 0.3);
    // The lower panels are nearly black in the file. Real dark plastic still shows its shape.
    if (m.name.startsWith("Paint 2")) m.color.set(0x262928), (m.metalness = 0), (m.roughness = 0.5);
    if (m.name === "Material_2" || m.name === "Mechanical") m.color.set(0x1d1f1f), (m.roughness = 0.75);
    if (m.name.startsWith("Interior 3")) m.color.set(0x4a3520);
    // Rubber does not shine, and the dust that everything else carries would make it brown.
    if (m.name.startsWith("Tire")) m.color.set(0x111112), (m.roughness = 0.95), (m.envMapIntensity = 0.5), (m.userData.wear = 0);
    if (m.name === "Brake") m.color.set(0x8d6a1c);
    if (m.name === "Brakelight") lights.push(m);
    if (m.name === "Headlight") m.emissiveIntensity = 1.5;
  }
  car.traverse((part) => void ((part as THREE.Mesh).isMesh && ((part.castShadow = true), (part.receiveShadow = true))));
  const whole = new THREE.Group();
  whole.add(car);
  car.position.x = -NOSE;
  const under = shade(stage, 4.7, 2.3, 0.92);
  // The shadow lies on the paint of the road too.
  under.renderOrder = 3;
  under.position.set(-NOSE, 0.016, 0);
  whole.add(under);
  const patches: THREE.Object3D[] = [];
  for (const x of [1.375, -1.425])
    for (const z of [0.98, -0.98]) {
      const patch = shade(stage, 0.66, 0.44, 0.95);
      patch.renderOrder = 3;
      patch.position.set(x - NOSE, 0.018, z);
      whole.add(patch);
      patches.push(patch);
    }
  scene.add(whole);
  stage.movers.push(whole);

  // Where the car should be, and where the student expects it.
  const line = (colour: number) => {
    const group = new THREE.Group();
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 5.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }));
    stripe.position.set(0, 0.012, -0.6);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 1.5, 10).translate(0, 0.75, -3.5), steel);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28, 10, 4).translate(0.21, 1.34, -3.5), new THREE.MeshStandardMaterial({ color: colour, side: THREE.DoubleSide, roughness: 0.8 }));
    pole.castShadow = cloth.castShadow = true;
    stripe.receiveShadow = true;
    group.add(stripe, pole, cloth);
    scene.add(group);
    return group;
  };
  const goal = line(0x9a3526);
  const zone = new THREE.Mesh(new THREE.PlaneGeometry(1, 5.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a3526, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
  zone.position.set(0, 0.01, -0.6);
  goal.add(zone);
  const guess = line(0xb58a2c);
  const guessGrip = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.7, 7).translate(0, 0.85, -0.6), new THREE.MeshBasicMaterial({ visible: false }));
  scene.add(guessGrip);
  const older = [0.8, 0.5, 0.3].map((opacity) => {
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: SAGE, transparent: true, opacity, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }));
    mark.position.set(0, 0.012, 0);
    scene.add(mark);
    return mark;
  });
  const arrows = { v: new Arrow(stage, GOLD, 0.035, true), a: new Arrow(stage, CORAL, 0.035, true) };
  scene.add(arrows.v.group, arrows.a.group);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.4, 2.2).translate(-NOSE, 0.7, 0), new THREE.MeshBasicMaterial({ visible: false }));
  whole.add(grip);

  let look: Look | null = null;
  let from = { u: 0, a: 0, way: "" };
  const spatial = () => look!.run.id === "displacement";
  stage.handles = [
    {
      targets: () => [grip],
      cursor: "grab",
      start: () => void (from = { u: look!.values.u, a: look!.values.a, way: "" }),
      move: (dx, dy) => {
        if (!from.way && Math.hypot(dx, dy) > 7) from.way = Math.abs(dx) > Math.abs(dy) ? "u" : "a";
        // Along the road: the speed at the start. Up and down: the pedals.
        if (from.way === "u") tell.change("u", from.u + dx * 0.05);
        if (from.way === "a") tell.change("a", from.a - dy * 0.03);
      },
    },
    {
      targets: () => (guessGrip.visible ? [guessGrip] : []),
      cursor: "ew-resize",
      move: (_x, _y, ray) => {
        const p = ray.intersectPlane(new THREE.Plane(V(0, 1, 0), 0), V(0, 0, 0));
        if (p) tell.guess(p.x);
      },
    },
  ];
  const nose = (run: Run, t: number) => run.at(t).x;
  const follow = (x: number) => {
    dome.position.set(stage.camera.position.x, 0, stage.camera.position.z);
    stage.aimSun(sun, V(x - NOSE, 0, 0), 7);
  };
  const world: World = {
    set: (next) => {
      look = next;
      goal.visible = spatial() && next.goal !== null;
      goal.position.x = next.goal ?? 0;
      zone.scale.x = next.within * 2;
      guess.visible = guessGrip.visible = spatial() && next.guess !== null;
      guess.position.x = guessGrip.position.x = next.guess ?? 0;
      older.forEach((mark, i) => {
        const run = next.before[i];
        mark.visible = Boolean(run);
        if (run) mark.position.x = nose(run, run.length);
      });
    },
    frame: (t, playing) => {
      if (!look) return false;
      const { run, values } = look;
      const f = run.at(t);
      whole.position.x = f.x;
      for (const wheel of wheels) wheel.rotation.z = -f.x / WHEEL;
      const driving = t > 0 && t < run.length;
      // The body leans a little when the speed changes. This is only drawn.
      const lean = driving ? values.a * 0.0045 : 0;
      body.rotation.z = lean;
      const braking = driving && f.vx * values.a < 0;
      for (const m of lights) m.emissive.set(0xff1a0a), (m.emissiveIntensity = braking ? 9 : 0.6);
      if (look.arrows) {
        arrows.v.set(V(f.x - NOSE, HEART, 0), V(f.vx * 0.22, 0, 0));
        arrows.a.set(V(f.x - NOSE, HEART, 0), V(values.a * 0.8, 0, 0));
        layer(arrows.v, arrows.a);
      } else Object.values(arrows).forEach((a) => a.hide());
      follow(f.x);
      return playing;
    },
    shot: (t, playing): Shot => {
      const { run, goal: aim, guess: expected } = look!;
      const f = run.at(t);
      const { upright } = stage;
      const done = t >= run.length;
      const x = f.x - NOSE;
      const id = look!.camera === "auto" ? (t === 0 || (t < 0.1 && playing) ? "front" : done ? "end" : "chase") : look!.camera;
      if (id === "front") return { from: V(x - (upright ? 7.6 : 6.6), upright ? 2.1 : 1.35, upright ? 3.6 : 4.6), to: V(x + (upright ? 0.9 : 1.5), 0.75, -0.4), fov: upright ? 52 : 38, soft: 1, grip: 4 };
      if (id === "chase") return { from: V(x - (f.vx < -0.5 ? -8 : 8), 1.9, upright ? 1.8 : 3.4), to: V(x + (f.vx < -0.5 ? -3 : 3), 0.8, 0), fov: upright ? 54 : 42, grip: 9 };
      if (id === "above") {
        const wide = spatial() ? Math.max(20, f.x, aim ?? 0, expected ?? 0) : 24;
        const middle = spatial() ? wide / 2 : x;
        const back = stage.fit(wide + 10, 12, 40);
        return { from: V(middle, back * 0.8, back * 0.62), to: V(middle, 0, 0), fov: 40, grip: 4 };
      }
      if (id === "end" && spatial()) {
        const miss = aim === null ? 0 : Math.min(40, Math.abs(f.x - aim));
        const middle = aim === null || miss >= 40 ? x + 1 : (f.x + aim) / 2 - 0.6;
        const back = Math.max(7.5, stage.fit(miss + (upright ? 11 : 6), 3, 38));
        return { from: V(middle + back * 0.3, 1.1 + back * 0.24, back * 0.95), to: V(middle, 0.6, 0), fov: 38, soft: 1, grip: 2.6 };
      }
      return { from: V(x + 1.6, upright ? 2.2 : 1.25, Math.max(6.4, stage.fit(6.4, 1.6, 38))), to: V(x + 0.2, 0.75, 0), fov: 38, soft: 1.5, grip: id === "side" ? 9 : 2.6 };
    },
    labels: (t) => {
      const { run, goal: aim, guess: expected, open } = look!;
      if (!spatial()) return [];
      const list: Label[] = [];
      if (aim !== null) list.push({ id: "goal", text: `Line ${aim} m`, at: V(aim, 1.62, -4.1) });
      if (expected !== null) list.push({ id: "guess", text: `Your guess ${expected.toFixed(1)} m`, at: V(expected, 1.62, -4.1), tone: "gold" });
      if (open && t >= run.length) list.push({ id: "end", text: `${run.result.toFixed(2)} m`, at: V(run.result, 0.05, 2.3), tone: "gold" });
      return list;
    },
  };
  return { world, patches, whole, body, car, wheels, lights, arrows, follow, block: { model: barrier, size, long, across } };
};
export const track: MakeWorld = async (stage, tell) => (await openTrack(stage, tell)).world;
