import * as THREE from "three";
import { DEEPEST } from "../../crash.ts";

/**
 * Folds the front of a body when it is pushed in, as an illustration (see crash.ts for what it follows). Every point gets its place
 * in the folded shape once, and the graphics card moves between the two. `space` is the group in which +X is forwards; the nose
 * is at x = 0 there. Large panels are cut into small triangles first, because a flat sheet of two triangles cannot bend.
 */
/** From the nose to the firewall. Behind it the cabin keeps its shape. */
export const ZONE = 1.72;
const FINE = 0.055;
const smooth = THREE.MathUtils.smoothstep;
const clamp = THREE.MathUtils.clamp;

/** Cuts long edges in the zone in half, again and again. Two triangles that share an edge always agree, so no gaps open. */
function finer(g: THREE.BufferGeometry, toSpace: THREE.Matrix4): THREE.BufferGeometry {
  const names = Object.keys(g.attributes);
  const sizes = names.map((n) => g.attributes[n].itemSize);
  const at = names.indexOf("position");
  const data: number[][] = names.map((n) => {
    const a = g.attributes[n];
    const list: number[] = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) list.push(a.getComponent(i, k));
    return list;
  });
  let index = g.index ? Array.from(g.index.array) : Array.from({ length: g.attributes.position.count }, (_, i) => i);
  const [p, q] = [new THREE.Vector3(), new THREE.Vector3()];
  const place = (i: number, v: THREE.Vector3) => v.fromArray(data[at], i * 3).applyMatrix4(toSpace);
  let cut = false;
  for (let round = 0; round < 6; round++) {
    const middle = new Map<string, number>();
    const half = (a: number, b: number) => {
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      const known = middle.get(key);
      if (known !== undefined) return known;
      place(a, p);
      place(b, q);
      let made = -1;
      // The zone ends a little behind the fold, so that the change of density is not at the crease.
      if (p.distanceTo(q) > FINE * (Math.max(p.x, q.x) > -1.2 ? 1 : 1.8) && Math.max(p.x, q.x) > -ZONE) {
        made = data[at].length / 3;
        data.forEach((list, n) => {
          for (let k = 0; k < sizes[n]; k++) list.push((list[a * sizes[n] + k] + list[b * sizes[n] + k]) / 2);
        });
      }
      middle.set(key, made);
      return made;
    };
    const next: number[] = [];
    let any = false;
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
      const [ab, bc, ca] = [half(a, b), half(b, c), half(c, a)];
      const count = +(ab >= 0) + +(bc >= 0) + +(ca >= 0);
      if (!count) next.push(a, b, c);
      else if (count === 3) next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
      else if (count === 1) {
        if (ab >= 0) next.push(a, ab, c, ab, b, c);
        else if (bc >= 0) next.push(a, b, bc, a, bc, c);
        else next.push(a, b, ca, ca, b, c);
      } else if (ab < 0) next.push(ca, bc, c, a, b, bc, a, bc, ca);
      else if (bc < 0) next.push(a, ab, ca, ab, b, c, ab, c, ca);
      else next.push(ab, b, bc, a, ab, bc, a, bc, c);
      any ||= count > 0;
    }
    index = next;
    if (!any) break;
    cut = true;
  }
  if (!cut) return g;
  const out = new THREE.BufferGeometry();
  names.forEach((n, i) => out.setAttribute(n, new THREE.BufferAttribute(new Float32Array(data[i]), sizes[i])));
  out.setIndex(index);
  return out;
}

/** Bent sheet metal: a few waves of different length, sharper than sines. */
const crease = (x: number) => 1 - 2 * Math.abs(((((x / Math.PI) % 2) + 2) % 2) - 1);

/** Where a point goes when the front is pushed in by DEEPEST. `lift` is the part that follows the bonnet's fold. */
function bend(x: number, y: number, z: number, to: THREE.Vector3, lift: THREE.Vector3) {
  const u = clamp((x + ZONE) / ZONE, 0, 1);
  const side = Math.abs(z);
  const near = smooth(u, 0.35, 0.95);
  // The front gives way first. The metal behind it moves less.
  let along = DEEPEST * Math.pow(u, 2.4);
  const top = smooth(y, 0.46, 0.6);
  const bonnet = top * (1 - smooth(side, 0.62, 0.86));
  const wing = smooth(side, 0.5, 0.8);
  // Different depths across the car, so that the front does not look pressed by a machine.
  along -= near * (1 - u) * 0.18 * (0.5 + 0.5 * crease(z * 3.1 + 1.2));
  const wave = 0.028 * crease(x * 17 + z * 2.3) + 0.018 * crease(x * 31 - z * 5.7 + 1) + 0.012 * crease(z * 23 + x * 9);
  const down = near * (wave * (0.5 + top) - 0.05 * (1 - top) * (1 - u));
  // The wings bulge out in front of the wheel and are drawn back over the tyre.
  const out = Math.sign(z) * wing * near * (0.24 * Math.sin(Math.PI * Math.min(1, smooth(u, 0.4, 1) * 0.86)) + 0.02 * crease(x * 14 + y * 8));
  to.set(-along, down + top * wing * near * 0.05, out + near * 0.014 * crease(y * 27 + x * 11) * Math.sign(z || 1));
  // One fold across the bonnet, like a roof, hinged at the windscreen.
  const k = clamp((x + 0.88) / 0.7, 0, 1);
  const roof = k < 0.5 ? k / 0.5 : (1 - k) / 0.5;
  const ridge = roof - 0.08 * Math.exp(-(((k - 0.5) / 0.06) ** 2));
  lift.set(0, bonnet * ridge * (0.27 + 0.04 * Math.sin(z * 4 + 0.6)), 0);
}

