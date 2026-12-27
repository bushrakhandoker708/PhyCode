import * as THREE from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { noise } from "./lens.ts";
import { LEVELS, type Stage } from "./stage.ts";

/** Things that several worlds share: ground, sky, grass, lines, arrows, painted numbers. */
export const GOLD = 0xe2b943;
export const PALE = 0xf6e6a2;
export const CORAL = 0xf4a684;
export const SAGE = 0xbec892;

export const randomFrom = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export const materialsOf = (root: THREE.Object3D) => {
  const all = new Set<THREE.MeshStandardMaterial>();
  root.traverse((part) => [(part as THREE.Mesh).material ?? []].flat().forEach((m) => all.add(m as THREE.MeshStandardMaterial)));
  return Array.from(all);
};

/** Repeats one model many times with a single draw for each material. */
export function repeat(stage: Stage, source: THREE.Object3D, places: THREE.Matrix4[], { shadow = false } = {}) {
  const group = new THREE.Group();
  source.updateMatrixWorld(true);
  source.traverse((part) => {
    const mesh = part as THREE.Mesh;
    if (!mesh.isMesh) return;
    const many = new THREE.InstancedMesh(mesh.geometry, mesh.material, places.length);
    places.forEach((place, i) => many.setMatrixAt(i, place.clone().multiply(mesh.matrixWorld)));
    many.castShadow = shadow;
    many.receiveShadow = shadow;
    many.computeBoundingSphere();
    stage.keep(many);
    group.add(many);
  });
  return group;
}
export const placed = (x: number, y: number, z: number, turn = 0, size = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(size, size, size));

/** Gives the parts of our own models their fine surface. The parts are found by the name of their material. */
export async function dress(stage: Stage, root: THREE.Object3D) {
  const found = new Map<string, THREE.MeshStandardMaterial>();
  root.traverse((part) => {
    for (const m of [(part as THREE.Mesh).material ?? []].flat() as THREE.MeshStandardMaterial[]) found.set(m.uuid, m);
  });
  const [cd, cn, sn, sr] = await Promise.all([stage.texture("/labs/concrete-d.webp", { colour: true, repeat: 0.45 }), stage.texture("/labs/concrete-n.webp", { repeat: 0.45 }), stage.texture("/labs/steel-n.webp", { repeat: 1.7 }), stage.texture("/labs/steel-r.webp", { repeat: 1.7 })]);
  for (const m of Array.from(found.values())) {
    if (m.name === "concrete") {
      m.map = cd;
      m.normalMap = cn;
      m.color.multiplyScalar(1.5);
    } else if (["steel", "aluminium", "foil"].includes(m.name)) {
      m.roughnessMap = sr;
      m.roughness = m.name === "steel" ? 0.75 : 0.95;
    } else if (m.name.startsWith("paint") || m.name === "steel_paint") {
      m.normalMap = sn;
      m.normalScale.setScalar(0.12);
    }
    m.needsUpdate = true;
  }
}

/** The sky photograph on a dome, and the sun where the photograph has it. Returns the direction to the sun. */
export async function openSky(stage: Stage, azimuth: number) {
  const inPicture = 0.6 * Math.PI * 2;
  const turn = inPicture - azimuth;
  const small = stage.quality === "low";
  const [map] = await Promise.all([stage.texture(small ? "/labs/sky-small.webp" : "/labs/sky.webp", { colour: true }), stage.light("/labs/sky.hdr", 1.15, turn)]);
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = -1;
  map.anisotropy = 1;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3200, 64, 24, 0, Math.PI * 2, 0, (Math.PI * 1100) / 2048), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false }));
  // The film is exposed for the ground. The sky gets less light, as behind a graded filter.
  dome.material.color.setRGB(1.25, 1.5, 1.95);
  dome.rotation.y = turn;
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  stage.scene.add(dome);
  stage.scene.fog = new THREE.Fog(0xb9ad92, 110, 1300);
  const height = (Math.PI / 180) * 19.2;
  return { sun: new THREE.Vector3(Math.cos(azimuth) * Math.cos(height), Math.sin(height), Math.sin(azimuth) * Math.cos(height)), dome };
}

