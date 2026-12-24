import * as THREE from "three";
import { Arrow, CORAL, GOLD, materialsOf, PALE } from "../props.ts";
import type { Shot, Stage } from "../stage.ts";
import type { Label, Look, MakeWorld } from "../world.ts";

/**
 * A lake, 11 metres deep, for the two water labs. The surface is at height 0. The camera stays under water.
 * Water takes red light first, then the rest, so far things turn blue-green. The sun pattern on the bed was calculated from bent rays.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SUN = V(0.34, 0.9, 0.28).normalize();
const n = (x: number, digits = 1) => String(Number(x.toFixed(digits)));
const whole = (x: number) => Math.round(x).toLocaleString("en");
const OUT = "#include <tonemapping_fragment>\n#include <colorspace_fragment>";
const WATER = `
  uniform sampler2D tRays; uniform float uFlow, uBeam;
  vec3 body(vec3 d, float y) {
    float up = d.y * 0.5 + 0.5;
    return mix(vec3(0.003, 0.024, 0.034), vec3(0.05, 0.27, 0.31), pow(up, 2.0)) * mix(1.3, 0.62, clamp(-y / 11.0, 0.0, 1.0));
  }
  vec3 through(vec3 c, vec3 at) {
    vec3 v = at - cameraPosition; float d = length(v);
    return c * exp(-vec3(0.1, 0.03, 0.032) * d) + body(v / d, cameraPosition.y) * (1.0 - exp(-0.052 * d));
  }
  float rays(vec3 p) {
    vec2 q = (p.xz - p.y * vec2(${(SUN.x / SUN.y).toFixed(3)}, ${(SUN.z / SUN.y).toFixed(3)})) * 0.19;
    float a = texture2D(tRays, q + uFlow * vec2(0.011, 0.007)).r, b = texture2D(tRays, q.yx * 0.83 - uFlow * vec2(0.008, 0.012) + 0.37).r;
    float k = min(a, b); return k * k * 5.0;
  }`;

/** Everything in the lake goes through this: sun pattern, light lost on the way down, and water between it and the eye. */
function wet(material: THREE.Material, shared: Record<string, THREE.IUniform>) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWet;").replace("#include <project_vertex>", "#include <project_vertex>\nvWet = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vWet;${WATER}`)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.directDiffuse *= 0.35 + 1.5 * rays(vWet);" + (material instanceof THREE.MeshLambertMaterial ? "\nreflectedLight.indirectDiffuse += diffuseColor.rgb * mix(vec3(0.03, 0.08, 0.08), vec3(0.5, 0.78, 0.75), dot(normal, viewMatrix[1].xyz) * 0.5 + 0.5);" : ""))
      .replace("#include <opaque_fragment>", "#include <opaque_fragment>\ngl_FragColor.rgb = through(gl_FragColor.rgb * exp(vec3(0.075, 0.016, 0.02) * min(vWet.y, 0.0)), vWet);");
  };
}

