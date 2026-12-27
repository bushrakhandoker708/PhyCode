import * as THREE from "three";
import { EARTH } from "../../physics.ts";
import { FIRST_PULL } from "../../tasks.ts";
import { Arrow, layer, CORAL, GOLD, materialsOf, PALE, SAGE, Trail } from "../props.ts";
import type { Shot, Stage } from "../stage.ts";
import type { Label, Look, MakeWorld } from "../world.ts";

/**
 * Space. The paths lie in the plane of X and Z, and the north pole points up. One unit is one radius of the planet,
 * or 8 radii of the Earth in the world with two bodies. Spacecraft grow with the distance of the camera, so that they can be seen.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const n = (x: number, digits = 2) => String(Number(x.toFixed(digits)));
const size3 = (x: number) => String(Number(x.toPrecision(3)));
const whole = (x: number) => Math.round(x).toLocaleString("en");

const OUT = "#include <tonemapping_fragment>\n#include <colorspace_fragment>";
const BALL = "varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main() { vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }";
type Kind = "earth" | "mars" | "moon";

/** A planet from pictures taken in space. The Earth also has clouds with their shadows, a shining sea, city lights and air. */
export async function planet(stage: Stage, kind: Kind, SUN: THREE.Vector3) {
  const small = stage.quality === "low" || window.innerWidth < 900 ? "-small" : "";
  const files = kind === "earth" ? [`earth${small}`, `earth-sky${small}`, "earth-night"] : [kind === "mars" ? `mars${small}` : "moon"];
  const [day, sky, night] = await Promise.all(files.map((name, i) => stage.texture(`/labs/${name}.webp`, { colour: i !== 1 })));
  for (const map of [day, sky, night]) if (map) (map.wrapS = THREE.RepeatWrapping), (map.anisotropy = 8);
  const skin = stage.keep(
    new THREE.ShaderMaterial({
      uniforms: { day: { value: day }, sky: { value: sky ?? null }, night: { value: night ?? null }, sun: { value: SUN }, drift: { value: 0 } },
      vertexShader: BALL,
      fragmentShader: `
        varying vec2 vUv; varying vec3 vN; varying vec3 vP;
        uniform sampler2D day, sky, night; uniform vec3 sun; uniform float drift;
        void main() {
          vec3 N = normalize(vN), E = normalize(cameraPosition - vP);
          float s = dot(N, sun), v = max(dot(N, E), 0.0);
          vec3 c = texture2D(day, vUv).rgb;
          ${kind === "earth" ? `
          // East and north on the ball, to move along the pictures.
          vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), N) + 1e-5), north = cross(N, east);
          vec2 flatSun = vec2(dot(sun, east), dot(sun, north));
          vec2 at = vec2(vUv.x + drift, vUv.y);
          float cloud = texture2D(sky, at).r;
          float thick = smoothstep(0.08, 0.85, cloud);
          float above = texture2D(sky, at + flatSun * vec2(0.0011, 0.0022)).r;
          float water = texture2D(sky, vUv).g;
          float lit = smoothstep(-0.06, 0.16, s) * max(s, 0.0) + 0.02 * smoothstep(-0.16, 0.05, s);
          // The light turns warm where the sun is low.
          vec3 light = mix(vec3(1.0, 0.52, 0.27), vec3(1.0, 0.97, 0.92), smoothstep(0.0, 0.32, s)) * lit * 3.0;
          vec3 ground = mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 0.72); ground = mix(pow(ground, vec3(1.12)), vec3(0.012, 0.045, 0.105) + ground * 0.16, water);
          ground *= 1.0 - 0.55 * smoothstep(0.1, 0.8, above) * (1.0 - thick);
          vec3 H = normalize(sun + E); float nh = max(dot(N, H), 0.0);
          float shine = (pow(nh, 160.0) * 0.1 + pow(nh, 22.0) * 0.035) * water * (1.0 - thick);
          // Clouds are bright towards the sun and dark on their far side.
          float relief = clamp(1.0 + (cloud - above) * 1.6, 0.55, 1.35);
          vec3 day3 = mix(ground * light, vec3(0.86, 0.88, 0.92) * light * relief * 0.92, thick * 0.94) + light * shine;
          vec3 lamps = pow(texture2D(night, vUv).rgb, vec3(1.7)) * vec3(1.0, 0.72, 0.42) * smoothstep(0.02, -0.12, s) * (1.0 - thick * 0.75) * 1.5;
          float edge = pow(1.0 - v, 2.6);
          vec3 air = mix(vec3(0.5, 0.2, 0.09), vec3(0.2, 0.44, 1.0), smoothstep(-0.05, 0.12, s)) * smoothstep(-0.1, 0.4, s);
          vec3 color = day3 * (1.0 - edge * 0.55) + lamps + air * (0.05 + edge * 1.05);` : kind === "mars" ? `
          float lit = smoothstep(-0.03, 0.1, s) * max(s, 0.0);
          float edge = pow(1.0 - v, 3.0);
          vec3 m = pow(mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 0.62), vec3(1.4)) * vec3(0.98, 0.9, 0.72);
          vec3 color = m * mix(vec3(1.0, 0.7, 0.5), vec3(1.0, 0.97, 0.9), smoothstep(0.0, 0.3, s)) * (lit * 2.2 + 0.004);
          color += mix(vec3(0.4, 0.5, 0.62), vec3(0.85, 0.56, 0.36), smoothstep(0.0, 0.35, s)) * edge * 0.26 * smoothstep(-0.08, 0.3, s);` : `
          // Dust sends light back to where it came from, so the full Moon looks flat.
          float lit = s > 0.0 ? 2.0 * s / (s + v + 0.05) * 0.75 + s * 0.35 : 0.0;
          vec3 color = pow(c, vec3(1.15)) * smoothstep(0.0, 0.06, s) * lit * 1.5 + c * 0.004;`}
          gl_FragColor = vec4(color, 1.0);
          ${OUT}
        }`,
    }),
  );
  const ball = new THREE.Mesh(stage.keep(new THREE.SphereGeometry(1, 160, 96)), skin);
  const group = new THREE.Group();
  group.add(ball);
  if (kind !== "moon") {
    const [high, thin] = kind === "earth" ? [1.045, 0.0085] : [1.03, 0.006];
    const air = stage.keep(
      new THREE.ShaderMaterial({
        uniforms: { sun: { value: SUN }, middle: { value: V(0, 0, 0) }, size: { value: 1 } },
        vertexShader: BALL,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fragmentShader: `
          varying vec3 vP; uniform vec3 sun, middle; uniform float size;
          void main() {
            // How close this line of sight passes to the ground, and how the sun stands there.
            vec3 d = normalize(vP - cameraPosition), o = (cameraPosition - middle) / size;
            vec3 p = o - d * dot(o, d); float b = length(p), s = dot(p / b, sun);
            float dense = exp(-max(b - 1.0, 0.0) / ${thin}) * smoothstep(${high}, ${high - 0.02}, b);
            vec3 low = ${kind === "earth" ? "vec3(1.0, 0.42, 0.15)" : "vec3(0.45, 0.55, 0.7)"}, top = ${kind === "earth" ? "vec3(0.24, 0.52, 1.0)" : "vec3(0.8, 0.52, 0.34)"};
            vec3 color = mix(low, top, smoothstep(-0.12, 0.08, s + (b - 1.0) * 6.0)) * smoothstep(-0.16, 0.36, s) * dense * ${kind === "earth" ? "1.5" : "0.4"};
            gl_FragColor = vec4(color, 1.0);
            ${OUT}
          }`,
      }),
    );
    const shell = new THREE.Mesh(stage.keep(new THREE.SphereGeometry(high, 96, 64)), air);
    shell.renderOrder = 1;
    group.add(shell);
    group.userData.air = air;
  }
  stage.scene.add(group);
  return {
    group,
    ball,
    put: (at: THREE.Vector3, size: number) => {
      group.position.copy(at);
      group.scale.setScalar(size);
      const air = group.userData.air as THREE.ShaderMaterial | undefined;
      if (air) air.uniforms.middle.value.copy(at), (air.uniforms.size.value = size);
    },
    drift: (x: number) => void (skin.uniforms.drift.value = x),
  };
}