/**
 * Hides the repeats of a ground texture: large soft patches of light and dark, and mown stripes for grass.
 * Only the colour changes.
 */
export function varied(material: THREE.MeshStandardMaterial, { stripes = 0, patches = 0.22, tint = new THREE.Color(1, 1, 1) } = {}) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tint = { value: tint };
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vGround;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vGround; uniform vec3 tint;
        float hashG(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float softG(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hashG(i), hashG(i + vec2(1, 0)), f.x), mix(hashG(i + vec2(0, 1)), hashG(i + vec2(1, 1)), f.x), f.y); }`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          // A second, turned and larger copy of the same picture breaks the grid.
          #ifdef USE_MAP
            vec2 other = mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 0.37;
            diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(map, other).rgb, 0.45);
          #endif
          float n = softG(vGround.xz * 0.11) * 0.6 + softG(vGround.xz * 0.53) * 0.4;
          diffuseColor.rgb *= tint * (1.0 + (n - 0.5) * 2.0 * ${patches.toFixed(3)});
          ${stripes ? `float s = smoothstep(-0.12, 0.12, sin(vGround.x * ${(Math.PI / stripes).toFixed(5)})); diffuseColor.rgb *= mix(0.86, 1.1, s) * step(abs(vGround.z), 30.0) + step(30.0, abs(vGround.z));` : ""}
        }`,
      );
  };
  return material;
}

/** Blades stand up, so a low sun lights them far better than it lights flat ground, and they shine through. */
const UPRIGHT = `#include <normal_fragment_maps>
  #if NUM_DIR_LIGHTS > 0
    normal = normalize(normal + directionalLights[0].direction * 0.75);
  #endif`;

/** Grass has no mirror shine: the sky must not turn it blue. */
const DULL = "#include <lights_physical_fragment>\nmaterial.specularColor *= 0.15; material.specularColorBlended *= 0.15; material.specularF90 *= 0.1;";

/** A used pitch: mown both ways, uneven, dry in places and worn to the earth where people walk. `worn` lists x, z and radius. */
export function turf(material: THREE.MeshStandardMaterial, worn: [number, number, number][], stripe = 5) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tNoise = { value: noise() };
    shader.uniforms.worn = { value: worn.map((w) => new THREE.Vector3(...w)) };
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vGround;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vGround; uniform vec3 worn[${worn.length}]; uniform sampler2D tNoise;`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        {
          vec2 g = vGround.xz;
          vec2 other = mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 0.31;
          diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(map, other).rgb, 0.5);
          vec4 wide = texture2D(tNoise, g * 0.0083), close = texture2D(tNoise, g.yx * 0.071), fine = texture2D(tNoise, g * 0.43);
          float big = wide.r, mid = close.r, small = fine.g * 0.6 + fine.b * 0.4;
          // Mowing lays the blades towards the eye or away from it.
          float lane = sin(g.x * ${(Math.PI / stripe).toFixed(5)} + (close.g - 0.5) * 0.5);
          diffuseColor.rgb *= 1.0 + 0.26 * smoothstep(-0.3, 0.3, lane) - 0.13;
          diffuseColor.rgb *= mix(vec3(0.36, 0.7, 0.55), vec3(0.6, 0.94, 0.66), smoothstep(0.25, 0.75, big * 0.55 + mid * 0.45));
          diffuseColor.rgb *= 0.72 + small * 0.56;
          diffuseColor.rgb *= 0.74 + 0.52 * smoothstep(0.3, 0.7, wide.g);
          diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), diffuseColor.rgb, 0.78) * vec3(0.97, 1.0, 1.12);
          float dry = smoothstep(0.54, 0.68, mid * 0.6 + small * 0.4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.15, 0.062) * (0.6 + small * 0.8), dry * 0.26);
          float bare = 0.0;
          for (int i = 0; i < ${worn.length}; i++) bare = max(bare, 1.0 - smoothstep(0.2, 1.0, distance(g, worn[i].xy) / worn[i].z));
          bare = smoothstep(0.35, 0.8, bare * 0.75 + (mid - 0.5) * 0.7 + (small - 0.5) * 0.9);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.105, 0.078, 0.045) * (0.5 + small), bare * 0.85);
        }`)
      .replace("#include <normal_fragment_maps>", UPRIGHT)
      .replace("#include <lights_physical_fragment>", DULL);
  };
  return material;
}

