import * as THREE from "three";
import { runOf, type Run } from "../../physics.ts";
import { Arrow, blades, CORAL, dress, GOLD, layer, openSky, painted, PALE, placed, randomFrom, repeat, SAGE, Trail, treeLine, turf, varied } from "../props.ts";
import type { Shot, Stage } from "../stage.ts";
import type { Label, Look, MakeWorld } from "../world.ts";

/**
 * The stadium. X runs from the launcher to the target, Y up, Z towards the camera of the side view, all in metres.
 * The mouth of the launcher is level with the grass, so the ball starts and lands at the same height, as the equation needs.
 */
const BALL = 0.11;
const BAY = { x0: -2.9, x1: 0.75, z: 1.45 };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A printed cloth on the grass, one metre in radius: a few folds, a hem, and marks of use. */
function mat(stage: Stage) {
  const random = randomFrom(8);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const pen = canvas.getContext("2d")!;
  const disc = (r: number, colour: string) => (pen.beginPath(), pen.arc(512, 512, r * 512, 0, 7), (pen.fillStyle = colour), pen.fill());
  pen.fillStyle = "#b9b3a0";
  pen.fillRect(0, 0, 1024, 1024);
  ["#b9b3a0", "#8f2f26", "#beb8a6", "#8a2c24", "#c2bcaa", "#8f2f26"].forEach((colour, i) => disc(1 - i * 0.18, colour));
  for (let i = 0; i < 900; i++) {
    pen.globalAlpha = 0.03 + random() * 0.1;
    pen.fillStyle = random() < 0.6 ? "#3a3222" : "#5a6334";
    pen.beginPath();
    pen.ellipse(random() * 1024, random() * 1024, random() * 46, random() * 13, random() * 3, 0, 7);
    pen.fill();
  }
  const map = stage.keep(new THREE.CanvasTexture(canvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const shape = new THREE.RingGeometry(0.001, 1, 120, 40).rotateX(-Math.PI / 2);
  const p = shape.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const r = Math.hypot(x, z);
    const fold = (a: number, at: number, wide: number) => Math.exp(-(((x * Math.cos(a) + z * Math.sin(a) + 0.03 * Math.sin(6 * x + 5 * z) - at) / wide) ** 2));
    const lift = 0.02 * fold(0.5, 0.28, 0.02) + 0.016 * fold(0.62, -0.35, 0.018) + 0.013 * fold(2.2, 0.1, 0.022) + 0.008 * (Math.sin(7 * x + 1) * Math.cos(6 * z)) + (r > 0.955 ? 0.007 : 0);
    p.setY(i, r > 0.995 ? -0.01 : 0.016 + lift);
  }
  shape.computeVertexNormals();
  const cloth = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ map, roughness: 0.88 }));
  cloth.castShadow = cloth.receiveShadow = true;
  return cloth;
}

