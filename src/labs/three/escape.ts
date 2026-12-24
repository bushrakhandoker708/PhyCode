import * as THREE from "three";
import { climbOf, groundOf, pullAt, TILT, type Climb, type Place } from "../../mission/hunt.ts";
import { Arrow, CORAL, GOLD, PALE, Trail } from "./props.ts";
import type { Shot, Stage } from "./stage.ts";
import { planet, space } from "./worlds/space.ts";

/**
 * The Earth and one tilted launch, for the home page. One unit is one radius of the Earth, and the path and its times are
 * those of the exact orbit. Only two things are not to scale, and the page says so: the rocket model near the ground, and the
 * light that marks the spacecraft from far away. The model has one push at the ground, so no engine burns on the way.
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
  tone: "gold" | "plain" | "faint";
}
export interface EscapeWorld {
  /** `science` adds the arrows of speed and gravity. */
  set: (phase: Phase, marks: Mark[], science: boolean) => void;
  /** `quick` starts from further away: the first launch has shown the ground already. */
  /** `last` is the launch before: it flies along as a pale light, from the same moment. */
  play: (v: number, quick: boolean, last: number | null) => void;
  skip: () => void;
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
  const speedArrow = new Arrow(stage, GOLD);
  const pullArrow = new Arrow(stage, CORAL);
  scene.add(speedArrow.group, pullArrow.group);
  const push = light(new THREE.Color(5, 2.9, 1.2));
  const trail = new Trail(stage, GOLD, 2.5, 0.9, 120);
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

  let phase: Phase = "rest";
  let marks: Mark[] = [];
  let paths: Climb[] = [];
  let climb: Climb | null = null;
  let before: Climb | null = null;
  let science = false;
  const tip = { speed: V(0, 0, 0), pull: V(0, 0, 0) };
  let t = 0;
  let now: Moment & Partial<Place> = { h: 0, u: 0, pace: 0 };
  let highest = 0;
  let start = LOW;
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
    const view = around(phase === "aim" || phase === "fly" ? start : LOW);
    if (climb && phase !== "rest" && phase !== "aim") for (let i = 0; i <= 24; i++) seen(view, track(i / 24));
    if (climb && phase === "fly") {
      // The picture is already where the spacecraft will be in a moment, so that it never runs out of it.
      const soon = climb.at(Math.min(climb.backTime, t + now.pace * 0.4));
      seen(view, at(km(soon.h), soon.turn));
    }
    return view;
  };
  /** The path so far, up to where the picture ends. */
  const track = (part: number) => {
    const turn = part * walked;
    return at(climb ? Math.min(EDGE * 2, km(climb.over(turn))) : 0, turn);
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
    const wish = ((h + (back ? 0.05 : fast > 1 ? 0.02 : 0.0016)) * (back ? 1.5 : 1.45) * fast) / speed;
    // Around the highest point it hardly moves, so the time runs, but never too quickly to follow.
    const most = Number.isFinite(c.backTime) ? c.backTime / 4.2 : 1e5;
    const pace = Math.min(wish, most * fast);
    t += pace * dt;
    const m = c.at(t);
    now = { ...m, pace };
    walked = m.turn;
    highest = Math.max(highest, km(now.h));
    if (t >= c.backTime || km(now.h) >= EDGE) finish();
  };
  const finish = () => {
    if (!climb) return;
    const c = climb;
    if (km(c.top) < EDGE) (now = { h: 0, u: 0, pace: 0, turn: c.landTurn }), (t = c.backTime), (highest = km(c.top)), (glow = 0.45);
    // Also when the flight was skipped, the picture shows the whole way.
    else (now = { ...c.at(timeAt(c, EDGE * RADIUS)), pace: 0 }), (highest = EDGE);
    walked = now.turn ?? 0;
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
        view = shown();
      }
      if (phase !== "fly") phase = next;
      paths = marks.map((m) => climbOf(m.v));
      stage.draw();
    },
    play: (v, quick, last) => {
      climb = climbOf(v);
      before = last !== null && last > 0 && last !== v ? climbOf(last) : null;
      t = 0;
      highest = walked = 0;
      fast = quick ? 1.5 : 1;
      start = quick ? 0.3 : LOW;
      now = { ...climb.at(0), pace: 0 };
      glow = 1;
      told = 0;
      phase = "fly";
      if (stage.reduced) finish();
      stage.draw();
    },
    skip: () => (phase === "fly" ? finish() : undefined),
    frame: (dt) => {
      if (phase === "fly") step(dt);
      if (phase === "fly" && (told += dt) > 0.08) (told = 0), tell.moment(now);
      glow = Math.max(0, glow - dt * (phase === "done" ? 1.2 : 1.6));
      const goal = shown();
      let still = true;
      goal.forEach((g, i) => {
        const out = i % 2 ? g > view[i] : g < view[i];
        view[i] = stage.reduced || (phase === "fly" && out) ? g : view[i] + (g - view[i]) * (1 - Math.exp(-dt * (phase === "fly" ? 3 : 2.2)));
        if (Math.abs(g - view[i]) > (goal[1] - goal[0]) * 0.004) still = false;
      });
      reach = Math.max(view[1] - view[0], view[3] - view[2]) / 1.1;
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
      const place = at(h, turn);
      const [out, on] = [outward(turn), onward(turn)];
      /** Where it is going, and the direction to the right of that. */
      const going = now.rise === undefined ? PUSH.clone() : out.clone().multiplyScalar(now.rise).addScaledVector(on, now.side ?? 0).normalize();
      const beside = going.clone().cross(V(0, 0, 1)).normalize();
      const far = stage.camera.position.distanceTo(place);
      // A model near the ground, a light further away. The model never grows with the distance.
      const model = THREE.MathUtils.clamp(1 - (far - 0.13) / 0.55, 0, 1);
      body.visible = model > 0.02 && phase !== "rest" ? true : model > 0.02;
      body.scale.setScalar(Math.max(1e-6, 0.024 * (0.35 + 0.65 * model)));
      body.position.copy(place);
      body.quaternion.setFromUnitVectors(V(0, 1, 0), going);
      marker.position.copy(place).addScaledVector(going, 0.012 * model);
      marker.visible = h < EDGE;
      marker.scale.setScalar(0.034);
      (marker.material as THREE.SpriteMaterial).opacity = 1 - model;
      const other = phase === "fly" && before && t < before.backTime ? before.at(t) : null;
      ghost.visible = Boolean(other && km(other.h) < EDGE);
      if (other) ghost.position.copy(at(km(other.h), other.turn));
      ghost.scale.setScalar(0.024);
      // The arrows grow with the picture, so that they always read the same: full speed is one fixed length on the screen.
      const wide = reach * 0.22;
      const drawn = science && (phase === "fly" || phase === "aim") && h < EDGE;
      const foot = place.clone().addScaledVector(beside, 0.06 * reach);
      const rise = going.clone().multiplyScalar((Math.abs(now.u) / 11) * reach * 0.34);
      const pull = out.clone().multiplyScalar(-(pullAt(now.h) / 9.82) * reach * 0.3);
      if (drawn && phase === "fly") speedArrow.set(foot, rise, wide);
      else speedArrow.group.visible = false;
      if (drawn) pullArrow.set(foot.clone().addScaledVector(beside, 0.045 * reach), pull, wide);
      else pullArrow.group.visible = false;
      tip.speed.copy(foot).add(rise);
      tip.pull.copy(foot).addScaledVector(beside, 0.045 * reach).add(pull);
      push.position.copy(at(0, phase === "done" && climb?.bound ? climb.landTurn : 0));
      push.visible = glow > 0.01;
      push.scale.setScalar(0.05 + 0.13 * glow);
      (push.material as THREE.SpriteMaterial).opacity = glow;
      if (climb && walked > 1e-4) trail.draw(track);
      else trail.hide();
      if (phase === "aim") guide.draw((k) => UP.clone().addScaledVector(PUSH, (0.03 + k * 0.6) * reach));
      else guide.hide();
      const earlier = paths.filter((c) => c.v > 0 && c.v !== climb?.v).slice(-olds.length);
      olds.forEach((old, i) => {
        const c = earlier[i];
        if (c && phase !== "rest") old.draw((k) => at(Math.min(EDGE * 2, km(c.over(k * c.landTurn * 0.9999))), k * c.landTurn * 0.9999));
        else old.hide();
      });
      dots.forEach((dot, i) => {
        const m = marks[i];
        dot.visible = Boolean(m && km(m.top) < EDGE && phase !== "rest");
        if (dot.visible) dot.position.copy(at(km(m.top), paths[i].topTurn));
      });
      return phase === "fly" || glow > 0 || !still;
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
      if (phase === "fly" || phase === "done") {
        if (h < EDGE && !speedArrow.group.visible) list.push({ id: "craft", text: phase === "done" ? "" : "Your spacecraft", at: at(h, now.turn), tone: "gold" });
        if (phase === "done" && climb && km(climb.top) < EDGE) list.push({ id: "top", text: `${Number(climb.top.toPrecision(3)).toLocaleString("en")} km high at ${climb.v.toFixed(1)} km/s`, at: at(highest, climb.topTurn).addScaledVector(outward(climb.topTurn), (stage.upright ? 0.13 : 0.05) * reach), tone: "gold" });
        if (phase === "done" && climb?.bound && km(climb.top) < EDGE && climb.v > 0) list.push({ id: "back", text: `Landed ${Number(groundOf(climb.landTurn).toPrecision(3)).toLocaleString("en")} km away`, at: at(0, climb.landTurn), tone: "plain" });
      }
      if (speedArrow.group.visible) list.push({ id: "speed", text: `Speed ${Math.abs(now.u).toFixed(1)} km/s`, at: tip.speed, tone: "gold" });
      if (pullArrow.group.visible) list.push({ id: "pull", text: `Gravity ${pullAt(now.h).toFixed(1)} m/s²`, at: tip.pull, tone: "plain" });
      if (ghost.visible && before) list.push({ id: "ghost", text: `Last launch: ${before.v.toFixed(1)} km/s`, at: ghost.position, tone: "faint" });
      const mine = phase === "done" ? climb?.v : undefined;
      marks.forEach((m, i) => {
        if (km(m.top) < EDGE && m.v !== mine && phase !== "rest") list.push({ id: `m${m.v}`, text: `${m.v.toFixed(1)} km/s`, at: at(km(m.top), paths[i]?.topTurn), tone: "faint" });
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