/** Short blades of grass in a patch. They are only worth drawing near the camera. */
export function blades(stage: Stage, width: number, depth: number, thick: number, keepOut?: (x: number, z: number) => boolean) {
  // The patch thins out and gets shorter towards its edge, so that no border shows.
  const random = randomFrom(11);
  const count = Math.round(width * depth * thick * LEVELS[stage.quality].detail);
  const shape = new THREE.BufferGeometry();
  const points: number[] = [];
  const shades: number[] = [];
  for (let i = 0; i < 5; i++) {
    const a = random() * Math.PI * 2;
    const [bx, bz] = [(random() - 0.5) * 0.05, (random() - 0.5) * 0.05];
    const [dx, dz] = [Math.cos(a) * 0.0032, Math.sin(a) * 0.0032];
    const h = 0.022 + random() * 0.03;
    const [lx, lz] = [(random() - 0.5) * 0.045, (random() - 0.5) * 0.045];
    points.push(bx - dx, 0, bz - dz, bx + dx, 0, bz + dz, bx + lx, h, bz + lz);
    shades.push(0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 1.15, 1.15, 1.05);
  }
  shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  shape.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  // Blades take the light of the ground they stand on.
  shape.setAttribute("normal", new THREE.Float32BufferAttribute(points.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 });
  // Both faces of a blade are lit like the ground. Otherwise every second blade is black.
  paint.onBeforeCompile = (shader) => void (shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);").replace("#include <normal_fragment_maps>", UPRIGHT).replace("#include <lights_physical_fragment>", DULL));
  const mesh = new THREE.InstancedMesh(shape, paint, count);
  const at = new THREE.Matrix4();
  const colour = new THREE.Color();
  let n = 0;
  for (let i = 0; i < count; i++) {
    const [x, z] = [(random() - 0.5) * width, (random() - 0.5) * depth];
    if (keepOut?.(x, z)) continue;
    const edge = 1 - Math.hypot(x / (width / 2), z / (depth / 2));
    if (edge < random() * 0.5) continue;
    const s = (0.75 + random() * 0.7) * Math.min(1, 0.35 + edge * 1.6);
    at.makeRotationY(random() * 6.28).scale(new THREE.Vector3(s, s, s)).setPosition(x, 0, z);
    mesh.setMatrixAt(n, at);
    mesh.setColorAt(n++, colour.setHSL(0.215 + random() * 0.06, 0.36 + random() * 0.2, 0.09 + random() * 0.06));
  }
  mesh.count = n;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return stage.keep(mesh);
}

