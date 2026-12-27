import * as THREE from "three";
import { PUSH, type PushRun } from "../../push.ts";
import { materialsOf, painted } from "../props.ts";
import { Quill } from "../quill.ts";
import type { Shot } from "../stage.ts";
import type { Label, Look, MakeWorld } from "../world.ts";
import { NOSE, openTrack, WHEEL } from "./track.ts";

/**
 * One or two cars that push a plate along the road. The plate pushes back with one steady force, so the golden strip behind it
 * is the energy, and the ruler beside it is in metres and in joules. The touch is at x = 0 for both.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const LANES = [1.1, -3.3];
const LONG = 20;

export const push: MakeWorld = async (stage, tell) => {
  const { scene } = stage;
  const { world: other, whole, wheels, lights, arrows, follow } = await openTrack(stage, tell);
  stage.handles = [];
  Object.values(arrows).forEach((a) => a.hide());
  const second = whole.clone();
  const paints = new Map<THREE.Material, THREE.Material>();
  second.traverse((part) => {
    const mesh = part as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material) || !mesh.material.name.startsWith("Paint 1")) return;
    if (!paints.has(mesh.material)) {
      const paint = stage.keep((mesh.material as THREE.MeshStandardMaterial).clone());
      paint.color.set(0x8a2f1f);
      paints.set(mesh.material, paint);
    }
    mesh.material = paints.get(mesh.material)!;
  });
  scene.add(second);
  stage.movers.push(second);

  const steel = stage.keep(new THREE.MeshStandardMaterial({ color: 0x8f948f, metalness: 0.75, roughness: 0.42 }));
  const dark = stage.keep(new THREE.MeshStandardMaterial({ color: 0x2b2d2c, metalness: 0.4, roughness: 0.6 }));
  const rubber = stage.keep(new THREE.MeshStandardMaterial({ color: 0x141515, roughness: 0.92 }));
  const flat = { roughness: 0.8, transparent: true, depthWrite: false, polygonOffset: true };
  const stripes = stage.keep(new THREE.MeshStandardMaterial({ roughness: 0.55, map: (() => {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [512, 64];
    const pen = canvas.getContext("2d")!;
    pen.fillStyle = "#c79a24";
    pen.fillRect(0, 0, 512, 64);
    pen.fillStyle = "#191a16";
    for (let x = -64; x < 580; x += 64) pen.fill(new Path2D(`M${x} 64l32 0l40 -64l-32 0z`));
    const map = stage.keep(new THREE.CanvasTexture(canvas));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  })() }));
  const box = (x: number, y: number, z: number, material: THREE.Material, at: THREE.Vector3, into: THREE.Object3D) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(x, y, z), material);
    mesh.position.copy(at);
    mesh.castShadow = mesh.receiveShadow = true;
    into.add(mesh);
    return mesh;
  };
  const number = (text: string, wide: number, high: number) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.MeshStandardMaterial({ map: painted(stage, text, { wide: wide / high }), ...flat, polygonOffsetFactor: -9, polygonOffsetUnits: -9 }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = 4;
    return mesh;
  };

  const lane = (z: number, car: THREE.Object3D, turning: THREE.Object3D[], body: THREE.Object3D) => {
    const group = new THREE.Group();
    group.position.z = z;
    scene.add(group);
    // Two low rails that hold the brake, and the plate that slides on them.
    for (const s of [-1, 1]) box(LONG + 1.4, 0.07, 0.09, steel, V(LONG / 2 + 0.4, 0.035, s * 1.12), group);
    const sled = new THREE.Group();
    group.add(sled);
    stage.movers.push(sled);
    box(0.06, 0.42, 1.9, rubber, V(0.03, 0.5, 0), sled);
    box(0.09, 0.5, 2.2, dark, V(0.105, 0.5, 0), sled);
    const face = box(0.04, 0.16, 2.2, stripes, V(0.13, 0.84, 0), sled);
    face.rotation.z = 0;
    for (const s of [-1, 1]) {
      const strut = box(0.92, 0.09, 0.09, steel, V(0.52, 0.42, s * 1.0), sled);
      strut.rotation.z = -0.62;
      box(0.95, 0.12, 0.2, dark, V(0.6, 0.13, s * 1.12), sled);
      box(0.3, 0.1, 0.24, steel, V(0.95, 0.2, s * 1.12), sled);
    }
    // The strip that is left behind: the energy.
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.9).rotateX(-Math.PI / 2).translate(0.5, 0.012, 0), stage.keep(new THREE.MeshStandardMaterial({ color: 0xe2b943, emissive: 0xe2b943, emissiveIntensity: 0.12, ...flat, opacity: 0.62, polygonOffsetFactor: -7, polygonOffsetUnits: -7 })));
    strip.receiveShadow = true;
    strip.renderOrder = 2;
    group.add(strip);
    // The same length again on the near edge of the ruler, where no car stands in front of it.
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.16).translate(0.5, 0.025, 0), stage.keep(new THREE.MeshStandardMaterial({ color: 0xe2b943, emissive: 0xe2b943, emissiveIntensity: 0.25, roughness: 0.5 })));
    bar.position.set(0, 0.014, 2.02);
    bar.castShadow = true;
    group.add(bar);
    // Where the shorter way ends, so that everybody can see how often it fits.
    const fits = [1, 2].map(() => {
      const cut = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.07, 0.24), dark);
      cut.visible = false;
      group.add(cut);
      return cut;
    });
    // The ruler, on the side of the camera.
    const ruler = new THREE.Group();
    ruler.position.set(0, 0.014, 1.62);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(LONG + 0.4, 0.62).rotateX(-Math.PI / 2).translate(LONG / 2, 0, 0), stage.keep(new THREE.MeshStandardMaterial({ color: 0x1b1c15, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })));
    board.receiveShadow = true;
    ruler.add(board);
    const ink = stage.keep(new THREE.MeshStandardMaterial({ color: 0xf2efe2, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }));
    const ticks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), ink, LONG * 10 + 1);
    for (let i = 0; i <= LONG * 10; i++) {
      const tall = i % 10 === 0 ? 0.3 : i % 5 === 0 ? 0.17 : 0.09;
      ticks.setMatrixAt(i, new THREE.Matrix4().makeScale(i % 10 ? 0.018 : 0.04, 1, tall).setPosition(i / 10, 0.002, -0.3 + tall / 2));
    }
    ruler.add(stage.keep(ticks));
    for (let m = 0; m <= LONG; m++) {
      const words = number(m ? `${m} m` : "0", 0.62, 0.27);
      words.position.set(m, 0.004, 0.14);
      ruler.add(words);
    }
    group.add(ruler);
    // What the learner or their code expects, and earlier tries.
    const flag = (colour: number, wide: number) => {
      const mark = new THREE.Mesh(new THREE.PlaneGeometry(wide, 2.9).rotateX(-Math.PI / 2).translate(0, 0.02, 0.45), stage.keep(new THREE.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.25, ...flat, opacity: 0.95, polygonOffsetFactor: -10, polygonOffsetUnits: -10 })));
      mark.visible = false;
      mark.renderOrder = 5;
      group.add(mark);
      return mark;
    };
    const guess = flag(0x9cc9e4, 0.1);
    const older = [0, 1, 2].map(() => flag(0xede6cf, 0.05));
    return {
      group, guess, older,
      /** Cuts the golden bar into pieces of this length, when it holds a whole number of them. */
      cut: (piece: number, far: number) => fits.forEach((mark, i) => {
        const times = far / piece;
        mark.visible = piece > 0 && Math.abs(times - Math.round(times)) < 0.02 && i + 1 < Math.round(times) && Math.round(times) < 4;
        mark.position.set(piece * (i + 1), 0.045, 2.02);
      }),
      set: (run: PushRun, t: number) => {
        const f = run.at(t);
        const gone = Math.max(0, f.x);
        // A negative speed: the same car drives backwards, tail first, just as fast.
        const back = run.values.v < 0;
        car.rotation.y = back ? Math.PI : 0;
        car.position.set(back ? f.x - 2 * NOSE : f.x, 0, z);
        for (const wheel of turning) wheel.rotation.z = (back ? 1 : -1) * (f.x / WHEEL);
        // The nose dips while the plate holds the car back, and comes up again. This is only drawn.
        const since = t - 2;
        const dip = since <= 0 ? 0 : 0.022 * (Math.min(1, since / 0.12) - Math.max(0, Math.min(1, (since - run.takes) / 0.18)));
        body.rotation.z = back ? dip : -dip;
        sled.position.x = gone;
        strip.scale.x = Math.max(0.001, gone);
        bar.scale.x = strip.scale.x;
        bar.visible = strip.visible = gone > 0.002;
      },
    };
  };
  const wheelsOf = (root: THREE.Object3D) => [1, 2, 3, 4].map((i) => root.getObjectByName(`wheel_${i}`)!);
  const lanes = [lane(LANES[0], whole, wheels, whole.getObjectByName("body")!), lane(LANES[1], second, wheelsOf(second), second.getObjectByName("body")!)];
  for (const m of materialsOf(whole)) if (m.name.startsWith("Paint 1")) m.color.set(0x35525f);

  const quill = new Quill(stage);
  let last = 0;
  let look: Look | null = null;
  const runs = () => [look!.run as PushRun, (look!.other as PushRun | null | undefined) ?? null];
  const widest = () => Math.min(LONG, Math.max(0.9, ...runs().map((r) => r?.far ?? 0), (look!.guess ?? 0) / PUSH, ...look!.before.map((r) => (r as PushRun).far)));
  return {
    set: (next) => {
      look = next;
      quill.set(next.quill);
      // The marks of the place itself stay away.
      other.set({ ...next, run: { ...next.run, id: "velocity" }, goal: null, guess: null, before: [], other: null, arrows: false });
      const two = Boolean(next.other);
      second.visible = lanes[1].group.visible = two;
      lanes[0].guess.visible = next.guess !== null;
      lanes[0].guess.position.x = Math.max(-1.5, Math.min(LONG, (next.guess ?? 0) / PUSH));
      lanes[0].older.forEach((mark, i) => {
        const run = next.before[i] as PushRun | undefined;
        mark.visible = Boolean(run);
        if (run) mark.position.x = run.far;
      });
    },
    frame: (t, playing) => {
      if (!look) return false;
      runs().forEach((run, i) => run && lanes[i].set(run, t));
      const [a, b] = runs();
      lanes[1].cut(b && t >= look.run.length ? a!.far : 0, b?.far ?? 0);
      const f = look.run.at(t);
      for (const m of lights) m.emissive.set(0xff1a0a), (m.emissiveIntensity = 0.6);
      follow(Math.min(f.x, widest()));
      // From the end back to the start is a cut, not a flight.
      const cut = last - t > 0.5;
      last = t;
      const middle = V(Math.min(f.x, widest()) - NOSE, 0.7, b ? (LANES[0] + LANES[1]) / 2 : LANES[0]);
      quill.frame({ side: "left", beside: middle, eyes: V(Math.max(-1, Math.min(f.x, widest())), 0.5, middle.z), above: V(middle.x - NOSE, 0.6, LANES[1] + 1.4), ground: true, low: f.x < -4 && t < look.run.length, cut });
      return playing;
    },
    shot: (t, playing): Shot => {
      const { upright } = stage;
      const [a, b] = runs();
      const f = a!.at(t);
      const near = f.x > -Math.max(5, f.vx * 0.55) || t >= a!.length;
      const middle = b ? (LANES[0] + LANES[1]) / 2 : LANES[0];
      if (!near) {
        // From the side and a little in front, with both cars in the picture.
        const x = b ? Math.min(f.x, b.at(t).x) - NOSE + (Math.abs(f.x - b.at(t).x) / 2) : f.x - NOSE;
        const wide = (b ? 9.5 : 6.4) + (b ? Math.abs(f.x - b.at(t).x) : 0);
        const back = Math.max(8, stage.fit(wide, 2.4, 40));
        return { from: V(x + back * 0.34, 1.5 + back * 0.16, middle + back * 0.92), to: V(x, 0.7, middle), fov: 40, grip: t === 0 || (t < 0.1 && playing) ? 4 : 12 };
      }
      const far = widest();
      const left = -NOSE * (upright ? 0.9 : 1.75);
      const wide = far + 1.6 - left;
      const back = Math.max(upright ? 8 : 6.4, stage.fit(wide, b ? 6.2 : 3.4, 36));
      const centre = (left + far + 1.6) / 2;
      return { from: V(centre + back * 0.06, back * (b ? 0.8 : 0.56), middle + 0.6 + back * (b ? 0.58 : 0.8)), to: V(centre, 0.15, middle + 0.5), fov: 36, soft: 1.5, grip: 3.2 };
    },
    labels: (t) => {
      const list: Label[] = [];
      const names = [look!.names?.guess, look!.names?.goal];
      runs().forEach((run, i) => {
        if (!run) return;
        const f = run.at(t);
        if (names[i] && f.x < run.far - 1e-6) list.push({ id: `car-${i}`, text: names[i]!, at: V(f.x - NOSE, 1.5, LANES[i]) });
        if (look!.open && t >= 2 + run.takes) list.push({ id: `end-${i}`, text: `${look!.named && names[i] ? `${names[i]}: ` : ""}${run.far.toFixed(2)} m = ${(run.result / 1000).toFixed(1)} kJ`, at: V(run.far + 1.5, 0.75, LANES[i]), tone: "gold" });
      });
      if (look!.guess !== null && look!.ghost) list.push({ id: "guess", text: look!.ghost, at: V(Math.max(-1.5, Math.min(LONG, look!.guess / PUSH)), 0.05, LANES[0] + 2.75) });
      return list;
    },
  };
};
