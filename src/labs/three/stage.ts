import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as meshopt from "three/examples/jsm/libs/meshopt_decoder.module.js";

// The file exports it by name, but its types point to a package path that this project's module setting cannot follow.
const { MeshoptDecoder } = meshopt as unknown as { MeshoptDecoder: Parameters<GLTFLoader["setMeshoptDecoder"]>[0] };

/**
 * The shared base of every laboratory world: renderer, light, camera, loading, quality and clean-up.
 * It draws only when something changed, so a still scene costs nothing.
 */
export type Quality = "high" | "medium" | "low";
export const LEVELS: Record<Quality, { ratio: number; shadow: number; detail: number }> = {
  high: { ratio: 1.75, shadow: 2048, detail: 1 },
  medium: { ratio: 1.25, shadow: 1024, detail: 0.5 },
  low: { ratio: 1, shadow: 512, detail: 0.2 },
};
const DOWN: Partial<Record<Quality, Quality>> = { high: "medium", medium: "low" };

export const webglWorks = () => {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
};
/** Where to start. The frame times then decide. */
export const firstQuality = (): Quality => {
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const cores = navigator.hardwareConcurrency || 4;
  return small ? (cores >= 8 ? "medium" : "low") : cores >= 6 ? "high" : "medium";
};

export interface Shot {
  /** Where the camera stands and what it looks at, in metres. */
  from: THREE.Vector3;
  to: THREE.Vector3;
  fov?: number;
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
  readonly reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  quality: Quality;
  /** Called before every drawn frame with the real seconds since the last one. Return true to keep drawing. */
  onFrame: (dt: number) => boolean = () => false;
  shot: () => Shot = () => ({ from: new THREE.Vector3(3, 2, 5), to: new THREE.Vector3() });
  onQuality?: (quality: Quality) => void;
  handles: Handle[] = [];
  /** Turned by the student's own hand, on top of the chosen camera. */
  private orbit = { yaw: 0, pitch: 0, zoom: 1 };
  private look = new THREE.Vector3();
  private insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  private width = 1;
  private height = 1;
  private frame = 0;
  private last = 0;
  private wanted = true;
  private visible = true;
  private cut = true;
  private times: number[] = [];
  private stuff = new Set<{ dispose: () => void }>();
  private undo: (() => void)[] = [];
  private lost = false;
  dead = false;
  /** The last measured frame times in milliseconds, for the performance check. */
  stats = { fps: 0, slow: 0, calls: 0, triangles: 0 };

  constructor(readonly host: HTMLElement, quality: Quality, onFail: () => void) {
    this.quality = quality;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    const { renderer } = this;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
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
    this.scene.add(this.sun, this.sun.target);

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
    map.anisotropy = this.quality === "high" ? Math.min(12, this.renderer.capabilities.getMaxAnisotropy()) : 4;
    map.needsUpdate = true;
    return map;
  }
  /** Colour, normal and occlusion-roughness-metal maps of one surface. `repeat` is tiles for each metre. */
  async surface(name: string, repeat: number, more: THREE.MeshStandardMaterialParameters = {}) {
    const [map, normalMap, arm] = await Promise.all([this.texture(`/labs/${name}-d.webp`, { colour: true, repeat }), this.texture(`/labs/${name}-n.webp`, { repeat }), this.texture(`/labs/${name}-r.webp`, { repeat })]);
    return this.keep(new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: arm, aoMap: arm, metalnessMap: arm, metalness: 1, roughness: 1, ...more }));
  }
  /** A model of its own for this stage, so that closing one stage never breaks another. */
  async model(url: string): Promise<THREE.Group> {
    const data = await once(url, async () => {
      const answer = await fetch(url);
      if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
      return answer.arrayBuffer();
    });
    const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.slice(0), "");
    scene.traverse((part) => {
      const mesh = part as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = mesh.receiveShadow = true;
      this.keep(mesh.geometry);
      for (const m of [mesh.material].flat() as THREE.MeshStandardMaterial[]) {
        this.keep(m);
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
    const { ratio, shadow } = LEVELS[quality];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ratio));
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
    this.stats = { fps: Math.round(1000 / middle), slow: Math.round(sorted[42]), calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles };
    this.times = [];
    const next = DOWN[this.quality];
    if (middle > 24 && next) this.setQuality(next);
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
  /** The share of the picture's height that is free. */
  get tall() {
    return Math.max(0.2, (this.height - this.insets.top - this.insets.bottom) / this.height);
  }
  /** The distance from which a thing of this width and height fits in the free part. */
  fit(width: number, height: number, fov = 42) {
    const half = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * this.tall;
    return Math.max(height / 2 / half, width / 2 / (half * this.room)) * 1.08;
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
    const { from, to, fov = 42, grip = 4 } = this.shot();
    const goal = from.clone().sub(to);
    const ball = new THREE.Spherical().setFromVector3(goal);
    ball.theta += this.orbit.yaw;
    ball.phi = THREE.MathUtils.clamp(ball.phi - this.orbit.pitch, 0.05, 1.555);
    ball.radius *= this.orbit.zoom;
    goal.setFromSpherical(ball).add(to);
    goal.y = Math.max(goal.y, 0.12);
    const k = this.cut || this.reduced ? 1 : 1 - Math.exp(-dt * grip);
    this.cut = false;
    this.camera.position.lerp(goal, k);
    this.look.lerp(to, k);
    this.camera.lookAt(this.look);
    if (Math.abs(this.camera.fov - fov) > 0.01) {
      this.camera.fov += (fov - this.camera.fov) * k;
      this.camera.updateProjectionMatrix();
    }
    return this.camera.position.distanceToSquared(goal) + this.look.distanceToSquared(to) > 1e-5;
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
  }
  private tick = (now: number) => {
    if (this.dead) return;
    this.frame = requestAnimationFrame(this.tick);
    if (!this.wanted || !this.visible || document.hidden || this.lost) {
      this.last = 0;
      return;
    }
    const gap = this.last ? now - this.last : 16;
    if (this.last) this.measure(gap);
    this.last = now;
    const dt = Math.min(0.1, gap / 1000);
    this.wanted = false;
    const more = this.onFrame(dt);
    const moving = this.place(dt);
    if (more || moving) this.wanted = true;
    this.renderer.render(this.scene, this.camera);
  };
  /** Compiles the materials before the first picture, so that opening a world does not stutter. */
  async warm() {
    this.cut = true;
    this.onFrame(0);
    this.place(0);
    await this.renderer.compileAsync(this.scene, this.camera);
    this.draw();
  }
  private resize() {
    const { clientWidth: width, clientHeight: height } = this.host;
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    this.renderer.setSize(width, height, false);
    this.frameUp();
    this.draw();
  }
  /** Where a point of the world is on the page, in pixels of the canvas. Null when it is behind the camera. */
  project(point: THREE.Vector3): { x: number; y: number } | null {
    const p = point.clone().project(this.camera);
    return p.z > 1 || p.z < -1 ? null : { x: ((p.x + 1) / 2) * this.width, y: ((1 - p.y) / 2) * this.height };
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
    this.scene.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