export function crumple(space: THREE.Object3D, body: THREE.Object3D, keep: <T extends { dispose: () => void }>(thing: T) => T) {
  const push = { value: 0 };
  const peak = { value: 0 };
  space.updateMatrixWorld(true);
  const home = space.matrixWorld.clone().invert();
  const [p, q, to, lift, step] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4()];
  body.traverse((part) => {
    const mesh = part as THREE.Mesh;
    if (!mesh.isMesh) return;
    step.multiplyMatrices(home, mesh.matrixWorld);
    const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position as THREE.BufferAttribute).applyMatrix4(step);
    if (box.max.x < -ZONE) return;
    const fine = finer(mesh.geometry, step);
    if (fine !== mesh.geometry) mesh.geometry = keep(fine);
    const { position, normal } = mesh.geometry.attributes;
    const turnBack = new THREE.Matrix3().setFromMatrix4(step.clone().invert());
    const [before, after, dent, rise] = Array.from({ length: 4 }, () => new Float32Array(position.count * 3));
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).toArray(before, i * 3);
      q.copy(p).applyMatrix4(step);
      if (q.x > -ZONE) {
        bend(q.x, q.y, q.z, to, lift);
        // Nothing is pushed into the road, and nothing through the wall.
        to.y = Math.max(to.y, 0.09 - q.y);
        // What was in front stays in front, and the crushed face is not flat: it has folds of its own.
        const [y, z] = [q.y + to.y, q.z];
        const folds = 0.075 + 0.05 * crease(y * 15 + z * 3.2 + crease(z * 5)) + 0.035 * crease(z * 9.5 - y * 6) + 0.02 * crease(y * 37 + z * 21) - 0.03 * Math.cos(z * 2.4);
        to.x = Math.min(to.x, -DEEPEST - q.x - Math.max(0, folds) - 0.16 * Math.max(0, -q.x));
        to.applyMatrix3(turnBack).toArray(dent, i * 3);
        lift.applyMatrix3(turnBack).toArray(rise, i * 3);
      }
      for (let k = 0; k < 3; k++) after[i * 3 + k] = before[i * 3 + k] + dent[i * 3 + k] + rise[i * 3 + k];
    }
    const bent = (points: Float32Array) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(points, 3));
      g.setIndex(mesh.geometry.index);
      g.computeVertexNormals();
      const n = g.attributes.normal.array as Float32Array;
      g.dispose();
      return n;
    };
    mesh.geometry.setAttribute("dent", new THREE.BufferAttribute(dent, 3));
    mesh.geometry.setAttribute("rise", new THREE.BufferAttribute(rise, 3));
    const [flat, turned] = normal ? [bent(before), bent(after)] : [null, null];
    mesh.geometry.setAttribute("dentN", new THREE.BufferAttribute(turned && flat ? turned.map((v, i) => v - flat[i]) : new Float32Array(position.count * 3), 3));
    mesh.frustumCulled = false;
    const prepare = (m: THREE.Material) => {
      if (m.userData.dent) return;
      m.userData.dent = true;
      const old = m.onBeforeCompile;
      const key = m.customProgramCacheKey.bind(m);
      m.onBeforeCompile = (shader, renderer) => {
        old.call(m, shader, renderer);
        Object.assign(shader.uniforms, { uDent: push, uPeak: peak });
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\nattribute vec3 dent; attribute vec3 rise; attribute vec3 dentN; uniform float uDent; uniform float uPeak;")
          .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + dentN * max(uDent, uPeak * 0.8));")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += dent * uDent + rise * uPeak;");
      };
      m.customProgramCacheKey = () => `${key()}dent`;
      m.needsUpdate = true;
    };
    [mesh.material].flat().forEach(prepare);
    // The shadow folds too.
    const dark = keep(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
    prepare(dark);
    mesh.customDepthMaterial = dark;
  });
  /** How far the nose is pushed in, in metres, and how high the bonnet's fold stands, from 0 to 1. */
  return (metres: number, fold: number) => {
    push.value = metres / DEEPEST;
    peak.value = fold;
  };
}