async function lake(stage: Stage) {
  const { scene } = stage;
  const [set, rays, sand, bump] = await Promise.all([stage.model("/labs/lake.glb"), stage.texture("/labs/caustics.webp", { repeat: 1 }), stage.texture("/labs/lakesand-d.webp", { colour: true, repeat: 0.42 }), stage.texture("/labs/lakesand-n.webp", { repeat: 0.42 })]);
  const shared: Record<string, THREE.IUniform> = { tRays: { value: rays }, uFlow: { value: 3 }, uBeam: { value: 1 } };
  const soak = (root: THREE.Object3D, wear = 0) => materialsOf(root).forEach((m) => { m.userData.wear = wear; wet(m, shared); });
  // Wet stone and sand do not shine under water, so they get the plain light model. It is much faster.
  const plain = new Map<THREE.Material, THREE.Material>();
  for (const m of materialsOf(set)) {
    const bed = m.name === "sand";
    const { color, map, normalMap } = m as THREE.MeshStandardMaterial;
    const next = stage.keep(new THREE.MeshLambertMaterial({ color, map: bed ? sand : map, normalMap: bed ? bump : normalMap, normalScale: new THREE.Vector2(1.2, 1.2) }));
    wet(next, shared);
    plain.set(m, next);
  }
  set.traverse((part) => part instanceof THREE.Mesh && (part.material = plain.get(part.material) ?? part.material));
  scene.add(set);
  stage.exposure = 1.25;
  stage.floor = -10.7;
  stage.roof = -0.25;
  stage.sun.color.setRGB(0.92, 1, 0.95);
  stage.sun.intensity = 7;

  // Light from everywhere: bright above, dark below.
  const small = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec3 vP; void main() { float u = normalize(vP).y; gl_FragColor = vec4(mix(vec3(0.03, 0.12, 0.13), vec3(0.75, 1.35, 1.3), smoothstep(-0.2, 1.0, u)) + vec3(1.6, 1.9, 1.8) * smoothstep(0.72, 0.9, u), 1.0); }" }));
  small.add(dome);
  const maker = new THREE.PMREMGenerator(stage.renderer);
  scene.environment = stage.keep(maker.fromScene(small, 0.03)).texture;
  scene.environmentIntensity = 0.5;
  maker.dispose();
  dome.geometry.dispose();
  dome.material.dispose();

  const POINT = "varying vec3 vP; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }";
  const paint = (fragment: string, more: THREE.ShaderMaterialParameters = {}) => stage.keep(new THREE.ShaderMaterial({ uniforms: { ...shared, sun: { value: SUN } }, vertexShader: POINT, fragmentShader: `varying vec3 vP; uniform vec3 sun; ${WATER} void main() { ${fragment}\n${OUT}\n}`, ...more }));
  const deep = new THREE.Mesh(stage.keep(new THREE.SphereGeometry(120, 32, 20)), paint("vec3 d = normalize(vP - cameraPosition); gl_FragColor = vec4(body(d, cameraPosition.y), 1.0);", { side: THREE.BackSide, depthWrite: false }));
  // After the solid things, so that only what is really seen is worked out.
  deep.renderOrder = 1;
  // The surface from below. Straight up you see the sky, and further out a mirror of the deep.
  const top = new THREE.Mesh(
    stage.keep(new THREE.CircleGeometry(110, 48).rotateX(Math.PI / 2)),
    paint(`
      vec3 v = vP - cameraPosition; float d = length(v); v /= d;
      vec2 g = vec2(0.0); float t = uFlow; float fine = 1.0 / (1.0 + d * 0.08);
      for (int i = 0; i < 7; i++) { float a = float(i) * 2.4 + 0.5, k = 0.7 * pow(1.55, float(i)); vec2 w = vec2(cos(a), sin(a)); g += w * cos(dot(w, vP.xz) * k + t * sqrt(k * 9.8) * 0.5 + float(i) * 1.7 + 0.6 * sin(dot(w.yx, vP.xz) * k * 0.6)) * (i < 4 ? 0.055 : 0.05 * fine); }
      vec3 N = normalize(vec3(g.x, -1.0, g.y));
      vec3 r = refract(v, N, 1.333), m = reflect(v, N);
      vec3 low = body(vec3(m.x, -abs(m.y), m.z), cameraPosition.y) * 1.15;
      vec3 c = low;
      if (dot(r, r) > 0.0) {
        float s = max(dot(normalize(r), sun), 0.0);
        vec3 sky = mix(vec3(0.75, 1.02, 1.08), vec3(0.42, 0.8, 1.0), clamp(r.y, 0.0, 1.0)) * 0.95 + vec3(1.0, 0.95, 0.85) * (pow(s, 24.0) * 0.8 + pow(s, 420.0) * 14.0);
        float cosine = abs(dot(v, N)); c = mix(low, sky, smoothstep(0.66, 0.78, cosine) * 0.94);
      }
      gl_FragColor = vec4(through(c, vP), 1.0);`),
  );
  scene.add(deep, top);
  top.renderOrder = 1;
  // Beams of sunlight, as thin sheets one behind the other.
  const beam = paint(
    `float x = vP.x + vP.y * ${(-SUN.x / SUN.y).toFixed(3)}; float a = texture2D(tRays, vec2(x * 0.055 + vP.z * 0.31, vP.z * 0.17 + uFlow * 0.006)).r;
     float b = texture2D(tRays, vec2(x * 0.021 - vP.z * 0.13, 0.4 + vP.z * 0.29 - uFlow * 0.004)).r;
     float k = smoothstep(0.3, 0.95, a) * smoothstep(0.2, 0.8, b) * smoothstep(0.0, -0.8, vP.y) * exp(vP.y * 0.24) * smoothstep(1.5, 6.0, distance(vP, cameraPosition));
     gl_FragColor = vec4(vec3(0.55, 1.0, 0.92) * min(k, 0.6) * 0.24 * uBeam, 1.0);`,
    { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide },
  );
  const sheet = stage.keep(new THREE.PlaneGeometry(46, 11).translate(0, -5.5, 0));
  for (const z of [-5.5, -1.8]) {
    const mesh = new THREE.Mesh(sheet, beam);
    mesh.position.z = z;
    mesh.renderOrder = 2;
    scene.add(mesh);
  }
  // Dust in the water.
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dust = stage.keep(new THREE.BufferGeometry());
  dust.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 700 }, () => [(random() - 0.5) * 16, -random() * 11, (random() - 0.6) * 14]).flat(), 3));
  const speck = stage.keep(new THREE.PointsMaterial({ color: 0x9fd6c8, size: 0.016, transparent: true, opacity: 0.4, depthWrite: false }));
  // Never larger than a few dots, also right in front of the camera.
  speck.onBeforeCompile = (shader) => void (shader.vertexShader = shader.vertexShader.replace("#include <logdepthbuf_vertex>", "gl_PointSize = min(gl_PointSize, 3.0);\n#include <logdepthbuf_vertex>"));
  const motes = new THREE.Points(dust, speck);
  scene.add(motes);
  stage.castFar(SUN, V(0, -9, -3), 20, [set]);
  return {
    soak,
    /** Moves the water while something runs. */
    flow: (dt: number) => {
      shared.uFlow.value += dt;
      // The simplest quality adds light to finished colours, where the same amount looks far brighter.
      shared.uBeam.value = stage.quality === "low" ? 0.3 : 1;
      motes.position.set(Math.sin(shared.uFlow.value * 0.2) * 0.2, Math.sin(shared.uFlow.value * 0.31) * 0.1, 0);
      deep.position.copy(stage.camera.position);
    },
  };
}