/** Far trees: pictures of real tree models that always face the camera. */
export async function treeLine(stage: Stage, places: [number, number][]) {
  const map = await stage.texture("/labs/trees.webp", { colour: true });
  const shape = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const material = stage.keep(new THREE.MeshStandardMaterial({ map, alphaTest: 0.35, roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.9 }));
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float kind;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = vec2((uv.x + kind) * 0.25, uv.y);")
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0.0, 1.0, 0.0);")
      .replace("#include <project_vertex>", `vec4 foot = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float big = length(instanceMatrix[1].xyz);
        vec3 toEye = cameraPosition - (modelMatrix * foot).xyz; vec2 flat2 = normalize(toEye.xz);
        vec4 mvPosition = viewMatrix * vec4((modelMatrix * foot).xyz + vec3(flat2.y * position.x, position.y, -flat2.x * position.x) * big, 1.0); gl_Position = projectionMatrix * mvPosition;`);
  };
  const random = randomFrom(5);
  const mesh = new THREE.InstancedMesh(shape, material, places.length);
  shape.setAttribute("kind", new THREE.InstancedBufferAttribute(new Float32Array(places.map(() => Math.floor(random() * 4))), 1));
  const colour = new THREE.Color();
  places.forEach(([x, z], i) => {
    mesh.setMatrixAt(i, placed(x, -0.2, z, 0, 9 + random() * 8));
    mesh.setColorAt(i, colour.setHSL(0.24, 0.25, 0.55 + random() * 0.25));
  });
  mesh.frustumCulled = false;
  return stage.keep(mesh);
}

