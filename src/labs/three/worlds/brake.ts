import * as THREE from "three";
import type { BrakeRun } from "../../brake.ts";
import { crushOf, wreck } from "../../crash.ts";
import { painted } from "../props.ts";
import type { Shot } from "../stage.ts";
import type { Label, Look, MakeWorld } from "../world.ts";
import { Debris } from "./debris.ts";
import { panels } from "./panels.ts";
import { NOSE, openTrack, WHEEL } from "./track.ts";

/**
 * The last safe moment to brake. The nose of the car starts at x = 0 and a wall of concrete blocks stands across the road.
 * Up to the touch, every place and speed is the run. After it, the folding, the blocks and the pieces are drawn for the eye.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** The lane of the right answer. */
const LANE = -2.9;

export const brake: MakeWorld = async (stage, tell) => {
  const { scene } = stage;
  const { whole, patches, body, car, wheels, lights, arrows, follow, block } = await openTrack(stage, tell, "/labs/car-crash.glb");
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

  // Where the driver decides and where the brakes begin to work, painted on the road, with the stretches between them.
  const paint = { roughness: 0.8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 };
  const flatPlane = stage.keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const words = (text: string, colour: number) => {
    const mesh = new THREE.Mesh(stage.keep(new THREE.PlaneGeometry(2.4, 0.6)), stage.keep(new THREE.MeshStandardMaterial({ map: painted(stage, text, { wide: 4 }), color: colour, ...paint })));
    mesh.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    mesh.renderOrder = 2;
    return mesh;
  };
  const lane = (z: number, colour: number) => {
    const group = new THREE.Group();
    group.position.set(0, 0.012, z);
    const strip = (opacity: number, wide: number) => {
      const mesh = new THREE.Mesh(flatPlane, stage.keep(new THREE.MeshStandardMaterial({ color: colour, ...paint, opacity })));
      mesh.scale.z = wide;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    const [decide, bite] = [strip(0.95, 2.5), strip(0.95, 2.5)];
    const [react, slow] = [strip(0.16, 2.3), strip(0.32, 2.3)];
    const [first, second] = [words("DECIDES", colour), words("BRAKES", colour)];
    group.add(first, second);
    scene.add(group);
    return {
      set: (run: BrakeRun | null) => {
        group.visible = Boolean(run);
        if (!run) return;
        const [a, b, end] = [run.values.v * run.wait, run.values.v * run.bite, Math.min(run.stop, run.barrier)];
        // A line behind the wall would say something that never happens.
        const place = (mesh: THREE.Mesh, from: number, to: number) => {
          mesh.visible = from < run.barrier - 0.05 && to > from;
          mesh.scale.x = Math.max(0.01, Math.min(to, run.barrier) - from);
          mesh.position.x = from + mesh.scale.x / 2;
        };
        place(decide, a, a + 0.16);
        place(bite, b, b + 0.16);
        place(react, a, b);
        place(slow, b, end);
        for (const [mesh, x] of [[first, a], [second, b]] as const) (mesh.visible = x < run.barrier - 1), mesh.position.set(x + 0.6, 0.002, 0);
      },
    };
  };
  const mine = lane(0, 0xd8d5c8);
  const theirs = lane(LANE, 0xe2b943);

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

  // The car of the right answer: clear golden glass with a bright outline and wheels that can be read. It casts no shadow.
  // Only its outer skin is drawn: what is inside would make it look like a solid block.
  const veil = (kind: "depth" | "skin" | "wheel" | "edge") =>
    stage.keep(
      new THREE.ShaderMaterial({
        transparent: kind !== "depth",
        depthWrite: kind === "depth",
        colorWrite: kind !== "depth",
        side: kind === "edge" ? THREE.BackSide : THREE.DoubleSide,
        polygonOffset: kind === "depth",
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
        vertexShader: `varying vec3 vN; varying vec3 vE;
          void main() {
            vec4 p = modelViewMatrix * vec4(position, 1.0);
            vN = normalize(normalMatrix * normal);
            ${kind === "edge" ? "p.xyz += vN * clamp(-p.z * 0.0016, 0.005, 0.03);" : ""}
            vE = -p.xyz;
            gl_Position = projectionMatrix * p;
          }`,
        fragmentShader: `varying vec3 vN; varying vec3 vE;
          void main() {
            vec3 n = normalize(vN);
            float rim = pow(1.0 - abs(dot(n, normalize(vE))), 2.4);
            float sky = 0.5 + 0.5 * n.y;
            ${
              kind === "edge"
                ? "gl_FragColor = vec4(1.0, 0.66, 0.16, 0.95);"
                : kind === "wheel"
                  ? "gl_FragColor = vec4(mix(vec3(0.10, 0.055, 0.004), vec3(1.0, 0.64, 0.14), clamp(rim + 0.35 * sky, 0.0, 1.0)), 0.82);"
                  : "gl_FragColor = vec4(mix(vec3(0.5, 0.29, 0.03), vec3(1.0, 0.68, 0.18), rim), 0.13 + 0.13 * sky + 0.62 * rim);"
            }
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
  const [depth, skin, tyre, edge] = [veil("depth"), veil("skin"), veil("wheel"), veil("edge")];
  const ghost = new THREE.Group();
  const twin = car.clone();
  const shells: THREE.Mesh[] = [];
  twin.traverse((part) => {
    const mesh = part as THREE.Mesh;
    if (mesh.isMesh) shells.push(mesh);
  });
  const isWheel = (mesh: THREE.Object3D | null): boolean => Boolean(mesh && (mesh.name.startsWith("wheel_") || isWheel(mesh.parent)));
  for (const mesh of shells) {
    const name = (mesh.material as THREE.Material).name;
    const round = isWheel(mesh);
    if (!round && !/^(Paint|Glass|Headlight|Brakelight|Mirror)/.test(name)) {
      mesh.visible = false;
      continue;
    }
    const layer = (material: THREE.Material, order: number) => {
      const one = mesh.clone(false);
      one.material = material;
      one.renderOrder = order;
      one.castShadow = one.receiveShadow = false;
      mesh.parent!.add(one);
    };
    layer(depth, 3);
    if (/^(Paint 1|Glass|Tiretread)/.test(name)) layer(edge, 5);
    mesh.material = round ? tyre : skin;
    mesh.renderOrder = 4;
    mesh.castShadow = mesh.receiveShadow = false;
  }
  const twinWheels = [1, 2, 3, 4].map((i) => twin.getObjectByName(`wheel_${i}`)!);
  const twinBody = twin.getObjectByName("body")!;
  ghost.add(twin);
  ghost.visible = false;
  scene.add(ghost);

  whole.position.set(0, 0, 0);
  const push = panels(car);
  // The air bags behind the windscreen.
  const cloth = stage.keep(new THREE.MeshStandardMaterial({ color: 0xb9b6ac, roughness: 0.95 }));
  const bags = [-0.36, 0.36].map((z) => {
    const bag = new THREE.Mesh(stage.keep(new THREE.SphereGeometry(0.26, 24, 16)), cloth);
    bag.position.set(0.2, 0.7, z);
    bag.visible = false;
    car.add(bag);
    return bag;
  });
  const debris = new Debris(stage, 0.002, 2.6, 9, 0xffffff, [0x141516, 0x141516, 0x3c4a50, 0xb9c4c8, 0xc77a1c]);
  const rest = wheels.map((w) => w.position.clone());
  const front = wheels.map((w) => {
    whole.updateMatrixWorld(true);
    return w.getWorldPosition(V(0, 0, 0)).x > -NOSE;
  });

  ghost.position.z = LANE;
  /** The front axle, in the frame of the car. The rear rises around it. */
  const axle = NOSE - 1.055;
  let look: Look | null = null;
  let tail = 0;
  let shown = 0;
  let last = 0;
  let power = 0;
  let watched = false;
  const of = () => look!.run as BrakeRun;

  const world = {
    set: (next: Look) => {
      if (next.run !== look?.run) (tail = 0), (shown = 0), debris.clear();
      look = next;
      const run = of();
      wall.position.x = run.barrier;
      debris.group.position.set(run.barrier, 0, 0);
      mine.set(run);
      theirs.set((next.other as BrakeRun | null | undefined) ?? null);
      power = run.touch ? Math.min(1, 0.08 + run.touch.v / 20) : 0;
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
      const w = wreck(hit, since);
      // The blocks give way a little, and the car stays against them while it folds.
      const shove = (z: number, s: number) => Math.max(0, 1 - Math.abs(z) / (block.long * 1.5)) * power * power * 0.16 * (1 - Math.exp(-Math.max(0, s) * 14));
      push(w.fold);
      whole.position.x = f.x + w.on + shove(0, Math.min(since, crushOf(hit).stop));
      const s = Math.max(0, Math.min(since, 0.05));
      const rolled = -(f.x + hit * (s - (s * s) / 0.1)) / WHEEL;
      const hard = f.a < 0 ? -f.a : 0;
      // The bumper and the metal in front of the wheels are gone first. Only then is the axle pushed back.
      const pushed = Math.max(0, w.fold - 0.45) * 0.4;
      wheels.forEach((wheel, i) => {
        wheel.rotation.z = rolled;
        wheel.position.x = rest[i].x - (front[i] ? pushed : 0);
        // It stays on its axle, a little out of line.
        wheel.rotation.y = front[i] ? pushed * (rest[i].z > 0 ? 0.9 : -0.5) : 0;
      });
      // Under braking the nose goes down. When the car stands, it rocks back once.
      const g = run.values.a;
      const lean = (a: number, stood: number) => -(stood < 0 ? a : g * Math.exp(-stood * 5) * Math.cos(stood * 11)) * 0.0042;
      const stood = run.touch ? -1 : t - run.bite - run.values.v / g + tail;
      const pitch = since >= 0 ? -g * (run.touch!.t > run.bite ? 0.0042 : 0) * Math.exp(-since * 9) : lean(hard, stood);
      body.rotation.z = pitch;
      // The bumper stays where the run says, also when the nose dips.
      body.position.x = -Math.abs(pitch) * 0.45;
      car.rotation.z = -w.dip;
      car.position.set(-NOSE + axle * (1 - Math.cos(w.dip)), axle * Math.sin(w.dip), 0);
      // Lifted wheels lose their dark patch on the road.
      patches.slice(2).forEach((patch) => (patch.visible = w.dip < 0.012));
      bags.forEach((bag) => ((bag.visible = w.bags > 0.02), bag.scale.set(w.bags * 0.8, w.bags, w.bags * 1.25)));
      for (const m of lights) m.emissive.set(0xff1a0a), (m.emissiveIntensity = f.a < 0 || (over && !run.touch) || since >= 0 ? 9 : 0.6);

      // The blocks that are hit slide a little and turn.
      blocks.forEach((b, i) => {
        const z = (i - (count - 1) / 2) * block.long;
        const go = shove(z, since);
        b.position.x = thick / 2 + go;
        b.rotation.y = go * 0.25 * Math.sign(z || 1);
      });
      board.position.x = thick / 2 + shove(0, since);
      board.rotation.z = since < 0 ? 0 : -0.05 * power * Math.exp(-since * 5) * Math.sin(since * 38);

      const began = run.values.v * run.bite;
      const marks = t > run.bite && f.x > began;
      rubber.opacity = Math.min(0.75, 0.22 + g * 0.045);
      for (const mark of skids) {
        mark.visible = marks;
        mark.position.x = began - NOSE - 1.52;
        mark.scale.x = Math.max(0.01, Math.min(f.x, whole.position.x) - NOSE + axle - (began - NOSE - 1.52));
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
        const o = other as BrakeRun;
        const now = Math.min(t + tail, o.length);
        const g2 = o.at(now);
        ghost.position.x = g2.x;
        const tilt = lean(g2.a < 0 ? -g2.a : 0, now + Math.max(0, t + tail - now) - o.bite - o.values.v / g);
        twinBody.rotation.z = tilt;
        twinBody.position.x = -Math.abs(tilt) * 0.45;
        twinWheels.forEach((wheel) => (wheel.rotation.z = -g2.x / WHEEL));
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
      if (id === "auto" && start && !look!.other) return { from: V(x - (upright ? 8.6 : 7.4), upright ? 2.6 : 1.9, upright ? 2.6 : 3.6), to: V(x + 6, 0.8, -0.3), fov: upright ? 54 : 40, grip: 4 };
      // A hit is seen by one camera that does not move until the picture has come to rest, as in a real crash test.
      // It is a cut, made when the nose is about to come into its picture.
      const beside = Boolean(id === "auto" && run.touch && left < Math.min(4.5, run.barrier * 0.6) && t < run.touch.t + 0.7);
      if (beside !== watched) (watched = beside), beside && stage.cutNow();
      if (beside) {
        const back = Math.max(upright ? 6 : 4.9, stage.fit(5.5, 2, 34));
        return { from: V(run.barrier - 2.6, 1.25, back), to: V(run.barrier - 2, 0.62, 0), fov: 34, grip: 9 };
      }
      // Then it goes round to the front and looks over the wall, at what the hit did.
      if (id === "auto" && run.touch && t >= run.touch.t + 0.7) {
        // With both cars, it stands higher and further back, so that the golden one is seen whole beside the damage.
        if (look!.other) return { from: V(run.barrier + (upright ? 3.4 : 2.6), upright ? 5.2 : 4.1, upright ? 4.2 : 3.7), to: V(run.barrier - 1.7, 0.35, -1.1), fov: upright ? 50 : 42, grip: 1.8 };
        const back = upright ? 1.25 : 1;
        return { from: V(run.barrier + 1.1 * back, 1.15 + 1.25 * back, 3.5 * back), to: V(run.barrier - 1.35, 0.55, 0), fov: 38, grip: 1.6 };
      }
      const close = left < Math.max(7, f.vx * 0.45) || t >= run.length;
      if (id === "auto" && close && left < 45) {
        // A fixed camera beside the wall, as at a crash test. It stands back far enough for the gap that is left.
        const gap = t >= run.length ? left : Math.max(0, Math.min(left, -run.over));
        const wide = Math.min(30, gap + (upright ? 5.6 : 6.2));
        const back = Math.max(upright ? 6.4 : 5.4, stage.fit(wide, 2.4, 38));
        const middle = run.barrier + 0.9 - wide / 2;
        // Two cars side by side are seen from higher up.
        // The hit itself is seen from the side. Then the camera rises, to show the other car stopping.
        if (look!.other && !(run.touch && t < run.touch.t + 0.7)) {
          // Two whole cars that stand need more room than one that leans on the wall.
          const far = run.touch ? back : back * 1.25;
          return { from: V(middle - far * 0.78, 1.6 + far * 0.72, far * 0.5), to: V(middle - 0.8, 0.5, LANE / 2 - 0.1), fov: 42, grip: 3 };
        }
        return { from: V(middle - back * 0.12, 0.85 + back * 0.08, back), to: V(middle, 0.62, 0), fov: 38, soft: 1, grip: 7 };
      }
      if (id === "side") return { from: V(x + 1.4, 1.3, Math.max(6.6, stage.fit(6.8, 1.8, 38))), to: V(x + 0.2, 0.75, 0), fov: 38, grip: 10 };
      if (look!.other) return { from: V(x - (upright ? 11 : 9.2), 2.6, upright ? 0.2 : 1.2), to: V(x + 6, 0.7, LANE / 2), fov: upright ? 56 : 44, grip: 10 };
      return { from: V(x - 8.4, 2.1, upright ? 1.7 : 2.9), to: V(x + 6, 0.8, 0), fov: upright ? 54 : 42, grip: 10 };
    },
    labels: (t: number) => {
      const run = of();
      const list: Label[] = [];
      const { other } = look!;
      if (other && ghost.visible) list.push({ id: "right", text: "Right answer", at: V(ghost.position.x - NOSE, 1.45, LANE), tone: "gold" });
      if (other && ghost.visible && !(run.touch && t >= run.touch.t)) list.push({ id: "mine", text: look!.names?.guess || "Your code", at: V(run.at(t).x - NOSE, 1.45, 0) });
      if (run.touch && t >= run.touch.t) {
        list.push({ id: "hit", text: `Hit at ${(run.touch.v * 3.6).toFixed(1)} km/h`, at: V(run.barrier - NOSE, 1.75, 0), tone: "gold" });
      } else if (t >= run.length && -run.over > 0.05) list.push({ id: "gap", text: `${(-run.over).toFixed(1)} m left`, at: V(run.barrier + run.over / 2, 0.35, 1.6), tone: "gold" });
      // Last, so that it is the one that makes room.
      if (!(run.touch && t >= run.touch.t + 0.7)) list.push({ id: "wall", text: `Barrier ${Number(run.barrier.toFixed(1))} m`, at: V(run.barrier, 1.35, 0) });
      return list;
    },
  };
  return world;
};
