import * as THREE from "three";
import { dress, materialsOf, placed, repeat, varied } from "../props.ts";
import type { Stage } from "../stage.ts";

/** Light that hangs in the dusty air under the brighter lamps, exactly where the lamps are. It is only drawn. */
function beams(stage: Stage, from: number, bays: number) {
  const high = 5.3;
  const air = stage.keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN, vV; varying float vH; void main() { vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vN = normalMatrix * mat3(instanceMatrix) * normal; vV = -p.xyz; vH = uv.y; gl_Position = projectionMatrix * p; }`,
    // Soft at its edge, bright at the lamp, gone before the floor, and thin when the camera is close.
    fragmentShader: `varying vec3 vN, vV; varying float vH; void main() { float h = clamp(vH, 0.0, 1.0), edge = min(1.0, abs(dot(normalize(vN), normalize(vV)))); float a = edge * edge * (0.3 + 0.7 * h) * smoothstep(0.0, 0.3, h) * smoothstep(1.0, 4.0, length(vV)); gl_FragColor = vec4(vec3(1.0, 0.86, 0.64) * a * 0.2, 1.0); }`,
  }));
  const mesh = stage.keep(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.42, 2.1, high, 28, 1, true).translate(0, high / 2, 0), air, bays));
  for (let i = 0; i < bays; i++) mesh.setMatrixAt(i, new THREE.Matrix4().setPosition(from + i * 6 + 3, 0.04, i % 2 ? 2.6 : -2.6));
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return mesh;
}

/**
 * A steel hall with a concrete floor and everything that stands still in it. The light of its lamps was calculated in Blender
 * (art/labs/workshop.py), so only what moves needs live light and shadow.
 */
export async function hall(stage: Stage, { set, floor: ground, from, bays, width, start }: { set: string; floor: string; from: number; bays: number; width: number; start: number }) {
  const { scene } = stage;
  const [bay, still, floor] = await Promise.all([stage.model("/labs/hall.glb"), stage.model(`/labs/${set}.glb`), stage.surface("floor", 0.28, { metalness: 0, roughness: 0.62 }), stage.light("/labs/hall.hdr", 0.5, 0.6)]);
  await dress(stage, bay);
  scene.background = new THREE.Color(0x15160f);
  scene.fog = new THREE.Fog(0x4b4a3c, 25, 90);
  stage.exposure = 1.12;
  stage.sun.intensity = 3.4;
  stage.sun.color.set(0xffedd2);
  floor.color.setRGB(0.56, 0.6, 0.64);
  varied(floor, { patches: 0.2 });
  await Promise.all([
    stage.baked(floor, `/labs/${ground}.webp`, 1.6 * 18),
    ...materialsOf(still).map((m) => stage.baked(m, `/labs/${set}-light.webp`, 17, true)),
    ...materialsOf(bay).map((m) => stage.baked(m, "/labs/hall-light.webp", 0.4 * 18, true)),
  ]);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, 19).rotateX(-Math.PI / 2).translate(start + width / 2, 0, 0), floor);
  plane.geometry.setAttribute("uv1", plane.geometry.attributes.uv.clone());
  plane.geometry.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, width, 0, 0, 19, width, 19], 2));
  plane.receiveShadow = true;
  for (const m of materialsOf(still)) {
    // The scans bring their own wear.
    m.userData.wear = m.name.startsWith("set_") ? 0.5 : 0;
    if (m.name === "end_wall") varied(m, { patches: 0.1 });
    if (m.name === "Barrel_01") m.color.setRGB(0.62, 0.5, 0.48);
  }
  if (stage.quality !== "low") scene.add(beams(stage, from, bays));
  scene.add(plane, still, repeat(stage, bay, Array.from({ length: bays }, (_, i) => placed(from + i * 6, 0, 0))));
}
