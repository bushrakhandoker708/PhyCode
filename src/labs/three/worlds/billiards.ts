import * as THREE from "three";
import { BALL, BEAT } from "../../physics.ts";
import { Arrow, CORAL, GOLD, materialsOf, PALE, shade } from "../props.ts";
import type { Shot } from "../stage.ts";
import type { Label, Look, MakeWorld } from "../world.ts";

/**
 * The billiard club. The balls run along X and touch at x = 0, in the middle of the table. Rings on the cloth are predictions:
 * where each ball will be a quarter of a second after the hit. Everything that stands still was lit in Blender (art/labs/club.py).
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TOP = 0.78;
const RED = 0xe0684f;
const TILT = 0.09;
/** Blender's light in the units of the page. */
const LIGHT = Math.PI;

/** A ball with spots, so that you can see it roll. */
const spotted = (base: string, spot: string) => {
  const canvas = Object.assign(document.createElement("canvas"), { width: 512, height: 256 });
  const c = canvas.getContext("2d")!;
  c.fillStyle = base;
  c.fillRect(0, 0, 512, 256);
  c.fillStyle = spot;
  for (const x of [0, 128, 256, 384, 512]) c.beginPath(), c.arc(x, 128, 11, 0, 7), c.fill();
  c.fillRect(0, 0, 512, 10);
  c.fillRect(0, 246, 512, 10);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
};

