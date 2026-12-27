import * as THREE from "three";
import type { Cell, Grid, SearchName } from "../../../mission/rover.ts";
import type { Trace } from "../../search.ts";
import { Quill, type Companion } from "../quill.ts";
import type { Shot, Stage } from "../stage.ts";
import { planet } from "./space.ts";

/**
 * The Moon scene of the submission film, live: the ground, the craters and the prices come from the mission's own map.
 * One square is one unit wide. X is the column and Z is the row. The rover and the base are simple models of our own.
 * The heights are drawn at 0.42 of the map's unit, so that a hill never hides the routes behind it.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => ((x = clamp(x)), x * x * (3 - 2 * x));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const spread = (i: number, j: number) => {
  let h = (i * 374761393 + j * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
};
const noise = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j);
  return mix(mix(spread(i, j), spread(i + 1, j), u), mix(spread(i, j + 1), spread(i + 1, j + 1), u), v) - 0.5;
};
const bend = (a: number, b: number, c: number, d: number, t: number) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

export const COLORS: Record<SearchName, string> = { dfs: "#b99af0", bfs: "#f0694f", greedy: "#8fdc8a", dijkstra: "#f2c84b", astar: "#62d3ea" };
/** The routes lie side by side, so that one never hides another. */
const SIDE: Record<SearchName, number> = { dfs: -0.2, bfs: -0.1, greedy: 0, dijkstra: 0.1, astar: 0.2 };

export interface Moon {
  /** The searches whose routes are shown, the one that is watched, and the squares blocked by rocks. */
  set: (now: Trace, others: Trace[], rocks: Cell[], prices: boolean, view: "map" | "ride") => void;
  /** `step` squares are examined, and the rover has driven the share `drive` of the route. Returns true while something moves by itself. */
  frame: (step: number, drive: number, dt: number) => boolean;
  shot: () => Shot;
  /** Phi flies along. It looks at the square that is examined, or at the rover. */
  phi: (next: Companion | null) => void;
}