export const projectile: MakeWorld = async (stage, tell) => {
  const { scene } = stage;
  const [{ sun, dome }, grass, track, launcher, stand, ball, flood] = await Promise.all([
    openSky(stage, THREE.MathUtils.degToRad(40)),
    stage.surface("grass", 0.5, { metalness: 0 }),
    stage.surface("rubber", 0.5, { metalness: 0 }),
    stage.model("/labs/launcher.glb"),
    stage.model("/labs/stand.glb"),
    stage.model("/labs/ball.glb"),
    stage.model("/labs/flood.glb"),
  ]);
  await Promise.all([dress(stage, launcher), dress(stage, stand)]);
  // Seats that stood in the sun for ten summers.
  const faded: Record<string, number> = { seat: 0x3a4334, seat_gold: 0x8d7443, zinc: 0x7e7f79 };
  stand.traverse((part) => {
    for (const m of [(part as THREE.Mesh).material ?? []].flat() as THREE.MeshStandardMaterial[]) if (faded[m.name]) m.color.set(faded[m.name]);
  });
  stage.sun.intensity = 5.2;
  stage.sun.color.set(0xffd9a3);
  stage.exposure = 2;

  // The field, with a hole for the bay of the launcher.
  const plan = new THREE.Shape([new THREE.Vector2(-900, -900), new THREE.Vector2(1500, -900), new THREE.Vector2(1500, 900), new THREE.Vector2(-900, 900)]);
  plan.holes.push(new THREE.Path([new THREE.Vector2(BAY.x0, -BAY.z), new THREE.Vector2(BAY.x0, BAY.z), new THREE.Vector2(BAY.x1, BAY.z), new THREE.Vector2(BAY.x1, -BAY.z)]));
  Object.assign(grass, { aoMap: null, metalnessMap: null, roughnessMap: null, roughness: 0.95 });
  const field = new THREE.Mesh(new THREE.ShapeGeometry(plan), turf(grass, [[-1.2, 0, 3.6], [1.6, 2.4, 1.8], [32, 1.5, 3], [24, -1, 2.4], [45, 0, 2.6]]));
  field.rotation.x = -Math.PI / 2;
  field.receiveShadow = true;
  scene.add(field);
  varied(track, { patches: 0.08, tint: new THREE.Color(0.95, 0.5, 0.42) });
  const white = stage.keep(new THREE.MeshStandardMaterial({ color: 0xc4c1b2, roughness: 0.95, transparent: true, opacity: 0.74, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  for (const side of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(260, 7.4).translate(80, side * -29, 0), track);
    strip.rotation.x = -Math.PI / 2;
    strip.position.y = 0.012;
    strip.receiveShadow = true;
    scene.add(strip);
    for (let i = 0; i <= 6; i++) {
      const lane = new THREE.Mesh(new THREE.PlaneGeometry(260, 0.05), white);
      lane.rotation.x = -Math.PI / 2;
      lane.position.set(80, 0.022, side * (25.4 + i * 1.2));
      scene.add(lane);
    }
  }
  const home = blades(stage, 20, 14, 230, (x, z) => x + 2.4 > BAY.x0 - 0.12 && x + 2.4 < BAY.x1 + 0.12 && Math.abs(z) < BAY.z + 0.12);
  home.position.x = 2.4;
  scene.add(home);

  // The stands on both sides and behind.
  const rows = Array.from({ length: 19 }, (_, i) => -34 + i * 10);
  const north = repeat(stage, stand, rows.map((x) => placed(x, 0, -34, 0)));
  const south = repeat(stage, stand, rows.map((x) => placed(x, 0, 34, Math.PI)));
  const west = repeat(stage, stand, [-20, -10, 0, 10, 20].map((z) => placed(-43, 0, z, Math.PI / 2)));
  // Their long shadows are drawn once, into the far shadow map.
  stage.castFar(sun, V(40, 0, 0), 112, [north, south, west]);
  scene.add(north, south, west);
  // Trees round the ground and along the open end, where the longest throws go.
  const random = randomFrom(3);
  const places: [number, number][] = [];
  for (let i = 0; i < 520; i++) {
    const far = i / 520;
    const side = i % 2 ? 1 : -1;
    places.push(far < 0.75 ? [170 + (far / 0.75) * 1000 + random() * 10, side * (58 + random() * 46)] : [1170 + random() * 60, (random() - 0.5) * 210]);
  }
  for (let i = 0; i < 120; i++) places.push([-70 - random() * 40, (random() - 0.5) * 180]);
  scene.add(await treeLine(stage, places));
  // Lamps on masts at the four corners.
  const box = new THREE.Box3().setFromObject(flood);
  const lampSize = 3.4 / Math.max(1e-3, box.max.y - box.min.y);
  const mast = new THREE.CylinderGeometry(0.22, 0.42, 27, 16).translate(0, 13.5, 0);
  const steel = stage.keep(new THREE.MeshStandardMaterial({ color: 0x9ba09b, metalness: 0.7, roughness: 0.5 }));
  for (const [x, z] of [[-46, -47], [-46, 47], [165, -50], [165, 50]]) {
    const pole = new THREE.Mesh(mast, steel);
    pole.position.set(x, 0, z);
    const lamp = flood.clone();
    lamp.scale.setScalar(lampSize);
    lamp.position.set(x, 26.6, z);
    lamp.rotation.y = Math.atan2(60 - x, -z);
    scene.add(pole, lamp);
  }

  // Distance: a painted arc and a sign every ten metres, then every hundred.
  const marks = [...Array.from({ length: 19 }, (_, i) => (i + 1) * 10), ...Array.from({ length: 9 }, (_, i) => (i + 2) * 100)];
  const spread = THREE.MathUtils.degToRad(14.5);
  const boards: THREE.Matrix4[] = [];
  const legs: THREE.Matrix4[] = [];
  for (const m of marks) {
    const wide = m % 50 === 0 ? 0.13 : 0.07;
    const arc = new THREE.Mesh(new THREE.RingGeometry(m - wide / 2, m + wide / 2, 48, 1, -spread, spread * 2), white);
    arc.rotation.x = -Math.PI / 2;
    arc.position.y = 0.014;
    const words = painted(stage, `${m}`);
    const size = m > 190 ? 9 : 1.5 + m * 0.012;
    const paint = new THREE.Mesh(new THREE.PlaneGeometry(size * 2, size), new THREE.MeshStandardMaterial({ map: words, transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
    paint.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    paint.position.set(m - size * 0.62, 0.02, Math.sin(spread) * m * 0.72);
    // The board and its legs are drawn together with those of all other signs.
    const h = m > 190 ? 4 : 0.5 + m * 0.004;
    const place = new THREE.Matrix4().makeRotationY(-0.45).setPosition(m, 0, -Math.sin(spread) * m - 1.6);
    boards.push(place.clone().multiply(new THREE.Matrix4().makeScale(h * 1.7, h * 0.85, 0.04).setPosition(0, h * 0.95, 0)));
    for (const s of [-1, 1]) legs.push(place.clone().multiply(new THREE.Matrix4().makeScale(1, h * 0.95, 1).setPosition(s * h * 0.6, h * 0.47, 0)));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(h * 1.7, h * 0.85).translate(0, h * 0.95, 0.022), new THREE.MeshStandardMaterial({ map: painted(stage, `${m} m`, { ground: "#252514", ink: "#d8cfb0" }), roughness: 0.75 }));
    sign.applyMatrix4(place);
    sign.receiveShadow = true;
    scene.add(arc, paint, sign);
  }
  scene.add(repeat(stage, new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), steel), boards, { shadow: true }), repeat(stage, new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 8), steel), legs, { shadow: true }));
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(1000, 0.07).translate(502, 0, 0), white);
    edge.rotation.set(-Math.PI / 2, 0, side * spread);
    edge.position.y = 0.013;
    scene.add(edge);
  }

  // The machine. The barrel turns round its own mouth.
  scene.add(launcher);
  launcher.position.y = BALL * 0.2;
  const barrel = launcher.getObjectByName("barrel")!;
  const grip = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
  grip.position.set(-0.7, -0.3, 0);
  scene.add(grip);

  // The ball, at its true size: 22 cm.
  const ballBox = new THREE.Box3().setFromObject(ball);
  const ballSize = ballBox.getSize(V(0, 0, 0));
  const spinning = new THREE.Group();
  ball.position.copy(ballBox.getCenter(V(0, 0, 0)).multiplyScalar(-1));
  spinning.add(ball);
  spinning.scale.setScalar((2 * BALL) / Math.max(ballSize.x, ballSize.y, ballSize.z));
  scene.add(spinning);

  // The target and its flag.
  const goal = new THREE.Group();
  const target = mat(stage);
  goal.add(target);
  const flag = (colour: number, height: number, big: number) => {
    const group = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, height, 10).translate(0, height / 2, 0), steel);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.5, 14, 6).translate(0.375, -0.27, 0), new THREE.MeshStandardMaterial({ color: colour, side: THREE.DoubleSide, roughness: 0.8 }));
    const points = cloth.geometry.attributes.position;
    for (let i = 0; i < points.count; i++) points.setZ(i, Math.sin(points.getX(i) * 9) * 0.05 * points.getX(i) * 1.6);
    cloth.geometry.scale(big, big, big).translate(0, height, 0);
    cloth.geometry.computeVertexNormals();
    pole.castShadow = cloth.castShadow = true;
    group.add(pole, cloth);
    return group;
  };
  const goalFlag = flag(0x8e3324, 1.6, 0.55);
  goal.add(goalFlag);
  scene.add(goal);
  const guess = flag(0xb58a2c, 1.0, 0.42);
  guess.visible = false;
  scene.add(guess);
  const guessGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.4, 8).translate(0, 1.1, 0), new THREE.MeshBasicMaterial({ visible: false }));
  const goalGrip = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.3, 16), new THREE.MeshBasicMaterial({ visible: false }));
  scene.add(guessGrip, goalGrip);

  const trail = new Trail(stage, PALE, 1.8, 0.8);
  const ghosts = [0.75, 0.45, 0.3].map((faint) => new Trail(stage, SAGE, 1.3, faint * 0.8));
  const landed = [0, 1, 2].map(() => {
    const spot = spinning.clone();
    spot.visible = false;
    scene.add(spot);
    return spot;
  });
  scene.add(trail.line, ...ghosts.map((g) => g.line));
  const arrows = { x: new Arrow(stage, SAGE, 0.024, true), y: new Arrow(stage, PALE, 0.024, true), v: new Arrow(stage, GOLD, 0.03, true) };
  scene.add(arrows.x.group, arrows.y.group, arrows.v.group);

  let look: Look | null = null;
  const at = (run: Run, t: number) => {
    const f = run.at(t);
    return V(f.x, f.y + BALL, 0);
  };
  const ground = (ray: THREE.Ray) => ray.intersectPlane(new THREE.Plane(V(0, 1, 0), 0), V(0, 0, 0));

  // Take hold of the machine: up and down aims, left and right changes the speed.
  let from = { angle: 0, v: 0, way: "" };
  stage.handles = [
    {
      targets: () => [grip],
      cursor: "grab",
      start: () => void (from = { angle: look!.values.angle, v: look!.values.v, way: "" }),
      move: (dx, dy) => {
        if (!from.way && Math.hypot(dx, dy) > 7) from.way = Math.abs(dx) > Math.abs(dy) ? "v" : "angle";
        if (from.way === "angle") tell.change("angle", from.angle - dy * 0.2);
        if (from.way === "v") tell.change("v", from.v + dx * 0.06);
      },
    },
    { targets: () => (guessGrip.visible ? [guessGrip] : []), cursor: "ew-resize", move: (_x, _y, ray) => { const p = ground(ray); if (p) tell.guess(p.x); } },
    { targets: () => (goalGrip.visible ? [goalGrip] : []), cursor: "ew-resize", move: (_x, _y, ray) => { const p = ground(ray); if (p) tell.goal(p.x); } },
  ];

  /** The widest picture the student has already seen. The camera must not show the landing point before the ball does. */
  let seen = { x: 0, y: 0 };
  let since = 0;
  return {
    set: (next) => {
      const fresh = look?.run !== next.run;
      look = next;
      barrel.rotation.z = THREE.MathUtils.degToRad(next.values.angle);
      goal.visible = goalGrip.visible = next.goal !== null;
      goal.position.set(next.goal ?? 0, 0.012, 0);
      target.scale.set(next.within, 1, next.within);
      goalFlag.position.set(0, 0, -next.within - 0.35);
      goalGrip.position.set(next.goal ?? 0, 0.1, 0);
      goalGrip.scale.set(next.within / 1.5, 1, next.within / 1.5);
      guess.visible = guessGrip.visible = next.guess !== null;
      guess.position.set(next.guess ?? 0, 0, 1.1);
      guessGrip.position.copy(guess.position);
      if (fresh) {
        trail.draw((part) => at(next.run, part * next.run.length));
        seen = { x: 0, y: 0 };
      }
      ghosts.forEach((ghost, i) => {
        const run = next.before[i];
        landed[i].visible = Boolean(run);
        if (!run) return ghost.hide();
        ghost.draw((part) => at(run, part * run.length));
        landed[i].position.copy(at(run, run.length));
      });
    },
    frame: (t, playing, dt) => {
      if (!look) return false;
      const { run } = look;
      const f = run.at(t);
      const here = at(run, t);
      spinning.position.copy(here);
      spinning.visible = t > 0 || look.values.angle < 4;
      spinning.rotation.z = -t * 5;
      trail.line.visible = t > 0;
      trail.line.geometry.instanceCount = Math.max(1, Math.round((t / Math.max(run.length, 1e-6)) * 96));
      seen = { x: Math.max(seen.x, f.x), y: Math.max(seen.y, f.y) };
      since = t >= run.length && t > 0 ? since + dt : 0;
      // The arrows keep one scale: a tenth of a second of motion, larger when the camera is far away.
      const far = Math.max(1, stage.camera.position.distanceTo(here) / 9);
      if (look.arrows && t > 0 && t < run.length) {
        const scale = 0.09 * far;
        arrows.x.set(here, V(f.vx * scale, 0, 0), far);
        arrows.y.set(here, V(0, f.vy * scale, 0), far);
        arrows.v.set(here, V(f.vx * scale, f.vy * scale, 0), far);
        layer(arrows.x, arrows.y, arrows.v);
      } else Object.values(arrows).forEach((a) => a.hide());
      // From outside, the near stand would hide the field.
      south.visible = stage.camera.position.z < 33;
      dome.position.set(stage.camera.position.x, 0, stage.camera.position.z);
      const focus = stage.camera.position.x > 9 || here.x > 14 ? V(Math.max(here.x, 1), 0, 0) : V(0.5, 0, 0);
      stage.aimSun(sun, focus, stage.camera.position.x > 9 && here.y > 6 ? 26 : 9);
      return playing;
    },
    shot: (t, playing): Shot => {
      const { run, goal: aim, guess: expected } = look!;
      const here = at(run, t);
      const upright = stage.upright;
      const done = t >= run.length && t > 0;
      const id = look!.camera === "auto" ? (t === 0 ? "aim" : done ? "end" : t < 0.16 && playing ? "aim" : "follow") : look!.camera;
      if (id === "aim") return { from: upright ? V(-5.4, 3.3, 1.7) : V(-5.6, 2.7, 2.3), to: V(3, upright ? -0.2 : 0.1, upright ? 0.35 : -0.35), fov: upright ? 58 : 47, grip: 5 };
      if (id === "side") {
        const wide = Math.max(12, aim ?? 0, expected ?? 0, seen.x, ...look!.before.map((r) => r.result)) + 5;
        const high = Math.max(4, seen.y, ...look!.before.map((r) => r.at(r.marks[0].t).y)) + 2;
        const back = stage.fit(wide + 3, high + wide * 0.12);
        return { from: V(wide / 2 - 1.5, high * 0.42 + back * 0.2, back), to: V(wide / 2 - 1.5, high * 0.42, 0), grip: 3 };
      }
      if (id === "end") {
        const miss = aim === null ? 0 : Math.abs(here.x - aim);
        const middle = aim === null || miss > 25 ? here.x : (here.x + aim) / 2;
        const back = Math.max(5.5, stage.fit(Math.min(miss, 25) + 4, 3));
        return { from: V(middle - back * 0.55, 1.2 + back * 0.32, back * 0.8), to: V(middle, 0.5, 0), fov: 36, soft: 2, grip: since < 0.1 ? 3 : 2.2 };
      }
      const f = run.at(t);
      const back = 6 + Math.min(16, here.y * 0.35);
      const tip = THREE.MathUtils.clamp(f.vy / Math.max(6, f.speed), -1, 1);
      return { from: V(here.x - back * 0.92, Math.max(1.5, here.y + 1.5 - tip * 1.2), back * (upright ? 0.14 : 0.5)), to: V(here.x + 2.5, Math.max(0.6, here.y + tip * 0.6 - 0.4), 0), fov: upright ? 54 : 40, soft: 1.5, grip: 7 };
    },
    labels: (t) => {
      const { run, goal: aim, guess: expected, open } = look!;
      const list: Label[] = [];
      if (aim !== null) list.push({ id: "goal", text: `Target ${aim.toFixed(aim % 1 ? 1 : 0)} m`, at: V(aim, 1.75, -look!.within - 0.35) });
      if (expected !== null) list.push({ id: "guess", text: `Your guess ${expected.toFixed(1)} m`, at: V(expected, 1.12, 1.1), tone: "gold" });
      if (open && t >= run.length && t > 0) list.push({ id: "end", text: `${run.result.toFixed(2)} m`, at: V(run.result, 0.5, 0), tone: "gold" });
      return list;
    },
  };
};
