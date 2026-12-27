import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { joined } from "@/labs/three/quill";
import { FACES, Spring, type Emotion, type Part } from "@/phi/alive";

/**
 * The body of the living Phi: one bird in a small picture of its own, with nothing behind it. The model has joints but no soft skin, so the
 * body is squashed as a whole, and the two feathers are bent in the graphics card. Each part has its own spring: they never move together.
 */
const FILE = "/quill/v1/Quill.glb";
const MOVING = ["Head", "Bill001", "Brow", "Brow001", "Eye", "Eye001", "Gaze", "Gaze001", "Lid", "Lid001", "QuillCrest", "Tail", "WingL", "WingR", "Boot", "Boot001"];
const OWN = ["Bill001", "Boot", "Boot001"];
/** The bird is 4.4 units tall with its feathers. The picture is half as large again, so that a wing or a bent feather is never cut off. */
export const TALL_UNITS = 4.4;
export const ROOM = 1.6;
const MIDDLE = 0.55;
/** The soles of its feet. */
const SOLE = -1.27;

/** What is wanted from the body at this moment. The springs do the rest. */
export interface Wish {
  emotion: Emotion;
  /** Where it looks: -1 to 1, right and up. */
  look: { x: number; y: number };
  /** Turned around its own axis, leaned to the side, leaned to the front. */
  yaw: number;
  roll: number;
  /** Turned exactly this far, now: while it hangs from a finger. */
  hangs: number | null;
  pitch: number;
  /** 1 is its own height. Below 1 it is pressed together. */
  squash: number;
  /** 0 to 1: how hard the wings beat. */
  flap: number;
  /** The feet hang and swing. */
  hang: number;
  /** Eyes to the beak. */
  cross: number;
  beak: number;
  /** It speaks: then only the sound opens the beak, and not the face. */
  talks: boolean;
  /** Brows up. */
  brow: number;
  head: { nod: number; roll: number; yaw: number };
  /** A finger bends the feathers: sideways, and to the front. */
  crest: { x: number; z: number } | null;
  tail: { x: number; y: number } | null;
  wing: number;
  arm: number;
  /** How fast the whole bird moves over the page, in its own heights each second. */
  speed: { x: number; y: number };
  blink: number;
}
export const calm = (): Wish => ({ emotion: "neutral", look: { x: 0, y: 0 }, yaw: 0, roll: 0, hangs: null, pitch: 0, squash: 1, flap: 0, hang: 0, cross: 0, beak: 0, talks: false, brow: 0, head: { nod: 0, roll: 0, yaw: 0 }, crest: null, tail: null, wing: 0, arm: 0, speed: { x: 0, y: 0 }, blink: 0 });

type Joint = THREE.Object3D & { userData: { rest: THREE.Vector3 } };
/** Bends everything that hangs on this joint, more towards the end, like a real feather. */
function soft(home: THREE.Object3D, along: THREE.Vector3, keep: <X extends { dispose(): void }>(x: X) => X) {
  const bend = { value: new THREE.Vector3() };
  const long = along.length();
  const way = along.clone().normalize();
  home.traverse((part) => {
    const mesh = part as THREE.Mesh;
    if (!mesh.isMesh) return;
    const own = keep((mesh.material as THREE.MeshStandardMaterial).clone());
    own.onBeforeCompile = (shader) => {
      shader.uniforms.uBend = bend;
      shader.uniforms.uWay = { value: way };
      shader.uniforms.uLong = { value: long };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform vec3 uBend; uniform vec3 uWay; uniform float uLong;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat fk = clamp(dot(position, uWay) / uLong, 0.0, 1.2); transformed += uBend * fk * fk - uWay * fk * fk * dot(uBend, uBend) / (3.0 * uLong);");
    };
    own.customProgramCacheKey = () => "phi-feather";
    mesh.material = own;
  });
  return bend.value;
}