const rod = (stage: Stage, material: THREE.Material, r: number) => {
  const mesh = new THREE.Mesh(stage.keep(new THREE.CylinderGeometry(r, r, 1, 10)), material);
  stage.scene.add(mesh);
  return (a: THREE.Vector3, b: THREE.Vector3) => {
    const d = b.clone().sub(a);
    mesh.position.copy(a).addScaledVector(d, 0.5);
    mesh.scale.set(1, Math.max(1e-3, d.length()), 1);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  };
};

/** A sampler goes down from a boat, and the water presses on it from all sides. */
export const pressure: MakeWorld = async (stage, tell) => {
  const [water, probe, boat] = await Promise.all([lake(stage), stage.model("/labs/sampler.glb"), stage.model("/labs/hull.glb")]);
  water.soak(probe, 0.25);
  water.soak(boat, 0.5);
  boat.position.set(0.9, 0, -2.1);
  const own = <T extends THREE.Material>(m: T) => (water.soak(new THREE.Mesh(undefined, stage.keep(m))), m);
  const steel = own(new THREE.MeshStandardMaterial({ color: 0x9aa09c, roughness: 0.4, metalness: 0.8 }));
  const cable = rod(stage, steel, 0.009);
  const line = rod(stage, own(new THREE.MeshStandardMaterial({ color: 0xd9d2bb, roughness: 0.9 })), 0.012);
  line(V(-1.05, 0, 0), V(-1.05, -10.9, 0));
  // A band at every metre of the measuring line, a wide one at every second.
  const band = own(new THREE.MeshStandardMaterial({ color: 0xd8902a, roughness: 0.7 }));
  for (let i = 1; i <= 10; i++) {
    const mesh = new THREE.Mesh(stage.keep(new THREE.CylinderGeometry(0.03, 0.03, i % 2 ? 0.05 : 0.13, 16)), band);
    mesh.position.set(-1.05, -i, 0);
    stage.scene.add(mesh);
  }
  const mark = new THREE.Mesh(stage.keep(new THREE.TorusGeometry(0.68, 0.011, 8, 72).rotateX(Math.PI / 2)), stage.keep(new THREE.MeshBasicMaterial({ color: GOLD, toneMapped: false })));
  const pad = new THREE.Mesh(stage.keep(new THREE.CylinderGeometry(0.8, 0.8, 0.7, 16)), stage.keep(new THREE.MeshBasicMaterial({ visible: false })));
  const hold = new THREE.Mesh(stage.keep(new THREE.CylinderGeometry(0.55, 0.55, 1.4, 12)), pad.material);
  stage.scene.add(probe, boat, mark, pad, hold);
  const sides = Array.from({ length: 8 }, (_, i) => V(Math.cos((i * Math.PI) / 4 + 0.2), 0, Math.sin((i * Math.PI) / 4 + 0.2)));
  const arrows = [...sides, V(0, 1, 0), V(0, -1, 0)].map((way) => ({ way, arrow: new Arrow(stage, CORAL, 0.013) }));
  stage.scene.add(...arrows.map((a) => a.arrow.group));
  let look: Look | null = null;
  let from = 0;
  stage.handles = [{ targets: () => [hold, pad], cursor: "ns-resize", start: () => void (from = look!.values.h), move: (_dx, dy) => tell.change("h", from + dy * 0.016) }];
  return {
    set: (next) => void (look = next),
    frame: (t, playing, dt) => {
      if (!look) return false;
      const f = look.run.at(t);
      water.flow(playing ? dt : 0);
      probe.position.set(0, f.y, 0);
      probe.rotation.y = 0.3 + f.y * 0.12;
      hold.position.copy(probe.position);
      mark.position.y = pad.position.y = -look.values.h;
      cable(V(0, 0.4, 0), V(0, f.y + 0.9, 0));
      arrows.forEach(({ way, arrow }) => {
        const long = (f.p / 100000) * 0.95;
        const out = way.y ? (way.y > 0 ? 0.98 : 0.6) : 0.5;
        if (t > 0 || look!.arrows) arrow.set(probe.position.clone().addScaledVector(way, out + long), way.clone().multiplyScalar(-long));
        else arrow.hide();
      });
      stage.aimSun(SUN, probe.position, 1.6);
      return playing;
    },
    shot: (t, playing): Shot => {
      const { run, values, guess, camera } = look!;
      const f = run.at(t);
      const { upright } = stage;
      const id = camera === "auto" ? (t === 0 && guess === null && !playing ? "start" : t === 0 && !playing ? "above" : "aim") : camera;
      if (id === "start") return { from: V(-1.7, -2.5, upright ? 4.6 : 3.7), to: V(upright ? 0 : -0.35, -0.85, 0), fov: 52, soft: 0.6, grip: 3 };
      if (id === "above") {
        const { back, fov } = stage.inside(3.4, Math.max(3.4, values.h + 1.4), 9.5, 44, 78);
        const y = -Math.max(3.4, values.h + 1.4) / 2 + 0.5;
        return { from: V(-back * 0.3, y - 0.3, back * 0.95), to: V(-0.2, y, 0), fov, grip: 3 };
      }
      const back = stage.fit(upright ? 2 : 3, upright ? 1.8 : 2.1, 44);
      return { from: V(-back * 0.42, f.y + 0.55 - back * 0.05, back * 0.9), to: V(-0.1, f.y + 0.1, 0), fov: 44, soft: 0.8, grip: 5 };
    },
    labels: (t) => {
      const { run, values, guess } = look!;
      const f = run.at(t);
      const tags: Label[] = [2, 4, 6, 8, 10].filter((d) => Math.abs(d - values.h) > 0.45 || t > 0).map((d) => ({ id: `m${d}`, text: `${d} m`, at: V(-1.4, -d, 0), tone: "faint" }));
      if (t === 0) tags.push({ id: "aim", text: `${n(values.h)} m`, at: V(-0.95, -values.h + 0.12, 0), tone: "gold" });
      if (t > 0) tags.push({ id: "p", text: `${whole(f.p)} Pa`, at: V(0.75, f.y + 0.75, 0) });
      else if (guess !== null) tags.push({ id: "guess", text: `Your guess ${whole(guess)} Pa`, at: V(0.95, -values.h + 0.12, 0), tone: "gold" });
      return tags;
    },
  };
};

