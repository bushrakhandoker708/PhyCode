import * as THREE from "three";
import { climbOf, pullAt, type Climb } from "../../mission/hunt.ts";
import { Arrow, CORAL, GOLD, PALE, Trail } from "./props.ts";
import type { Shot, Stage } from "./stage.ts";
import { planet, space } from "./worlds/space.ts";

/**
 * The Earth and one launch straight up, for the home page. One unit is one radius of the Earth, and heights and times are
 * those of the exact climb. Only two things are not to scale, and the page says so: the rocket model near the ground, and the
 * light that marks the spacecraft from far away. The model has one push at the ground, so no engine burns on the way.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const RADIUS = 6371;
/** The direction of the launch site, and of the flight. */
const UP = V(0.3, 0.954, 0).normalize();
const SUN = V(-0.62, 0.42, 0.66).normalize();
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

export async function escapeWorld(stage: Stage, tell: { moment: (m: Moment) => void; end: () => void }): Promise<EscapeWorld> {
  const { scene } = stage;
  const [earth, sky, rocket] = await Promise.all([planet(stage, "earth", SUN), space(stage, 0x3f6ea8, SUN), stage.model("/flight/jupiter-c.glb")]);
  stage.camera.near = 0.002;
  stage.camera.far = 3000;
  scene.backgroundIntensity = 0.7;
  stage.sun.position.copy(SUN).multiplyScalar(10);
  stage.sun.castShadow = false;
  earth.put(V(0, 0, 0), 1);
  // Florida under the rocket, with the north to the upper left.
  const [lat, lon] = [28.5, -80.6].map(THREE.MathUtils.degToRad);
  const spot = V(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon));
  const turn = new THREE.Quaternion().setFromUnitVectors(spot, UP);
  earth.group.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(UP, 0.4).multiply(turn));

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
  body.quaternion.setFromUnitVectors(V(0, 1, 0), UP);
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
  const trail = new Trail(stage, GOLD, 2.5, 0.9, 2);
  const guide = new Trail(stage, PALE, 1.2, 0.22, 2);
  const dots = Array.from({ length: 12 }, () => {
    const dot = light(new THREE.Color(1.1, 0.42, 0.3));
    dot.scale.setScalar(0.016);
    dot.visible = false;
    return dot;
  });
  scene.add(trail.line, guide.line);

  let phase: Phase = "rest";
  let marks: Mark[] = [];
  let climb: Climb | null = null;
  let before: Climb | null = null;
  let science = false;
  /** Square to the flight, to the right of the picture. */
  const BESIDE = V(UP.y, -UP.x, 0);
  const tip = { speed: V(0, 0, 0), pull: V(0, 0, 0) };
  let t = 0;
  let now: Moment = { h: 0, u: 0, pace: 0 };
  let highest = 0;
  let start = LOW;
  let glow = 0;
  let told = 0;
  let fast = 1;
  /** How far the picture reaches above the ground. It only grows during a flight, and it follows softly after it. */
  let reach = LOW;
  const at = (h: number) => UP.clone().multiplyScalar(1 + h);
  const km = (h: number) => h / RADIUS;

  const step = (dt: number) => {
    if (!climb) return;
    const c = climb;
    const h = km(now.h);
    // Every second on screen shows about the same share of the way: slow near the ground, faster far out.
    const speed = Math.max(0.05, Math.abs(now.u)) / RADIUS;
    const back = t > c.topTime;
    const wish = ((h + (back ? 0.05 : 0.0016)) * (back ? 1.5 : 1.45) * fast) / speed;
    // Around the highest point it hardly moves, so the time runs, but never too quickly to follow.
    const most = Number.isFinite(c.backTime) ? c.backTime / 4.2 : 1e5;
    const pace = Math.min(wish, most * fast);
    t += pace * dt;
    const m = c.at(t);
    now = { h: m.h, u: m.u, pace };
    highest = Math.max(highest, km(now.h));
    if (t >= c.backTime || km(now.h) >= EDGE) finish();
  };
  const finish = () => {
    if (!climb) return;
    const c = climb;
    if (km(c.top) < EDGE) (now = { h: 0, u: 0, pace: 0 }), (t = c.backTime), (highest = km(c.top)), (glow = 0.45);
    // Also when the flight was skipped, the picture shows the whole way.
    else (now = { ...c.at(timeAt(c, EDGE * RADIUS)), pace: 0 }), (highest = EDGE);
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
          highest = 0;
        }
      }
      if (phase !== "fly") phase = next;
      stage.draw();
    },
    play: (v, quick, last) => {
      climb = climbOf(v);
      before = last !== null && last > 0 && last !== v ? climbOf(last) : null;
      t = 0;
      highest = 0;
      fast = quick ? 1.5 : 1;
      start = quick ? 0.3 : LOW;
      now = { h: 0, u: v, pace: 0 };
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
      const goal = phase === "aim" ? start : phase === "rest" ? LOW : Math.min(WIDEST, Math.max(start, highest));
      reach = phase === "fly" ? Math.max(reach > start * 1.6 && highest < start ? reach + (goal - reach) * Math.min(1, dt * 3) : goal, goal) : reach + (goal - reach) * (1 - Math.exp(-dt * 2.2));
      sky();
      earth.drift(0.02);
      const h = km(now.h);
      const place = at(h);
      const far = stage.camera.position.distanceTo(place);
      // A model near the ground, a light further away. The model never grows with the distance.
      const model = THREE.MathUtils.clamp(1 - (far - 0.13) / 0.55, 0, 1);
      body.visible = model > 0.02 && phase !== "rest" ? true : model > 0.02;
      body.scale.setScalar(Math.max(1e-6, 0.024 * (0.35 + 0.65 * model)));
      body.position.copy(place);
      // It falls with its nose up: nothing turns it in this model.
      marker.position.copy(place).addScaledVector(UP, 0.012 * model);
      marker.visible = h < EDGE;
      marker.scale.setScalar(0.034);
      (marker.material as THREE.SpriteMaterial).opacity = 1 - model;
      const other = phase === "fly" && before ? km(before.at(t).h) : -1;
      ghost.visible = other >= 0 && other < EDGE;
      if (ghost.visible) ghost.position.copy(at(other)).addScaledVector(BESIDE, -0.02 * reach);
      ghost.scale.setScalar(0.024);
      // The arrows grow with the picture, so that they always read the same: full speed is one fixed length on the screen.
      const wide = reach * 0.22;
      const drawn = science && (phase === "fly" || phase === "aim") && h < EDGE;
      const foot = place.clone().addScaledVector(BESIDE, 0.1 * reach);
      const rise = UP.clone().multiplyScalar((now.u / 11) * reach * 0.34);
      const pull = UP.clone().multiplyScalar(-(pullAt(now.h) / 9.82) * reach * 0.3);
      if (drawn && phase === "fly") speedArrow.set(foot, rise, wide);
      else speedArrow.group.visible = false;
      if (drawn) pullArrow.set(foot.clone().addScaledVector(BESIDE, 0.045 * reach), pull, wide);
      else pullArrow.group.visible = false;
      tip.speed.copy(foot).add(rise);
      tip.pull.copy(foot).addScaledVector(BESIDE, 0.045 * reach).add(pull);
      push.position.copy(at(0));
      push.visible = glow > 0.01;
      push.scale.setScalar(0.05 + 0.13 * glow);
      (push.material as THREE.SpriteMaterial).opacity = glow;
      const top = phase === "done" && climb ? Math.min(EDGE, highest) : h;
      if (top > 0.001) trail.draw((k) => at(k * top));
      else trail.hide();
      if ((phase === "rest" && !stage.upright) || phase === "aim") guide.draw((k) => at(0.03 + k * 9));
      else guide.hide();
      dots.forEach((dot, i) => {
        const m = marks[i];
        dot.visible = Boolean(m && km(m.top) < EDGE);
        if (dot.visible) dot.position.copy(at(km(m.top)));
      });
      return phase === "fly" || glow > 0 || Math.abs(reach - goal) > goal * 0.004;
    },
    shot: () => {
      const { upright } = stage;
      if (phase === "rest") {
        // The opening picture: a large Earth that runs out of the lower right corner.
        return upright ? { from: V(0.1, 1.2, 4.1), to: V(0.1, 1.02, 0), fov: 40, grip: 1.8 } : { from: V(-0.95, 1.12, 2.95), to: V(-0.95, 0.86, 0), fov: 40, grip: 1.8 };
      }
      const above = reach * 1.27 + 0.004;
      const below = THREE.MathUtils.lerp(0.42 * reach, 1.25, THREE.MathUtils.smoothstep(reach, 0.05, 1.6));
      const height = above + below;
      const back = stage.fit(Math.min(2.3, height) * (upright ? 0.8 : 1), height, 40);
      const to = at((above - below) / 2);
      return { from: to.clone().add(V(0, 0, back)).addScaledVector(UP, back * 0.1), to, fov: 40, grip: phase === "fly" ? 9 : 2.4 };
    },
    tags: () => {
      const list: Tag[] = [];
      const h = km(now.h);
      if (phase === "fly" || phase === "done") {
        if (h < EDGE && !speedArrow.group.visible) list.push({ id: "craft", text: phase === "done" ? "" : "Your spacecraft", at: at(h).addScaledVector(UP, 0.03 * reach), tone: "gold" });
        if (phase === "done" && climb && km(climb.top) < EDGE) list.push({ id: "top", text: `Highest point: ${Number(climb.top.toPrecision(3)).toLocaleString("en")} km`, at: at(highest).addScaledVector(UP, 0.03 * reach), tone: "gold" });
      }
      if (speedArrow.group.visible) list.push({ id: "speed", text: `Speed ${Math.abs(now.u).toFixed(1)} km/s`, at: tip.speed, tone: "gold" });
      if (pullArrow.group.visible) list.push({ id: "pull", text: `Gravity ${pullAt(now.h).toFixed(1)} m/s²`, at: tip.pull, tone: "plain" });
      if (ghost.visible && before) list.push({ id: "ghost", text: `Last launch: ${before.v.toFixed(1)} km/s`, at: ghost.position, tone: "faint" });
      const mine = phase === "done" ? climb?.v : undefined;
      for (const m of marks) if (km(m.top) < EDGE && m.v !== mine && phase !== "rest") list.push({ id: `m${m.v}`, text: `${m.v.toFixed(1)} km/s`, at: at(km(m.top)), tone: "faint" });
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