export class Body {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly things: { dispose(): void }[] = [];
  private readonly holder = new THREE.Group();
  private readonly squeeze = new THREE.Group();
  private j: Record<string, Joint> = {};
  private crest = new THREE.Vector3();
  private tail = new THREE.Vector3();
  private readonly ray = new THREE.Raycaster();
  private beat = 0;
  private clock = 0;
  private breath = 0;
  private s = {
    openL: new Spring(0.94, 420, 34), openR: new Spring(0.94, 420, 34), brow: new Spring(0, 260, 24), tilt: new Spring(0, 220, 22), skew: new Spring(0, 220, 22),
    beak: new Spring(0, 700, 40), squash: new Spring(1, 260, 15), yaw: new Spring(0, 90, 15), roll: new Spring(0, 120, 13), pitch: new Spring(0, 120, 14),
    hx: new Spring(0, 130, 17), hy: new Spring(0, 110, 17), hz: new Spring(0, 90, 13), gx: new Spring(0, 420, 36), gy: new Spring(0, 420, 36), cross: new Spring(0, 300, 26),
    cx: new Spring(0, 95, 5.5), cz: new Spring(0, 95, 5.5), tx: new Spring(0, 60, 5), ty: new Spring(0, 60, 5), wl: new Spring(0.18, 170, 13), wr: new Spring(0.18, 150, 12), legs: new Spring(0, 70, 4.5), hang: new Spring(0, 120, 14),
  };

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    this.renderer.setClearColor(0, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    const maker = new THREE.PMREMGenerator(this.renderer);
    const around = new RoomEnvironment();
    this.scene.environment = this.keep(maker.fromScene(around, 0.05)).texture;
    this.scene.environmentIntensity = 0.55;
    maker.dispose();
    const sun = new THREE.DirectionalLight(0xfff0d0, 1.9);
    sun.position.set(-3, 6, 8);
    const rim = new THREE.DirectionalLight(0x8fd8e8, 1.6);
    rim.position.set(5, 3, -6);
    this.scene.add(sun, rim, this.holder);
    const far = (TALL_UNITS * ROOM) / 2 / Math.tan((13 * Math.PI) / 180);
    this.camera.position.set(0, MIDDLE, far);
    this.camera.lookAt(0, MIDDLE, 0);
    this.holder.add(this.squeeze);
    this.squeeze.position.y = SOLE;
  }
  private keep = <X extends { dispose(): void }>(x: X) => (this.things.push(x), x);

  async load() {
    const answer = await fetch(FILE);
    if (!answer.ok) throw new Error(`${FILE}: ${answer.status}`);
    const { scene } = await new GLTFLoader().parseAsync(await answer.arrayBuffer(), "");
    joined(scene, new Set(MOVING), { keep: this.keep } as Parameters<typeof joined>[2], 0.1);
    for (const name of MOVING) {
      const part = scene.getObjectByName(name) as Joint | undefined;
      if (!part) throw new Error(`Phi has no joint "${name}".`);
      part.userData.rest = part.position.clone();
      if (OWN.includes(name)) {
        // The beak and the feet carry their own size and turn, so a holder around them moves instead.
        const around = new THREE.Group() as unknown as Joint;
        around.userData.rest = part.userData.rest;
        part.parent!.add(around);
        around.add(part);
        part.position.set(0, 0, 0);
        this.j[name] = around;
        continue;
      }
      part.quaternion.identity();
      part.scale.set(1, 1, 1);
      this.j[name] = part;
    }
    this.crest = soft(this.j.QuillCrest, new THREE.Vector3(0, 1.75, 0), this.keep);
    this.tail = soft(this.j.Tail, new THREE.Vector3(-1.57, -0.98, -1.16), this.keep);
    scene.position.y = -SOLE;
    this.squeeze.add(scene);
    await this.renderer.compileAsync(this.scene, this.camera);
  }
  size(css: number, ratio: number) {
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(css, css, false);
  }