export async function moonscape(stage: Stage, map: { grid: Grid; height: number[][]; start: Cell; goal: Cell }, press: (cell: Cell) => void): Promise<Moon> {
  const { grid, height, start, goal } = map;
  const ROWS = grid.length, COLS = grid[0].length;
  const { scene } = stage;
  const rough = stage.quality === "low" ? 0.55 : stage.quality === "medium" ? 0.8 : 1;
  let seed = 7;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

  // The ground
  const at = (r: number, c: number) => height[clamp(r, 0, ROWS - 1)][clamp(c, 0, COLS - 1)];
  const hills = (x: number, z: number) => {
    const c = Math.floor(x), r = Math.floor(z), u = x - c, v = z - r;
    const row = (k: number) => bend(at(r + k, c - 1), at(r + k, c), at(r + k, c + 1), at(r + k, c + 2), u);
    return bend(row(-1), row(0), row(1), row(2), v);
  };
  const holes: number[][] = [];
  grid.forEach((row, r) => row.forEach((price, c) => void (price || holes.push([c, r, 0.5, 0.34]))));
  for (let i = 0; i < 900; i++) {
    const x = random() * 70 - 22, z = random() * 56 - 26;
    const inside = x > -0.6 && x < COLS && z > -0.6 && z < ROWS;
    holes.push([x, z, inside ? 0.05 + random() * 0.08 : 0.08 + random() ** 4 * 1.7, inside ? 0.025 : 0.06 + random() * 0.12]);
  }
  const bins = new Map<string, number[][]>();
  for (const h of holes)
    for (let i = Math.floor(h[0] - h[2] * 2); i <= h[0] + h[2] * 2; i++)
      for (let j = Math.floor(h[1] - h[2] * 2); j <= h[1] + h[2] * 2; j++) {
        const k = `${i},${j}`;
        const list = bins.get(k);
        if (list) list.push(h);
        else bins.set(k, [h]);
      }
  const ground = (x: number, z: number) => {
    let y = hills(clamp(x, -1, COLS), clamp(z, -1, ROWS)) * 0.42;
    const out = Math.max(-0.5 - x, x - COLS + 0.5, -0.5 - z, z - ROWS + 0.5, 0);
    y += ease(out / 5) * (noise(x * 0.16, z * 0.16) * 3.2 + noise(x * 0.4 + 9, z * 0.4) * 1.1) + ease((out - 8) / 14) * 2.2 * (0.6 + noise(x * 0.1 + 40, z * 0.1));
    y += noise(x * 2.3, z * 2.3) * 0.05 + noise(x * 6, z * 6) * 0.022;
    for (const [cx, cz, R, d] of bins.get(`${Math.floor(x)},${Math.floor(z)}`) ?? []) {
      const q = Math.hypot(x - cx, z - cz) / R;
      if (q < 2) y += q < 1 ? -d * (1 - q * q) + d * 0.28 * q ** 4 : d * 0.28 * (2 - q) ** 2 * Math.exp(-(q - 1) * 2);
    }
    return y;
  };
  /** Many lines over the map and fewer towards the horizon. */
  const lines = (from: number, a: number, b: number, to: number) => {
    const near = 0.055 / rough, list: number[] = [];
    for (let x = a; x <= b; x += near) list.push(x);
    for (let x = b, d = near; x < to; ) (d = Math.min(0.7, d * 1.09)), (x += d), list.push(x);
    for (let x = a, d = near; x > from; ) (d = Math.min(0.7, d * 1.09)), (x -= d), list.unshift(x);
    return list;
  };
  const xs = lines(-30, -1.2, COLS + 0.4, 56), zs = lines(-40, -1.2, ROWS + 0.4, 30);
  const position = new Float32Array(xs.length * zs.length * 3), uv = new Float32Array(xs.length * zs.length * 2), index = new Uint32Array((xs.length - 1) * (zs.length - 1) * 6);
  zs.forEach((z, j) => xs.forEach((x, i) => {
    const k = j * xs.length + i;
    position.set([x, ground(x, z), z], k * 3);
    uv.set([x / 5, z / 5], k * 2);
  }));
  for (let j = 0, k = 0; j < zs.length - 1; j++)
    for (let i = 0; i < xs.length - 1; i++, k += 6) {
      const a = j * xs.length + i, b = a + xs.length;
      index.set([a, b, a + 1, a + 1, b, b + 1], k);
    }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.BufferAttribute(position, 3));
  shape.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  shape.setIndex(new THREE.BufferAttribute(index, 1));
  shape.computeVertexNormals();
  // Fine dust and tiny craters, too small for the net of points: one tile of slopes, repeated.
  const N = 512, dust = new Float32Array(N * N), wrap = (x: number) => ((x % N) + N) % N;
  for (const [cells, tall] of [[16, 1], [48, 0.6], [128, 0.45]])
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = (x / N) * cells, v = (y / N) * cells, i = Math.floor(u), j = Math.floor(v), f = ease(u - i), g = ease(v - j), p = (a: number, b: number) => spread((a % cells) + cells * 7, b % cells);
      dust[y * N + x] += mix(mix(p(i, j), p(i + 1, j), f), mix(p(i, j + 1), p(i + 1, j + 1), f), g) * tall * 2.2;
    }
  for (let i = 0; i < 260; i++) {
    const cx = random() * N, cy = random() * N, R = 2 + random() ** 3 * 13;
    for (let y = -Math.ceil(R * 1.6); y <= R * 1.6; y++) for (let x = -Math.ceil(R * 1.6); x <= R * 1.6; x++) {
      const q = Math.hypot(x, y) / R;
      if (q < 1.6) dust[wrap(Math.floor(cy + y)) * N + wrap(Math.floor(cx + x))] += R * 0.22 * (q < 1 ? q * q * 1.25 - 1 : 0.25 * (1.6 - q) / 0.6);
    }
  }
  const slopes = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const n = V(dust[y * N + wrap(x - 1)] - dust[y * N + wrap(x + 1)], dust[wrap(y - 1) * N + x] - dust[wrap(y + 1) * N + x], 2.4).normalize();
    slopes.set([n.x * 127 + 128, n.y * 127 + 128, n.z * 127 + 128, 255], (y * N + x) * 4);
  }
  const fine = stage.keep(new THREE.DataTexture(slopes, N, N));
  fine.wrapS = fine.wrapT = THREE.RepeatWrapping;
  fine.magFilter = THREE.LinearFilter;
  fine.minFilter = THREE.LinearMipmapLinearFilter;
  fine.generateMipmaps = true;
  fine.anisotropy = 6;
  fine.needsUpdate = true;

  /** One point for each square: how freshly it was examined, whether it waits, its price, and the square examined just now. */
  const state = new Uint8Array(ROWS * COLS * 4);
  grid.forEach((row, r) => row.forEach((price, c) => (state[(r * COLS + c) * 4 + 2] = price * 28)));
  const squares = stage.keep(new THREE.DataTexture(state, COLS, ROWS));
  squares.magFilter = squares.minFilter = THREE.NearestFilter;
  squares.needsUpdate = true;
  const uniforms = { squares: { value: squares }, across: { value: new THREE.Vector2(COLS, ROWS) }, tone: { value: new THREE.Color() }, prices: { value: 0 }, paint: { value: 1 } };
  const soil = new THREE.MeshStandardMaterial({ color: 0x8b8983, roughness: 1, metalness: 0, normalMap: fine, normalScale: new THREE.Vector2(0.9, 0.9) });
  soil.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vMoon;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvMoon = position.xz + 0.5;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vMoon; uniform sampler2D squares; uniform vec2 across; uniform vec3 tone; uniform float prices, paint;")
      .replace("#include <map_fragment>", "#include <map_fragment>\n{ vec2 q = vMoon * 0.7; float s = sin(q.x * 1.3 + sin(q.y * 0.9) * 1.7) * sin(q.y * 1.1 + sin(q.x * 0.7) * 2.1); diffuseColor.rgb *= 1.0 + 0.13 * s; }")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        if (all(greaterThan(vMoon, vec2(0.0))) && all(lessThan(vMoon, across))) {
          vec4 s = texture2D(squares, (floor(vMoon) + 0.5) / across);
          vec2 e = abs(fract(vMoon) - 0.5); float edge = max(e.x, e.y), inside = smoothstep(0.48, 0.45, edge), ring = inside * smoothstep(0.38, 0.42, edge);
          float price = s.b * 255.0 / 28.0;
          // Dearer ground glows more: the price of a square, not the light on it.
          totalEmissiveRadiance += vec3(0.62, 0.36, 0.07) * prices * paint * inside * pow(max(price / 9.0 - 0.1, 0.0), 1.5) * 1.5 * (1.0 - 0.8 * s.r);
          totalEmissiveRadiance += tone * tone * paint * inside * s.r * s.r * 1.15;
          totalEmissiveRadiance += (tone * 0.6 + vec3(0.35)) * ring * s.g * 1.1 * paint * paint;
          totalEmissiveRadiance += vec3(1.0) * ring * s.a * 2.4 * paint;
        }`);
  };
  const moon = new THREE.Mesh(shape, soil);
  moon.castShadow = moon.receiveShadow = true;
  scene.add(moon);

  // Light and sky. The sun stands low, as in the film, so that every crater has its shadow.
  scene.background = new THREE.Color(0x020304);
  const SUN = V(-26, 13, 22).normalize(), middle = V(COLS / 2 - 0.5, 0, ROWS / 2 - 0.5);
  stage.sun.color.set(0xfff1dc);
  stage.sun.intensity = 4.4;
  stage.floor = -10;
  stage.exposure = 0.78;
  scene.add(new THREE.HemisphereLight(0x5b7690, 0x1a1712, 0.4));
  {
    const n = 3500, p = new Float32Array(n * 3), c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = random() * 2 - 1, a = random() * 6.283, q = Math.sqrt(1 - u * u), b = 0.15 + random() ** 6 * 0.95;
      p.set([q * Math.cos(a) * 600, u * 600, q * Math.sin(a) * 600], i * 3);
      c.set([b, b * 0.98, b * (0.9 + random() * 0.15)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true })));
  }
  const earth = await planet(stage, "earth", SUN);
  earth.put(V(262, 66, -205), 21);
  earth.group.rotation.set(0.35, 2.2, 0.2);

  // The rover
  const mat = (color: number, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.35, ...more });
  const add = (group: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    part.rotation.set(rx, ry, rz);
    part.castShadow = part.receiveShadow = true;
    group.add(part);
    return part;
  };
  const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
  const can = (a: number, b: number, h: number, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
  // Without a room to mirror, metal would be black: these are a little less metallic than in the film.
  const white = mat(0xd9d6cc, { metalness: 0.1 }), foil = mat(0xd19a35, { metalness: 0.45, roughness: 0.5 }), dark = mat(0x24262a), steel = mat(0x8c9096, { metalness: 0.3, roughness: 0.6 }), panel = mat(0x1d3866, { metalness: 0.2, roughness: 0.35 });
  const rover = new THREE.Group();
  add(rover, box(0.62, 0.15, 0.36), foil, 0, 0.27, 0);
  add(rover, box(0.64, 0.03, 0.38), white, 0, 0.36, 0);
  add(rover, box(0.18, 0.1, 0.3), white, 0.33, 0.27, 0);
  const wing = new THREE.Group();
  wing.position.set(-0.1, 0.42, 0);
  wing.rotation.z = 0.1;
  rover.add(wing);
  add(wing, box(0.46, 0.014, 0.6), steel, 0, 0, 0);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) add(wing, box(0.1, 0.008, 0.106), panel, -0.165 + i * 0.11, 0.012, -0.232 + j * 0.116);
  const head = new THREE.Group();
  add(rover, can(0.016, 0.02, 0.34), steel, 0.24, 0.53, 0.08);
  head.position.set(0.24, 0.73, 0.08);
  rover.add(head);
  add(head, box(0.1, 0.09, 0.19), white, 0, 0, 0);
  for (const z of [-0.05, 0.05]) {
    add(head, can(0.032, 0.032, 0.04), dark, 0.06, 0, z, 0, 0, Math.PI / 2);
    add(head, can(0.022, 0.022, 0.044), mat(0x0a1a22, { emissive: 0x5fc4d8, emissiveIntensity: 1.1 }), 0.062, 0, z, 0, 0, Math.PI / 2);
  }
  const dish = add(rover, new THREE.SphereGeometry(0.13, 32, 12, 0, 6.3, 0, 0.9), mat(0xe6e2d6, { side: THREE.DoubleSide, metalness: 0.1 }), -0.28, 0.74, -0.12, 0.5, 0, 2.5);
  dish.receiveShadow = false;
  add(rover, can(0.01, 0.012, 0.28), steel, -0.28, 0.52, -0.12);
  const wheels: THREE.Group[] = [];
  for (const x of [-0.27, 0, 0.27]) for (const z of [-0.27, 0.27]) {
    const wheel = new THREE.Group();
    wheel.position.set(x, 0.12, z);
    rover.add(wheel);
    add(wheel, new THREE.CylinderGeometry(0.115, 0.115, 0.09, 32, 1, true), mat(0x6d7075, { side: THREE.DoubleSide }), 0, 0, 0, Math.PI / 2);
    add(wheel, can(0.03, 0.03, 0.1), foil, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++) add(wheel, box(0.012, 0.2, 0.05), steel, 0, 0, 0, 0, 0, (i * Math.PI) / 6);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 6.283;
      add(wheel, box(0.012, 0.014, 0.095), dark, Math.cos(a) * 0.119, Math.sin(a) * 0.119, 0, 0, 0, a + Math.PI / 2);
    }
    wheels.push(wheel);
  }
  for (const z of [-0.2, 0.2]) {
    add(rover, box(0.32, 0.025, 0.025), steel, 0.12, 0.2, z, 0, 0, -0.35);
    add(rover, box(0.3, 0.025, 0.025), steel, -0.14, 0.2, z, 0, 0, 0.3);
  }
  scene.add(rover);

  // The base
  const base = new THREE.Group(), gx = goal[1], gz = goal[0];
  base.position.set(gx + 1.5, ground(gx + 1.5, gz - 1.3) - 0.06, gz - 1.3);
  scene.add(base);
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.1, 0.5) });
  add(base, new THREE.SphereGeometry(0.85, 48, 24, 0, 6.3, 0, 1.571), white, 0, 0.1, 0);
  add(base, can(0.9, 0.96, 0.22, 48), steel, 0, 0.08, 0);
  add(base, can(0.3, 0.3, 0.7), white, -0.62, 0.28, 0.62, Math.PI / 2, 0, -0.78);
  for (let i = 0; i < 9; i++) {
    const a = 0.6 + i * 0.42, w = add(base, box(0.17, 0.1, 0.03), glow, Math.sin(a) * 0.775, 0.45, Math.cos(a) * 0.775);
    w.rotation.set(-0.42, a, 0, "YXZ");
  }
  add(base, new THREE.CircleGeometry(0.22, 32), glow, -0.875, 0.28, 0.875, 0, -Math.PI / 4);
  add(base, can(0.6, 0.6, 0.7, 32), white, 1.7, 0.3, -0.5);
  add(base, new THREE.SphereGeometry(0.6, 32, 16, 0, 6.3, 0, 1.571), foil, 1.7, 0.65, -0.5);
  add(base, can(0.02, 0.03, 2), steel, -0.1, 1.5, -0.9);
  add(base, new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 2, 0.8) }), -0.1, 2.52, -0.9);
  const warm = new THREE.PointLight(0xffb650, 2, 6, 1.6);
  warm.position.set(-1, 0.55, 1.15);
  base.add(warm);

  // Rocks that a student puts in the way
  const stone = new THREE.IcosahedronGeometry(0.4, 4), points = stone.getAttribute("position");
  for (let i = 0; i < points.count; i++) {
    const p = V(points.getX(i), points.getY(i), points.getZ(i)), k = 1 + noise(p.x * 5 + 3, p.y * 5 + p.z * 4) * 0.55 + noise(p.z * 11 + 8, p.x * 11) * 0.16;
    points.setXYZ(i, p.x * k, p.y * k * 0.85, p.z * k);
  }
  stone.computeVertexNormals();
  const rockSkin = mat(0x8b867c, { roughness: 1, metalness: 0, normalMap: fine });
  stage.keep(stone);
  const rocks = new THREE.Group();
  scene.add(rocks);

  // Routes: corners rounded, lying on the ground
  const round = (path: Cell[], side: number) => {
    const p = path.map(([r, c]) => [c, r]), out: THREE.Vector3[] = [];
    p.forEach(([x, z], i) => {
      const a = p[i - 1] ?? [x, z], b = p[i + 1] ?? [x, z];
      for (let k = 0; k < 6; k++) {
        const t = (k + 0.5) / 6, u = [mix((a[0] + x) / 2, x, t), mix((a[1] + z) / 2, z, t)], v = [mix(x, (b[0] + x) / 2, t), mix(z, (b[1] + z) / 2, t)];
        const wx = mix(u[0], v[0], t) + side, wz = mix(u[1], v[1], t) + side;
        out.push(V(wx, ground(wx, wz), wz));
      }
    });
    return out;
  };
  interface Way {
    line: THREE.Mesh<THREE.TubeGeometry, THREE.MeshBasicMaterial>;
    places: THREE.Vector3[];
    full: number;
  }
  const lay = (t: Trace, main: boolean): Way | null => {
    if (!t.path || t.path.length < 2) return null;
    const places = round(t.path, main ? 0 : SIDE[t.name]);
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(places.map((p) => p.clone().setY(p.y + (main ? 0.1 : 0.05)))), places.length * 2, main ? 0.055 : 0.036, 6);
    const line = new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ color: new THREE.Color(COLORS[t.name]).multiplyScalar(main ? 1.7 : 1.15) }));
    line.frustumCulled = false;
    scene.add(line);
    return { line, places, full: tube.index!.count };
  };
  let now: Trace, way: Way | null = null, rest: Way[] = [], step = 0, drive = 0, view: "map" | "ride" = "map", wantPrices = 1, blinking = 0;
  const drop = (w: Way | null) => {
    if (!w) return;
    scene.remove(w.line);
    w.line.geometry.dispose();
    w.line.material.dispose();
  };
  const home = V(start[1], ground(start[1], start[0]), start[0]);
  const along = (k: number) => {
    if (!way) return home.clone();
    const f = clamp(k) * (way.places.length - 1), i = Math.min(way.places.length - 2, Math.floor(f));
    return way.places[i].clone().lerp(way.places[i + 1], f - i);
  };
  let yaw = 0;
  const park = (k: number) => {
    const a = along(k - 0.004), b = along(k + 0.008), q = along(k), dir = way ? b.sub(a).setY(0) : V(1, 0, 0);
    if (dir.lengthSq() < 1e-8) dir.set(1, 0, 0);
    dir.normalize();
    yaw = Math.atan2(-dir.z, dir.x);
    const under = (d: number, s: number) => ground(q.x + dir.x * d - dir.z * s, q.z + dir.z * d + dir.x * s);
    rover.position.set(q.x, (under(0.28, 0.2) + under(-0.28, 0.2) + under(0.28, -0.2) + under(-0.28, -0.2)) / 4 - 0.045, q.z);
    rover.rotation.set(-Math.atan2(under(0, -0.27) - under(0, 0.27), 0.54), yaw, Math.atan2(under(0.28, 0) - under(-0.28, 0), 0.56), "YZX");
    const far = clamp(k) * (now?.moves ?? 0);
    wheels.forEach((w) => (w.rotation.z = -far / 0.119));
  };

  // A press on the ground, not a turn of the camera: the finger hardly moved.
  const canvas = stage.renderer.domElement, caster = new THREE.Raycaster();
  let down: { x: number; y: number } | null = null;
  const pressed = (e: PointerEvent) => void (down = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY } : null);
  const released = (e: PointerEvent) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
    down = null;
    // A press on Phi talks to Phi. It puts no rock behind it.
    if (body.visible && stage.over(e, body)) return;
    const b = canvas.getBoundingClientRect();
    caster.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), stage.camera);
    // Walking along the ray is far quicker than asking every triangle of the ground.
    const { origin, direction } = caster.ray, p = V(0, 0, 0);
    for (let d = 0.5; d < 90; d += 0.04) {
      p.copy(origin).addScaledVector(direction, d);
      if (p.x < -1 || p.x > COLS || p.z < -1 || p.z > ROWS || p.y > 6 || p.y > ground(p.x, p.z)) continue;
      const cell: Cell = [Math.round(p.z), Math.round(p.x)];
      if (cell[0] >= 0 && cell[0] < ROWS && cell[1] >= 0 && cell[1] < COLS) press(cell);
      return;
    }
  };
  canvas.addEventListener("pointerdown", pressed);
  canvas.addEventListener("pointerup", released);
  stage.undo.push(() => (canvas.removeEventListener("pointerdown", pressed), canvas.removeEventListener("pointerup", released)));

  const bird = new Quill(stage, 0.1), body = scene.getObjectByName("quill")!;
  let dressed = false;

  const paint = () => {
    for (let k = 0; k < ROWS * COLS; k++) {
      const done = now.examined[k], seen = now.seen[k], fresh = done && done <= step;
      // The newest squares are the brightest, and none goes dark again.
      state[k * 4] = fresh ? 120 + 135 * Math.exp((done - step) / 14) : 0;
      state[k * 4 + 1] = !fresh && seen && seen <= step ? 255 : 0;
      state[k * 4 + 3] = done && done === step && step < now.steps.length ? 255 : 0;
    }
    squares.needsUpdate = true;
  };

  return {
    set(next, others, blocked, prices, look) {
      const same = now === next;
      now = next;
      if (!same) {
        drop(way);
        way = lay(next, true);
        uniforms.tone.value.set(COLORS[next.name]);
      }
      rest.forEach(drop);
      rest = others.flatMap((t) => lay(t, false) ?? []);
      rocks.clear();
      for (const [r, c] of blocked) {
        const rock = new THREE.Mesh(stone, rockSkin);
        rock.position.set(c, ground(c, r) + 0.16, r);
        rock.rotation.set(spread(r, c) * 6, spread(c, r) * 6, 0);
        rock.castShadow = rock.receiveShadow = true;
        rocks.add(rock);
      }
      wantPrices = prices ? 1 : 0;
      view = look;
      step = -1;
    },
    frame(s, d, dt) {
      if (!now) return false;
      if (s !== step) (step = s), paint();
      drive = d;
      const ride = view === "ride";
      park(d);
      for (const w of rest) w.line.visible = !ride;
      if (way) {
        const shown = s >= now.steps.length;
        way.line.visible = shown;
        way.line.position.y = ride ? -0.085 : 0; // Close by, the route is a stripe on the ground and not a pipe.
      }
      const price = uniforms.prices;
      // While a search runs, its own colour matters more than the prices.
      const aim = wantPrices * (s > 0 ? 0.4 : 1);
      price.value += (aim - price.value) * Math.min(1, dt * 6 + (stage.reduced ? 1 : 0));
      // Close to the ground the paint steps back, so that the dust and the shadows can be seen.
      uniforms.paint.value = ride ? 0.1 : 1;
      rover.scale.setScalar(ride ? 1 : 1.5);
      blinking += dt;
      head.rotation.y = Math.sin(blinking * 0.7) * 0.4;
      const reach = view === "ride" ? 6 : 17;
      stage.aimSun(SUN, view === "ride" ? rover.position : middle, reach);
      // Over the map it is far above the ground, so it throws no shadow on the squares.
      if (!dressed && body.children.length) (dressed = true), body.traverse((part) => void (part.castShadow = false));
      const last = s > 0 && s < now.steps.length ? now.steps[s - 1].cell : null;
      const eyes = last && !ride ? V(last[1], 0.2, last[0]) : rover.position;
      // It keeps close to the camera, so that no hill comes between. On a phone the map needs the whole width, and Phi waits below it.
      const close = stage.camera.position.clone().add(stage.camera.getWorldDirection(V(0, 0, 0)).multiplyScalar(ride ? 1.7 : stage.camera.position.distanceTo(middle) * 0.45));
      bird.frame({ side: "left", beside: close, eyes, floor: !ride && stage.width < 600 });
      return Math.abs(aim - price.value) > 0.01;
    },
    phi: (next) => bird.set(next),
    shot() {
      if (view === "ride") {
        const q = rover.position, dir = V(Math.cos(yaw), 0, -Math.sin(yaw));
        return { from: q.clone().addScaledVector(dir, -2.6).add(V(0, 1.05, 0)).addScaledVector(V(dir.z, 0, -dir.x), -1), to: q.clone().addScaledVector(dir, 1.2).add(V(0, 0.55, 0)), fov: 48, grip: drive > 0 && drive < 1 ? 2.2 : 4 };
      }
      const upright = stage.width < stage.height * 1.15, up = upright ? 0.98 : 0.72;
      const far = stage.fit(COLS + 4.6, ROWS, 38);
      return { from: middle.clone().add(V(0, Math.sin(up) * far, Math.cos(up) * far)), to: middle.clone().add(V(0.5, -0.4, upright ? 0 : -1.2)), fov: 38, grip: 3 };
    },
  };
}
