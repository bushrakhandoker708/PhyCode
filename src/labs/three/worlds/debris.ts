import * as THREE from "three";
import type { Stage } from "../stage.ts";

/** Dust and torn foil at the place of a hit. For the eye only: no number of a run depends on it. */
const FLAKES = 70;
const PUFFS = 26;

/** The same pieces every time, so that two tries can be compared. */
const random = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const cloud = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext("2d")!;
  const r = random(7);
  for (let i = 0; i < 26; i++) {
    const [x, y, size] = [64 + (r() - 0.5) * 56, 64 + (r() - 0.5) * 56, 14 + r() * 24];
    const fade = pen.createRadialGradient(x, y, 0, x, y, size);
    fade.addColorStop(0, "rgba(255,255,255,0.16)");
    fade.addColorStop(1, "rgba(255,255,255,0)");
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(canvas);
};

/** A broken piece of plastic, with a thickness and no straight sides. */
const shard = () => {
  const shape = new THREE.Shape([[-0.009, -0.004], [0.002, -0.006], [0.01, -0.001], [0.004, 0.003], [0.001, 0.007], [-0.006, 0.003]].map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: 0.0012, bevelEnabled: false });
};

export class Debris {
  /** Move this to the place of the hit. */
  readonly group = new THREE.Group();
  private narrow: number;
  private flakes: THREE.InstancedMesh;
  private bits = Array.from({ length: FLAKES }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), turn: new THREE.Vector3(), spin: new THREE.Vector3(), size: 1, live: false }));
  private puffs: { sprite: THREE.Sprite; v: THREE.Vector3; age: number; size: number; live: boolean }[] = [];

  /** `size` makes all pieces larger, and they still fall as real ones do. `bed` is the height of the plate between the rails, where the pieces come to rest. */
  constructor(stage: Stage, private bed: number, private size = 1, narrow = 0.2, colour = 0xc4c7c9, mix?: number[]) {
    this.narrow = narrow;
    this.group.scale.setScalar(size);
    stage.scene.add(this.group);
    const foil = stage.keep(new THREE.MeshStandardMaterial({ color: colour, metalness: 0.85, roughness: 0.38, side: THREE.DoubleSide }));
    this.flakes = stage.keep(new THREE.InstancedMesh(stage.keep(mix ? shard() : new THREE.PlaneGeometry(0.016, 0.009)), foil, FLAKES));
    this.flakes.frustumCulled = false;
    // Pieces of plastic, paint and lamp glass.
    if (mix) for (let i = 0; i < FLAKES; i++) this.flakes.setColorAt(i, new THREE.Color(mix[i % mix.length]));
    this.flakes.castShadow = true;
    const map = stage.keep(cloud());
    for (let i = 0; i < PUFFS; i++) {
      const sprite = new THREE.Sprite(stage.keep(new THREE.SpriteMaterial({ map, color: 0x9a948a, transparent: true, opacity: 0, depthWrite: false, rotation: i * 1.7 })));
      sprite.visible = false;
      this.group.add(sprite);
      this.puffs.push({ sprite, v: new THREE.Vector3(), age: 0, size: 1, live: false });
    }
    this.group.add(this.flakes);
    this.clear();
  }
  clear() {
    for (const b of this.bits) b.live = false;
    for (const p of this.puffs) (p.live = false), (p.sprite.visible = false);
    this.draw();
  }
  /** `power` from 0 to 1, `speed` of the cart in m/s. */
  burst(power: number, speed: number) {
    this.clear();
    const r = random(41);
    const throwing = 0.5 + Math.min(1, speed / 14) * 1.7;
    this.bits.slice(0, Math.round(FLAKES * power)).forEach((b) => {
      const side = r() < 0.5 ? -1 : 1;
      b.p.set(0.01 + r() * 0.03, this.bed + 0.05 + r() * 0.24, side * (0.06 + r() * 0.08));
      b.v.set(-(0.2 + r() * 0.9) * throwing, (0.3 + r() * 1.3) * throwing, side * (0.2 + r() * 1.1) * throwing);
      b.turn.set(r() * 6, r() * 6, r() * 6);
      b.spin.set((r() - 0.5) * 40, (r() - 0.5) * 40, (r() - 0.5) * 40);
      b.size = 0.4 + r() * 1.1;
      b.live = true;
    });
    this.puffs.slice(0, 5 + Math.round((PUFFS - 5) * power)).forEach((p) => {
      const angle = r() * Math.PI * 2;
      p.sprite.position.set(0.02 + r() * 0.05, this.bed + 0.03 + r() * 0.2, Math.cos(angle) * 0.1);
      p.v.set(-0.5 * r() * throwing, (0.05 + 0.35 * r()) * throwing, Math.cos(angle) * 0.7 * throwing);
      p.age = 0;
      p.size = 0.07 + r() * 0.12;
      p.live = p.sprite.visible = true;
    });
  }
  /** Moves everything on. Returns false when all is still. */
  step(dt: number, front: number) {
    let busy = false;
    for (const b of this.bits) {
      if (!b.live || (b.v.lengthSq() === 0 && b.p.y >= 0)) continue;
      busy = true;
      // Foil is light: the air slows it quickly.
      b.v.multiplyScalar(Math.exp(-dt * 1.6));
      b.v.y -= (9.81 / this.size) * dt;
      b.p.addScaledVector(b.v, dt);
      b.turn.addScaledVector(b.spin, dt);
      const ground = Math.abs(b.p.z) < this.narrow ? this.bed + 0.003 : 0.004;
      if (b.p.y < ground && b.v.y < 0) {
        b.p.y = ground;
        if (b.v.y > -0.35) b.v.set(0, 0, 0), b.turn.set(-Math.PI / 2, 0, b.turn.z);
        else b.v.set(b.v.x * 0.45, -b.v.y * 0.28, b.v.z * 0.45), b.spin.multiplyScalar(0.4);
      }
    }
    for (const p of this.puffs) {
      if (!p.live) continue;
      busy = true;
      p.age += dt;
      p.v.multiplyScalar(Math.exp(-dt * 3.2));
      p.sprite.position.addScaledVector(p.v, dt);
      p.sprite.position.x = Math.min(p.sprite.position.x, front + 0.05);
      p.sprite.scale.setScalar(p.size * (1 + 3.4 * (1 - Math.exp(-p.age * 2.2))));
      p.sprite.material.opacity = 0.55 * Math.min(1, p.age * 30) * Math.exp(-p.age * 1.7);
      if (p.age > 2.6) p.live = p.sprite.visible = false;
    }
    this.draw();
    return busy;
  }
  private draw() {
    const at = new THREE.Object3D();
    this.bits.forEach((b, i) => {
      at.position.copy(b.p);
      at.rotation.set(b.turn.x, b.turn.y, b.turn.z);
      at.scale.setScalar(b.live ? b.size : 0);
      at.updateMatrix();
      this.flakes.setMatrixAt(i, at.matrix);
    });
    this.flakes.instanceMatrix.needsUpdate = true;
  }
}