  /** Which part of the body is at this place of the picture (-1 to 1)? */
  at(x: number, y: number): Part | null {
    // A finger is wider than a point: close beside the bird counts as well.
    for (const [dx, dy] of [[0, 0], [0.04, 0], [-0.04, 0], [0, 0.04], [0, -0.04], [0.08, 0], [-0.08, 0], [0, 0.08], [0, -0.08]]) {
      const part = this.exactly(x + dx, y + dy);
      if (part) return part;
    }
    return null;
  }
  private exactly(x: number, y: number): Part | null {
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    const hit = this.ray.intersectObject(this.holder, true)[0];
    if (!hit) return null;
    for (let up: THREE.Object3D | null = hit.object; up; up = up.parent) {
      if (up === this.j.QuillCrest) return "feather";
      if (up === this.j.Tail) return "tail";
      if (up === this.j.WingL || up === this.j.WingR) return "wing";
      if (up === this.j.Boot || up === this.j.Boot001) return "feet";
      if (up === this.j.Bill001) return "nose";
      if (up === this.j.Head) {
        const p = this.j.Head.worldToLocal(hit.point.clone());
        if (Math.abs(p.x) < 0.24 && p.y < -0.08 && p.z > 0.72) return "nose";
        return Math.abs(p.x) > 0.3 && p.y < -0.08 && p.z > 0.1 ? "cheek" : "head";
      }
    }
    return "belly";
  }
  /** Where a joint is in the picture, from 0 to 1. The page lays its touch areas there. */
  place(x: number, y: number, z: number, joint?: string) {
    const p = new THREE.Vector3(x, y, z);
    (joint ? this.j[joint] : this.squeeze.children[0])?.localToWorld(p);
    p.project(this.camera);
    return { x: (p.x + 1) / 2, y: (1 - p.y) / 2 };
  }