/** Stars, the sun, and the light that the planet throws back on a spacecraft. */
export async function space(stage: Stage, glow: number, SUN: THREE.Vector3) {
  const { scene } = stage;
  const stars = await stage.texture(`/labs/stars${window.innerWidth < 900 ? "-small" : ""}.webp`, { colour: true });
  stars.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = stars;
  scene.backgroundIntensity = 0.9;
  scene.backgroundRotation.set(0.9, 1.9, 0.5);
  stage.floor = -Infinity;
  stage.exposure = 1;
  stage.sun.color.setRGB(1, 0.97, 0.92);
  stage.sun.shadow.normalBias = 0.0006;
  // A planet that fills a third of the sky, on the side of -X, and the small sun.
  const small = new THREE.Scene();
  const lamp = (color: THREE.Color, at: THREE.Vector3, size: number) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 24, 16), new THREE.MeshBasicMaterial({ color }));
    mesh.position.copy(at);
    small.add(mesh);
  };
  small.background = new THREE.Color(0.006, 0.007, 0.009);
  lamp(new THREE.Color(glow).multiplyScalar(0.9), V(-10, 0, 0), 7);
  const maker = new THREE.PMREMGenerator(stage.renderer);
  scene.environment = stage.keep(maker.fromScene(small, 0.02)).texture;
  scene.environmentIntensity = 1.5;
  maker.dispose();
  small.traverse((part) => part instanceof THREE.Mesh && (part.geometry.dispose(), (part.material as THREE.Material).dispose()));

  const canvas = Object.assign(document.createElement("canvas"), { width: 256, height: 256 });
  const c = canvas.getContext("2d")!;
  const light = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, alpha] of [[0, 1], [0.045, 1], [0.07, 0.42], [0.16, 0.14], [0.4, 0.035], [1, 0]]) light.addColorStop(at, `rgba(255,248,236,${alpha})`);
  c.fillStyle = light;
  c.fillRect(0, 0, 256, 256);
  const disc = new THREE.Sprite(stage.keep(new THREE.SpriteMaterial({ map: stage.keep(new THREE.CanvasTexture(canvas)), color: new THREE.Color(6, 5.7, 5.2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
  disc.scale.setScalar(420);
  scene.add(disc);
  return () => void disc.position.copy(stage.camera.position).addScaledVector(SUN, 1500);
}

/** A spacecraft with a size of one. `heart` is the middle of its body, where nearly all of its mass is: that point is at zero, not the middle of its outline. */
async function craft(stage: Stage, file: string, heart = V(0, 0, 0)) {
  const model = await stage.model(`/labs/${file}.glb`);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(V(0, 0, 0)).length();
  model.position.sub(box.getCenter(V(0, 0, 0))).sub(heart);
  for (const m of materialsOf(model)) {
    m.userData.wear = 0;
    const name = m.name.toLowerCase();
    // Thin metal foil, solar cells under glass, and painted parts.
    if (/gold|foil|mainpanel|mainsection|bronze/.test(name)) Object.assign(m, { metalness: 0.4, roughness: 0.42 });
    else if (/solarpanel-(face|\d)|solar_/.test(name)) Object.assign(m, { metalness: 0.15, roughness: 0.25 });
    else if (/silver|grey/.test(name)) Object.assign(m, { metalness: 0.3, roughness: 0.45 });
    else Object.assign(m, { metalness: 0.1, roughness: 0.6 });
  }
  const inner = new THREE.Group();
  inner.add(model);
  inner.scale.setScalar(1 / size);
  const group = new THREE.Group();
  group.add(inner);
  const hold = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), stage.keep(new THREE.MeshBasicMaterial({ visible: false })));
  group.add(hold);
  stage.scene.add(group);
  return { group, inner, hold };
}
/** Size of a spacecraft for the camera, so that it is as large on a far picture as on a near one. */
const sized = (stage: Stage, at: THREE.Vector3, share: number) => Math.max(0.03, stage.camera.position.distanceTo(at) * share);

/** A flat ring or dial line round the planet. */
const circle = (stage: Stage, color: number, width: number, opacity: number) => {
  const line = new Trail(stage, color, width, opacity, 128);
  stage.scene.add(line.line);
  return { line: line.line, set: (r: number) => line.draw((k) => V(r * Math.cos(k * 2 * Math.PI), 0, r * Math.sin(k * 2 * Math.PI))) };
};

/** The satellite: too slow and it falls, too fast and it leaves. */
export const orbital: MakeWorld = async (stage, tell) => {
  const SUN = V(0.74, 0.3, -0.52).normalize();
  const [earth, sky, sat] = await Promise.all([planet(stage, "earth", SUN), space(stage, 0x3f6ea8, SUN), craft(stage, "landsat", V(0, 3.6, -3.6))]);
  sat.inner.rotation.y = Math.PI / 2;
  const guide = circle(stage, PALE, 1.5, 0.35);
  const path = new Trail(stage, GOLD, 3, 1, 260);
  const old = [0.55, 0.32, 0.2].map((opacity) => new Trail(stage, SAGE, 2, opacity, 200));
  const arrows = [new Arrow(stage, GOLD, 0.0024, true), new Arrow(stage, PALE, 0.0024, true), new Arrow(stage, CORAL, 0.0024, true)];
  stage.scene.add(path.line, ...old.map((o) => o.line), ...arrows.map((a) => a.group));
  const flash = new THREE.PointLight(0xffa050, 0, 0.8);
  const burn = new THREE.Mesh(stage.keep(new THREE.SphereGeometry(0.02, 20, 12)), stage.keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.2, 1.4) })));
  stage.scene.add(flash, burn);

  type Spot = { t: number; at: THREE.Vector3 };
  /** Points close together where the satellite is fast. */
  const trace = (look: Look, run = look.run): Spot[] => {
    const list: Spot[] = [];
    const mu = 6.674e-11 * run.values.M;
    for (let t = 0; t < run.length && list.length < 900; ) {
      const f = run.at(t);
      list.push({ t, at: V(f.x / EARTH, 0, -f.y / EARTH) });
      t += 0.035 * Math.sqrt(f.d ** 3 / mu);
    }
    const f = run.at(run.length);
    list.push({ t: run.length, at: V(f.x / EARTH, 0, -f.y / EARTH) });
    return list;
  };
  const along = (list: Spot[]) => (k: number) => list[Math.round(k * (list.length - 1))].at;
  let look: Look | null = null;
  let spots: Spot[] = [];
  /** Kept while the hand moves the satellite, so that the picture does not run away from the finger. */
  let held: number | null = null;
  /** Share of the picture that the satellite fills. */
  let grow = 0.34;
  const view = (t: number, playing: boolean) => (look!.camera === "auto" ? (t === 0 && look!.guess === null && !playing && held === null ? "aim" : "side") : look!.camera);
  const place = (t: number) => {
    const f = look!.run.at(t);
    return { f, at: V(f.x / EARTH, 0, -f.y / EARTH), way: V(f.vx, 0, -f.vy) };
  };
  stage.handles = [
    {
      targets: () => [sat.hold],
      cursor: "ew-resize",
      start: () => void (held = look!.run.at(0).x / EARTH),
      // The camera looks from the side of -Z, so left is outwards.
      move: (dx) => tell.change("r", held! * (1 - dx * 0.005) * EARTH),
      end: () => void ((held = null), stage.draw()),
    },
  ];
  return {
    set: (next) => {
      look = next;
      spots = trace(next);
      guide.set(next.run.at(0).x / EARTH);
      old.forEach((o, i) => (next.before[i] ? o.draw(along(trace(next, next.before[i]))) : o.hide()));
    },
    frame: (t, playing, dt) => {
      if (!look) return false;
      const { f, at, way } = place(t);
      earth.ball.rotation.y = 2.5 + (2 * Math.PI * t) / 86164;
      earth.drift(-t * 1.2e-7);
      const aim = view(t, playing) === "aim";
      grow += ((aim ? 0.34 : 0.11) - grow) * (dt ? Math.min(1, dt * 4) : 1);
      const s = sized(stage, at, grow);
      sat.group.position.copy(at);
      sat.group.scale.setScalar(s);
      const angle = Math.atan2(-at.z, at.x);
      sat.group.rotation.y = angle;
      stage.scene.environmentRotation.y = angle;
      // In the shadow of the Earth only its own dim light is left.
      const depth = at.dot(SUN);
      const beside = at.clone().addScaledVector(SUN, -depth).length();
      stage.sun.intensity = 3.4 * (depth > 0 ? 1 : THREE.MathUtils.smoothstep(beside, 0.97, 1.03));
      stage.aimSun(SUN, at, s * 0.8);
      const until = spots.findIndex((p) => p.t > t);
      const part = until < 0 ? spots : [...spots.slice(0, until), { t, at }];
      if (t > 0) path.draw(along(part));
      else path.hide();
      const far = stage.camera.position.distanceTo(at);
      const arrow = (speed: number) => way.clone().normalize().multiplyScalar((speed / 8000) * 0.2 * far);
      const crashed = t >= look.run.length && f.d < EARTH * 1.001;
      sat.group.visible = !crashed;
      burn.visible = crashed;
      burn.position.copy(at);
      burn.scale.setScalar(far * 0.35);
      flash.position.copy(at).multiplyScalar(1.05);
      flash.intensity = crashed ? 0.5 : 0;
      if ((t === 0 || look.arrows) && f.speed > 0 && !crashed) arrows[0].set(at, arrow(f.speed), far);
      else arrows[0].hide();
      if (t === 0 && look.guess !== null && !look.open) arrows[1].set(at, V(0, 0, -1).multiplyScalar((look.guess / 8000) * 0.2 * far), far * 0.8);
      else arrows[1].hide();
      if (look.arrows && !crashed) arrows[2].set(at, at.clone().normalize().multiplyScalar((-(6.674e-11 * look.run.values.M) / f.d ** 2 / 9.8) * 0.2 * far), far);
      else arrows[2].hide();
      layer(...arrows);
      sky();
      return playing || Math.abs((aim ? 0.34 : 0.11) - grow) > 0.002;
    },
    shot: (t, playing): Shot => {
      const { at } = place(t);
      const { upright } = stage;
      const id = view(t, playing);
      if (id === "aim") {
        const out = at.clone().normalize();
        const ahead = V(out.z, 0, -out.x);
        const k = upright ? 0.8 : 0.62;
        return { from: at.clone().addScaledVector(out, k).addScaledVector(ahead, -0.5 * k).add(V(0, 0.3 * k, 0)), to: at.clone().addScaledVector(out, -0.12).addScaledVector(ahead, upright ? 0 : 0.03), fov: 40, grip: 5 };
      }
      const r = held ?? spots[0].at.x;
      let [x0, x1, z0, z1] = [-Math.max(1.05, r), r, -r, r];
      for (const p of spots) {
        if (p.t > t) break;
        [x0, x1, z0, z1] = [Math.min(x0, p.at.x), Math.max(x1, p.at.x), Math.min(z0, p.at.z), Math.max(z1, p.at.z)];
      }
      const to = V((x0 + x1) / 2, 0, (z0 + z1) / 2);
      if (id === "above") return { from: to.clone().add(V(0, stage.fit((x1 - x0) * 1.15, (z1 - z0) * 1.15, 36), -0.01)), to, fov: 36, grip: 3 };
      const back = stage.fit((x1 - x0) * (upright ? 1.36 : 1.14), Math.max(2.2, (z1 - z0) * 0.6 + 0.3), 36);
      return { from: to.clone().add(V(back * 0.1, back * 0.48, -back * 0.87)), to, fov: 36, grip: 3 };
    },
    labels: (t) => {
      const { f, at } = place(t);
      const far = stage.camera.position.distanceTo(at);
      const up = V(0, far * (0.04 + grow * 0.33), 0);
      const tags: Label[] = [{ id: "sat", text: t === 0 || look!.arrows ? `${whole(f.speed)} m/s` : `${whole(f.d / 1000)} km`, at: at.clone().add(up) }];
      if (t === 0 && look!.guess !== null && !look!.open) tags.push({ id: "guess", text: `Your circle ${whole(look!.guess)} m/s`, at: at.clone().add(V(0, 0, -(look!.guess / 8000) * 0.2 * far)), tone: "plain" });
      return tags;
    },
  };
};

