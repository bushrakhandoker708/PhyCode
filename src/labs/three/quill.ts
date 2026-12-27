import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { POSES, type Pose } from "../../phi/quill.ts";
import { Trail } from "./props.ts";
import type { Stage } from "./stage.ts";

/**
 * Quill, the body of Phi, inside a world. It only shows: every place and every length that its golden tail draws comes from the run,
 * and nothing in here is read by the solver. The model comes late, after the world is open, and the world never waits for it.
 */
export interface Companion {
  pose: Pose;
  /** The tail draws the road between the decision and the brakes. */
  draws?: boolean;
  /** The learner wants it still: it stands in its pose and makes no gesture. */
  still?: boolean;
  /** Tells the page whether the bird is in the picture. If not, the page shows the flat one. */
  here?: (yes: boolean) => void;
  /** A tap or a click on the bird. The page has a button for the same, for the keyboard. */
  tap?: () => void;
  /** While Phi speaks: how loud the voice is right now, from 0 to 1. */
  speaks?: (() => number) | null;
}
const FILE = "/quill/v1/Quill.glb";
/** The height of the bird with its crest is 2.9 units, so it stands about a metre tall. */
const SIZE = 0.31;
/** From its feet to the tip of the crest, in the frame of the model. */
const HEIGHT = 4.4;
const UPWARD = new THREE.Vector3(0, 1, 0);
const FORWARD = new THREE.Vector3(0, 0, 1);
/** What a world asks of the bird in one moment. */
export interface Ask {
  /** The stretch of road that the tail draws, up to where the nose of the car is now. */
  line?: { from: number; to: number; z: number };
  /** Where the tail draws something else, such as the path of a rocket. */
  pen?: THREE.Vector3 | null;
  /** The length of one unit of the model at the pen. */
  size?: number;
  /** The free side of the picture. */
  side: "left" | "right";
  /** What it waits beside: it stands as far away as this, so that its size and its shadow fit the scene. */
  beside: THREE.Vector3;
  /** On a narrow screen it flies above this, because there is no room at the side. */
  above?: THREE.Vector3;
  /** Its picture is small and wide on a phone, so it flies above there too. */
  small?: boolean;
  /** What it looks at. */
  eyes?: THREE.Vector3;
  /** There is a flat ground at height 0. */
  ground?: boolean;
  cut?: boolean;
  /** On a phone held upright it waits low, where the sky is empty. */
  low?: boolean;
  /** It waits at the lower edge, because the middle of the picture is needed. */
  floor?: boolean;
}
/** The end of the golden tail, in the frame of the model. */
const TIP = new THREE.Vector3(-1.57, -1.62, -1.52);

