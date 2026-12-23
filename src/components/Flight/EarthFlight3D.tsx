import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import { energy, escapeSpeed, flight, PLANETS } from "@/mission/escape";

/**
 * Earth and a rocket in 3D. The path, the timing and the outcome all come from the mission's physics (flight()),
 * which decides escape by energy, never by the rocket leaving the picture. The rocket is drawn far larger than it is,
 * and time runs much faster than real time; both are labelled on the scene.
 * three.js is loaded only when this scene is shown. If WebGL or a file fails, onFail lets the page show the 2D scene.
 */
export interface Launch3D {
  v: number;
  degrees: number;
  /** A new id restarts the flight even when the speed and angle are the same as before. */
  id?: number;
}
type Outcome = "falls" | "returns" | "escapes";
const EARTH = PLANETS.earth;
const COLOUR: Record<Outcome, number> = { falls: 0xf4a684, returns: 0xe2b943, escapes: 0xb2c884 };
const ROCKET_LENGTH = 0.055; // Earth radii: about 350 km on screen for a rocket about 21 m tall
const MIN_REPLAY = 6;
const MAX_REPLAY = 9;
/** Seconds of the close-up ignition before the physics clock starts. An illustration: the model gives the full speed at once. */
const IGNITE = 1.6;
const ESCAPE = escapeSpeed(PLANETS.earth);
type Phase = "pad" | "ignition" | "climbing" | "turning" | "falling" | "escaping" | "landed" | "escaped";
export interface Readout {
  phase: Phase;
  /** Height above the ground, km. */
  height: number;
  /** Speed, km/s, from conservation of energy at this distance. */
  speed: number;
  /** Simulated seconds since launch. */
  time: number;
  /** Highest point so far, km. */
  top: number;
}
const PHASE_NAME: Record<Phase, string> = {
  pad: "On the pad",
  ignition: "Ignition",
  climbing: "Climbing",
  turning: "Turning point",
  falling: "Falling back",
  escaping: "Escaping",
  landed: "Back on Earth",
  escaped: "Escaped",
};
const clockText = (s: number) => (s < 60 ? `${s.toFixed(0)} s` : s < 3600 ? `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, "0")} s` : `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")} min`);

/** Where the picture puts the launch site (Cape Canaveral's latitude and longitude), only to show familiar land. */
const LAT = (28.5 * Math.PI) / 180;
const LON = (-80.6 * Math.PI) / 180;

const replaySeconds = (realSeconds: number) => Math.min(MAX_REPLAY, Math.max(MIN_REPLAY, 2.5 + 1.2 * Math.log10(1 + realSeconds / 60)));

export const webglWorks = () => {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
};