/** A craft that goes out from Mars and measures how gravity gets weaker. */
export const gravity: MakeWorld = async (stage, tell) => {
  const SUN = V(0.82, 0.28, 0.5).normalize();
  const [mars, sky, probe] = await Promise.all([planet(stage, "mars", SUN), space(stage, 0xa8653f, SUN), craft(stage, "mro")]);
  mars.ball.rotation.y = 1.2;
  const rule = new Trail(stage, PALE, 1.5, 0.5, 2);
  const rings = [2, 3, 4].map((r) => { const c = circle(stage, PALE, 1.2, 0.13); c.set(r); return c; });
  const spot = circle(stage, GOLD, 2.5, 0.95);
  const left = Array.from({ length: 7 }, () => new Arrow(stage, SAGE, 0.0016, true));
  const [now, wish, goal] = [new Arrow(stage, CORAL, 0.0024, true), new Arrow(stage, GOLD, 0.0024, true), new Arrow(stage, PALE, 0.0015)];
  stage.scene.add(rule.line, ...[...left, now, wish, goal].map((a) => a.group));
  rule.draw((k) => V(1 + k * 3.1, 0, 0));
  /** The length of an arrow for the pull on the ground. */
  const FULL = 0.62;
  const point = (x: number) => V(x, 0, 0);
  let look: Look | null = null;
  let held: number | null = null;
  const pad = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), stage.keep(new THREE.MeshBasicMaterial({ visible: false })));
  stage.scene.add(pad);
  stage.handles = [
    {
      targets: () => [probe.hold, pad],
      cursor: "ew-resize",
      start: () => void (held = look!.values.r),
      move: (dx) => tell.change("r", held! + dx * 0.006),
      end: () => void ((held = null), stage.draw()),
    },
  ];
  let grow = 0.3;
  const view = (t: number, playing: boolean) => (look!.camera === "auto" ? (t === 0 && look!.guess === null && !playing && held === null ? "aim" : "side") : look!.camera);
  const stops = left.map((_, i) => 1 + i * 0.5);
  return {
    set: (next) => {
      look = next;
      pad.position.copy(point(next.values.r));
      spot.set(0.05);
      spot.line.position.copy(point(next.values.r));
    },
    frame: (t, playing, dt) => {
      if (!look) return false;
      const f = look.run.at(t);
      const at = point(f.x);
      const share = view(t, playing) === "aim" ? 0.3 : 0.13;
      grow += (share - grow) * (dt ? Math.min(1, dt * 4) : 1);
      const s = sized(stage, at, grow);
      // On the ground it stands beside the point, so that the planet does not cut it.
      probe.group.position.copy(at).add(V(s * 0.3 * Math.max(0, 1 - (f.x - 1) * 4), 0, 0));
      probe.group.scale.setScalar(s);
      probe.inner.rotation.set(0.3, 2.3, 0.2);
      stage.sun.intensity = 3.4;
      stage.aimSun(SUN, probe.group.position, s * 0.8);
      const arrow = (a: Arrow, x: number, pull: number, up: number, size: number) => a.set(V(x, up, 0), V(-pull * FULL, 0, 0), size);
      const far = stage.camera.position.distanceTo(at);
      // The arrow that the craft leaves behind at every half radius.
      left.forEach((a, i) => (t > 0 && stops[i] <= f.x + 1e-9 && stops[i] > 1 ? arrow(a, stops[i], 1 / stops[i] ** 2, 0, far) : a.hide()));
      // The pull and the guess start at the craft. The full pull above them is a ruler: how long the arrow is on the ground.
      if (t > 0) now.set(probe.group.position, V(-f.pull * FULL, 0, 0), far);
      else now.hide();
      const r = look.values.r;
      if (look.guess !== null) t > 0 ? arrow(wish, r, look.guess, 0, far) : wish.set(probe.group.position, V(-look.guess * FULL, 0, 0), far);
      else wish.hide();
      layer(...left, now, wish);
      // What one full pull looks like, to compare with.
      arrow(goal, r, 1, 0.21, far);
      goal.group.visible = look.guess !== null || t > 0;
      sky();
      return playing || Math.abs(share - grow) > 0.002;
    },
    shot: (t, playing): Shot => {
      const f = look!.run.at(t);
      const { upright } = stage;
      const id = view(t, playing);
      const r = held ?? look!.values.r;
      if (id === "aim") return { from: V(f.x + 0.5, 0.26, upright ? 0.62 : 0.52), to: V(f.x + (upright ? 0.05 : -0.06), 0.02, upright ? -0.03 : 0), fov: 42, grip: 4 };
      const wide = Math.max(2.3, r + 0.75);
      const to = V((r + 0.3) / 2 + 0.1, 0, 0);
      if (id === "above") return { from: to.clone().add(V(0, stage.fit(wide * 1.5, 2.2, 36), 0.01)), to, fov: 36, grip: 3 };
      const back = stage.fit(wide * (upright ? 1.1 : 1.25), upright ? 2.4 : 1.7, 36);
      return { from: to.clone().add(V(back * 0.16, back * 0.3, back * 0.94)), to, fov: 36, grip: 3 };
    },
    labels: (t) => {
      const { run, values, guess } = look!;
      const f = run.at(t);
      const tags: Label[] = [];
      const near = look!.camera === "aim" || (look!.camera === "auto" && t === 0 && guess === null && held === null);
      if (!near) [2, 3, 4].forEach((r) => r < values.r + 1 && Math.abs(r - values.r) > (stage.upright ? 0.8 : 0.35) && tags.push({ id: `r${r}`, text: `${r} radii`, at: V(r, -0.12, 0), tone: "faint" }));
      tags.push({ id: "here", text: `${n(values.r)} radii`, at: V(values.r, -0.17, 0), tone: "gold" });
      if (t > 0) tags.push({ id: "pull", text: `${n(f.pull, 3)}×`, at: V(f.x, 0.24, 0) });
      else if (guess !== null) tags.push({ id: "guess", text: `Your guess ${n(guess)}×`, at: V(values.r, 0.26, 0), tone: "gold" });
      return tags;
    },
  };
};