/** Words on a small picture, for signs and for paint on the ground. */
export function painted(stage: Stage, words: string, { ink = "#f2efe2", ground = "", size = 128, wide = 2 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = size * wide;
  canvas.height = size;
  const pen = canvas.getContext("2d")!;
  if (ground) {
    pen.fillStyle = ground;
    pen.fillRect(0, 0, canvas.width, canvas.height);
  }
  pen.fillStyle = ink;
  pen.font = `600 ${size * 0.72}px "DM Sans", system-ui, sans-serif`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(words, canvas.width / 2, size * 0.54, canvas.width * 0.94);
  // Rubbed off in places, like all paint that people walk past.
  const random = randomFrom(words.length * 97 + words.charCodeAt(0));
  pen.globalCompositeOperation = ground ? "source-atop" : "destination-out";
  for (let i = 0; i < 260; i++) {
    pen.globalAlpha = 0.08 + random() * 0.3;
    pen.fillStyle = "#4a4333";
    pen.beginPath();
    pen.ellipse(random() * canvas.width, random() * canvas.height, random() * size * 0.05, random() * size * 0.02, random() * 3, 0, 7);
    pen.fill();
  }
  pen.globalAlpha = 1;
  const map = stage.keep(new THREE.CanvasTexture(canvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/** A path in the air, with the same width on the screen near and far. */
export class Trail {
  readonly line: Line2;
  private material: LineMaterial;
  private parts: number;
  constructor(private stage: Stage, colour: number, width = 3, opacity = 1, parts = 96) {
    this.parts = parts;
    this.material = new LineMaterial({ color: colour, linewidth: width, transparent: opacity < 1, opacity });
    this.material.fog = false;
    this.line = new Line2(new LineGeometry(), this.material);
    this.line.frustumCulled = false;
    this.line.visible = false;
    stage.keep(this.material);
  }
  draw(point: (part: number) => THREE.Vector3) {
    const all: number[] = [];
    for (let i = 0; i <= this.parts; i++) all.push(...point(i / this.parts).toArray());
    // The same memory is used again and again: a new shape for every frame would fill the computer during a long visit.
    const pairs = (this.line.geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute | undefined)?.data;
    if (pairs && pairs.array.length === this.parts * 6) {
      for (let i = 0; i < this.parts; i++) for (let k = 0; k < 6; k++) pairs.array[i * 6 + k] = all[i * 3 + k];
      pairs.needsUpdate = true;
    } else {
      this.line.geometry = this.stage.keep(new LineGeometry());
      this.line.geometry.setPositions(all);
    }
    this.line.visible = true;
  }
  fade(opacity: number) {
    this.material.opacity = opacity;
  }
  hide() {
    this.line.visible = false;
  }
}

/**
 * A measured arrow in the world: its length is the number times one fixed scale, and a value near zero gives no arrow. `front` is for an
 * arrow that starts inside a body: it is drawn over the body, with a dot at that point.
 * One rule for every world: speed (gold) and acceleration (coral) start at the centre of mass. A force that touches a body starts where it
 * touches, and pressure stands on the surface that it presses.
 */
export class Arrow {
  readonly group = new THREE.Group();
  /** Its length in the world. */
  length = 0;
  private shaft: THREE.Mesh;
  private head: THREE.Mesh;
  private dot: THREE.Mesh | null = null;
  /** A thin dark edge, so that the arrow can be read on a bright body. */
  private edge: THREE.Mesh[] = [];
  constructor(stage: Stage, colour: number, private thick = 0.03, front = false) {
    const paint = stage.keep(new THREE.MeshBasicMaterial({ color: colour, toneMapped: false, fog: false, depthTest: !front, depthWrite: !front, transparent: front }));
    this.shaft = new THREE.Mesh(stage.keep(new THREE.CylinderGeometry(1, 1, 1, 14)), paint);
    this.head = new THREE.Mesh(stage.keep(new THREE.ConeGeometry(1, 1, 20)), paint);
    this.group.add(this.shaft, this.head);
    if (front) {
      this.dot = new THREE.Mesh(stage.keep(new THREE.SphereGeometry(1, 16, 12)), paint);
      this.group.add(this.dot);
      this.group.children.forEach((part) => (part.renderOrder = 20));
      const dark = stage.keep(new THREE.MeshBasicMaterial({ color: 0x14140c, toneMapped: false, fog: false, depthTest: false, depthWrite: false, transparent: true }));
      this.edge = [this.shaft, this.head, this.dot].map((part) => new THREE.Mesh(part.geometry, dark));
      this.edge.forEach((part) => (part.renderOrder = 19));
      this.group.add(...this.edge);
    }
    this.group.visible = false;
  }
  set(from: THREE.Vector3, along: THREE.Vector3, size = 1) {
    const length = (this.length = along.length());
    this.group.visible = length > this.thick * size;
    if (!this.group.visible) return;
    // A short arrow gets thinner as a whole. It is never made longer than its number.
    const r = Math.min(this.thick * size * 0.7, length / 11);
    const tip = r * 9;
    this.group.position.copy(from);
    this.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().normalize());
    this.shaft.scale.set(r, Math.max(1e-4, length - tip), r);
    this.shaft.position.y = (length - tip) / 2;
    this.head.scale.set(r * 3, tip, r * 3);
    this.head.position.y = length - tip / 2;
    this.dot?.scale.setScalar(r * 2);
    [this.shaft, this.head, this.dot].forEach((part, i) => {
      if (!part || !this.edge[i]) return;
      this.edge[i].position.copy(part.position);
      this.edge[i].scale.copy(part.scale).addScalar(r * 0.45);
    });
  }
  hide() {
    this.group.visible = false;
    this.length = 0;
  }
  set level(k: number) {
    [this.shaft, this.head, this.dot].forEach((part) => part && (part.renderOrder = 21 + 2 * k));
    this.edge.forEach((part) => (part.renderOrder = 20 + 2 * k));
  }
}
/** Arrows that start at one point can lie on one line. The shorter one is then drawn over the longer one, so both can be read. */
export const layer = (...arrows: Arrow[]) => [...arrows].sort((a, b) => b.length - a.length).forEach((a, k) => (a.level = k));

/** The soft dark where something nearly touches the ground, darkest in the middle. The live shadow alone leaves things floating. */
export function shade(stage: Stage, length: number, width: number, strength: number) {
  const [w, h] = [128, 64];
  const data = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const edge = (u: number, soft: number) => Math.min(1, Math.max(0, (1 - Math.abs(u * 2 - 1)) / soft));
      const k = edge((i + 0.5) / w, 0.4) * edge((j + 0.5) / h, 0.6);
      data[(j * w + i) * 4 + 3] = 255 * strength * k * k * (3 - 2 * k);
    }
  const map = stage.keep(new THREE.DataTexture(data, w, h));
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(length, width).rotateX(-Math.PI / 2), stage.keep(new THREE.MeshBasicMaterial({ map, color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })));
  mesh.renderOrder = 1;
  return mesh;
}