/** Puts all that never moves against its parent into one piece for each kind of surface: 85 meshes become about 20. */
export function joined(root: THREE.Object3D, moving: Set<string>, stage: Pick<Stage, "keep">, light: number) {
  // A part that moves by itself, such as the lower beak, gets a holder with its name, so that the gesture still finds it.
  const alone: THREE.Mesh[] = [];
  root.traverse((part) => void ((part as THREE.Mesh).isMesh && moving.has(part.name) && alone.push(part as THREE.Mesh)));
  for (const mesh of alone) {
    const holder = new THREE.Group();
    holder.name = mesh.name;
    holder.position.copy(mesh.position);
    holder.quaternion.copy(mesh.quaternion);
    holder.scale.copy(mesh.scale);
    mesh.parent!.add(holder);
    mesh.name = "";
    mesh.position.set(0, 0, 0);
    mesh.quaternion.identity();
    mesh.scale.set(1, 1, 1);
    holder.add(mesh);
  }
  const lots = new Map<THREE.Object3D, Map<string, { shapes: THREE.BufferGeometry[]; like: THREE.MeshStandardMaterial }>>();
  const gone: THREE.Mesh[] = [];
  root.traverse((part) => {
    const mesh = part as THREE.Mesh;
    if (!mesh.isMesh) return;
    let home: THREE.Object3D = mesh;
    while (home !== root && !moving.has(home.name)) home = home.parent!;
    const like = mesh.material as THREE.MeshStandardMaterial;
    const kind = `${like.metalness > 0.15}|${like.roughness < 0.35}|${like.emissive.getHex() > 0}`;
    const shape = new THREE.BufferGeometry();
    // A plain copy: the file packs its numbers in different ways, and pieces must be alike before they can become one.
    for (const name of ["position", "normal"] as const) {
      const from = mesh.geometry.attributes[name];
      const to = new Float32Array(from.count * 3);
      for (let i = 0; i < from.count; i++) to.set([from.getX(i), from.getY(i), from.getZ(i)], i * 3);
      shape.setAttribute(name, new THREE.BufferAttribute(to, 3));
    }
    shape.setIndex(mesh.geometry.index ? Array.from(mesh.geometry.index.array) : Array.from({ length: shape.attributes.position.count }, (_, i) => i));
    const tint = new Float32Array(shape.attributes.position.count * 3);
    for (let i = 0; i < tint.length; i += 3) like.color.toArray(tint, i);
    shape.setAttribute("color", new THREE.BufferAttribute(tint, 3));
    // Lids and brows are folded to nothing in some poses, so the way up to the parent is built from the parts, not by turning a matrix back.
    const way = new THREE.Matrix4();
    for (let step: THREE.Object3D = mesh; step !== home; step = step.parent!) step.updateMatrix(), way.premultiply(step.matrix);
    shape.applyMatrix4(way);
    const mine = lots.get(home) ?? lots.set(home, new Map()).get(home)!;
    (mine.get(kind) ?? mine.set(kind, { shapes: [], like }).get(kind)!).shapes.push(shape);
    gone.push(mesh);
  });
  for (const mesh of gone) mesh.removeFromParent(), mesh.geometry.dispose(), (mesh.material as THREE.Material).dispose();
  const surfaces = new Map<string, THREE.MeshStandardMaterial>();
  lots.forEach((kinds, home) => kinds.forEach(({ shapes, like }, kind) => {
    const surface = surfaces.get(kind) ?? stage.keep(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: like.metalness, roughness: Math.max(0.55, like.roughness), side: THREE.DoubleSide, emissive: like.emissive.clone().multiplyScalar(light), envMapIntensity: light > 0.5 ? 3 : 1 }));
    surfaces.set(kind, surface);
    const mesh = new THREE.Mesh(stage.keep(mergeGeometries(shapes)!), surface);
    shapes.forEach((s) => s.dispose());
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    home.add(mesh);
  }));
}

interface Place {
  p: THREE.Vector3;
  q: THREE.Quaternion;
}
const place = (part: THREE.Object3D): Place => ({ p: part.position.clone(), q: part.quaternion.clone() });
/** So long goes one gesture over into the next. */
const OVER = 0.35;

export class Quill {
  private readonly holder = new THREE.Group();
  private readonly line: Trail;
  private readonly dot: THREE.Mesh;
  private mixer: THREE.AnimationMixer | null = null;
  private clips = new Map<string, THREE.AnimationAction>();
  private now: THREE.AnimationAction | null = null;
  private pose: Pose | null = null;
  /** The parts that a gesture moves: where the gesture has them, where they were when it began, and where it begins. */
  private limbs: { part: THREE.Object3D; now: Place; from: Place; base: Place; flies: boolean; bill: boolean }[] = [];
  /** Seconds since the gesture began. */
  private age = 9;
  private state: "none" | "coming" | "ready" | "failed" = "none";
  private wish: Companion | null = null;
  private told: boolean | null = null;
  private jump = true;
  private open = 0;
  private ask: Ask | null = null;
  private toPen = 0;
  private toLeft = 0;
  private toLow = 0;
  private last = new THREE.Vector3();
  private was = new THREE.Vector3();
  private speed = new THREE.Vector3();
  private gaze = { x: 0, y: 0 };
  private crest = 0;
  private swing = 0;
  private beat = 0;
  /** While it speaks: how far it is in the talk (0 to 1), how open the beak is, the time, and the time of the next blink. */
  private chat = 0;
  private beak = 0;
  private clock = 0;
  private blink = 0;
  private joints: { eyes: THREE.Group[]; lids: THREE.Group[]; bill: THREE.Group | null; crest: THREE.Group | null; left: THREE.Group | null; right: THREE.Group | null; head: THREE.Group | null } = { eyes: [], lids: [], bill: null, crest: null, left: null, right: null, head: null };
  /** The dark of the ground right under it. The sun throws its real shadow as well. */
  private readonly shade: THREE.Mesh;

