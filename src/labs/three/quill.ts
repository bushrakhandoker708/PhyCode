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
}
const FILE = "/quill/v1/Quill.glb";
/** The height of the bird with its crest is 2.9 units, so it stands about a metre tall. */
const SIZE = 0.36;
/** The end of the golden tail, in the frame of the model. */
const TIP = new THREE.Vector3(-1.57, -1.62, -1.52);

/** Puts all that never moves against its parent into one piece for each kind of surface: 85 meshes become about 20. */
function joined(root: THREE.Object3D, moving: Set<string>, stage: Stage) {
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
    const surface = surfaces.get(kind) ?? stage.keep(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: like.metalness, roughness: like.roughness, side: THREE.DoubleSide, emissive: like.emissive.clone().multiplyScalar(0.4) }));
    surfaces.set(kind, surface);
    const mesh = new THREE.Mesh(stage.keep(mergeGeometries(shapes)!), surface);
    shapes.forEach((s) => s.dispose());
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    home.add(mesh);
  }));
}

export class Quill {
  private readonly holder = new THREE.Group();
  private readonly line: Trail;
  private readonly dot: THREE.Mesh;
  private mixer: THREE.AnimationMixer | null = null;
  private clips = new Map<string, THREE.AnimationAction>();
  private now: THREE.AnimationAction | null = null;
  private pose: Pose | null = null;
  private state: "none" | "coming" | "ready" | "failed" = "none";
  private wish: Companion | null = null;
  private told: boolean | null = null;
  private jump = true;

  constructor(private stage: Stage) {
    this.holder.name = "quill";
    this.holder.visible = false;
    this.line = new Trail(stage, 0xffc94a, 5, 1, 2);
    this.dot = new THREE.Mesh(stage.keep(new THREE.SphereGeometry(0.06, 16, 12)), stage.keep(new THREE.MeshBasicMaterial({ color: 0xffd76a })));
    this.dot.visible = false;
    stage.scene.add(this.holder, this.line.line, this.dot);
  }
  set(next: Companion | null | undefined) {
    if (!next !== !this.wish) this.jump = true;
    this.wish = next ?? null;
    if (next && this.state === "none") void this.fetch();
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
      joined(scene, parts, this.stage);
      this.mixer = new THREE.AnimationMixer(scene);
      for (const clip of animations) {
        const action = this.mixer.clipAction(clip);
        // One gesture, and then it stands still. Nothing moves in the corner of the eye while somebody reads.
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
        this.clips.set(clip.name, action);
      }
      for (const name of POSES) if (!this.clips.has(name)) throw new Error(`Quill has no pose "${name}".`);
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
    // At once: eyelids that are folded away must never blend through open eyes.
    this.now?.stop();
    this.now = next;
    next.reset().play();
    this.mixer.update(0);
    this.stage.draw();
  }
  /**
   * One moment. `road` is the stretch that the tail draws, up to where the nose of the car is now. `seat` is where the bird waits when there
   * is nothing to draw. Returns true while it moves.
   */
  frame(dt: number, road: { from: number; to: number; z: number } | null, seat: THREE.Vector3, cut: boolean): boolean {
    const draws = Boolean(this.wish?.draws && road && road.to > road.from + 1e-3);
    if (draws) this.line.draw((k) => new THREE.Vector3(road!.from + (road!.to - road!.from) * k, 0.05, road!.z));
    else this.line.hide();
    this.dot.visible = draws;
    if (draws) this.dot.position.set(road!.to, 0.06, road!.z);
    const { camera } = this.stage;
    const { position } = this.holder;
    // It looks at the camera, a little from the side, so that the face and the golden feather are both seen.
    const facing = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(camera.position.x - position.x, camera.position.z - position.z) + 0.2);
    return this.place(dt, draws ? new THREE.Vector3(road!.to, 0.06, road!.z) : null, seat, SIZE, facing, cut);
  }
  /** Stands so that the end of the golden tail is at `pen`, or at `seat` when there is nothing to draw. `size` is the length of one unit of the model. */
  place(dt: number, pen: THREE.Vector3 | null, seat: THREE.Vector3, size: number, facing: THREE.Quaternion, cut: boolean): boolean {
    this.holder.visible = this.here;
    if (!this.here) return false;
    const { position } = this.holder;
    const goal = pen ? pen.clone().sub(TIP.clone().multiplyScalar(size).applyQuaternion(facing)) : seat;
    const k = cut || this.jump || this.stage.reduced ? 1 : 1 - Math.exp(-dt * (pen ? 14 : 5));
    this.jump = false;
    position.lerp(goal, k);
    this.holder.scale.setScalar(size);
    this.holder.quaternion.copy(facing);
    const still = Boolean(this.wish?.still);
    if (!still) this.mixer?.update(Math.min(dt, 0.08));
    return (!still && Boolean(this.now?.isRunning())) || position.distanceTo(goal) > size * 0.03;
  }
}
