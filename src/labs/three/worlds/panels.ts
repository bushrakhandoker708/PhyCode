import * as THREE from "three";

/**
 * The front of the car, made of separate parts: bonnet, bumper, wings, lamps, trim, and the frame, radiator and engine bay behind them.
 * Each one carries five shapes, d1 to d5, made in Blender (art/labs/crash_panels.py and crash_car.py) by pushing sheets with a flat wall.
 * Between two shapes every point moves in a straight line, so no part can pass through the wall. An illustration, not a measurement.
 */
export const DEPTHS = [0.12, 0.27, 0.43, 0.6, 0.8];
/** How much of each shape is drawn when the front is pushed in by `fold` metres. */
export function weights(fold: number) {
  const steps = [0, ...DEPTHS];
  const deep = Math.min(Math.max(0, fold), DEPTHS[DEPTHS.length - 1]);
  return DEPTHS.map((at, i) => {
    const before = steps[i];
    const after = DEPTHS[i + 1];
    if (deep <= before) return 0;
    if (deep <= at) return (deep - before) / (at - before);
    return after === undefined || deep >= after ? 0 : (after - deep) / (after - at);
  });
}
export function panels(car: THREE.Object3D) {
  const meshes: THREE.Mesh[] = [];
  car.traverse((part) => {
    const mesh = part as THREE.Mesh;
    if (!mesh.isMesh || !mesh.morphTargetInfluences?.length) return;
    meshes.push(mesh);
    // Folded panels leave the box that they had at rest, and their inner side can be seen.
    mesh.frustumCulled = false;
    for (const m of [mesh.material].flat()) m.side = THREE.DoubleSide;
  });
  let now = -1;
  return (fold: number) => {
    if (fold === now) return;
    now = fold;
    const all = weights(fold);
    for (const mesh of meshes) all.forEach((w, i) => (mesh.morphTargetInfluences![i] = w));
  };
}