/**
 * An old cannon under a bag of air. Too little air and it sinks, too much and it goes up.
 * The pull starts at the centre of mass of the cannon: the barrel as solid iron and the carriage as oak, each with the middle of its
 * own part of the model. The push starts in the middle of the water that the bag moves aside. The bag hangs straight above the cannon's centre.
 */
const HEART = V(-0.14, 0.21, 0);
/** The middle of the bag above its hook, for a bag of one cubic metre. */
const MIDDLE = 1.128;
export const buoyancy: MakeWorld = async (stage, tell) => {
  const [water, gun, bag] = await Promise.all([lake(stage), stage.model("/labs/cannon.glb"), stage.model("/labs/airbag.glb")]);
  water.soak(gun, 0.7);
  water.soak(bag, 0.35);
  for (const m of materialsOf(bag)) if (m.name === "cloth_yellow") Object.assign(m, { side: THREE.DoubleSide, emissive: new THREE.Color(0x3a2200), emissiveIntensity: 0.35 });
  const webbing = stage.keep(new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.8 }));
  water.soak(new THREE.Mesh(undefined, webbing));
  const slings = [[-0.52, 0.18], [-0.52, -0.18], [0.52, 0.18], [0.52, -0.18]].map(([x, z]) => ({ at: V(HEART.x + x, 0.2, z), pull: rod(stage, webbing, 0.012) }));
  const DEEP = -7;
  const HOOK = 0.95;
  const hold = new THREE.Mesh(stage.keep(new THREE.SphereGeometry(0.75, 12, 8)), stage.keep(new THREE.MeshBasicMaterial({ visible: false })));
  const [up, down, wish] = [new Arrow(stage, CORAL, 0.02, true), new Arrow(stage, PALE, 0.02, true), new Arrow(stage, GOLD, 0.013, true)];
  stage.scene.add(gun, bag, hold, up.group, down.group, wish.group);
  /** Both forces have one scale. */
  const LONG = 0.85 / 4900;
  let look: Look | null = null;
  let from = 0;
  stage.handles = [{ targets: () => [hold], cursor: "ns-resize", start: () => void (from = look!.values.V), move: (_dx, dy) => tell.change("V", from - dy * 0.003) }];
  const size = () => Math.max(0.24, Math.cbrt(look!.values.V));
  const middle = (t: number) => V(0, DEEP + look!.run.at(t).y + HOOK + MIDDLE * size(), 0);
  /** The height above the cannon that the picture has to show. */
  const above = (t: number) => {
    const { run, guess, open } = look!;
    return HOOK + Math.max(1.85 * size(), MIDDLE * size() + Math.max(t > 0 || open ? run.result : 0, guess ?? 0) * LONG + 0.25);
  };
  return {
    set: (next) => void (look = next),
    frame: (t, playing, dt) => {
      if (!look) return false;
      const { run, values, guess } = look;
      const f = run.at(t);
      water.flow(playing ? dt : 0);
      const y = DEEP + f.y;
      const sway = Math.sin(t * 1.3) * 0.02 * Math.min(1, t);
      gun.rotation.set(sway * 0.6, 0.35, sway);
      const heart = HEART.clone().applyEuler(gun.rotation);
      gun.position.set(-heart.x, y, -heart.z);
      const s = size();
      // An almost empty bag is thin, not small.
      const thin = values.V < 0.0138 ? Math.sqrt(Math.max(0.05, values.V / 0.0138)) : 1;
      bag.position.set(0, y + HOOK, 0);
      bag.scale.set(s * thin, s, s * thin);
      bag.rotation.set(sway, 0.2, sway * 1.4);
      hold.position.set(0, y + HOOK + 1.2 * s, 0);
      hold.scale.setScalar(Math.max(0.6, s));
      slings.forEach(({ at, pull }) => pull(at.clone().applyEuler(gun.rotation).add(gun.position), V(0, y + HOOK, 0)));
      down.set(V(0, y + heart.y, 0), V(0, -values.W * LONG, 0));
      const air = middle(t);
      if (t > 0 || look.open) up.set(air, V(0, run.result * LONG, 0));
      else up.hide();
      if (guess !== null) wish.set(air.clone().add(V(0.14, 0, 0)), V(0, guess * LONG, 0));
      else wish.hide();
      stage.aimSun(SUN, V(0, y + 0.8, 0), 2.4);
      return playing;
    },
    shot: (t, playing): Shot => {
      const { run, guess, camera } = look!;
      const y = DEEP + run.at(t).y;
      const { upright } = stage;
      const id = camera === "auto" ? (t === 0 && guess === null && !playing ? "start" : "side") : camera;
      if (id === "start") return { from: V(2.7, y - 1.1, upright ? 5.9 : 4.6), to: V(upright ? 0.1 : -0.35, y + 1.1, 0), fov: 52, soft: 0.5, grip: 3 };
      if (id === "aim") return { from: V(1.6, y + 0.25, upright ? 3.4 : 2.3), to: V(0, y + 0.15, 0), fov: 46, soft: 1.5, grip: 5 };
      if (id === "above") return { from: V(3.6, -5.6, stage.inside(3, 10.4, 10, 50, 80).back), to: V(0, -5.4, 0), fov: stage.inside(3, 10.4, 10, 50, 80).fov, grip: 3 };
      const [low, high] = [Math.min(-0.45, HEART.y - look!.values.W * LONG - 0.15), above(t)];
      const back = stage.fit(upright ? 2.7 : 3.6, high - low, 46);
      return { from: V(back * 0.3, y + 0.75, back * 0.95), to: V(0.15, y + (low + high) / 2, 0), fov: 46, soft: 0.5, grip: 5 };
    },
    labels: (t) => {
      const { run, values, guess } = look!;
      const y = DEEP + run.at(t).y;
      const [air, s] = [middle(t), size()];
      // The words keep their size on the screen, so they stand further out when the camera is far away.
      const wide = stage.camera.position.distanceTo(V(0, y + 0.8, 0)) * 0.12;
      const tags: Label[] = [{ id: "down", text: `Weight ${whole(values.W)} N`, at: V(wide, y + HEART.y - values.W * LONG * 0.8, 0) }];
      if (t === 0 || !stage.upright) tags.push({ id: "air", text: `${n(values.V, 2)} m³ of air`, at: V(-0.62 * s - wide, air.y, 0), tone: "gold" });
      if (t > 0 || look!.open) tags.push({ id: "up", text: `Push ${whole(run.result)} N`, at: V(0, air.y + run.result * LONG + 0.05, 0) });
      else if (guess !== null) tags.push({ id: "guess", text: `Your guess ${whole(guess)} N`, at: V(0.14, air.y + guess * LONG + 0.05, 0), tone: "gold" });
      return tags;
    },
  };
};
