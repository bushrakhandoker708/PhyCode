import * as THREE from "three";
import { climbOf, groundOf, pullAt, TILT, type Climb, type Place } from "../../mission/hunt.ts";
import { Arrow, CORAL, layer, GOLD, PALE, Trail } from "./props.ts";
import { Quill, type Companion } from "./quill.ts";
import type { Shot, Stage } from "./stage.ts";
import { planet, space } from "./worlds/space.ts";

/**
 * The Earth and one tilted launch, for the home page. One unit is one radius of the Earth, and the path and its times are
 * those of the exact orbit. Only two things are not to scale, and the page says so: the rocket model near the ground, and the
 * light that marks the spacecraft from far away. The model has one push at the ground, so no engine burns on the way.
 * One thing is an illustration: a real rocket leaves its pad upright. So the drawing starts upright and leans over into the
 * calculated path within the first part of the way. Its height is the calculated one at every moment, and no number uses it.
 * The scientific view leaves that illustration out: there the rocket leans at 45° from the start, and the drawn path is the calculated one.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const RADIUS = 6371;
/**
 * The plane of the flight goes through the middle of the Earth. It leans a little towards the viewer, so that the launch site
 * and most landing places lie on the near side.
 */
const LEAN = 0.42;
const HIGH = V(Math.cos(1) * Math.cos(LEAN), Math.sin(1) * Math.cos(LEAN), Math.sin(LEAN));
const ALONG = V(Math.sin(1), -Math.cos(1), 0);
/** Outwards from the Earth, and along the ground, for a place round the Earth from the launch site. */
const SITE = -0.8;
const outward = (turn: number) => HIGH.clone().multiplyScalar(Math.cos(SITE + turn)).addScaledVector(ALONG, Math.sin(SITE + turn));
const onward = (turn: number) => HIGH.clone().multiplyScalar(-Math.sin(SITE + turn)).addScaledVector(ALONG, Math.cos(SITE + turn));
const UP = outward(0);
const EAST = onward(0);
/** The direction of the push. */
const PUSH = UP.clone().multiplyScalar(Math.sin((TILT * Math.PI) / 180)).addScaledVector(EAST, Math.cos((TILT * Math.PI) / 180));
const NOON = V(-0.62, 0.42, 0.66).normalize();
/** For the first page: the sun stands low, so that cities shine on the dark side and the edge of the air burns. */
const DAWN = V(0.8, 0.46, -0.02).normalize();
/** The picture stops moving back here, so that the Earth stays large. A spacecraft above it leaves the picture. */
const WIDEST = 3.1;
export const EDGE = 4.6;
const LOW = 0.045;
/** The drawn length of the rocket, and how far along the ground it takes to lean over. A short hop gets a smaller rocket. */
const TALL = 0.0095;
const BEND = 0.0036;
const grain = (c: Climb | null) => (c && c.v > 0 ? THREE.MathUtils.clamp(c.landTurn / 0.055, 0.3, 1) : 1);
export type Phase = "rest" | "aim" | "fly" | "done";
export interface Mark {
  v: number;
  /** In km. Infinity for a launch that escaped. */
  top: number;
}
export interface Moment {
  h: number;
  u: number;
  /** Seconds of the flight in one second of the film. */
  pace: number;
}
export interface Tag {
  id: string;
  text: string;
  at: THREE.Vector3;
  tone: "gold" | "plain" | "faint" | "coral";
  /** The other end of the arrow that this label belongs to: the words stand beyond its head. */
  from?: THREE.Vector3;
  /** A point on the path behind the spacecraft. The words keep off that line. */
  behind?: THREE.Vector3;
}
export interface EscapeWorld {
  /** `science` adds the arrows of speed and gravity. */
  set: (phase: Phase, marks: Mark[], science: boolean) => void;
  /** `quick` starts from further away: the first launch has shown the ground already. */
  /** `last` is the launch before: it flies along as a pale light, from the same moment. */
  play: (v: number, quick: boolean | number, last: number | null) => void;
  /** The whole path of one launch at once, without the flight. Null: back to the Earth before any launch. */
  show: (v: number | null) => void;
  skip: () => void;
  /** Quill, the body of Phi. During a flight the end of its golden tail is where the spacecraft is, so it draws the calculated path. */
  quill: (next: Companion | null) => void;
  frame: (dt: number) => boolean;
  shot: () => Shot;
  tags: () => Tag[];
}