export const billiards: MakeWorld = async (stage, tell) => {
  const { scene } = stage;
  const [room, cue, parquet, baize, weave] = await Promise.all([stage.model("/labs/club.glb"), stage.model("/labs/cue.glb"), stage.surface("parquet", 0.55, { metalness: 0 }), stage.texture("/labs/baize-d.webp", { colour: true, repeat: 1 }), stage.texture("/labs/baize-n.webp", { repeat: 1 }), stage.light("/labs/club.hdr", 1, 0)]);
  scene.background = new THREE.Color(0x0b0a07);
  stage.exposure = 1.5;
  // The lamps hang over the table, so the light on the balls comes from above.
  stage.sun.intensity = 5.2;
  stage.sun.color.setRGB(1, 0.84, 0.64);
  parquet.color.setRGB(0.6, 0.5, 0.42);
  baize.repeat.setScalar(9);
  weave.repeat.setScalar(9);
  const cloth = stage.keep(new THREE.MeshStandardMaterial({ color: 0x2a5e48, map: baize, normalMap: weave, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.95 }));
  await Promise.all([stage.baked(cloth, "/labs/club-cloth.webp", 6 * LIGHT), stage.baked(parquet, "/labs/club-floor.webp", 2 * LIGHT), ...materialsOf(room).map((m) => stage.baked(m, "/labs/club-light.webp", 2 * LIGHT, true))]);
  const plane = (width: number, depth: number, material: THREE.Material, at: THREE.Vector3) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), material);
    mesh.geometry.setAttribute("uv1", mesh.geometry.attributes.uv.clone());
    mesh.geometry.setAttribute("uv", new THREE.Float32BufferAttribute([0, depth, width, depth, 0, 0, width, 0], 2));
    mesh.position.copy(at);
    scene.add(mesh);
  };
  plane(2.96, 1.54, cloth, V(0, TOP, 0));
  plane(9.2, 7, parquet, V(0, 0, 0.2));
  for (const m of [...materialsOf(room), ...materialsOf(cue), cloth, parquet]) m.userData.wear = 0;
  for (const m of materialsOf(room)) if (m.name === "club_cloth") Object.assign(m, { roughness: 0.95 });
  scene.add(room, cue);
  cue.traverse((part) => void (part.castShadow = false));

  const sphere = stage.keep(new THREE.SphereGeometry(BALL, 48, 32));
  const balls = [["#efe7d2", "#a32a1c"], ["#a51f16", "#e9d9c0"]].map(([base, spot]) => {
    const skin = stage.keep(new THREE.MeshPhysicalMaterial({ map: stage.keep(spotted(base, spot)), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03 }));
    skin.userData.wear = 0;
    const ball = new THREE.Mesh(sphere, skin);
    ball.castShadow = true;
    const dark = shade(stage, BALL * 3.1, BALL * 3.1, 0.8);
    scene.add(ball, dark);
    return { ball, dark };
  });
  const hoop = stage.keep(new THREE.RingGeometry(BALL * 0.98, BALL * 1.28, 56).rotateX(-Math.PI / 2));
  const ring = (color: number, opacity: number) => {
    const mesh = new THREE.Mesh(hoop, stage.keep(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10 })));
    mesh.renderOrder = 2;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  };
  const wished = [ring(GOLD, 0.95), ring(RED, 0.95)];
  const truth = [ring(PALE, 0.7), ring(PALE, 0.7)];
  const arrows = [new Arrow(stage, GOLD, 0.0055, true), new Arrow(stage, CORAL, 0.0055, true)];
  scene.add(...arrows.map((a) => a.group));
  const unseen = stage.keep(new THREE.MeshBasicMaterial({ visible: false }));
  const grip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), unseen);
  const pads = wished.map(() => new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16), unseen));
  scene.add(grip, ...pads);

  let look: Look | null = null;
  const table = new THREE.Plane(V(0, 1, 0), -(TOP + BALL));
  const along = (ray: THREE.Ray) => ray.intersectPlane(table, V(0, 0, 0))?.x ?? 0;
  /** Which way the white ball is sent. */
  const way = () => Math.sign(look!.values.v) || -Math.sign(look!.run.at(0).x) || 1;
  const touch = () => {
    const f = look!.run.at(look!.run.at(0).hit);
    return [f.x, f.x2];
  };
  let from = { x: null as number | null, v: 0 };
  stage.handles = [
    {
      targets: () => [grip, cue],
      cursor: "grab",
      start: () => void (from = { x: null, v: look!.values.v }),
      // Pull the cue back for more speed, and past the ball to shoot the other way.
      move: (_dx, _dy, ray) => {
        from.x ??= along(ray);
        tell.change("v", from.v - (along(ray) - from.x) * 4);
      },
    },
    ...pads.map((pad, i) => ({
      targets: () => (wished[i].visible && !look!.open ? [pad] : []),
      cursor: "ew-resize",
      move: (_dx: number, _dy: number, ray: THREE.Ray) => tell[i ? "guess2" : "guess"]((along(ray) - touch()[i]) / BEAT),
    })),
  ];
  return {
    set: (next) => {
      look = next;
      const at = touch();
      wished.forEach((mesh, i) => {
        const value = next.pair[i];
        mesh.visible = value !== null;
        mesh.position.set(at[i] + (value ?? 0) * BEAT, TOP + 0.001, 0);
        pads[i].position.copy(mesh.position);
      });
    },
    frame: (t, playing) => {
      if (!look) return false;
      const { run, values } = look;
      const f = run.at(t);
      const p = [f.p1, f.p2];
      [f.x, f.x2].forEach((x, i) => {
        balls[i].ball.position.set(x, TOP + BALL, 0);
        balls[i].ball.rotation.set(0.5, 0, 0.3 - x / BALL, "ZXY");
        balls[i].dark.position.set(x, TOP + 0.0006, 0);
        if (look!.arrows && t >= 0) arrows[i].set(V(x, TOP + BALL, 0), V(p[i] * 0.5, 0, 0));
        else arrows[i].hide();
      });
      grip.position.copy(balls[0].ball.position);
      const after = t >= f.hit + BEAT - 1e-9 ? run.at(f.hit + BEAT) : null;
      truth.forEach((mesh, i) => ((mesh.visible = after !== null && look!.pair[i] !== null), after && mesh.position.set(i ? after.x2 : after.x, TOP + 0.0012, 0)));
      // The cue waits further back for a faster shot, strikes, and is lifted away.
      const d = way();
      const x0 = run.at(0).x;
      const pull = 0.02 + Math.abs(values.v) * 0.05;
      const stroke = Math.min(1, t / 0.04);
      const away = THREE.MathUtils.smoothstep(t, 0.2, 0.7);
      cue.visible = values.v !== 0 && away < 1;
      cue.position.set(x0 - d * (BALL + pull * (1 - stroke) + away * 0.5), TOP + BALL + away * 0.35, 0);
      cue.rotation.set(0, d > 0 ? 0 : Math.PI, -TILT, "YZX");
      stage.aimSun(V(-0.12, 1, 0.16).normalize(), V((f.x + f.x2) / 2, TOP, 0), 1.6);
      return playing;
    },
    shot: (t, playing): Shot => {
      const { run } = look!;
      const f = run.at(t);
      const d = way();
      const { upright } = stage;
      const id = look!.camera === "auto" ? ((t === 0 && look!.pair.every((g) => g === null)) || (t < 0.05 && playing) ? "aim" : "side") : look!.camera;
      const x0 = run.at(0).x;
      if (id === "aim") return { from: V(x0 - d * (upright ? 0.95 : 0.72), TOP + (upright ? 0.62 : 0.36), upright ? 0.2 : 0.36), to: V(x0 + d * 0.5, TOP + 0.01, -0.02), fov: upright ? 52 : 40, soft: 1, grip: 4 };
      if (id === "above") return { from: V(0, TOP + 1.02, upright ? 0.9 : 0.95), to: V(0, TOP, 0), fov: upright ? 80 : 74, grip: 6 };
      // A tall screen looks along the table, so that both balls stay in the picture.
      const done = t >= run.length;
      if (upright && !done) return { from: V(d * 0.08 - d * 0.62, TOP + 0.94, 0.1), to: V(d * 0.08, TOP, 0), fov: 48, grip: 5 };
      const wide = done ? Math.max(1, Math.abs(f.x - f.x2) + (upright ? 0.35 : 0.75)) : 1.9;
      const mid = done ? (f.x + f.x2) / 2 : t < f.hit ? f.x / 3 : (f.x + f.x2) / 4;
      const { back, fov } = stage.inside(wide, upright ? 0.15 : 0.35, 2.6, 34, 70);
      return { from: V(mid - d * back * 0.12, TOP + back * 0.36, back * 0.93), to: V(mid, TOP + 0.02, 0), fov, soft: 1, grip: 5 };
    },
    labels: (t) => {
      const { run, values, arrows: on } = look!;
      const f = run.at(t);
      const n = (x: number) => String(Number(x.toFixed(2)));
      const both = [[f.x, values.m, f.vx, f.p1], [f.x2, values.m2, f.v2, f.p2]];
      const tags: Label[] = both.map(([x, mass, v, p], i) => ({ id: `ball${i}`, text: on ? `${n(p)} kg·m/s` : t > 0 ? `${n(v)} m/s` : `${n(mass)} kg`, at: V(x, TOP + BALL * 2 + 0.015 + (on ? 0.05 + i * 0.03 : 0), 0) }));
      wished.forEach((mesh, i) => mesh.visible && !look!.open && tags.push({ id: `guess${i}`, text: i ? "Red" : "White", at: V(mesh.position.x, TOP, i ? -0.09 : 0.1), tone: "gold" }));
      return tags;
    },
  };
};
