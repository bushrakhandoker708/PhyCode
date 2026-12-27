import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { GLTFLoader, type GLTFParser } from "three/examples/jsm/loaders/GLTFLoader.js";
import { aged, Lens } from "./lens.ts";
import * as meshopt from "three/examples/jsm/libs/meshopt_decoder.module.js";

// The file exports it by name, but its types point to a package path that this project's module setting cannot follow.
const { MeshoptDecoder } = meshopt as unknown as { MeshoptDecoder: Parameters<GLTFLoader["setMeshoptDecoder"]>[0] };
/**
 * Leaving a page stops its pictures half way, and the loader reports each one as an error. So a failed picture waits a second first:
 * by then a page that is left is gone, and a page that stays still gets the error.
 */
const patient = (parser: GLTFParser) => {
  const { textureLoader } = parser;
  const load = textureLoader.load.bind(textureLoader);
  textureLoader.load = ((url: string, done: never, progress: never, fail?: (error: unknown) => void) => load(url, done, progress, (error) => setTimeout(() => fail?.(error), 1000))) as typeof textureLoader.load;
  return { name: "PHYCODE_patient" };
};

/**
 * The shared base of every laboratory world: renderer, light, camera, loading, quality and clean-up.
 * It draws only when something changed, so a still scene costs nothing.
 */
export type Quality = "high" | "medium" | "low";
export const LEVELS: Record<Quality, { ratio: number; shadow: number; detail: number; samples: number }> = {
  high: { ratio: 1.5, shadow: 2048, detail: 1, samples: 4 },
  medium: { ratio: 1.2, shadow: 1024, detail: 0.5, samples: 2 },
  // On a phone without the lens: the picture goes straight to the screen. A larger screen keeps the lens and draws fewer points.
  low: { ratio: 1, shadow: 1024, detail: 0.2, samples: 0 },
};
const DOWN: Partial<Record<Quality, Quality>> = { high: "medium", medium: "low" };

export const webglWorks = () => {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
};
const CHOICE = "phycode-picture";
/** The picture quality somebody chose, for every 3D view. Without a choice the frame times decide. */
export const chosenQuality = (): Quality | null => {
  try {
    const kept = localStorage.getItem(CHOICE);
    return kept && kept in LEVELS ? (kept as Quality) : null;
  } catch {
    return null;
  }
};
export const chooseQuality = (quality: Quality | null) => {
  try {
    if (quality) localStorage.setItem(CHOICE, quality);
    else localStorage.removeItem(CHOICE);
  } catch {}
};
/** Where to start. The frame times then decide. */
export const firstQuality = (): Quality => {
  const chosen = chosenQuality();
  if (chosen) return chosen;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const cores = navigator.hardwareConcurrency || 4;
  const gl = document.createElement("canvas").getContext("webgl2");
  const chip = gl?.getExtension("WEBGL_debug_renderer_info");
  // A graphics chip inside the processor starts in the middle.
  const shared = chip ? /intel|mali|adreno|swiftshader|llvmpipe/i.test(String(gl!.getParameter(chip.UNMASKED_RENDERER_WEBGL))) : false;
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return small ? (cores >= 8 ? "medium" : "low") : cores >= 6 && !shared ? "high" : "medium";
};

export interface Shot {
  /** Where the camera stands and what it looks at, in metres. */
  from: THREE.Vector3;
  to: THREE.Vector3;
  fov?: number;
  /** How strongly things away from `to` go out of focus: 0 for a wide view, about 6 for a close one. */
  soft?: number;
  /** How quickly the camera gets there. Large for a chase, small for a glide. */
  grip?: number;
}
/** The free part of the canvas, in pixels from each edge. The controls cover the rest. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}
export interface Handle {
  /** The things that can be taken hold of. */
  targets: () => THREE.Object3D[];
  start?: (at: THREE.Vector2) => void;
  /** Pixels since the start, and the ray under the finger. */
  move: (dx: number, dy: number, ray: THREE.Ray) => void;
  end?: () => void;
  cursor?: string;
}