export async function escapeWorld(stage: Stage, tell: { moment: (m: Moment) => void; end: () => void }, dawn = false): Promise<EscapeWorld> {
  const { scene } = stage;
  const SUN = dawn ? DAWN : NOON;
  const [earth, sky, rocket] = await Promise.all([planet(stage, "earth", SUN), space(stage, dawn ? 0x8f8a84 : 0x3f6ea8, SUN), stage.model("/flight/jupiter-c.glb")]);
  stage.camera.near = 0.002;
  stage.camera.far = 3000;
  scene.backgroundIntensity = dawn ? 1.7 : 0.7;
  stage.sun.position.copy(SUN).multiplyScalar(10);
  stage.sun.castShadow = false;
  earth.put(V(0, 0, 0), 1);
  // The Moon belongs to the first picture only. It stands much nearer than it does, and the page says so.
  const moon = dawn ? await planet(stage, "moon", SUN) : null;
  // Light that the Earth throws back, so that the rocket is not a black shape before the low sun.
  if (dawn) {
    scene.environmentIntensity = 1.6;
    const fill = new THREE.DirectionalLight(0xfff0dc, 1.5);
    fill.position.set(-3, 2, 6);
    scene.add(fill);
  }
  // Florida under the rocket, and the flight goes east over the Atlantic.
  const [lat, lon] = [28.5, -80.6].map(THREE.MathUtils.degToRad);
  const spot = V(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon));
  const east = V(-Math.sin(lon), 0, -Math.cos(lon));
  const from = new THREE.Matrix4().makeBasis(spot, east, spot.clone().cross(east));
  const onto = new THREE.Matrix4().makeBasis(UP, EAST, UP.clone().cross(EAST));
  earth.group.quaternion.setFromRotationMatrix(onto.multiply(from.transpose()));

  const body = new THREE.Group();
  const size = new THREE.Box3().setFromObject(rocket);
  const middle = size.getCenter(V(0, 0, 0));
  rocket.position.set(-middle.x, -size.min.y, -middle.z);
  const inner = new THREE.Group();
  inner.add(rocket);
  inner.scale.setScalar(1 / (size.max.y - size.min.y));
  body.add(inner);
  rocket.traverse((part) => {
    const mesh = part as THREE.Mesh;
    if (!mesh.isMesh) return;
    // The faces of the old parts point both ways, so their light is worked out from the shape.
    if (!/^body-/.test(mesh.name) && !/^body-/.test(mesh.parent?.name ?? "")) {
      mesh.geometry = stage.keep(mesh.geometry.clone());
      mesh.geometry.computeVertexNormals();
    }
    for (const m of [mesh.material].flat() as THREE.MeshPhysicalMaterial[]) {
      m.userData.wear = 0;
      if (m.map) (m.map = null), m.color.set(0xe9e6df);
      Object.assign(m, { metalness: Math.min(m.metalness ?? 0, 0.15), roughness: Math.max(m.roughness ?? 0, 0.55), side: THREE.DoubleSide, transparent: false, opacity: 1, depthWrite: true });
      if (m.specularColor) m.specularColor.setScalar(Math.min(1, m.specularColor.r));
    }
  });
  scene.add(body);

  // A soft light: the marker of the spacecraft, the push at the start and the end of a fall.
  const canvas = Object.assign(document.createElement("canvas"), { width: 128, height: 128 });
  const pen = canvas.getContext("2d")!;
  const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, alpha] of [[0, 1], [0.14, 0.95], [0.26, 0.34], [0.55, 0.08], [1, 0]]) fade.addColorStop(at, `rgba(255,255,255,${alpha})`);
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 128, 128);
  const soft = stage.keep(new THREE.CanvasTexture(canvas));
  const light = (colour: THREE.Color) => {
    const sprite = new THREE.Sprite(stage.keep(new THREE.SpriteMaterial({ map: soft, color: colour, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, sizeAttenuation: false })));
    sprite.renderOrder = 5;
    scene.add(sprite);
    return sprite;
  };
  const marker = light(new THREE.Color(2.4, 1.9, 1));
  const ghost = light(new THREE.Color(0.75, 0.85, 0.95));
  // Both start at the centre of mass of the spacecraft: the middle of the model.
  const speedArrow = new Arrow(stage, GOLD, 0.0026, true);
  const pullArrow = new Arrow(stage, CORAL, 0.0026, true);
  speedArrow.group.name = "speed";
  pullArrow.group.name = "gravity";
  body.name = "spacecraft";
  scene.add(speedArrow.group, pullArrow.group);
  const push = light(new THREE.Color(5, 2.9, 1.2));
  // Near the ground the Earth would cut the round light in half.
  (push.material as THREE.SpriteMaterial).depthTest = false;
  /** Where it came down. */
  const landing = light(new THREE.Color(2.2, 1.5, 0.6));
  landing.scale.setScalar(0.02);
  // On an upright screen the picture is small, so the line is stronger there.
  const trail = new Trail(stage, GOLD, stage.upright ? 4 : 2.5, 0.9, 120);
  /** The fire of the one push at the start. It is out when the rocket only flies on: from then on nothing but gravity acts on it. */
  const fire = Array.from({ length: 7 }, (_, i) => {
    const puff = light(new THREE.Color(4.2 - i * 0.45, 2.5 - i * 0.3, 1.1 - i * 0.12));
    puff.visible = false;
    (puff.material as THREE.SpriteMaterial).depthTest = false;
    return puff;
  });
  /** Heights that a visitor may know, said when the spacecraft passes them. */
  const HEIGHTS = [{ h: 100, text: "Space begins: 100 km" }, { h: 400, text: "Space station: about 400 km" }];
  let passed: { text: string; at: THREE.Vector3; until: number } | null = null;
  const guide = new Trail(stage, PALE, 1.2, 0.22, 2);
  const dots = Array.from({ length: 12 }, () => {
    const dot = light(new THREE.Color(1.1, 0.42, 0.3));
    dot.scale.setScalar(0.016);
    dot.visible = false;
    return dot;
  });
  /** The paths of the launches before this one. */
  const olds = Array.from({ length: 4 }, () => new Trail(stage, PALE, 1.2, 0.3, 90));
  scene.add(trail.line, guide.line, ...olds.map((x) => x.line));

  const quill = new Quill(stage, 1);
  let phase: Phase = "rest";
  let marks: Mark[] = [];
  let paths: Climb[] = [];
  let climb: Climb | null = null;
  let before: Climb | null = null;
  let science = false;
  const tip = { speed: V(0, 0, 0), pull: V(0, 0, 0) };
  /** The centre of mass of the spacecraft in this picture. */
  const core = V(0, 0, 0);
  let t = 0;
  let now: Moment & Partial<Place> = { h: 0, u: 0, pace: 0 };
  let highest = 0;
  let start = LOW;
  /** Seconds on the pad before the launch, while the camera comes back, and seconds since it left. */
  let hold = 0;
  let since = 0;
  /** How much of the rocket is still there after it came down, and how strongly the earlier paths show. */
  let left = 1;
  let past = 1;
  /** Where along the ground it is drawn: upright at first, and soon exactly on the calculated path. */
  const bend = (turn: number) => (science ? turn : turn + BEND * grain(climb) * Math.exp(-turn / (BEND * grain(climb))));
  let glow = 0;
  let told = 0;
  let fast = 1;
  const at = (h: number, turn = 0) => outward(turn).multiplyScalar(1 + h);
  /** The part of the plane that the picture shows: left, right, below, above. It only grows during a flight, and it follows softly after it. */
  type View = [number, number, number, number];
  const seen = (view: View, point: THREE.Vector3) => {
    // Something that leaves the picture does not pull it along for ever.
    const far = point.distanceTo(UP);
    const p = far > WIDEST ? UP.clone().lerp(point, WIDEST / far) : point;
    view[0] = Math.min(view[0], p.x), (view[1] = Math.max(view[1], p.x)), (view[2] = Math.min(view[2], p.y)), (view[3] = Math.max(view[3], p.y));
  };
  const around = (size: number): View => [UP.x - 0.2 * size, UP.x + 0.75 * size, UP.y, UP.y + 0.75 * size];
  const shown = (): View => {
    const view = around((phase === "aim" || phase === "fly" ? start : LOW) * Math.max(0.45, grain(climb)));
    if (hold > 0) return view;
    if (climb && phase === "fly" && stage.upright) {
      // On a phone the camera goes along with the spacecraft: the ground below it and the sky before it, not the whole way back to the start.
      const [h, turn] = [km(now.h), bend(now.turn ?? 0)];
      const [place, wide] = [at(h, turn), Math.max(start * grain(climb), h * 0.5)];
      const close: View = [Infinity, -Infinity, Infinity, -Infinity];
      seen(close, at(0, turn)), seen(close, place);
      return [close[0] - wide * 0.32, close[1] + wide * 0.42, close[2], close[3] + wide * 0.42];
    }
    if (climb && phase !== "rest" && phase !== "aim") for (let i = 0; i <= 24; i++) seen(view, track(i / 24));
    if (climb && phase === "fly") {
      // The picture is already where the spacecraft will be in a moment, so that it never runs out of it.
      const soon = climb.at(Math.min(climb.backTime, t + now.pace * 0.4));
      seen(view, at(km(soon.h), bend(soon.turn)));
    }
    return view;
  };
  /** The path so far, up to where the picture ends. */
  const track = (part: number) => {
    const turn = part * walked;
    return at(climb ? Math.min(EDGE * 2, km(climb.over(turn))) : 0, climb ? bend(turn) : turn);
  };
  let walked = 0;
  let view = around(LOW);
  let reach = LOW;
  const km = (h: number) => h / RADIUS;

  const step = (dt: number) => {
    if (!climb) return;
    const c = climb;
    const h = km(now.h);
    // Every second on screen shows about the same share of the way: slow near the ground, faster far out.
    const speed = Math.max(0.05, Math.abs(now.u)) / RADIUS;
    const back = t > c.topTime;
    const wish = ((h + (back ? 0.05 : fast > 1 ? 0.0032 : 0.0016)) * (back ? 1.5 : 1.45) * fast) / speed;
    // Around the highest point it hardly moves, so the time runs, but never too quickly to follow.
    const most = Number.isFinite(c.backTime) ? c.backTime / 4.2 : 1e5;
    const pace = Math.min(wish, most * fast);
    // It gathers way: it does not jump off the pad.
    since += dt;
    t += pace * dt * THREE.MathUtils.smoothstep(since, -0.25, 0.9);
    const m = c.at(t);
    const over = HEIGHTS.find((x) => now.h < x.h && m.h >= x.h && m.u > 0);
    if (over) passed = { text: over.text, at: at(km(over.h), bend(m.turn)), until: since + 1.5 };
    now = { ...m, pace };
    walked = m.turn;
    highest = Math.max(highest, km(now.h));
    if (t >= c.backTime || km(now.h) >= EDGE) finish();
  };
  const finish = () => {
    if (!climb) return;
    const c = climb;
    if (km(c.top) < EDGE) (now = { ...c.at(c.backTime), h: 0, u: 0, pace: 0 }), (t = c.backTime), (highest = km(c.top)), (glow = 0.45);
    // Also when the flight was skipped, the picture shows the whole way.
    else (now = { ...c.at(timeAt(c, EDGE * RADIUS)), pace: 0 }), (highest = EDGE);
    walked = now.turn ?? 0;
    hold = 0;
    phase = "done";
    tell.moment(now);
    tell.end();
  };

  return {
    set: (next, list, more) => {
      marks = list;
      science = more;
      if (next === "rest" || next === "aim") {
        if (next !== phase || next === "aim") {
          climb = null;
          now = { h: 0, u: 0, pace: 0 };
          highest = walked = 0;
        }
      }
      // A picture that is built again after a launch opens on the whole Earth and not on the launch site.
      if (next === "done" && !climb && marks.length) {
        const last = marks[marks.length - 1];
        climb = climbOf(last.v);
        highest = Math.min(EDGE, km(last.top));
        now = km(last.top) >= EDGE ? { ...climb.at(timeAt(climb, EDGE * RADIUS)), pace: 0 } : { h: 0, u: 0, pace: 0, turn: climb.landTurn };
        walked = now.turn ?? 0;
        phase = next;
        left = 0;
        view = shown();
      }
      if (phase !== "fly") phase = next;
      if (next === "rest" || next === "aim") (left = 1), (hold = 0);
      paths = marks.map((m) => climbOf(m.v));
      stage.draw();
    },
    play: (v, quick, last) => {
      climb = climbOf(v);
      before = last !== null && last > 0 && last !== v ? climbOf(last) : null;
      t = 0;
      highest = walked = 0;
      fast = typeof quick === "number" ? quick : quick ? 1.5 : 1;
      start = LOW;
      // The camera first comes back to the pad. Then the rocket goes.
      hold = quick ? 1.1 : 0.5;
      since = 0;
      passed = null;
      left = 1;
      now = { ...climb.at(0), pace: 0 };
      glow = 0;
      told = 0;
      phase = "fly";
      if (stage.reduced) (hold = 0), finish();
      stage.draw();
    },
    show: (v) => {
      climb = v === null ? null : climbOf(v);
      hold = 0;
      left = 0;
      highest = walked = 0;
      now = { h: 0, u: 0, pace: 0 };
      if (v === null) (phase = "rest"), (left = 1);
      else {
        const quiet = tell;
        tell = { moment: () => {}, end: () => {} };
        finish();
        tell = quiet;
        glow = 0;
      }
      stage.draw();
    },
    skip: () => {
      if (phase !== "fly") return;
      left = 0;
      finish();
    },
    quill: (next) => {
      quill.set(next);
      stage.draw();
    },
    frame: (dt) => {
      if (hold > 0) {
        hold = Math.max(0, hold - dt);
        if (!hold) glow = 1;
      } else if (phase === "fly") step(dt);
      if (phase === "done" && climb?.bound && climb.v > 0) left = stage.reduced ? 0 : Math.max(0, left - dt / 0.35);
      past = stage.reduced ? Number(phase === "aim") : phase === "aim" ? Math.min(1, past + dt * 2) : Math.max(0, past - dt * 1.4);
      if (phase === "fly" && (told += dt) > 0.08) (told = 0), tell.moment(now);
      glow = stage.reduced ? 0 : Math.max(0, glow - dt * (phase === "done" ? 1.2 : 1.6));
      const goal = shown();
      let still = true;
      goal.forEach((g, i) => {
        const out = i % 2 ? g > view[i] : g < view[i];
        view[i] = stage.reduced || (phase === "fly" && !hold && since > 0.8 && out) ? g : view[i] + (g - view[i]) * (1 - Math.exp(-dt * (hold > 0 || since < 0.8 ? 5 : phase === "fly" ? 3 : 2.2)));
        if (Math.abs(g - view[i]) > (goal[1] - goal[0]) * 0.004) still = false;
      });
      reach = Math.max(view[1] - view[0], view[3] - view[2]) / 1.1;
      // Near the ground "up" on the screen is up from the ground, so that the rocket stands straight. Far away it is north again.
      const level = phase === "rest" ? 0 : 1 - THREE.MathUtils.smoothstep(reach, 0.12, 1.5);
      const wish = V(0, 1, 0).lerp(UP, level).normalize();
      stage.camera.up.lerp(wish, stage.reduced ? 1 : 1 - Math.exp(-dt * 6)).normalize();
      if (stage.camera.up.distanceTo(wish) > 0.002) still = false;
      sky();
      if (moon) {
        // Fixed on the sky like a star, but never behind the words.
        const back = V(0, 0, 1).applyQuaternion(stage.camera.quaternion).negate();
        const right = V(1, 0, 0).applyQuaternion(stage.camera.quaternion);
        const above = V(0, 1, 0).applyQuaternion(stage.camera.quaternion);
        moon.put(stage.camera.position.clone().addScaledVector(back, 60).addScaledVector(right, stage.upright ? 7 : 29).addScaledVector(above, stage.upright ? 1 : 13), stage.upright ? 1.7 : 2.1);
      }
      earth.drift(0.02);
      const h = km(now.h);
      const turn = now.turn ?? 0;
      const place = at(h, bend(turn));
      const [out, on] = [outward(bend(turn)), onward(bend(turn))];
      /** Where it is going, and the direction to the right of that. */
      const upright = now.rise === undefined || !climb?.v;
      const straight = science ? 0 : Math.exp(-turn / (BEND * grain(climb)));
      const going = upright ? (science && phase === "aim" ? PUSH.clone() : out.clone()) : out.clone().multiplyScalar(now.rise!).addScaledVector(on, (now.side ?? 0) * (1 - straight)).normalize();
      const far = stage.camera.position.distanceTo(place);
      // A model near the ground, a light further away. The model never grows with the distance.
      // On a phone it keeps a size at which it can be recognised. The page says that the rocket is drawn larger than it is.
      const tall = Math.max(TALL * grain(climb), stage.upright && phase === "fly" ? far * 0.075 : 0) * left;
      const model = THREE.MathUtils.smoothstep(tall / far, 0.012, 0.04);
      body.visible = model > 0.02;
      body.scale.setScalar(Math.max(1e-6, tall));
      // It stands on its tail at the start and comes down on its nose.
      const nose = climb && climb.landTurn > 0 && climb.bound ? THREE.MathUtils.smoothstep(turn / climb.landTurn, 0.2, 0.8) : 0;
      // In flight the centre of mass is on the calculated path. Only on the ground does it stand half a rocket away from it.
      const heart = place.clone().addScaledVector(going, tall * (0.5 - nose) * (1 - THREE.MathUtils.smoothstep(h, 0, tall * 2.5)));
      body.position.copy(heart).addScaledVector(going, -tall * 0.5);
      body.quaternion.setFromUnitVectors(V(0, 1, 0), going);
      marker.position.copy(heart);
      marker.visible = h < EDGE && phase !== "done";
      marker.scale.setScalar(0.034);
      (marker.material as THREE.SpriteMaterial).opacity = 1 - model;
      const burn = phase === "fly" && !hold && !science && !stage.reduced ? 1 - THREE.MathUtils.smoothstep(since, 0.9, 1.9) : 0;
      fire.forEach((puff, i) => {
        puff.visible = burn > 0.01;
        if (!puff.visible) return;
        const flicker = 0.85 + 0.15 * Math.sin(since * 41 + i * 2.1);
        puff.position.copy(body.position).addScaledVector(going, -tall * (0.06 + i * 0.17) * (0.6 + 0.4 * burn));
        puff.scale.setScalar((tall / far) * (0.5 - i * 0.06) * flicker);
        (puff.material as THREE.SpriteMaterial).opacity = burn * (0.95 - i * 0.12) * flicker;
      });
      const other = phase === "fly" && before && t < before.backTime ? before.at(t) : null;
      ghost.visible = Boolean(other && km(other.h) < EDGE);
      if (other) ghost.position.copy(at(km(other.h), other.turn));
      ghost.scale.setScalar(0.024);
      // One length on the screen for full speed (11 km/s) and one for full gravity (9.82 m/s²), however far away the camera is.
      const drawn = science && (phase === "fly" || phase === "aim") && h < EDGE;
      const [rise, pull] = [going.clone().multiplyScalar((Math.abs(now.u) / 11) * far * 0.17), heart.clone().normalize().multiplyScalar(-(pullAt(now.h) / 9.82) * far * 0.14)];
      if (drawn && phase === "fly") speedArrow.set(heart, rise, far);
      else speedArrow.hide();
      if (drawn) pullArrow.set(heart, pull, far);
      else pullArrow.hide();
      layer(speedArrow, pullArrow);
      core.copy(heart);
      tip.speed.copy(heart).add(rise);
      tip.pull.copy(heart).add(pull);
      push.position.copy(at(0, phase === "done" && climb?.bound ? climb.landTurn : bend(0)));
      push.visible = glow > 0.01;
      push.scale.setScalar(0.03 + 0.07 * glow);
      (push.material as THREE.SpriteMaterial).opacity = glow;
      landing.visible = Boolean(phase === "done" && climb?.bound && climb.v > 0 && km(climb.top) < EDGE);
      if (landing.visible) landing.position.copy(at(0, climb!.landTurn));
      if (climb && walked > 1e-4) trail.draw(track);
      else trail.hide();
      if (phase === "aim") guide.draw((k) => at(0, bend(0)).addScaledVector(PUSH, (0.03 + k * 0.6) * reach));
      else guide.hide();
      const earlier = paths.filter((c) => c.v > 0 && c.v !== climb?.v).slice(-olds.length);
      olds.forEach((old, i) => {
        const c = earlier[i];
        if (c && phase !== "rest" && past > 0.01) old.fade(0.3 * past), old.draw((k) => at(Math.min(EDGE * 2, km(c.over(k * c.landTurn * 0.9999))), k * c.landTurn * 0.9999));
        else old.hide();
      });
      dots.forEach((dot, i) => {
        const m = marks[i];
        dot.visible = Boolean(m && m.v > 0 && km(m.top) < EDGE && phase !== "rest" && phase !== "fly");
        if (dot.visible) dot.position.copy(at(km(m.top), paths[i].topTurn));
      });
      // It never stands before the rocket: its body is to the right of its tail and above it. Before and after the flight it waits at the side of the picture.
      const flies = phase === "fly" && !hold && h < EDGE;
      quill.frame({ pen: flies ? place : null, size: reach * (stage.upright ? 0.062 : 0.06), side: "right", low: phase === "done", beside: stage.camera.position.clone().lerp(UP, 0.45), eyes: place });
      return phase === "fly" || glow > 0 || !still || (phase === "done" && left > 0 && Boolean(climb?.v && climb.bound)) || (phase === "aim" ? past < 1 : past > 0);
    },
    shot: () => {
      const { upright } = stage;
      if (phase === "rest") {
        // The opening picture: a large Earth that runs out of the lower right corner.
        return upright ? { from: V(0.1, 1.2, 4.1), to: V(0.1, 1.02, 0), fov: 40, grip: 1.8 } : { from: V(-0.95, 1.12, 2.95), to: V(-0.95, 0.86, 0), fov: 40, grip: 1.8 };
      }
      const small = 1 - THREE.MathUtils.smoothstep(reach, 0.15, 1.4);
      const edge = 0.16 * Math.max(view[1] - view[0], view[3] - view[2]);
      const [width, height] = [view[1] - view[0] + 2 * edge, view[3] - view[2] + 2 * edge];
      const back = stage.fit(width, height, 40);
      const to = V((view[0] + view[1]) / 2, (view[2] + view[3]) / 2, UP.z * small);
      // Near the ground the camera looks along the ground, so that the horizon is behind the rocket.
      const aside = V(0, 0, 1).addScaledVector(UP, -UP.z * small).normalize();
      return { from: to.clone().addScaledVector(aside, back).addScaledVector(UP, back * 0.1), to, fov: 40, grip: phase === "fly" ? 9 : 2.4 };
    },
    tags: () => {
      const list: Tag[] = [];
      const h = km(now.h);
      if (speedArrow.group.visible) list.push({ id: "speed", text: `v ${Math.abs(now.u).toFixed(1)} km/s`, at: tip.speed, from: core, tone: "gold" });
      if (pullArrow.group.visible) list.push({ id: "pull", text: `g ${pullAt(now.h).toFixed(pullAt(now.h) < 1 ? 2 : 1)} m/s²`, at: tip.pull, from: core, behind: core.clone().multiplyScalar(2).sub(tip.speed), tone: "coral" });
      if (phase === "fly" || phase === "done") {
        if (h < EDGE && !speedArrow.group.visible) list.push({ id: "craft", text: phase === "done" ? "" : "Your spacecraft", at: core, tone: "gold" });
        if (phase === "fly" && passed && since < passed.until) list.push({ id: "passed", text: passed.text, at: passed.at, tone: "plain" });
        if (phase === "done" && climb && km(climb.top) < EDGE) list.push({ id: "top", text: `${Number(climb.top.toPrecision(3)).toLocaleString("en")} km high at ${climb.v.toFixed(1)} km/s`, at: at(highest, climb.topTurn).addScaledVector(outward(climb.topTurn), (stage.upright ? 0.13 : 0.05) * reach), tone: "gold" });
        if (phase === "done" && climb?.bound && km(climb.top) < EDGE && climb.v > 0) list.push({ id: "back", text: `Landed ${Number(groundOf(climb.landTurn).toPrecision(3)).toLocaleString("en")} km away`, at: at(0, climb.landTurn), tone: "plain" });
      }
      if (ghost.visible && before) list.push({ id: "ghost", text: `Last launch: ${before.v.toFixed(1)} km/s`, at: ghost.position, tone: "faint" });
      const mine = phase === "done" ? climb?.v : undefined;
      marks.forEach((m, i) => {
        if (m.v > 0 && km(m.top) < EDGE && m.v !== mine && phase !== "rest" && phase !== "fly") list.push({ id: `m${m.v}`, text: `${m.v.toFixed(1)} km/s`, at: at(km(m.top), paths[i]?.topTurn), tone: "faint" });
      });
      return list.filter((x) => x.text);
    },
  };
}
/** The moment at which a climb passes a height on its way up. */
function timeAt(c: Climb, height: number) {
  let [a, b] = [0, Number.isFinite(c.topTime) ? c.topTime : 1];
  while (c.at(b).h < height && b < 1e9 && !Number.isFinite(c.topTime)) b *= 2;
  for (let i = 0; i < 60; i++) c.at((a + b) / 2).h < height ? (a = (a + b) / 2) : (b = (a + b) / 2);
  return b;
}