  /** `light` lifts its colours in a dark world. */
  constructor(private stage: Stage, private light = 0.12) {
    this.holder.name = "quill";
    this.holder.visible = false;
    this.line = new Trail(stage, 0xffc94a, 5, 1, 2);
    this.dot = new THREE.Mesh(stage.keep(new THREE.SphereGeometry(0.06, 16, 12)), stage.keep(new THREE.MeshBasicMaterial({ color: 0xffd76a })));
    this.dot.visible = false;
    const size = 64;
    const dark = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i++) dark[i * 4 + 3] = 255 * Math.pow(Math.max(0, 1 - Math.hypot((i % size) - 31.5, Math.floor(i / size) - 31.5) / 31.5), 1.6);
    const map = stage.keep(new THREE.DataTexture(dark, size, size));
    map.needsUpdate = true;
    map.magFilter = THREE.LinearFilter;
    this.shade = new THREE.Mesh(stage.keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), stage.keep(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })));
    this.shade.visible = false;
    stage.scene.add(this.holder, this.line.line, this.dot, this.shade);
    stage.late = (dt) => this.late(dt);
    this.taps();
  }
  /** A tap on the bird. The page lays empty boxes over the canvas, so it listens to the whole page, and leaves every control alone. */
  private taps() {
    let from: { x: number; y: number } | null = null;
    let lit: HTMLElement | null = null;
    const hit = (event: MouseEvent) => {
      const on = event.target as Element | null;
      if (!this.wish?.tap || !this.holder.visible || !on?.closest?.("main") || on.closest("button, a, input, select, textarea, label, video, summary, [role=slider], .cm-editor")) return null;
      return this.stage.over(event, this.holder) ? (on as HTMLElement) : null;
    };
    const down = (event: PointerEvent) => void (from = { x: event.clientX, y: event.clientY });
    const click = (event: MouseEvent) => {
      if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) < 10 && hit(event)) this.wish?.tap?.();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.buttons) return;
      const now = hit(event);
      if (lit && lit !== now) lit.style.cursor = "";
      if ((lit = now)) lit.style.cursor = "pointer";
    };
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("click", click);
    this.stage.undo.push(() => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("click", click);
    });
  }
  set(next: Companion | null | undefined) {
    if (!next !== !this.wish) this.jump = true;
    // The first word: the long feather goes up a little and swings after.
    if (next?.speaks && !this.wish?.speaks && !next.still && !this.stage.reduced) {
      this.swing += 1.6;
      this.blink = this.clock + 0.5;
    }
    if (Boolean(next?.speaks) !== Boolean(this.wish?.speaks)) this.stage.draw();
    this.wish = next ?? null;
    if (next && next.pose !== this.pose) this.show(next.pose);
    this.tell();
  }
  get here() {
    return Boolean(this.wish) && this.state === "ready";
  }
  private tell() {
    if (!this.wish || this.state === "coming" || this.told === this.here) return;
    this.told = this.here;
    this.wish.here?.(this.here);
  }
  private async fetch() {
    this.state = "coming";
    try {
      const answer = await fetch(FILE);
      if (!answer.ok) throw new Error(`${FILE}: ${answer.status}`);
      const { scene, animations } = await new GLTFLoader().parseAsync(await answer.arrayBuffer(), "");
      if (this.stage.dead) return;
      // The names of the parts that really move in one of the ten poses.
      const parts = new Set<string>();
      for (const clip of animations) {
        clip.tracks = clip.tracks.filter((track) => {
          const [name, what] = track.name.split(".");
          const part = scene.getObjectByName(name);
          if (!part) return false;
          const rest = (what === "quaternion" ? part.quaternion : what === "scale" ? part.scale : part.position).toArray() as number[];
          return track.values.some((x, i) => Math.abs(x - rest[i % rest.length]) > 1e-3);
        });
        for (const track of clip.tracks) parts.add(track.name.split(".")[0]);
      }
      joined(scene, parts, this.stage, this.light);
      this.bones(scene);
      this.mixer = new THREE.AnimationMixer(scene);
      for (const clip of animations) {
        const action = this.mixer.clipAction(clip);
        // Each gesture ends where it begins, so it goes on without a seam: a bird in the air has to beat its wings, also while the picture waits.
        action.setLoop(THREE.LoopRepeat, Infinity);
        action.clampWhenFinished = true;
        this.clips.set(clip.name, action);
      }
      for (const name of POSES) if (!this.clips.has(name)) throw new Error(`Quill has no pose "${name}".`);
      // The lids are left out: folded away, they must never blend through open eyes.
      parts.forEach((name) => {
        const part = scene.getObjectByName(name);
        if (part && !/^Eye/.test(name)) this.limbs.push({ part, now: place(part), from: place(part), base: place(part), flies: /^(Flight|Tail)/.test(name), bill: /^Bill/.test(name) });
      });
      this.holder.add(scene);
      await this.stage.join(this.holder);
      if (this.stage.dead) return;
      this.state = "ready";
      this.jump = true;
      this.show(this.wish?.pose ?? "ready");
    } catch (error) {
      if (this.stage.dead) return;
      console.warn("Quill could not come into the 3D world, so the page shows the flat picture.", error);
      this.state = "failed";
      this.holder.clear();
    }
    this.tell();
    this.stage.draw();
  }
  private show(pose: Pose) {
    const next = this.clips.get(pose);
    this.pose = pose;
    if (!next || !this.mixer) return;
    for (const { part, from } of this.limbs) from.p.copy(part.position), from.q.copy(part.quaternion);
    this.age = this.now && !this.jump && !this.stage.reduced && !this.wish?.still ? 0 : OVER;
    this.now?.stop();
    this.now = next;
    next.reset().setLoop(THREE.LoopRepeat, Infinity).play();
    this.mixer.update(0);
    for (const { part, now, base } of this.limbs) {
      for (const at of [now, base]) at.p.copy(part.position), at.q.copy(part.quaternion);
    }
    this.blend(0);
    this.stage.draw();
  }
  /** The next moment of the gesture. `w`: the end of the tail draws, so what would move it away from its point rests. */
  private act(dt: number, w: number) {
    if (!this.mixer || !this.now) return;
    for (const { part, now } of this.limbs) part.position.copy(now.p), part.quaternion.copy(now.q);
    this.age += dt;
    // After the gesture itself it only hovers: slower, and not like a machine.
    this.now.timeScale = this.age < 2 ? 1 : 0.74 + 0.1 * Math.sin(this.clock * 0.7);
    // A machine that cannot keep up lets it finish, and then rest.
    if (this.stage.tired) this.now.setLoop(THREE.LoopOnce, 1);
    this.mixer.update(dt);
    for (const { part, now } of this.limbs) now.p.copy(part.position), now.q.copy(part.quaternion);
    this.blend(w);
  }
  private blend(w: number) {
    const k = Math.min(1, this.age / OVER);
    const in_ = 1 - k * k * (3 - 2 * k);
    // The beak moves in the gesture itself. After that it moves only for real words.
    const shut = Math.min(1, Math.max(0, (this.age - 1.7) / 0.3));
    for (const { part, from, base, flies, bill } of this.limbs) {
      const rest = flies ? w : bill ? shut : 0;
      if (rest) part.position.lerp(base.p, rest), part.quaternion.slerp(base.q, rest);
      if (in_) part.position.lerp(from.p, in_), part.quaternion.slerp(from.q, in_);
    }
  }
  /** What this moment asks for. The place itself is worked out in `late`, when the camera has moved. */
  frame(ask: Ask) {
    this.ask = ask;
    const { line } = ask;
    const draws = Boolean(this.wish?.draws && line && line.to > line.from + 1e-3);
    if (draws) this.line.draw((k) => new THREE.Vector3(line!.from + (line!.to - line!.from) * k, 0.05, line!.z));
    else this.line.hide();
    this.dot.visible = draws;
    if (draws) this.dot.position.set(line!.to, 0.06, line!.z);
  }
  /**
   * The bird flies between two places: a free spot of the picture, and the pen, where the end of its tail is exactly at the thing it draws.
   * It gathers speed and slows down again. Returns true while it moves.
   */
  private late(dt: number): boolean | "hover" {
    const { stage, ask, holder } = this;
    const { camera } = stage;
    // Only when the world is open and drawn, so that the first picture never waits for the bird.
    if (this.wish && this.state === "none" && dt > 0 && (this.open += dt) > 0.5) void this.fetch();
    if (this.wish && this.state === "none") return true;
    holder.visible = this.here && Boolean(ask);
    this.shade.visible = holder.visible && Boolean(ask?.ground);
    if (!holder.visible || !ask) return false;
    const { free } = stage;
    const line = ask.line && this.wish?.draws && ask.line.to > ask.line.from + 1e-3 ? new THREE.Vector3(ask.line.to, 0.06, ask.line.z) : null;
    let pen = ask.pen ?? line;
    const ahead = camera.getWorldDirection(new THREE.Vector3());
    const deep = (p: THREE.Vector3) => p.clone().sub(camera.position).dot(ahead);
    const tall = Math.min(stage.height * 0.21, free.height * 0.36, stage.width * 0.27);
    // A pen that would put the bird out of the picture keeps its line, and the bird stays where it can be seen.
    if (pen && line) {
      const at = stage.project(pen);
      const wide = (SIZE * 2.9) / stage.point(Math.max(0.1, deep(pen)));
      if (!at || at.x < free.left || at.x + wide * 0.8 > free.left + free.width || at.y - wide < free.top - 20 || at.y > free.top + free.height + 40) pen = null;
    }
    const cut = ask.cut || this.jump || stage.reduced;
    this.jump = false;
    const near = (from: number, to: number, speed: number) => (cut ? to : Math.abs(to - from) < 1e-3 ? to : from + Math.sign(to - from) * Math.min(Math.abs(to - from), dt * speed));
    this.toPen = near(this.toPen, pen ? 1 : 0, 1.25);
    this.toLeft = near(this.toLeft, ask.side === "left" ? 1 : 0, 0.9);
    const low = (ask.low && stage.upright) || ask.floor ? 1 : 0;
    this.toLow = near(this.toLow, low, 0.9);
    if (pen) this.last.copy(pen);
    const soft = (k: number) => k * k * k * (k * (6 * k - 15) + 10);
    const [w, l] = [soft(this.toPen), soft(this.toLeft)];
    // The free spot: under the heading and the speed, at one side.
    const edge = tall * 0.56 + 14;
    const x = free.left + free.width - edge + (2 * edge - free.width) * l;
    const under = Math.min(free.top + 118 + tall * 0.6, free.top + free.height - tall * 0.35);
    const roof = ask.above && (stage.upright || (ask.small && stage.width < 640)) ? stage.project(ask.above) : null;
    const high = under + (roof ? (Math.min(under, roof.y - tall * 0.42) - under) * l : 0) - Math.sin(Math.PI * l) * tall * 0.25;
    // The way down to the lower edge, and up again.
    const y = high + (free.top + free.height - tall * 0.5 - high) * soft(this.toLow);
    const far = Math.max(camera.near * 4, deep(ask.beside));
    const seat = stage.behind(x, y, far);
    let small = (tall * stage.point(far)) / HEIGHT;
    // Low in the picture the ground is nearer than the thing it looks at: it comes along the line of sight, so its place on the screen stays.
    if (ask.ground && this.toLow > 0 && seat.y < small * 1.75) {
      const eye = camera.position;
      const k = Math.max((camera.near * 4) / far, Math.min(1, eye.y / (eye.y - seat.y + small * 1.75)));
      seat.sub(eye).multiplyScalar(k).add(eye);
      small *= k;
    }
    const size = small + ((ask.size ?? SIZE) - small) * w;
    if (ask.ground) seat.y = Math.max(seat.y, small * 1.75);

    const facing = new THREE.Quaternion();
    if (ask.ground) {
      const to = camera.position.clone().sub(holder.position);
      facing.setFromEuler(new THREE.Euler(-Math.atan2(to.y, Math.hypot(to.x, to.z)) * 0.6, Math.atan2(to.x, to.z) + 0.2, 0, "YXZ"));
    } else facing.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(UPWARD, 0.2));
    const goal = seat.lerp(this.last.clone().sub(TIP.clone().multiplyScalar(size).applyQuaternion(facing)), w);

    // How fast it flies over the picture, in its own heights: what the camera does is not a flight.
    const now = goal.clone().applyMatrix4(camera.matrixWorldInverse).divideScalar(size * HEIGHT);
    const flown = cut || dt <= 0 ? new THREE.Vector3() : now.clone().sub(this.was).divideScalar(dt).clampLength(0, 3);
    this.was.copy(now);
    const calm = Boolean(this.wish?.still) || stage.reduced;
    if (calm || this.toPen % 1 === 0 && this.toLeft % 1 === 0 && this.toLow % 1 === 0) flown.set(0, 0, 0);
    const ease = cut ? 1 : 1 - Math.exp(-dt * 7);
    this.speed.lerp(flown, ease);
    // The long feather is soft: it follows later than the body and swings a little past.
    const pull = this.speed.x * -0.32 - this.crest;
    this.swing = calm || cut ? 0 : (this.swing + pull * dt * 90) * Math.exp(-dt * 7);
    this.crest = calm || cut ? 0 : this.crest + this.swing * dt;
    const v = this.speed.length();
    this.beat += dt * 17;
    facing.multiply(new THREE.Quaternion().setFromAxisAngle(FORWARD, THREE.MathUtils.clamp(-this.speed.x * 0.22, -0.4, 0.4)));
    holder.position.copy(goal);
    holder.quaternion.copy(facing);
    holder.scale.setScalar(size);

    // Head and eyes turn to what is explained.
    const to = (ask.eyes ?? ask.beside).clone().sub(goal).applyQuaternion(facing.clone().invert()).normalize();
    const yaw = THREE.MathUtils.clamp(Math.atan2(to.x, Math.abs(to.z) + 0.35), -1, 1) * 0.42;
    const nod = THREE.MathUtils.clamp(-to.y, -1, 1) * 0.2;
    this.gaze.x += (yaw - this.gaze.x) * ease;
    this.gaze.y += (nod - this.gaze.y) * ease;
    const { head, crest, left, right, eyes, lids, bill } = this.joints;
    // Speech: the beak follows the loudness, the head goes along a little, and it blinks. All of it goes back to rest after the last word.
    const speaks = calm ? null : this.wish?.speaks;
    this.clock += dt;
    this.chat += ((speaks ? 1 : 0) - this.chat) * (cut || calm ? 1 : 1 - Math.exp(-dt * 4));
    if (!speaks && this.chat < 0.01) this.chat = 0;
    this.beak += ((speaks?.() ?? 0) - this.beak) * (calm ? 1 : 1 - Math.exp(-dt * 26));
    if (!speaks && this.beak < 0.01) this.beak = 0;
    if (bill) {
      bill.position.copy(bill.userData.rest).add(new THREE.Vector3(0, -0.055 * this.beak, 0));
      bill.rotation.x = 0.3 * this.beak;
    }
    const shut = this.clock - this.blink;
    if (speaks && shut > 0.16) this.blink = this.clock + 2.4 + 2.2 * Math.abs(Math.sin(this.clock * 7.3));
    const wide = shut > 0 && shut < 0.16 && this.chat ? 1 - 0.92 * Math.sin((Math.PI * shut) / 0.16) : 1;
    for (const lid of lids) lid.scale.set(1, wide, 1);
    const c = this.clock;
    head?.rotation.set(this.gaze.y + this.chat * (0.035 * Math.sin(c * 2.3) + 0.05 * this.beak), this.gaze.x + this.chat * 0.045 * Math.sin(c * 1.1), this.chat * 0.05 * Math.sin(c * 1.7));
    for (const eye of eyes) eye.position.copy(eye.userData.rest).add(new THREE.Vector3(this.gaze.x * 0.13, -this.gaze.y * 0.16, 0));
    crest?.rotation.set(-Math.min(0.3, v * 0.14) - this.chat * 0.07, 0, this.crest);
    const flap = calm ? 0 : Math.sin(this.beat) * Math.min(0.75, v * 0.6);
    left?.rotation.set(0, 0, -flap);
    right?.rotation.set(0, 0, flap);

    if (ask.ground) {
      const height = Math.max(0, goal.y - size * 1.62);
      this.shade.position.set(goal.x, 0.025, goal.z);
      this.shade.scale.setScalar(size * (2.6 + height * 1.2));
      (this.shade.material as THREE.MeshBasicMaterial).opacity = 0.55 * Math.exp(-height * 1.1);
    }
    if (!calm) this.act(Math.min(dt, 0.08), w);
    const turning = Math.abs(yaw - this.gaze.x) + Math.abs(nod - this.gaze.y) > 0.01;
    const acts = !calm && this.age < 2;
    const moves = acts || w !== (pen ? 1 : 0) || l !== (ask.side === "left" ? 1 : 0) || this.toLow !== low || v > 0.02 || Math.abs(this.crest) + Math.abs(this.swing) > 0.02 || turning || Boolean(speaks) || this.chat > 0 || this.beak > 0;
    return moves || (!calm && Boolean(this.now?.isRunning()) && "hover");
  }
  /** Holders around the parts that also move by themselves, so that a gesture and a turn of the head add up. */
  private bones(root: THREE.Object3D) {
    const around = (name: string) => {
      const part = root.getObjectByName(name);
      if (!part?.parent) return null;
      const outer = new THREE.Group();
      const inner = new THREE.Group();
      outer.position.copy(part.position);
      inner.position.copy(part.position).negate();
      outer.userData.rest = part.position.clone();
      part.parent.add(outer);
      outer.add(inner);
      inner.add(part);
      return outer;
    };
    const both = (names: string[]) => names.map(around).filter((x): x is THREE.Group => Boolean(x));
    this.joints = { eyes: both(["Gaze", "Gaze001"]), lids: both(["Eye", "Eye001"]), bill: around("Bill001"), crest: around("QuillCrest"), left: around("WingL"), right: around("WingR"), head: around("Head") };
  }
}