/** Two bodies that pull each other equally hard and turn round one point. */
export const attraction: MakeWorld = async (stage, tell) => {
  const SUN = V(0.45, 0.25, 0.86).normalize();
  const UNIT = 8 * EARTH;
  const [earth, moon, sky] = await Promise.all([planet(stage, "earth", SUN), planet(stage, "moon", SUN), space(stage, 0x3f6ea8, SUN)]);
  const first = [0, 1].map(() => new Arrow(stage, PALE, 0.0016, true));
  const wished = [0, 1].map(() => new Arrow(stage, GOLD, 0.002, true));
  const truth = [0, 1].map(() => new Arrow(stage, CORAL, 0.0024, true));
  const paths = [new Trail(stage, SAGE, 2, 0.8, 128), new Trail(stage, SAGE, 2, 0.8, 128)];
  const middle = circle(stage, GOLD, 2.5, 0.95);
  middle.set(0.1);
  (middle.line.material as THREE.Material).depthTest = false;
  middle.line.renderOrder = 3;
  stage.scene.add(...[...first, ...wished, ...truth].map((a) => a.group), ...paths.map((p) => p.line));
  const hold = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), stage.keep(new THREE.MeshBasicMaterial({ visible: false })));
  stage.scene.add(hold);
  let look: Look | null = null;
  let held: number | null = null;
  const sizes = () => [Math.cbrt(look!.values.m1 / 5.97e24), 0.2727 * Math.cbrt(look!.values.m2 / 7.35e22)];
  const places = (t: number) => {
    const f = look!.run.at(t);
    return [V(f.ax / UNIT, 0, -f.ay / UNIT), V(f.x / UNIT, 0, -f.y / UNIT)];
  };
  /** An arrow is as long as the pull is strong, until it would cover the other body. */
  const long = (times: number) => Math.min(times * 1.7, (look!.values.r / UNIT) * 0.42);
  stage.handles = [
    {
      targets: () => [hold],
      cursor: "ew-resize",
      start: () => void (held = look!.values.r / UNIT),
      move: (dx) => tell.change("r", held! * (1 + dx * 0.003) * UNIT),
      end: () => void ((held = null), stage.draw()),
    },
  ];
  return {
    set: (next) => void (look = next),
    frame: (t, playing) => {
      if (!look) return false;
      const at = places(t);
      const size = sizes();
      earth.put(at[0], size[0]);
      moon.put(at[1], size[1]);
      earth.ball.rotation.y = 2.5 + (2 * Math.PI * t) / 86164;
      // The Moon always shows the Earth the same side.
      moon.ball.rotation.y = Math.atan2(-at[1].z, at[1].x) + Math.PI;
      hold.position.copy(at[1]);
      hold.scale.setScalar(Math.max(0.6, size[1] * 1.3));
      const far = stage.camera.position.distanceTo(at[0].clone().add(at[1]).multiplyScalar(0.5));
      const toMoon = at[1].clone().sub(at[0]).normalize();
      const put = (pair: Arrow[], times: number) => pair.forEach((a, i) => a.set(at[i], toMoon.clone().multiplyScalar((i ? -1 : 1) * long(times)), far));
      const hide = (pair: Arrow[]) => pair.forEach((a) => a.hide());
      if (t === 0 || look.open) put(first, 1);
      else hide(first);
      const close = look.camera === "aim" || (look.camera === "auto" && t === 0 && look.pair[0] === null && held === null);
      if (close) hide(first);
      if (look.pair[0] !== null) put(wished, look.pair[0]);
      else hide(wished);
      if (t > 0) put(truth, look.run.result / FIRST_PULL);
      else hide(truth);
      [0, 1].forEach((i) => layer(first[i], wished[i], truth[i]));
      middle.line.visible = t > 0 || look.arrows;
      const { run } = look;
      paths.forEach((p, i) => (t > 0 ? p.draw((k) => { const f = run.at(k * t); return i ? V(f.x / UNIT, 0, -f.y / UNIT) : V(f.ax / UNIT, 0, -f.ay / UNIT); }) : p.hide()));
      stage.aimSun(SUN, at[1], 1);
      sky();
      return playing;
    },
    shot: (t, playing): Shot => {
      const at = places(t);
      const { upright } = stage;
      const id = look!.camera === "auto" ? (t === 0 && look!.pair[0] === null && !playing && held === null ? "aim" : "side") : look!.camera;
      const r = held ?? look!.values.r / UNIT;
      const [, small] = sizes();
      if (id === "aim") {
        const out = at[1].clone().sub(at[0]).normalize();
        const beside = V(out.z, 0, -out.x);
        const k = small * (upright ? 8.5 : 3.6) + 0.2;
        return { from: at[1].clone().addScaledVector(out, k).addScaledVector(beside, -k * (upright ? 0.27 : 0.5)).add(V(0, k * 0.05, 0)), to: at[1].clone().addScaledVector(beside, -small * (upright ? 0.75 : 0.9)).add(V(0, small * (upright ? 0.6 : 0.15), 0)), fov: 34, grip: 4 };
      }
      if (t > 0 || id === "above") {
        const back = stage.fit(r * 2.25 + 0.6, id === "above" ? r * 2.3 : r * 0.95 + 0.4, 34);
        return { from: id === "above" ? V(0, back, 0.01) : V(0, back * 0.42, back * 0.9), to: V(0, 0, 0), fov: 34, grip: 3 };
      }
      const to = V(r / 2, 0, 0);
      const back = stage.fit(r + 2.6, 2.6, 34);
      return { from: to.clone().add(V(back * 0.1, back * 0.24, back * 0.96)), to, fov: 34, grip: 3 };
    },
    labels: (t) => {
      const { run, values } = look!;
      const guess = look!.pair[0];
      const at = places(t);
      const size = sizes();
      const times = run.result / FIRST_PULL;
      const cut = times * 1.7 > (values.r / UNIT) * 0.42 ? ", arrow cut short" : "";
      const text = t > 0 ? [`${size3(times)}×`, `${size3(times)}×${cut}`] : ["Earth", "Moon"];
      const tags: Label[] = at.map((p, i) => ({ id: `body${i}`, text: text[i], at: p.clone().add(V(0, size[i] + 0.12, 0)) }));
      if (t > 0 || look!.arrows) tags.push({ id: "middle", text: "Common centre", at: V(0, -size[0] - 0.75, 0), tone: "gold" });
      if (t === 0 && guess !== null) tags.push({ id: "guess", text: `Your guess ${n(guess)}×`, at: V(values.r / UNIT / 2, 0.3, 0), tone: "gold" });
      return tags;
    },
  };
};