  /** One moment. Returns true while something still swings. */
  move(w: Wish, dt: number, still = false) {
    const { s, j } = this;
    if (!j.Head) return false;
    this.clock += dt;
    const f = FACES[w.emotion];
    const asleep = w.emotion === "asleep";
    this.breath += dt * (asleep ? 1.5 : 2.3);
    const air = Math.sin(this.breath) * (asleep ? 0.022 : 0.012);
    const shut = 1 - w.blink;
    s.openL.to = f.open[0] * shut;
    s.openR.to = f.open[1] * shut;
    s.brow.to = f.brow + w.brow - w.blink * 0.02;
    s.tilt.to = f.tilt;
    s.skew.to = f.skew;
    s.beak.to = w.talks ? w.beak + f.beak * 0.12 : Math.max(f.beak, w.beak);
    s.squash.to = w.squash * (asleep ? 0.86 : 1);
    s.yaw.to = w.yaw + s.hy.x * 0.32;
    s.roll.to = w.roll;
    s.pitch.to = w.pitch;
    s.gx.to = w.look.x;
    s.gy.to = w.look.y;
    s.cross.to = w.cross;
    // The eyes go first, then the head, and the body follows last.
    s.hy.to = s.gx.x * 0.5 + w.head.yaw;
    s.hx.to = -s.gy.x * 0.3 + f.nod + w.head.nod;
    s.hz.to = f.roll + w.head.roll - s.gx.x * 0.05;
    // The feathers are pushed by the head and by the air, and swing after everything else has stopped.
    s.cx.to = w.crest ? w.crest.x : -w.speed.x * 0.55 + s.hz.v * 0.05 + s.roll.v * 0.08;
    s.cz.to = w.crest ? w.crest.z : (s.squash.v * 0.05 - w.speed.y * 0.22 - s.hx.v * 0.04);
    s.tx.to = w.tail ? w.tail.x : -w.speed.x * 0.6 + s.yaw.v * 0.05 + 0.05 * Math.sin(this.clock * 0.9);
    s.ty.to = w.tail ? w.tail.y : -w.speed.y * 0.5 + 0.04 * Math.sin(this.clock * 1.3);
    this.beat += dt * (11 + 13 * w.flap);
    const flap = w.flap * Math.sin(this.beat) * 0.85;
    s.wl.to = f.wing + w.wing + w.arm - w.flap * 0.55;
    s.wr.to = f.wing + w.wing * 0.8 - w.flap * 0.55;
    s.legs.to = -w.speed.x * 0.5;
    s.hang.to = w.hang;
    for (const spring of Object.values(s)) still ? spring.jump(spring.to) : spring.step(dt);

    if (w.hangs !== null) (s.roll.v = (w.hangs - s.roll.x) / Math.max(dt, 0.001)), (s.roll.x = w.hangs);
    const tall = Math.max(0.55, Math.min(1.3, s.squash.x)) * (1 + (still ? 0 : air));
    this.squeeze.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));
    this.holder.rotation.set(s.pitch.x, s.yaw.x, s.roll.x);
    j.Head.rotation.set(s.hx.x, s.hy.x, s.hz.x);
    j.Head.position.y = j.Head.userData.rest.y - (asleep ? 0.1 : 0) + (still ? 0 : air * 0.8);
    for (const [eye, lid, open, side] of [["Eye", "Lid", s.openL, 1], ["Eye001", "Lid001", s.openR, -1]] as const) {
      const seen = open.x > 0.13;
      j[eye].visible = seen;
      j[eye].scale.set(1, Math.max(0.1, open.x), 1);
      j[lid].visible = !seen;
      // A blink in between is drawn as the lid of the face that it belongs to.
      j[lid].rotation.z = f.shut === "sleep" || w.blink > 0.4 ? Math.PI : 0;
      const gaze = j[side === 1 ? "Gaze" : "Gaze001"];
      const x = s.gx.x * 0.085 + s.cross.x * 0.09 * side;
      gaze.position.copy(gaze.userData.rest).add(new THREE.Vector3(x, s.gy.x * 0.07 - s.cross.x * 0.05, 0));
      const brow = j[side === 1 ? "Brow" : "Brow001"];
      brow.visible = seen && f.open[side === 1 ? 0 : 1] > 0.1;
      brow.position.y = brow.userData.rest.y + s.brow.x;
      brow.rotation.z = s.skew.x + s.tilt.x * side;
    }
    j.Bill001.position.copy(j.Bill001.userData.rest).add(new THREE.Vector3(0, -s.beak.x, 0));
    j.Bill001.rotation.x = s.beak.x * 3;
    // The root of a feather turns a little, and its end bends much further.
    j.QuillCrest.rotation.set(s.cz.x * 0.25, 0, f.crest - s.cx.x * 0.3);
    this.crest.set(THREE.MathUtils.clamp(s.cx.x, -1.5, 1.5) * 0.85, 0, THREE.MathUtils.clamp(s.cz.x, -1.2, 1.2) * 0.8);
    j.Tail.rotation.set(0, s.tx.x * 0.12, -s.ty.x * 0.15);
    this.tail.set(THREE.MathUtils.clamp(s.tx.x, -1.4, 1.4) * 0.6, THREE.MathUtils.clamp(s.ty.x, -1.2, 1.2) * 0.7, 0);
    j.WingL.rotation.set(0, 0, s.wl.x - flap);
    j.WingR.rotation.set(0, 0, -s.wr.x + flap);
    for (const [name, k] of [["Boot", 1], ["Boot001", 0.82]] as const) {
      const a = s.legs.x * 0.5 * k + s.hang.x * 0.12 * Math.sin(this.clock * 5.1 * k + k);
      const rest = j[name].userData.rest;
      const long = 0.32;
      j[name].rotation.set(s.hang.x * 0.45, 0, a);
      j[name].position.set(rest.x + Math.sin(a) * long, rest.y - s.hang.x * 0.16 + (1 - Math.cos(a)) * long, rest.z);
    }
    return Object.values(s).some((x) => Math.abs(x.v) > 0.02 || Math.abs(x.to - x.x) > 0.01);
  }
  draw() {
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    this.things.forEach((x) => x.dispose());
    this.scene.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
