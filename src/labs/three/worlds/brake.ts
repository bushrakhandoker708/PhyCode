import * as THREE from "three";
import type { BrakeRun } from "../../brake.ts";
import { painted } from "../props.ts";
import type { Shot } from "../stage.ts";
import type { Label, Look, MakeWorld } from "../world.ts";
import { crumple } from "./crumple.ts";
import { Debris } from "./debris.ts";
import { NOSE, openTrack, WHEEL } from "./track.ts";

/**
 * The last safe moment to brake. The nose of the car starts at x = 0 and a wall of concrete blocks stands across the road.
 * Up to the touch, every place and speed is the run. After it, the folding, the blocks and the pieces are drawn for the eye.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const MOST = 1.15;

export const brake: MakeWorld = async (stage, tell) => {
  const { scene } = stage;
  const { whole, body, car, wheels, lights, arrows, follow, block } = await openTrack(stage, tell);
  stage.handles = [];

  // The wall. Its blocks stand side by side across the road, and the ones in the middle can be shoved.
  const wall = new THREE.Group();
  const shape = new THREE.Box3().setFromObject(block.model);
  const thick = Math.min(shape.max.x - shape.min.x, shape.max.z - shape.min.z) * block.size;
  const middle = shape.getCenter(new THREE.Vector3()).multiplyScalar(block.size);
  const count = Math.ceil(13 / block.long) | 1;
  const blocks = Array.from({ length: count }, (_, i) => {
    const holder = new THREE.Group();
    const piece = block.model.clone();
    piece.scale.setScalar(block.size);
    piece.position.set(-middle.x, -shape.min.y * block.size, -middle.z);
    const turned = new THREE.Group();
    turned.add(piece);
    turned.rotation.y = block.across ? 0 : Math.PI / 2;
    holder.add(turned);
    holder.position.set(thick / 2, 0, (i - (count - 1) / 2) * block.long);
    wall.add(holder);
    return holder;
  });
  // Red and white boards on the wall, so that it is seen from far away.
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.26, 7.6),
    stage.keep(new THREE.MeshStandardMaterial({ roughness: 0.55, map: (() => {
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [1024, 64];
      const pen = canvas.getContext("2d")!;
      pen.fillStyle = "#d8d5c8";
      pen.fillRect(0, 0, 1024, 64);
      pen.fillStyle = "#a02a1c";
      for (let x = -64; x < 1088; x += 86) {
        pen.beginPath();
        pen.moveTo(x, 64);
        pen.lineTo(x + 43, 64);
        pen.lineTo(x + 43 + 40, 0);
        pen.lineTo(x + 40, 0);
        pen.fill();
      }
      const map = stage.keep(new THREE.CanvasTexture(canvas));
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      return map;
    })() })),
  );
  board.position.set(thick / 2, 1.08, 0);
  board.castShadow = true;
  const post = new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8);
  for (const z of [-3.2, 0, 3.2]) {
    const rod = new THREE.Mesh(post, stage.keep(new THREE.MeshStandardMaterial({ color: 0x8f938e, metalness: 0.7, roughness: 0.5 })));
    rod.position.set(thick / 2 + 0.03, 0.98, z);
    wall.add(rod);
  }
  wall.add(board);
  scene.add(wall);

  // Where the driver decides and where the brakes begin to work, painted on the road.
  const line = (colour: number, words: string) => {
    const group = new THREE.Group();
    const paint = { roughness: 0.8, transparent: true, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 };
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 5).rotateX(-Math.PI / 2), stage.keep(new THREE.MeshStandardMaterial({ color: colour, ...paint })));
    const text = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), stage.keep(new THREE.MeshStandardMaterial({ map: painted(stage, words, { wide: 4 }), color: colour, depthWrite: false, ...paint })));
    text.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    text.position.set(-0.55, 0.012, 0.9);
    stripe.position.set(0, 0.012, 0);
    group.add(stripe, text);
    scene.add(group);
    return group;
  };
  const decides = line(0xe0c36a, "DECIDES");
  const bites = line(0xd8d5c8, "BRAKES");

  // Fresh rubber behind the braking wheels.
  const rubber = stage.keep(new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.6, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
  const skids = [-0.82, 0.82].map((z) => {
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.23).rotateX(-Math.PI / 2).translate(0.5, 0, 0), rubber);
    mark.position.set(0, 0.009, z);
    mark.receiveShadow = true;
    mark.name = "skid";
    scene.add(mark);
    return mark;
  });

  // The car of the right answer, as a pale body that casts no shadow. It is copied before the crumpling is prepared.
  const pale = stage.keep(new THREE.MeshStandardMaterial({ color: 0xe2b943, emissive: 0x7a5c12, transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.6 }));
  const ghost = new THREE.Group();
  const twin = car.clone();
  twin.traverse((part) => {
    const mesh = part as THREE.Mesh;
    if (mesh.isMesh) (mesh.material = pale), (mesh.castShadow = mesh.receiveShadow = false);
  });
  ghost.add(twin);
  ghost.visible = false;
  scene.add(ghost);

  whole.position.set(0, 0, 0);
  const push = crumple(whole, body, MOST);
  const debris = new Debris(stage, 0.002, 4, 9);
  const rest = wheels.map((w) => w.position.clone());
  // The wheels are turned in the frame of the car model, which looks the same way as the road.
  const front = wheels.map((w) => {
    whole.updateMatrixWorld(true);
    return w.getWorldPosition(V(0, 0, 0)).x > -NOSE;
  });

  const LANE = -2.9;
  ghost.position.z = LANE;
  let look: Look | null = null;
  let tail = 0;
  let shown = 0;
  let last = 0;
  let power = 0;
  const of = () => look!.run as BrakeRun;

  const world = {
    set: (next: Look) => {
      if (next.run !== look?.run) (tail = 0), (shown = 0), debris.clear();
      look = next;
      const run = of();
      wall.position.x = run.barrier;
      debris.group.position.set(run.barrier, 0, 0);
      decides.position.x = run.values.v * run.wait;
      bites.position.x = run.values.v * run.bite;
      // A line behind the wall would say something that never happens.
      decides.visible = decides.position.x < run.barrier;
      bites.visible = bites.position.x < run.barrier;
      power = run.touch ? Math.min(1, 0.12 + run.touch.v / 22) : 0;
    },
    frame: (t: number, playing: boolean, dt: number) => {
      if (!look) return false;
      const run = of();
      const f = run.at(t);
      // From the wreck back to the start is a cut, not a flight.
      if (last - t > 0.5) stage.cutNow();
      last = t;
      const over = t >= run.length;
      tail = over ? (stage.reduced ? 9 : tail + dt) : 0;
      // Seconds since the touch. The clock gives the first part, and the settling goes on after the run.
      const since = run.touch && t >= run.touch.t ? f.past + tail : -1;
      const hit = run.touch?.v ?? 0;
      const deep = Math.min(MOST, 0.05 * hit);
      const stopping = (2 * deep) / Math.max(0.1, hit);
      const s = Math.min(Math.max(0, since), stopping);
      const folded = since < 0 ? 0 : hit * s - (hit * s * s) / (2 * stopping);
      push(folded);
      // It springs back a little from the wall.
      const back = since > stopping ? 0.16 * power * (1 - Math.exp(-(since - stopping) * 7)) : 0;
      whole.position.x = f.x + folded - back;
      const rolled = -(f.x + folded - back) / WHEEL;
      const hard = f.a < 0 ? -f.a : 0;
      wheels.forEach((wheel, i) => {
        wheel.rotation.z = rolled;
        wheel.position.x = rest[i].x - (front[i] ? folded * 0.42 : 0);
      });
      // Under braking the nose goes down. When the car stands, it rocks back once.
      const g = run.values.a;
      let pitch = -hard * 0.0042;
      if (!run.touch && over) pitch = -g * 0.0042 * Math.exp(-tail * 5) * Math.cos(tail * 11);
      if (since >= 0) pitch = -0.075 * power * Math.exp(-since * 4.2) * Math.abs(Math.sin(Math.min(since * 9, Math.PI * 3))) - 0.012 * power;
      body.rotation.z = pitch;
      whole.position.y = 0;
      for (const m of lights) m.emissive.set(0xff1a0a), (m.emissiveIntensity = f.a < 0 || (over && !run.touch) || since >= 0 ? 9 : 0.6);

      // The blocks that are hit slide a little and turn.
      blocks.forEach((b, i) => {
        const z = (i - (count - 1) / 2) * block.long;
        const near = Math.max(0, 1 - Math.abs(z) / (block.long * 1.3));
        const go = since < 0 ? 0 : near * power * 0.42 * (1 - Math.exp(-since * 9));
        b.position.x = thick / 2 + go;
        b.rotation.y = go * 0.22 * Math.sign(z || 1);
        b.rotation.z = -near * power * 0.05 * (since < 0 ? 0 : Math.exp(-since * 3) * Math.min(1, since * 14));
      });
      board.position.x = thick / 2 + (since < 0 ? 0 : 0.42 * power * (1 - Math.exp(-since * 9)));
      board.rotation.x = since < 0 ? 0 : -0.06 * power * Math.exp(-since * 2) * Math.sin(since * 16);

      const began = run.values.v * run.bite;
      const marks = t > run.bite && f.x > began;
      rubber.opacity = Math.min(0.8, 0.3 + g * 0.05);
      for (const mark of skids) {
        mark.visible = marks;
        mark.position.x = began - 3.6;
        mark.scale.x = Math.max(0.01, whole.position.x - 0.85 - (began - 3.6));
      }

      if (since < 0 || since < shown - 1e-6) {
        if (shown > 0) debris.clear();
        shown = 0;
      }
      let busy = false;
      if (since >= 0 && !stage.reduced && since < 6) {
        if (shown === 0) {
          debris.burst(power, hit);
          stage.jolt = Math.max(stage.jolt, playing ? power : 0);
          shown = 1e-5;
        }
        while (shown < since - 1e-6) {
          const step = Math.min(1 / 60, since - shown);
          busy = debris.step(step, 0) || busy;
          shown += step;
        }
      }

      const { other } = look;
      ghost.visible = Boolean(other);
      if (other) {
        // It drives in the next lane, and goes on until it stands, also when the first car has already crashed.
        ghost.position.x = other.at(Math.min(t + tail, other.length)).x;
      }
      if (look.arrows && since < 0) {
        arrows.v.set(V(f.x - NOSE, 1.75, 0), V(f.vx * 0.16, 0, 0));
        if (f.a) arrows.a.set(V(f.x - NOSE, 2.05, 0), V(f.a * 0.4, 0, 0));
        else arrows.a.hide();
      } else Object.values(arrows).forEach((a) => a.hide());
      follow(f.x);
      return playing || busy || (over && !stage.reduced && (tail < 2.5 || (other ? t + tail < other.length : false)));
    },
    shot: (t: number, playing: boolean): Shot => {
      const run = of();
      const f = run.at(t);
      const { upright } = stage;
      const x = f.x - NOSE;
      const left = run.barrier - f.x;
      const id = look!.camera;
      const start = t === 0 || (t < 0.1 && playing);
      if (id === "auto" && start) return { from: V(x - (upright ? 8.6 : 7.4), upright ? 2.6 : 1.9, upright ? 2.6 : 3.6), to: V(x + 6, 0.8, -0.3), fov: upright ? 54 : 40, grip: 4 };
      const close = left < Math.max(7, f.vx * 0.45) || t >= run.length;
      if (id === "auto" && close && left < 45) {
        // A fixed camera beside the wall, as at a crash test. It stands back far enough for the gap that is left.
        const gap = t >= run.length ? left : Math.max(0, Math.min(left, -run.over));
        const wide = Math.min(30, gap + (upright ? 6.4 : 7.6));
        const back = Math.max(upright ? 7 : 6.2, stage.fit(wide, 2.4, 38));
        const middle = run.barrier + 0.9 - wide / 2;
        // Two cars side by side are seen from higher up.
        if (look!.other) return { from: V(middle - back * 0.55, 2.2 + back * 0.42, back * 0.92), to: V(middle, 0.4, LANE / 2), fov: 40, grip: 4 };
        return { from: V(middle - back * 0.32, 0.95 + back * 0.12, back * 0.95), to: V(middle, 0.7, 0), fov: 38, soft: 1, grip: 7 };
      }
      if (id === "side") return { from: V(x + 1.4, 1.3, Math.max(6.6, stage.fit(6.8, 1.8, 38))), to: V(x + 0.2, 0.75, 0), fov: 38, grip: 10 };
      return { from: V(x - 8.4, 2.1, upright ? 1.7 : 2.9), to: V(x + 6, 0.8, 0), fov: upright ? 54 : 42, grip: 10 };
    },
    labels: (t: number) => {
      const run = of();
      const list: Label[] = [];
      list.push({ id: "wall", text: `Barrier ${Number(run.barrier.toFixed(1))} m`, at: V(run.barrier, 1.35, 0) });
      const { other } = look!;
      if (other && ghost.visible) list.push({ id: "right", text: "Right answer", at: V(ghost.position.x - NOSE, 1.45, LANE), tone: "gold" });
      if (run.touch && t >= run.touch.t) {
        list.push({ id: "hit", text: `Hit at ${run.touch.v.toFixed(1)} m/s`, at: V(run.barrier - NOSE, 1.75, 0), tone: "gold" });
      } else if (t >= run.length && -run.over > 0.05) list.push({ id: "gap", text: `${(-run.over).toFixed(1)} m left`, at: V(run.barrier + run.over / 2, 0.35, 1.6), tone: "gold" });
      return list;
    },
  };
  return world;
};