const files = new Map<string, Promise<unknown>>();
const once = <T>(key: string, load: () => Promise<T>): Promise<T> => {
  if (!files.has(key)) {
    const work = load();
    files.set(key, work);
    work.catch(() => files.delete(key));
  }
  return files.get(key) as Promise<T>;
};

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.05, 4000);
  readonly sun = new THREE.DirectionalLight(0xfff1dc, 3);
  /** Holds the shadow map of everything that stands still. It gives no light itself. */
  private far = new THREE.DirectionalLight(0xffffff, 0);
  private lens: Lens | null = null;
  /** Brightness of the film. */
  exposure = 1;
  /** The camera stays above this height. */
  floor = 0.12;
  /** And below this one, in a world under water. */
  roof = Infinity;
  private soft = 0;
  private still: THREE.Object3D[] = [];
  /** Things that drive away. The far shadows are drawn only once, so these must not be in them. */
  readonly movers: THREE.Object3D[] = [];
  private sway = 0;
  /** A knock that the camera stand feels, from 0 to 1. It dies away by itself. */
  jolt = 0;
  private clock = 0;
  readonly reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  quality: Quality;
  /** Called before every drawn frame with the real seconds since the last one. Return true to keep drawing. */
  onFrame: (dt: number) => boolean = () => false;
  /** After the camera has its place for this picture and before it is drawn: for things that keep a place in the picture. */
  late: (dt: number) => boolean | "hover" = () => false;
  /** Only Phi hovers, and all else stands still: half the pictures are enough. `tired` when the machine cannot keep up even with those. */
  private easy = false;
  private late30 = 0;
  tired = false;
  shot: () => Shot = () => ({ from: new THREE.Vector3(3, 2, 5), to: new THREE.Vector3() });
  onQuality?: (quality: Quality) => void;
  handles: Handle[] = [];
  /** Turned by the student's own hand, on top of the chosen camera. */
  private orbit = { yaw: 0, pitch: 0, zoom: 1 };
  private look = new THREE.Vector3();
  private insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  width = 1;
  height = 1;
  private frame = 0;
  private last = 0;
  private wanted = true;
  private visible = true;
  private cut = true;
  private times: number[] = [];
  private stuff = new Set<{ dispose: () => void }>();
  /** Runs when the world closes. */
  readonly undo: (() => void)[] = [];
  private lost = false;
  /** Points for each screen point while things move, and whether the still picture is drawn with more. */
  private ratio = 1;
  private sharp = false;
  private rest = 0;
  dead = false;
  /** The last measured frame times in milliseconds, for the performance check. */
  stats: { fps: number; slow: number; calls: number; triangles: number; quality?: Quality } = { fps: 0, slow: 0, calls: 0, triangles: 0 };

  constructor(readonly host: HTMLElement, quality: Quality, onFail: () => void) {
    this.quality = quality;
    this.renderer = new THREE.WebGLRenderer({ antialias: quality === "low", powerPreference: "high-performance" });
    const { renderer } = this;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.info.autoReset = true;
    const canvas = renderer.domElement;
    canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none;outline:none";
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);

    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.02;
    this.sun.shadow.radius = 2.5;
    this.scene.add(this.sun, this.sun.target, this.far, this.far.target);

    const fail = (event: Event) => {
      event.preventDefault();
      this.lost = true;
      onFail();
    };
    canvas.addEventListener("webglcontextlost", fail);
    const sizes = new ResizeObserver(() => this.resize());
    sizes.observe(host);
    const seen = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.draw();
    });
    seen.observe(host);
    const back = () => this.draw();
    document.addEventListener("visibilitychange", back);
    this.undo.push(
      () => canvas.removeEventListener("webglcontextlost", fail),
      () => sizes.disconnect(),
      () => seen.disconnect(),
      () => document.removeEventListener("visibilitychange", back),
      this.pointers(canvas),
    );
    this.setQuality(quality);
    this.resize();
    this.frame = requestAnimationFrame(this.tick);
  }

  // Loading. Files are fetched once and kept by the browser's own cache after the world closes.
  keep<T extends { dispose: () => void }>(thing: T): T {
    this.stuff.add(thing);
    return thing;
  }
  async texture(url: string, { colour = false, repeat = 0 } = {}): Promise<THREE.Texture> {
    const bitmap = await once(url, async () => {
      const answer = await fetch(url);
      if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
      return createImageBitmap(await answer.blob(), { imageOrientation: "flipY", colorSpaceConversion: "none" });
    });
    const map = this.keep(new THREE.Texture(bitmap));
    map.flipY = false;
    if (colour) map.colorSpace = THREE.SRGBColorSpace;
    if (repeat) {
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.setScalar(repeat);
    }
    map.anisotropy = this.quality === "high" ? Math.min(6, this.renderer.capabilities.getMaxAnisotropy()) : 4;
    map.needsUpdate = true;
    return map;
  }
  /** Colour, normal and occlusion-roughness-metal maps of one surface. `repeat` is tiles for each metre. */
  async surface(name: string, repeat: number, more: THREE.MeshStandardMaterialParameters = {}) {
    const [map, normalMap, arm] = await Promise.all([this.texture(`/labs/${name}-d.webp`, { colour: true, repeat }), this.texture(`/labs/${name}-n.webp`, { repeat }), this.texture(`/labs/${name}-r.webp`, { repeat })]);
    return this.keep(new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: arm, aoMap: arm, metalnessMap: arm, metalness: 1, roughness: 1, ...more }));
  }
  /** Light that was calculated in Blender, on the second map of a still thing. `model` is true for the maps of a GLB file. */
  async baked(material: THREE.MeshStandardMaterial, url: string, strength: number, model = false) {
    const map = await this.texture(url);
    map.channel = 1;
    if (model) {
      map.wrapT = THREE.RepeatWrapping;
      map.repeat.y = -1;
      map.offset.y = 1;
    }
    material.lightMap = map;
    material.lightMapIntensity = strength;
    material.userData.baked = true;
  }
  /** A model of its own for this stage, so that closing one stage never breaks another. */
  async model(url: string): Promise<THREE.Group> {
    const data = await once(url, async () => {
      const answer = await fetch(url);
      if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
      return answer.arrayBuffer();
    });
    const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register(patient).parseAsync(data.slice(0), "");
    scene.traverse((part) => {
      const mesh = part as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = mesh.receiveShadow = true;
      this.keep(mesh.geometry);
      for (const m of [mesh.material].flat() as THREE.MeshStandardMaterial[]) {
        this.keep(m);
        m.userData.wear = 0.6;
        for (const value of Object.values(m)) if (value instanceof THREE.Texture) this.keep(value);
      }
    });
    return scene;
  }
  /** Light from a real place. `turn` swings it round the vertical axis. */
  async light(url: string, strength = 1, turn = 0) {
    const data = await new HDRLoader().loadAsync(url);
    if (this.dead) return data.dispose();
    data.mapping = THREE.EquirectangularReflectionMapping;
    const maker = new THREE.PMREMGenerator(this.renderer);
    const target = this.keep(maker.fromEquirectangular(data));
    maker.dispose();
    data.dispose();
    this.scene.environment = target.texture;
    this.scene.environmentIntensity = strength;
    this.scene.environmentRotation.y = turn;
  }

  // Quality
  setQuality(quality: Quality) {
    this.quality = quality;
    const { shadow, samples } = LEVELS[quality];
    const large = Math.min(window.innerWidth, window.innerHeight) >= 600;
    // A slow graphics chip draws about 670,000 points in time, whatever the size of the screen.
    const ratio = quality === "low" && large ? Math.min(0.8, Math.sqrt(670000 / (window.innerWidth * window.innerHeight))) : LEVELS[quality].ratio;
    this.lens?.dispose();
    this.lens = quality === "low" && !large ? null : new Lens(this.renderer, samples || 2, quality !== "low");
    // The film look without the lens.
    this.renderer.domElement.style.filter = this.lens ? "" : "contrast(1.14) saturate(1.08)";
    this.ratio = Math.min(window.devicePixelRatio || 1, ratio);
    this.sharp = false;
    this.renderer.setPixelRatio(this.ratio);
    if (this.sun.shadow.mapSize.x !== shadow) {
      this.sun.shadow.mapSize.setScalar(shadow);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    this.onQuality?.(quality);
    this.resize();
  }
  /** Only frames in a row count: the pause before a still scene is drawn again is not a slow frame. */
  private measure(ms: number) {
    if (ms > 250) return void (this.times = []);
    this.times.push(ms);
    if (this.times.length < 45) return;
    const sorted = [...this.times].sort((a, b) => a - b);
    const middle = sorted[22];
    this.stats = { fps: Math.round(1000 / middle), slow: Math.round(sorted[42]), ...this.drawn, quality: this.quality };
    this.times = [];
    const next = DOWN[this.quality];
    if (middle > 24 && next && !chosenQuality()) this.setQuality(next);
  }

  // Camera
  setInsets(insets: Insets) {
    this.insets = insets;
    this.frameUp();
    this.draw();
  }
  private frameUp() {
    const { width, height, insets, camera } = this;
    // The picture is shifted so that its middle is the middle of the free part.
    const dx = (insets.left - insets.right) / 2;
    const dy = (insets.top - insets.bottom) / 2;
    camera.aspect = width / height;
    camera.setViewOffset(width, height, -dx, -dy, width, height);
    camera.updateProjectionMatrix();
  }
  /** Width over height of the free part, so that a world can stand back far enough on a phone. */
  get room() {
    return Math.max(0.2, (this.width - this.insets.left - this.insets.right) / Math.max(1, this.height - this.insets.top - this.insets.bottom));
  }
  /** The free part of the picture in points of the screen. */
  get free() {
    const { width, height, insets } = this;
    return { left: insets.left, top: insets.top, width: Math.max(1, width - insets.left - insets.right), height: Math.max(1, height - insets.top - insets.bottom) };
  }
  /** The place in the world behind a point of the screen, so far away from the camera. */
  behind(x: number, y: number, depth: number) {
    const { camera } = this;
    const ray = new THREE.Vector3((x / this.width) * 2 - 1, 1 - (y / this.height) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    const ahead = camera.getWorldDirection(new THREE.Vector3());
    return camera.position.clone().addScaledVector(ray, depth / Math.max(0.2, ray.dot(ahead)));
  }
  /** How long one point of the screen is at that depth. */
  point(depth: number) {
    return (2 * depth * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) / this.height;
  }
  /** A phone held upright. */
  get upright() {
    return this.width < this.height;
  }
  /** The share of the picture's height that is free. */
  get tall() {
    return Math.max(0.12, (this.height - this.insets.top - this.insets.bottom) / this.height);
  }
  /** The distance from which a thing of this width and height fits in the free part. */
  fit(width: number, height: number, fov = 42) {
    const half = Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const free = Math.max(0.2, (this.width - this.insets.left - this.insets.right) / this.height);
    return Math.max(height / 2 / (half * this.tall), width / 2 / (half * free)) * 1.08;
  }
  /** The same inside a room: no further away than `most`. Past that the lens gets wider, and past that only a share of the width is seen. */
  inside(width: number, height: number, most: number, fov = 42, widest = 60) {
    const need = this.fit(width, height, fov);
    const back = Math.min(need, most);
    const half = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (need / back);
    const limit = Math.tan(THREE.MathUtils.degToRad(widest / 2));
    return { back, fov: THREE.MathUtils.radToDeg(Math.atan(Math.min(half, limit))) * 2, share: Math.min(1, limit / half) };
  }
  /** Jump to the next shot in place of gliding to it. */
  cutNow() {
    this.cut = true;
    this.draw();
  }
  straighten() {
    this.orbit = { yaw: 0, pitch: 0, zoom: 1 };
    this.draw();
  }
  nudge(yaw: number, pitch: number, zoom = 1) {
    this.orbit.yaw += yaw;
    this.orbit.pitch = THREE.MathUtils.clamp(this.orbit.pitch + pitch, -0.6, 0.9);
    this.orbit.zoom = THREE.MathUtils.clamp(this.orbit.zoom * zoom, 0.45, 2.2);
    this.draw();
  }
  private place(dt: number) {
    const { from, to, fov = 42, grip = 4, soft = 0 } = this.shot();
    this.soft += (soft - this.soft) * Math.min(1, dt * 4 + (this.cut ? 1 : 0));
    const goal = from.clone().sub(to);
    const ball = new THREE.Spherical().setFromVector3(goal);
    ball.theta += this.orbit.yaw;
    ball.phi = THREE.MathUtils.clamp(ball.phi - this.orbit.pitch, 0.05, 1.555);
    ball.radius *= this.orbit.zoom;
    goal.setFromSpherical(ball).add(to);
    goal.y = Math.min(this.roof, Math.max(goal.y, this.floor));
    const k = this.cut || this.reduced ? 1 : 1 - Math.exp(-dt * grip);
    this.cut = false;
    this.camera.position.lerp(goal, k);
    this.look.lerp(to, k);
    this.camera.lookAt(this.look);
    // A camera held by a person is never quite still while something happens.
    if (this.sway > 0.01) {
      const t = this.clock;
      this.camera.rotateX(this.sway * 0.0022 * (Math.sin(t * 1.7) + 0.6 * Math.sin(t * 3.9 + 1)));
      this.camera.rotateY(this.sway * 0.0026 * (Math.sin(t * 1.3 + 2) + 0.5 * Math.sin(t * 3.1)));
    }
    if (this.jolt > 0.004 && !this.reduced) {
      const t = this.clock * 60;
      this.camera.rotateX(this.jolt * 0.011 * Math.sin(t * 1.9));
      this.camera.rotateY(this.jolt * 0.006 * Math.sin(t * 1.3 + 1));
      this.jolt *= Math.exp(-dt * 6);
    } else this.jolt = 0;
    if (Math.abs(this.camera.fov - fov) > 0.01) {
      this.camera.fov += (fov - this.camera.fov) * k;
      this.camera.updateProjectionMatrix();
    }
    return this.camera.position.distanceToSquared(goal) + this.look.distanceToSquared(to) > 1e-5;
  }
  /** Shadows of things that never move, drawn once: stands, masts, trees. */
  castFar(direction: THREE.Vector3, at: THREE.Vector3, reach: number, still: THREE.Object3D[]) {
    for (const thing of still) thing.traverse((part) => void (part.castShadow = part.receiveShadow = true));
    this.still = still;
    const { far } = this;
    far.castShadow = true;
    far.shadow.mapSize.setScalar(this.quality === "low" ? 1024 : 2048);
    far.shadow.bias = -0.002;
    far.shadow.normalBias = 0.15;
    far.shadow.radius = 5;
    far.target.position.copy(at);
    far.position.copy(at).addScaledVector(direction, reach * 2);
    Object.assign(far.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 4 });
    far.shadow.camera.updateProjectionMatrix();
    far.shadow.autoUpdate = false;
    far.shadow.needsUpdate = true;
  }
  /** The shadow map covers only what is near the subject, so that its edges stay sharp. */
  aimSun(direction: THREE.Vector3, at: THREE.Vector3, reach: number) {
    const { sun } = this;
    const c = sun.shadow.camera;
    sun.target.position.copy(at);
    sun.position.copy(at).addScaledVector(direction, reach * 3);
    if (c.right !== reach) {
      c.left = c.bottom = -reach;
      c.right = c.top = reach;
      c.near = 0.1;
      c.far = reach * 7;
      c.updateProjectionMatrix();
    }
  }

  // Drawing
  draw() {
    this.wanted = true;
    if (!this.parked && !this.asleep) return;
    clearTimeout(this.parked);
    this.wake();
  }
  /** While nothing moves, it waits for the one sharp picture and then sleeps. Only a wish to draw wakes it. */
  private parked = 0;
  private asleep = false;
  private wake = () => {
    this.parked = 0;
    this.asleep = false;
    if (!this.dead) this.frame = requestAnimationFrame(this.tick);
  };
  private tick = (now: number) => {
    if (this.dead) return;
    const idle = !this.wanted || !this.visible || document.hidden || this.lost;
    if (!idle) this.frame = requestAnimationFrame(this.tick);
    else {
      this.last = 0;
      this.easy = false;
      this.asleep = true;
      // A still picture is drawn once more with all the points of the screen. There is time for it now.
      if (this.wanted || !this.visible || document.hidden || this.lost || this.sharp || !this.lens) return;
      const full = Math.min(window.devicePixelRatio || 1, 1.5);
      if (full <= this.ratio) return;
      this.rest ||= now;
      if (now - this.rest < 300) {
        this.asleep = false;
        this.parked = window.setTimeout(this.wake, 310);
        return;
      }
      this.points(full);
      this.sharp = true;
      this.render();
      return;
    }
    const gap = this.last ? now - this.last : 16;
    if (this.easy) {
      if (gap < 30 && this.last) return;
      this.times = [];
      this.late30 = Math.max(0, this.late30 + (gap > 60 ? 1 : -1));
      if (this.late30 > 20) this.tired = true;
      this.rest ||= now;
      const full = Math.min(window.devicePixelRatio || 1, 1.5);
      if (!this.sharp && this.lens && this.quality !== "low" && full > this.ratio && now - this.rest > 300) this.points(full), (this.sharp = true);
    } else {
      this.rest = 0;
      if (this.sharp) this.points(this.ratio);
      this.sharp = false;
      if (this.last) this.measure(gap);
    }
    this.last = now;
    const dt = Math.min(0.1, gap / 1000);
    this.wanted = false;
    const more = this.onFrame(dt);
    this.clock += dt;
    this.sway = this.reduced ? 0 : Math.max(0, Math.min(1, this.sway + (more ? dt * 2 : -dt * 3)));
    const moving = this.place(dt);
    this.camera.updateMatrixWorld();
    const late = this.late(dt);
    const busy = more || moving || this.sway > 0 || this.jolt > 0;
    if (late || busy) this.wanted = true;
    this.easy = late === "hover" && !busy;
    const lent: THREE.Object3D[] = [];
    if (this.still.length) for (const thing of this.movers) thing.traverse((part) => void (part.castShadow && (lent.push(part), (part.castShadow = false))));
    this.render();
    if (!this.still.length) return;
    this.settle();
    // From the next picture on they have their own shadow again.
    for (const part of lent) part.castShadow = true;
    this.wanted ||= lent.length > 0;
  };
  private points(ratio: number) {
    this.renderer.setPixelRatio(ratio);
    this.lens?.setSize(Math.round(this.width * ratio), Math.round(this.height * ratio));
  }
  private render() {
    if (this.lens) this.drawn = this.lens.render(this.scene, this.camera, this.camera.position.distanceTo(this.look), this.soft, this.exposure);
    else {
      this.renderer.toneMappingExposure = this.exposure;
      this.renderer.render(this.scene, this.camera);
      this.drawn = { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles };
    }
  }
  /** After the first picture the far shadows are kept, and the still things leave the shadow work of every frame. */
  private settle() {
    for (const thing of this.still) thing.traverse((part) => void (part.castShadow = false));
    this.still = [];
  }
  private drawn = { calls: 0, triangles: 0 };
  /** Compiles the materials before the first picture, so that opening a world does not stutter. */
  async warm() {
    this.cut = true;
    this.onFrame(0);
    this.place(0);
    this.scene.traverse((item) => {
      for (const m of [(item as THREE.Mesh).material ?? []].flat() as THREE.Material[]) aged(m, m.userData.wear ?? 0);
    });
    this.renderer.setRenderTarget(this.lens?.into ?? null);
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.dead) return;
    this.renderer.setRenderTarget(null);
    this.draw();
  }
  /** Brings a thing into a world that is already open. Its materials are ready before it is seen, so nothing stutters. */
  async join(thing: THREE.Object3D) {
    thing.traverse((item) => {
      for (const m of [(item as THREE.Mesh).material ?? []].flat() as THREE.Material[]) aged(m, 0);
    });
    this.renderer.setRenderTarget(this.lens?.into ?? null);
    const work = this.renderer.compileAsync(thing, this.camera, this.scene);
    this.renderer.setRenderTarget(null);
    await work;
  }
  private resize() {
    const { clientWidth: width, clientHeight: height } = this.host;
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    this.renderer.setSize(width, height, false);
    this.lens?.setSize(this.renderer.domElement.width, this.renderer.domElement.height);
    this.frameUp();
    this.draw();
  }
  /** Where a point of the world is on the page, in pixels of the canvas. Null when it is behind the camera. */
  project(point: THREE.Vector3): { x: number; y: number } | null {
    const p = point.clone().project(this.camera);
    return p.z > 1 || p.z < -1 ? null : { x: ((p.x + 1) / 2) * this.width, y: ((1 - p.y) / 2) * this.height };
  }

  /** Is this place on the page over a thing of the world? */
  over(event: { clientX: number; clientY: number }, thing: THREE.Object3D): boolean {
    const box = this.renderer.domElement.getBoundingClientRect();
    const at = new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    if (Math.abs(at.x) > 1 || Math.abs(at.y) > 1) return false;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(at, this.camera);
    return ray.intersectObject(thing, true).length > 0;
  }
  // Hands
  private pointers(canvas: HTMLCanvasElement) {
    const caster = new THREE.Raycaster();
    const fingers = new Map<number, { x: number; y: number }>();
    let held: Handle | null = null;
    let begun = { x: 0, y: 0 };
    let spread = 0;
    const cast = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      caster.setFromCamera(new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), this.camera);
      return caster;
    };
    const find = (event: PointerEvent) => {
      const ray = cast(event);
      return this.handles.find((h) => ray.intersectObjects(h.targets(), true).length > 0) ?? null;
    };
    const down = (event: PointerEvent) => {
      if (event.button > 0) return;
      canvas.setPointerCapture(event.pointerId);
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (fingers.size === 1) {
        begun = { x: event.clientX, y: event.clientY };
        held = find(event);
        held?.start?.(new THREE.Vector2(event.clientX, event.clientY));
        canvas.style.cursor = "grabbing";
      } else {
        held?.end?.();
        held = null;
        const [a, b] = Array.from(fingers.values());
        spread = Math.hypot(a.x - b.x, a.y - b.y);
      }
      this.draw();
    };
    const move = (event: PointerEvent) => {
      const old = fingers.get(event.pointerId);
      if (!old) {
        if (event.pointerType === "mouse") canvas.style.cursor = find(event)?.cursor ?? "grab";
        return;
      }
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (fingers.size > 1) {
        const [a, b] = Array.from(fingers.values());
        const now = Math.hypot(a.x - b.x, a.y - b.y);
        if (spread) this.nudge(0, 0, spread / Math.max(1, now));
        spread = now;
      } else if (held) held.move(event.clientX - begun.x, event.clientY - begun.y, cast(event).ray);
      else this.nudge(-(event.clientX - old.x) * 0.005, (event.clientY - old.y) * 0.004);
      this.draw();
    };
    const up = (event: PointerEvent) => {
      if (!fingers.delete(event.pointerId)) return;
      held?.end?.();
      held = null;
      spread = 0;
      canvas.style.cursor = "grab";
    };
    // The wheel scrolls the page, as everywhere. With Ctrl, as in a pinch on a trackpad, it moves the camera.
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      this.nudge(0, 0, Math.exp(event.deltaY * 0.004));
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", wheel, { passive: false });
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("wheel", wheel);
    };
  }

  dispose() {
    clearTimeout(this.parked);
    if (this.dead) return;
    this.dead = true;
    cancelAnimationFrame(this.frame);
    this.undo.forEach((f) => f());
    this.scene.traverse((item) => {
      const mesh = item as THREE.Mesh;
      mesh.geometry?.dispose();
      for (const m of [mesh.material ?? []].flat() as THREE.Material[]) {
        for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose();
        m.dispose();
      }
      if (item instanceof THREE.InstancedMesh) item.dispose();
    });
    this.stuff.forEach((thing) => thing.dispose());
    this.stuff.clear();
    this.sun.shadow.map?.dispose();
    this.far.shadow.map?.dispose();
    this.lens?.dispose();
    this.scene.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