const EarthFlight3D: React.FC<{
  launch: Launch3D | null;
  earlier?: Launch3D[];
  animate?: boolean;
  label?: string;
  testId?: string;
  /** Fill the height its parent gives it, edge to edge, in place of a fixed shape. */
  fill?: boolean;
  onFail: () => void;
  onLanded?: (outcome: Outcome) => void;
}> = ({ launch, earlier = [], animate = true, label, testId = "launch-scene", fill = false, onFail, onLanded }) => {
  const box = useRef<HTMLDivElement>(null);
  const api = useRef<{ fly: (launch: Launch3D | null, earlier: Launch3D[], animate: boolean) => void; replay: () => void; pause: (on: boolean) => void; rate: (n: number) => void } | null>(null);
  const [readout, setReadout] = useState<Readout | null>(null);
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  const [ready, setReady] = useState(false);
  const [ending, setEnding] = useState<{ outcome: Outcome; energy: number } | null>(null);
  const [caption, setCaption] = useState("");
  const failRef = useRef(onFail);
  failRef.current = onFail;
  const landRef = useRef(onLanded);
  landRef.current = onLanded;

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      try {
        const THREE = await import("three");
        const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
        const { mergeVertices } = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
        // The trail is a line of the same width on screen however close the camera is.
        const { Line2 } = await import("three/examples/jsm/lines/Line2.js");
        const { LineGeometry } = await import("three/examples/jsm/lines/LineGeometry.js");
        const { LineMaterial } = await import("three/examples/jsm/lines/LineMaterial.js");
        const element = box.current;
        if (!element || disposed) return;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 1.75));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        renderer.domElement.style.display = "block";
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        renderer.domElement.setAttribute("aria-hidden", "true");
        element.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.002, 2000);

        // The plane of the flight: "up" is the launch site, "side" points east, "out" towards the viewer.
        const up = new THREE.Vector3(-Math.cos(LON + Math.PI) * Math.cos(LAT), Math.sin(LAT), Math.sin(LON + Math.PI) * Math.cos(LAT)).normalize();
        const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), up).normalize();
        const out = new THREE.Vector3().crossVectors(side, up).normalize();
        const toWorld = (x: number, y: number) => side.clone().multiplyScalar(x).addScaledVector(up, y);
        const sun = side.clone().multiplyScalar(0.75).addScaledVector(up, 0.35).addScaledVector(out, 0.55).normalize();

        const loader = new THREE.TextureLoader();
        const texture = (url: string, srgb = true) =>
          new Promise<import("three").Texture>((done, fail) =>
            loader.load(
              url,
              (t) => {
                if (srgb) t.colorSpace = THREE.SRGBColorSpace;
                t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
                done(t);
              },
              undefined,
              fail,
            ),
          );
        const [day, night, clouds, stars, model] = await Promise.all([
          texture("/flight/2k_earth_daymap.jpg"),
          texture("/flight/2k_earth_nightmap.jpg"),
          texture("/flight/clouds-grey.jpg", false),
          texture("/flight/2k_stars_milky_way.jpg"),
          new GLTFLoader().loadAsync("/flight/jupiter-c.glb"),
        ]);
        if (disposed) return renderer.dispose();

        // Earth: daylight where the Sun shines, city lights only on the night side.
        const earth = new THREE.Mesh(
          new THREE.SphereGeometry(1, 128, 96),
          new THREE.ShaderMaterial({
            uniforms: { day: { value: day }, night: { value: night }, clouds: { value: clouds }, spin: { value: 0 }, sun: { value: sun } },
            vertexShader: `
              varying vec2 vUv; varying vec3 vNormal; varying vec3 vView;
              void main() {
                vUv = uv;
                vNormal = normalize(mat3(modelMatrix) * normal);
                vec4 world = modelMatrix * vec4(position, 1.0);
                vView = normalize(cameraPosition - world.xyz);
                gl_Position = projectionMatrix * viewMatrix * world;
              }`,
            fragmentShader: `
              uniform sampler2D day; uniform sampler2D night; uniform sampler2D clouds; uniform float spin; uniform vec3 sun;
              varying vec2 vUv; varying vec3 vNormal; varying vec3 vView;
              void main() {
                float light = dot(normalize(vNormal), sun);
                vec3 d = texture2D(day, vUv).rgb;
                vec3 n = texture2D(night, vUv).rgb;
                float daylight = smoothstep(-0.12, 0.25, light);
                float c = texture2D(clouds, vec2(vUv.x + spin, vUv.y)).r;
                d = mix(d, vec3(0.95, 0.97, 1.0), c * 0.8);
                n *= 1.0 - c * 0.7;
                vec3 lit = d * (0.04 + 1.15 * max(light, 0.0));
                vec3 colour = mix(n * vec3(1.25, 1.05, 0.8), lit, daylight);
                float rim = pow(1.0 - max(dot(normalize(vNormal), vView), 0.0), 5.0);
                colour += vec3(0.30, 0.55, 1.0) * rim * 0.6 * (0.1 + 0.9 * smoothstep(-0.3, 0.6, light));
                gl_FragColor = vec4(colour, 1.0);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
              }`,
          }),
        );
        scene.add(earth);


        // The air: a soft blue glow around the edge, brighter on the day side.
        const air = new THREE.Mesh(
          new THREE.SphereGeometry(1.035, 128, 96),
          new THREE.ShaderMaterial({
            uniforms: { sun: { value: sun } },
            side: THREE.BackSide,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            vertexShader: `
              varying vec3 vNormal; varying vec3 vWorld; varying vec3 vView;
              void main() {
                vNormal = normalize(normalMatrix * normal);
                vWorld = normalize(mat3(modelMatrix) * normal);
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vView = normalize(-mv.xyz);
                gl_Position = projectionMatrix * mv;
              }`,
            fragmentShader: `
              uniform vec3 sun; varying vec3 vNormal; varying vec3 vWorld; varying vec3 vView;
              void main() {
                float k = -dot(vNormal, vView);
                float glow = pow(smoothstep(0.0, 0.26, k), 2.2);
                float day = 0.08 + 0.92 * smoothstep(-0.35, 0.45, dot(vWorld, sun));
                gl_FragColor = vec4(vec3(0.32, 0.62, 1.0) * glow * day * 1.3, 1.0);
              }`,
          }),
        );
        scene.add(air);

        // The Milky Way behind, bright enough to see.
        // Stars fade out behind the bright air: near the Earth's edge as seen from the camera, wherever the camera is.
        const fadeInAir = (material: import("three").Material, target: string) => {
          material.onBeforeCompile = (shader) => {
            shader.vertexShader = shader.vertexShader.replace("void main() {", "varying float vAir;\nvoid main() {").replace(
              "#include <project_vertex>",
              `#include <project_vertex>
              float far = max(length(cameraPosition), 1.0001);
              vec3 seen = (modelMatrix * vec4(position, 1.0)).xyz;
              float angle = acos(clamp(dot(normalize(seen - cameraPosition), -cameraPosition / far), -1.0, 1.0));
              float limb = asin(min(1.0, 1.0 / far));
              float glow = asin(min(1.0, 1.18 / far));
              vAir = smoothstep(limb, 2.0 * glow - limb + 0.3, angle);`,
            );
            shader.fragmentShader = shader.fragmentShader
              .replace("void main() {", "varying float vAir;\nvoid main() {")
              .replace("#include <color_fragment>", `#include <color_fragment>\n  ${target} *= vAir;`);
          };
        };
        const skyMaterial = new THREE.MeshBasicMaterial({ map: stars, side: THREE.BackSide, color: 0x6a6a6a, toneMapped: false });
        fadeInAir(skyMaterial, "diffuseColor.rgb");
        const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), skyMaterial);
        scene.add(sky);
        // Stars as round points of a fixed size, so they stay sharp at any zoom instead of the picture's stretched pixels.
        {
          const count = 2600;
          const where = new Float32Array(count * 3);
          const shade = new Float32Array(count * 3);
          let seed = 7;
          const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
          for (let i = 0; i < count; i++) {
            const z = random() * 2 - 1;
            const a = random() * Math.PI * 2;
            const r = Math.sqrt(1 - z * z) * 800;
            where.set([Math.cos(a) * r, z * 800, Math.sin(a) * r], i * 3);
            const b = 0.35 + 0.65 * Math.pow(random(), 3);
            const warm = random();
            shade.set([b * (0.9 + 0.1 * warm), b * 0.95, b * (1 - 0.1 * warm)], i * 3);
          }
          const points = new THREE.BufferGeometry();
          points.setAttribute("position", new THREE.BufferAttribute(where, 3));
          points.setAttribute("color", new THREE.BufferAttribute(shade, 3));
          const starDot = document.createElement("canvas");
          starDot.width = starDot.height = 16;
          const starPen = starDot.getContext("2d")!;
          const starFade = starPen.createRadialGradient(8, 8, 0, 8, 8, 8);
          starFade.addColorStop(0, "rgba(255,255,255,1)");
          starFade.addColorStop(0.4, "rgba(255,255,255,0.7)");
          starFade.addColorStop(1, "rgba(255,255,255,0)");
          starPen.fillStyle = starFade;
          starPen.fillRect(0, 0, 16, 16);
          const starMaterial = new THREE.PointsMaterial({ size: 2.4 * Math.min(2, window.devicePixelRatio || 1), sizeAttenuation: false, map: new THREE.CanvasTexture(starDot), vertexColors: true, transparent: true, depthWrite: false, toneMapped: false });
          fadeInAir(starMaterial, "diffuseColor.a");
          const field = new THREE.Points(points, starMaterial);
          field.renderOrder = -1;
          scene.add(field);
        }

        scene.add(new THREE.AmbientLight(0x404858, 0.35));
        scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a2030, 0.9));
        const sunLight = new THREE.DirectionalLight(0xfff4e0, 2.4);
        sunLight.position.copy(sun.clone().multiplyScalar(10));
        scene.add(sunLight);

        // The rocket: the model's own parts, scaled and stood on its base. Its +Y axis is its nose.
        const rocket = new THREE.Group();
        const body = model.scene;
        const bounds = new THREE.Box3().setFromObject(body);
        const size = bounds.getSize(new THREE.Vector3());
        const centre = bounds.getCenter(new THREE.Vector3());
        body.position.set(-centre.x, -bounds.min.y, -centre.z);
        const holder = new THREE.Group();
        holder.add(body);
        holder.scale.setScalar(ROCKET_LENGTH / size.y);
        rocket.add(holder);
        body.traverse((part) => {
          const mesh = part as import("three").Mesh;
          if (!mesh.isMesh || !mesh.material) return;
          // The model's stored normals point in and out at random (about half of its faces), which drew black and white slivers.
          // Normals worked out again from the faces, shared where faces meet, give smooth, solid shading.
          // The tube, taper and nose were remodelled in Blender (art/rocket-body.py) and keep their own clean normals.
          const remodelled = /^body-/.test(mesh.name) || /^body-/.test(mesh.parent?.name ?? "");
          if (!remodelled) {
            const plain = mesh.geometry.clone();
            plain.deleteAttribute("normal");
            mesh.geometry = mergeVertices(plain, 1e-4);
            mesh.geometry.computeVertexNormals();
          }
          for (const m of [mesh.material].flat() as import("three").MeshStandardMaterial[]) {
            if ("metalness" in m) {
              m.metalness = Math.min(m.metalness, 0.15);
              m.roughness = Math.max(m.roughness, 0.6);
            }
            // One part has a strong specular colour, which showed as white slivers on a real graphics card.
            const physical = m as unknown as { specularIntensity?: number; specularColor?: import("three").Color };
            if (physical.specularColor) physical.specularColor.setScalar(Math.min(1, physical.specularColor.r));
            if (typeof physical.specularIntensity === "number") physical.specularIntensity = Math.min(physical.specularIntensity, 0.5);
            // The two body pictures are baked with streaks that looked like cracks. A plain white body reads better at this size.
            if (m.map) {
              m.map = null;
              m.color.set(0xe9e6df);
            }
            m.transparent = false;
            m.opacity = 1;
            m.depthWrite = true;
            // The model's faces are double-sided; with one side only, parts whose faces point inwards vanished and showed the sky through the body.
            m.side = THREE.DoubleSide;
          }
        });
        // A soft round light, drawn once on a small canvas, for the launch flash, the impact and the beacon.
        const dot = document.createElement("canvas");
        dot.width = dot.height = 64;
        const pen = dot.getContext("2d")!;
        const fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
        fade.addColorStop(0, "rgba(255,255,255,1)");
        fade.addColorStop(0.25, "rgba(255,255,255,0.6)");
        fade.addColorStop(1, "rgba(255,255,255,0)");
        pen.fillStyle = fade;
        pen.fillRect(0, 0, 64, 64);
        const soft = new THREE.CanvasTexture(dot);
        // A short glow at the base, only at the moment of launch (the model launches with its full speed at once).
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xffc070, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        glow.scale.setScalar(ROCKET_LENGTH * 0.9);
        glow.position.y = -ROCKET_LENGTH * 0.1;
        rocket.add(glow);
        scene.add(rocket);

        const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xffb070, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        scene.add(flash);
        // A beacon of fixed size on screen, so the rocket can be found when the camera is far away.
        const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xffe2a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: false }));
        beacon.scale.setScalar(0.045);
        scene.add(beacon);
        let farthest = 1;
        let fitted = 0;
        let current: Launch3D | null = null;
        // The flight goes up the screen at a slant, with Earth below on the left.
        const tilt = up.clone().applyAxisAngle(out, 0.5);

        // Earlier launches stay as faint lines.
        const ghosts = new THREE.Group();
        scene.add(ghosts);
        let trail: InstanceType<typeof Line2> | null = null;
        let trailMaterial: InstanceType<typeof LineMaterial> | null = null;

        let path: { points: import("three").Vector3[]; times: number[]; arc: number[]; outcome: Outcome; real: number; length: number; peakTime?: number } | null = null;
        let clock = 0;
        let replay = MIN_REPLAY;
        let landed = false;
        let idle = 0;
        let ignite = IGNITE;
        let hold = false;
        let pace = 1;
        let lastR = 1;
        let top = 1;
        let sent = 0;
        let realNow = 0;
        const target = new THREE.Vector3();
        const look = new THREE.Vector3();
        const site = toWorld(0, 1);
        const restCamera = site.clone().addScaledVector(out, 0.17).addScaledVector(up, 0.018).addScaledVector(side, -0.05);
        const restLook = site.clone().addScaledVector(up, 0.06);
        // On a tall phone picture the pad sits higher, clear of the buttons at the bottom.
        const padLook = () => site.clone().addScaledVector(up, camera.aspect < 1 ? 0.025 : 0.06);
        camera.position.copy(restCamera);
        look.copy(site).addScaledVector(up, 0.03).addScaledVector(side, 0.08);
        camera.up.copy(up);

        const placeRocket = (at: import("three").Vector3, heading: import("three").Vector3) => {
          rocket.position.copy(at);
          rocket.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), heading.clone().normalize());
        };
        placeRocket(site, up);

        const disposeMesh = (mesh: import("three").Object3D) => {
          mesh.traverse((item) => {
            const m = item as import("three").Mesh;
            m.geometry?.dispose();
            const mat = m.material as import("three").Material | import("three").Material[] | undefined;
            (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
          });
        };

        const build = (item: Launch3D) => {
          const f = flight(EARTH, item.v, item.degrees);
          const points = f.points.map(([x, y]) => toWorld(x, y));
          const arc = [0];
          for (let i = 1; i < points.length; i++) arc.push(arc[i - 1] + points[i].distanceTo(points[i - 1]));
          return { points, times: f.times, arc, outcome: f.outcome as Outcome, real: f.times[f.times.length - 1] ?? 0, length: arc[arc.length - 1] || 1 };
        };

        const fly = (item: Launch3D | null, before: Launch3D[], moving: boolean) => {
          ghosts.children.slice().forEach((g) => {
            ghosts.remove(g);
            disposeMesh(g);
          });
          before.slice(-8).forEach((old) => {
            const p = build(old);
            const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(p.points), new THREE.LineBasicMaterial({ color: COLOUR[p.outcome], transparent: true, opacity: 0.35 }));
            ghosts.add(line);
          });
          if (trail) {
            scene.remove(trail);
            disposeMesh(trail);
            trail = null;
          }
          flash.material.opacity = 0;
          beacon.material.opacity = 0;
          farthest = 1;
          fitted = 0;
          top = 1;
          lastR = 1;
          landed = false;
          if (!item) {
            setReadout(null);
            path = null;
            placeRocket(site, up);
            rocket.scale.setScalar(1);
            setCaption("");
            return;
          }
          current = item;
          setEnding(null);
          path = build(item);
          const line = new LineGeometry();
          const shown = path.points.length > 1 ? path.points : [site, site.clone().addScaledVector(up, 0.001)];
          line.setPositions(shown.flatMap((q) => [q.x, q.y, q.z]));
          trailMaterial = new LineMaterial({ color: COLOUR[path.outcome], linewidth: 2.5, transparent: true, opacity: 0.95, depthWrite: false });
          const { width, height } = element.getBoundingClientRect();
          trailMaterial.resolution.set(width || 1, height || 1);
          trail = new Line2(line, trailMaterial);
          trail.frustumCulled = false;
          scene.add(trail);
          replay = replaySeconds(path.real);
          clock = moving ? 0 : replay;
          ignite = moving && !reduced ? 0 : IGNITE;
          const factor = Math.round(path.real / replay);
          const rough = (n: number) => Number(n.toPrecision(2)).toLocaleString("en-GB");
          setCaption(`Not to scale: rocket enlarged, time ${rough(factor)}× faster.`);
        };
        api.current = {
          fly,
          replay: () => {
            if (!path) return;
            clock = 0;
            ignite = reduced ? IGNITE : 0;
            landed = false;
            farthest = 1;
            fitted = 0;
            top = 1;
            lastR = 1;
            flash.material.opacity = 0;
            setEnding(null);
          },
          pause: (on) => (hold = on),
          rate: (n) => (pace = n),
        };

        const resize = () => {
          const { width, height } = element.getBoundingClientRect();
          if (!width || !height) return;
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          trailMaterial?.resolution.set(width, height);
        };
        resize();
        const sizes = new ResizeObserver(resize);
        sizes.observe(element);

        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let visible = true;
        // Several changes can arrive at once (mounted off screen, then scrolled into view): the last one is the current state.
        const seen = new IntersectionObserver((entries) => (visible = entries[entries.length - 1].isIntersecting));
        seen.observe(element);

        let last = performance.now();
        let frame = 0;
        const tick = (now: number) => {
          frame = requestAnimationFrame(tick);
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          if (!visible || document.hidden) return;
          idle += dt;
          if (!reduced) (earth.material as import("three").ShaderMaterial).uniforms.spin.value += dt * 0.0004;

          if (path && trail && ignite < IGNITE) {
            // Ignition: a close look at the rocket on its pad, a growing glow, a small shake. Illustration only.
            if (!hold) ignite += dt * pace;
            placeRocket(site, up);
            rocket.scale.setScalar(1);
            trail.geometry.instanceCount = 0;
            const f = Math.min(1, ignite / IGNITE);
            glow.material.opacity = 0.35 + 0.65 * f;
            glow.scale.set(ROCKET_LENGTH * (0.5 + 0.6 * f), ROCKET_LENGTH * (0.9 + 1.4 * f), 1);
            const shake = reduced ? 0 : 0.0015 * f;
            target.copy(site).addScaledVector(out, 0.17).addScaledVector(up, 0.018).addScaledVector(side, -0.05);
            target.x += (Math.random() - 0.5) * shake;
            target.y += (Math.random() - 0.5) * shake;
            camera.position.lerp(target, 1 - Math.exp(-dt * 4));
            look.lerp(padLook(), 1 - Math.exp(-dt * 4));
            if (now - sent > 100) {
              sent = now;
              setReadout({ phase: "ignition", height: 0, speed: 0, time: 0, top: 0 });
            }
          } else if (path && trail) {
            if (!hold) clock = Math.min(replay, clock + dt * pace);
            realNow = (clock / replay) * path.real;
            let i = path.times.findIndex((t) => t >= realNow);
            if (i < 0) i = path.times.length - 1;
            const j = Math.max(0, i - 1);
            const span = path.times[i] - path.times[j] || 1;
            const k = Math.min(1, Math.max(0, (realNow - path.times[j]) / span));
            const at = path.points[j].clone().lerp(path.points[i], k);
            const heading = path.points[Math.min(path.points.length - 1, i + 1)].clone().sub(path.points[Math.max(0, j - 1)]);
            placeRocket(at, heading.lengthSq() > 0 ? heading : up);
            const arcNow = path.arc[j] + (path.arc[i] - path.arc[j]) * k;
            void arcNow;
            trail.geometry.instanceCount = Math.max(0, j + (k > 0 ? 1 : 0));
            glow.material.opacity = Math.max(0, 0.9 - clock * 2.5);
            glow.scale.set(ROCKET_LENGTH * 1.1, ROCKET_LENGTH * 2.3, 1);

            const r = at.length();
            const done = clock >= replay;
            if (done && !landed) {
              landed = true;
              if (path.outcome === "falls") {
                flash.position.copy(at);
                flash.material.opacity = 1;
                flash.scale.setScalar(0.02);
              }
              landRef.current?.(path.outcome);
              setEnding({ outcome: path.outcome, energy: energy(EARTH, current?.v ?? 0) });
            }
            if (landed && path.outcome === "falls" && flash.material.opacity > 0) {
              flash.material.opacity = Math.max(0, flash.material.opacity - dt * 1.2);
              flash.scale.multiplyScalar(1 + dt * 2.5);
            }
            // The camera follows the rocket and steps back as it climbs. It never moves in again, so a fall shows its whole path.
            farthest = Math.max(farthest, r);
            // Frame the rocket and the planet together: aim between them, and stand back far enough for both.
            const followed = at;
            const height = farthest - 1;
            const near = followed.clone().lerp(site, Math.min(0.42, height * 1.5));
            const nearBack = 0.2 + Math.min(1, height * 4) * 0.95 + height * 1.25;
            // Higher up, fit the whole planet and the rocket in the picture, whatever its shape.
            const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.min(1, camera.aspect));
            const middle = followed.clone().multiplyScalar(0.5);
            const fitBack = ((followed.length() / 2 + 1.05) / Math.tan(half)) * 1.08;
            const blend = THREE.MathUtils.smoothstep(height, 0.15, 0.8);
            const focus = near.lerp(middle, blend);
            fitted = Math.max(fitted, nearBack + (fitBack - nearBack) * blend);
            const back = fitted;
            target.copy(focus).addScaledVector(out, back).addScaledVector(up, Math.min(0.25, back * 0.2)).addScaledVector(side, -0.1 * back);
            look.lerp(focus, 1 - Math.exp(-dt * 2.5));
            beacon.position.copy(at);
            beacon.material.opacity = landed && path.outcome === "falls" ? 0 : Math.min(0.8, Math.max(0, camera.position.distanceTo(at) - 1.2) * 0.6);
            // The numbers below the picture: all from the physics at this moment.
            top = Math.max(top, r);
            if (now - sent > 100 || done) {
              sent = now;
              const v0 = current?.v ?? 0;
              const speed = Math.sqrt(Math.max(0, v0 * v0 - ESCAPE * ESCAPE * (1 - 1 / Math.max(r, 1))));
              // Before or after the highest point of the computed path, not from frame to frame, so the label never flickers.
              const peak = path.peakTime ?? (path.peakTime = path!.times[path!.points.reduce((best, p, n) => (p.lengthSq() > path!.points[best].lengthSq() ? n : best), 0)]);
              // A bound flight shown until it is far away is still climbing: it will come back, so it is never "escaping".
              const phase: Phase = done
                ? path.outcome === "falls" ? "landed" : path.outcome === "escapes" ? "escaped" : "climbing"
                : path.outcome === "escapes" ? (r > 1.5 ? "escaping" : "climbing")
                : realNow < peak ? (top - 1 > 0.02 && speed < 0.25 * v0 ? "turning" : "climbing")
                : top - r < 0.01 * top ? "turning" : "falling";
              lastR = r;
              setReadout({ phase, height: Math.max(0, (r - 1) * EARTH.radius), speed, time: realNow, top: (top - 1) * EARTH.radius });
            }
            rocket.scale.setScalar(Math.max(1, camera.position.distanceTo(at) / 0.5));
            if (reduced) {
              camera.position.copy(target);
            } else camera.position.lerp(target, 1 - Math.exp(-dt * 2.2));
          } else {
            // Before a launch: the rocket on its pad and a slow drift, so the scene is alive.
            const sway = reduced ? 0 : Math.sin(idle * 0.25) * 0.006;
            target.copy(restCamera).addScaledVector(side, sway);
            camera.position.lerp(target, 1 - Math.exp(-dt * 1.5));
            look.lerp(padLook(), 1 - Math.exp(-dt * 2));
            rocket.scale.setScalar(1);
          }
          const lean = Math.min(1, (farthest - 1) * 3);
          camera.up.copy(up).lerp(tilt, path ? lean : 0).normalize();
          camera.lookAt(look);
                    renderer.render(scene, camera);
        };
        frame = requestAnimationFrame(tick);
        setReady(true);

        cleanup = () => {
          cancelAnimationFrame(frame);
          sizes.disconnect();
          seen.disconnect();
          api.current = null;
          scene.traverse((item) => {
            const m = item as import("three").Mesh;
            m.geometry?.dispose();
            const mat = m.material as import("three").Material | undefined;
            mat?.dispose?.();
          });
          [day, night, clouds, stars].forEach((t) => t.dispose());
          renderer.dispose();
          renderer.domElement.remove();
        };
      } catch (error) {
        if (!disposed) {
          console.warn("3D scene unavailable, showing the 2D scene instead.", error);
          failRef.current();
        }
      }
    })();
    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  const key = launch ? `${launch.v}:${launch.degrees}:${launch.id ?? 0}` : "none";
  const earlierKey = earlier.map((e) => `${e.v}:${e.degrees}`).join(",");
  useEffect(() => {
    if (ready) api.current?.fly(launch, earlier, animate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key, earlierKey]);

  const outcome = launch ? flight(EARTH, launch.v, launch.degrees).outcome : null;
  return (
    <div className={`relative overflow-hidden bg-[#05070b] ${fill ? "h-full" : "rounded-lg"}`} data-testid={testId} data-renderer="3d" role="img" aria-label={label ?? (launch && outcome && !ending ? `A launch at ${launch.v} km/s from Earth, in flight.` : launch && outcome ? `A launch at ${launch.v} km/s from Earth ${outcome === "escapes" ? "escapes" : outcome === "returns" ? "goes far, then falls back" : "falls back"}.` : "Earth from space, with a rocket on its launch pad.")}>
      <div ref={box} className={fill ? "h-full w-full" : "aspect-[16/10] w-full max-sm:aspect-[4/5]"} />
      {!ready && <p className="absolute inset-0 grid place-items-center text-muted">Loading Earth…</p>}
      {ending && launch && (
        <div className="pop pointer-events-none absolute left-4 top-4 max-w-[70%]" data-testid="scene-ending">
          <p className={`font-heading text-2xl leading-none sm:text-4xl ${ending.outcome === "escapes" ? "text-[#b2c884]" : ending.outcome === "returns" ? "text-[#e2b943]" : "text-[#f4a684]"}`}>
            {ending.outcome === "escapes" ? "Escaped" : ending.outcome === "returns" ? "Bound: return predicted" : "Landed back on Earth"}
          </p>
          <p className="mt-1 whitespace-nowrap font-mono text-xs text-[#efe4bf] sm:text-sm">
            {Number(launch.v.toPrecision(6))} km/s · energy {ending.energy >= 0 ? "+" : "−"}
            {Math.abs(ending.energy).toFixed(1)} MJ/kg
          </p>
        </div>
      )}
      {readout && launch && (
        <div className="pointer-events-none absolute right-3 top-12 rounded-md bg-black/55 px-3 py-2 font-mono text-xs leading-5 text-[#efe4bf] backdrop-blur-sm sm:text-sm sm:leading-6" data-testid="scene-readout" aria-live="off">
          <p className="font-sans text-[0.7rem] uppercase tracking-[0.18em] text-[#e2b943]" data-testid="scene-phase">
            {PHASE_NAME[readout.phase]}
          </p>
          <p>height {Math.round(readout.height).toLocaleString("en-GB")} km</p>
          {readout.phase === "ignition" ? (
            <p>launch speed {launch.v} km/s</p>
          ) : (
            <>
              <p>speed {readout.speed.toFixed(2)} km/s</p>
              <p>energy {energy(EARTH, launch.v) >= 0 ? "+" : "−"}{Math.abs(energy(EARTH, launch.v)).toFixed(1)} MJ/kg</p>
            </>
          )}
          {readout.phase !== "ignition" && <p className="max-sm:hidden">time {clockText(readout.time)}</p>}
          {readout.top > readout.height + 1 && <p className="max-sm:hidden">highest {Math.round(readout.top).toLocaleString("en-GB")} km</p>}
          {readout.phase === "ignition" && <p className="mt-1 max-w-[12rem] font-sans text-[0.7rem] leading-4 text-[#c8c19e]">Ignition is an illustration. The model gives the full speed at once.</p>}
        </div>
      )}
      {launch && readout && (
        <div className="absolute bottom-9 right-2 flex gap-1 sm:left-2 sm:right-auto" role="group" aria-label="Flight controls">
          <button type="button" className="min-h-11 min-w-11 rounded-md bg-black/60 px-3 text-sm text-[#efe4bf] hover:bg-black/80" onClick={() => { const on = !paused; setPaused(on); api.current?.pause(on); }} aria-pressed={paused} data-testid="scene-pause">
            <span aria-hidden="true" className="sm:hidden">{paused ? "▶" : "❚❚"}</span>
            <span className="max-sm:sr-only">{paused ? "Play" : "Pause"}</span>
          </button>
          <button type="button" className="min-h-11 min-w-11 rounded-md bg-black/60 px-3 text-sm text-[#efe4bf] hover:bg-black/80" onClick={() => { setPaused(false); api.current?.pause(false); api.current?.replay(); }} data-testid="scene-replay">
            <span aria-hidden="true" className="sm:hidden">↺</span>
            <span className="max-sm:sr-only">Replay</span>
          </button>
          <button type="button" className="min-h-11 min-w-11 rounded-md bg-black/60 px-3 text-sm text-[#efe4bf] hover:bg-black/80" onClick={() => { const on = !slow; setSlow(on); api.current?.rate(on ? 0.25 : 1); }} aria-pressed={slow} data-testid="scene-slow">
            <span aria-hidden="true" className="sm:hidden">{slow ? "1×" : "¼×"}</span>
            <span className="max-sm:sr-only">{slow ? "Normal speed" : "Slow motion"}</span>
          </button>
        </div>
      )}
      {caption && (
        <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent px-3 pb-2 pr-16 pt-6 text-xs text-[#e6dcb8]">{caption}</p>
      )}
      {ready && (
        <Link href="/about#credits" className="absolute bottom-1 right-2 px-1 py-1 text-xs text-[#c8c19e]/70 underline underline-offset-2 hover:text-[#efe4bf]">
          Credits
        </Link>
      )}
    </div>
  );
};

export default EarthFlight3D;
