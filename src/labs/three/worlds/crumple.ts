import * as THREE from "three";

/**
 * Folds the front of a body when it is pushed in. Only drawn: every point gets its place in the folded shape once, and the
 * graphics card moves between the two. `space` is the group in which +X is forwards; the nose is at x = 0 there.
 */
export const ZONE = 2.0;
export function crumple(space: THREE.Object3D, body: THREE.Object3D, most: number) {
  const push = { value: 0 };
  space.updateMatrixWorld(true);
  const home = space.matrixWorld.clone().invert();
  const [p, q, step] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4()];
  body.traverse((part) => {
    const mesh = part as THREE.Mesh;
    if (!mesh.isMesh) return;
    const { position, normal } = mesh.geometry.attributes;
    step.multiplyMatrices(home, mesh.matrixWorld);
    const back = step.clone().invert();
    const [before, after] = [new Float32Array(position.count * 3), new Float32Array(position.count * 3)];
    let moved = false;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).toArray(before, i * 3);
      q.copy(p).applyMatrix4(step);
      const u = THREE.MathUtils.clamp((q.x + ZONE) / ZONE, 0, 1);
      if (u > 0) {
        moved = true;
        const [x, y, z] = q.toArray();
        // The sheet folds upwards in waves on the bonnet and bulges to the sides.
        const wave = Math.sin(x * 11 + z * 1.7) * 0.5 + Math.sin(x * 19 - z * 4.1) * 0.25;
        const top = THREE.MathUtils.smoothstep(y, 0.45, 0.8);
        q.x -= most * Math.pow(u, 1.5);
        q.y += most * u * (0.11 * wave * (0.35 + top) + 0.16 * top * Math.sin(u * Math.PI));
        q.z += Math.sign(z) * most * u * (0.05 + 0.05 * Math.sin(x * 9 + y * 6)) * Math.min(1, Math.abs(z));
        q.y = Math.max(0.06, q.y);
      }
      q.applyMatrix4(back).toArray(after, i * 3);
    }
    if (!moved) return;
    const bent = (points: Float32Array) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(points, 3));
      g.setIndex(mesh.geometry.index);
      g.computeVertexNormals();
      const n = g.attributes.normal.array as Float32Array;
      g.dispose();
      return n;
    };
    const turn = normal ? bent(before) : null;
    const turned = normal ? bent(after) : null;
    mesh.geometry.setAttribute("dent", new THREE.BufferAttribute(after.map((v, i) => v - before[i]), 3));
    if (turn && turned) mesh.geometry.setAttribute("dentN", new THREE.BufferAttribute(turned.map((v, i) => v - turn[i]), 3));
    for (const m of [mesh.material].flat()) {
      if (m.userData.dent) continue;
      m.userData.dent = true;
      const old = m.onBeforeCompile;
      const key = m.customProgramCacheKey.bind(m);
      m.onBeforeCompile = (shader, renderer) => {
        old.call(m, shader, renderer);
        shader.uniforms.uDent = push;
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\nattribute vec3 dent; attribute vec3 dentN; uniform float uDent;")
          .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + dentN * uDent);")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += dent * uDent;");
      };
      m.customProgramCacheKey = () => `${key()}dent`;
      m.needsUpdate = true;
    }
  });
  /** How far the nose is pushed in, in metres. */
  return (metres: number) => void (push.value = metres / most);
}
