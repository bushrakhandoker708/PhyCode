import * as THREE from "three";

/**
 * The camera of a laboratory world: contact shade in corners, focus, film tone, a little grain and darker corners of the picture.
 * What is really bright, like a lamp or the sun on metal, glows a little: three small passes at a quarter of the size.
 * One pass at half size and one at full size. Weak devices skip it and use the tone curve of the renderer.
 */
const SCREEN = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const DEPTH = `
  varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 back; uniform vec2 pixel; uniform float near; uniform float far;
  float away(vec2 uv) { float d = textureLod(tDepth, uv, 0.0).x; return near * far / (far - d * (far - near)); }`;

export class Lens {
  private target: THREE.WebGLRenderTarget;
  private shade: THREE.WebGLRenderTarget;
  private scene = new THREE.Scene();
  private eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private corners: THREE.ShaderMaterial;
  private film: THREE.ShaderMaterial;
  private glow: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget] | null = null;
  private bright: THREE.ShaderMaterial;
  private spread: THREE.ShaderMaterial;

  constructor(private renderer: THREE.WebGLRenderer, samples: number, glows = true) {
    if (glows) this.glow = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, depthBuffer: false })) as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
    this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, samples });
    this.target.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.shade = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RedFormat, depthBuffer: false });
    const shared = { tDepth: { value: this.target.depthTexture }, back: { value: new THREE.Matrix4() }, pixel: { value: new THREE.Vector2() }, near: { value: 0.1 }, far: { value: 1000 } };
    this.corners = new THREE.ShaderMaterial({
      uniforms: { ...shared, scale: { value: 1 } },
      vertexShader: SCREEN,
      depthTest: false,
      depthWrite: false,
      fragmentShader: `${DEPTH}
        uniform float scale;
        vec3 place(vec2 uv) { vec4 p = back * vec4(uv * 2.0 - 1.0, textureLod(tDepth, uv, 0.0).x * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
        void main() {
          vec3 p = place(vUv); float z = -p.z;
          if (z > 140.0) { gl_FragColor = vec4(1.0); return; }
          vec3 l = p - place(vUv - vec2(pixel.x, 0.0)), r = place(vUv + vec2(pixel.x, 0.0)) - p, d = p - place(vUv - vec2(0.0, pixel.y)), u = place(vUv + vec2(0.0, pixel.y)) - p;
          vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u));
          float reach = clamp(0.12 + 0.045 * z, 0.12, 2.6);
          float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
          float dark = 0.0;
          for (int i = 0; i < 10; i++) {
            float k = (float(i) + 0.5) / 10.0, a = turn + float(i) * 2.399963;
            vec2 uv = vUv + vec2(cos(a), sin(a) ) * sqrt(k) * reach * scale / z * vec2(pixel.x / pixel.y, 1.0);
            vec3 v = place(uv) - p; float vv = dot(v, v);
            dark += max(0.0, dot(v, n) - 0.012 * z * 0.25 - 0.004) / (vv + 0.02 * reach * reach) * smoothstep(reach * reach * 2.2, 0.0, vv);
          }
          gl_FragColor = vec4(clamp(1.0 - dark * reach * 0.17, 0.0, 1.0));
        }`,
    });
    const plain = { vertexShader: SCREEN, depthTest: false, depthWrite: false, toneMapped: false };
    this.bright = new THREE.ShaderMaterial({
      ...plain,
      uniforms: { tColour: { value: this.target.texture }, pixel: shared.pixel, exposure: { value: 1 } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tColour; uniform vec2 pixel; uniform float exposure;
        void main() {
          vec3 sum = vec3(0.0); float all = 0.0;
          for (int i = 0; i < 4; i++) {
            vec2 o = vec2(i < 2 ? -1.0 : 1.0, i == 0 || i == 2 ? -1.0 : 1.0) * pixel;
            vec3 c = min(textureLod(tColour, vUv + o, 0.0).rgb * exposure, vec3(24.0));
            // One very bright point must not flicker, so it counts less than its neighbours.
            float w = 1.0 / (1.0 + max(c.r, max(c.g, c.b))); sum += c * w; all += w;
          }
          sum /= all; float most = max(sum.r, max(sum.g, sum.b));
          gl_FragColor = vec4(sum * smoothstep(1.1, 3.2, most), 1.0);
        }`,
    });
    this.spread = new THREE.ShaderMaterial({
      ...plain,
      uniforms: { tGlow: { value: null }, way: { value: new THREE.Vector2() } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tGlow; uniform vec2 way;
        void main() {
          vec3 sum = vec3(0.0); float all = 0.0;
          for (int i = -6; i <= 6; i++) { float w = exp(-float(i * i) / 12.0); sum += textureLod(tGlow, vUv + way * float(i), 0.0).rgb * w; all += w; }
          gl_FragColor = vec4(sum / all, 1.0);
        }`,
    });
    this.film = new THREE.ShaderMaterial({
      uniforms: { ...shared, tColour: { value: this.target.texture }, tShade: { value: this.shade.texture }, tGlow: { value: this.glow?.[0].texture ?? null }, glowing: { value: glows ? 0.3 : 0 }, focus: { value: 5 }, soft: { value: 0 }, toneMappingExposure: { value: 1 }, size: { value: new THREE.Vector2() } },
      vertexShader: SCREEN,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      fragmentShader: `${DEPTH}
        uniform sampler2D tColour, tShade, tGlow; uniform float focus, soft, glowing; uniform vec2 size;
        ${THREE.ShaderChunk.tonemapping_pars_fragment}
        float blurOf(float z) { return clamp(soft * abs(z - focus) / z, 0.0, 9.0); }
        void main() {
          float z = away(vUv);
          vec3 c = textureLod(tColour, vUv, 0.0).rgb;
          float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          if (soft > 0.0) {
            float own = blurOf(z); vec3 sum = c; float all = 1.0;
            for (int i = 0; i < 18; i++) {
              float a = float(i) * 2.399963 + grain * 6.28, r = sqrt((float(i) + 0.5) / 18.0) * 9.0;
              vec2 uv = vUv + vec2(cos(a), sin(a)) * r / size; float there = away(uv);
              // A sharp thing in front does not bleed over what lies behind it.
              float w = smoothstep(r - 1.5, r + 0.5, there < z ? min(blurOf(there), 9.0) : own);
              sum += textureLod(tColour, uv, 0.0).rgb * w; all += w;
            }
            c = sum / all;
          }
          float shade = 0.0, all = 0.0;
          for (int i = 0; i < 4; i++) {
            float a = float(i) * 2.0944 + grain * 6.28; vec2 uv = vUv + (i == 0 ? vec2(0.0) : vec2(cos(a), sin(a)) * 3.2) / size;
            float w = 1.0 / (0.02 + abs(away(uv) - z) / z); shade += textureLod(tShade, uv, 0.0).r * w; all += w;
          }
          shade /= all;
          // Shade takes most from the pale light of the sky, and less from what the sun lights.
          float light = dot(c, vec3(0.2126, 0.7152, 0.0722));
          c *= mix(shade, 1.0, smoothstep(0.35, 1.6, light) * 0.6);
          vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.62;
          if (glowing > 0.0) c += textureLod(tGlow, vUv, 0.0).rgb * glowing / toneMappingExposure;
          // The ACES curve of the film industry. The worlds were exposed for a flatter curve, so it gets less light.
          c = ACESFilmicToneMapping(c * 0.66);
          c = pow(c, vec3(1.1)); float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          c = max(vec3(0.0), mix(vec3(l), c, 0.96)) * 1.04;
          // One grade for all worlds: cool shadows, warm light.
          c *= mix(vec3(0.86, 0.99, 1.1), vec3(1.07, 1.01, 0.9), smoothstep(0.015, 0.42, l));
          c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
          float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
          gl_FragColor = vec4(c + g * 0.028 * (1.0 - l * 0.6), 1.0);
        }`,
    });
    this.scene.add(this.quad);
    this.quad.frustumCulled = false;
  }
  /** What the scene is drawn into. */
  get into() {
    return this.target;
  }
  setSize(width: number, height: number) {
    this.target.setSize(width, height);
    this.shade.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
    this.glow?.forEach((g) => g.setSize(Math.ceil(width / 4), Math.ceil(height / 4)));
    this.corners.uniforms.pixel.value.set(1 / width, 1 / height);
    this.film.uniforms.size.value.set(width, height);
  }
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, focus: number, soft: number, exposure: number) {
    const { renderer, corners, film, quad } = this;
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    const { calls, triangles } = renderer.info.render;
    corners.uniforms.back.value.copy(camera.projectionMatrixInverse);
    corners.uniforms.near.value = camera.near;
    corners.uniforms.far.value = camera.far;
    corners.uniforms.scale.value = camera.projectionMatrix.elements[5] / 2;
    film.uniforms.focus.value = focus;
    film.uniforms.soft.value = soft * (this.target.height / 700);
    film.uniforms.toneMappingExposure.value = exposure;
    quad.material = corners as unknown as THREE.MeshBasicMaterial;
    renderer.setRenderTarget(this.shade);
    renderer.render(this.scene, this.eye);
    if (this.glow) {
      const [a, b] = this.glow;
      const pass = (material: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget) => {
        quad.material = material as unknown as THREE.MeshBasicMaterial;
        renderer.setRenderTarget(to);
        renderer.render(this.scene, this.eye);
      };
      this.bright.uniforms.exposure.value = exposure;
      pass(this.bright, a);
      const { tGlow, way } = this.spread.uniforms;
      tGlow.value = a.texture;
      way.value.set(1.6 / a.width, 0);
      pass(this.spread, b);
      tGlow.value = b.texture;
      way.value.set(0, 1.6 / a.height);
      pass(this.spread, a);
    }
    quad.material = film as unknown as THREE.MeshBasicMaterial;
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.eye);
    return { calls, triangles };
  }
  dispose() {
    this.target.depthTexture?.dispose();
    this.target.dispose();
    this.shade.dispose();
    this.glow?.forEach((g) => g.dispose());
    this.bright.dispose();
    this.spread.dispose();
    this.corners.dispose();
    this.film.dispose();
    this.quad.geometry.dispose();
  }
}

/** One small tile of soft noise with four grains, shared by all worlds. A picture is far cheaper than computing noise for every pixel. */
let tile: THREE.DataTexture | null = null;
export function noise() {
  if (tile) return tile;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  let seed = 17;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  [[6, 4], [14, 3], [37, 2], [101, 1]].forEach(([cells, layers], channel) => {
    const sum = new Float32Array(size * size);
    let total = 0;
    for (let layer = 0; layer < layers; layer++) {
      const n = cells * 2 ** layer;
      const grid = Float32Array.from({ length: n * n }, random);
      const weight = 0.55 ** layer;
      total += weight;
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const [u, v] = [(x / size) * n, (y / size) * n];
          const [i, j] = [Math.floor(u), Math.floor(v)];
          const [f, g] = [u - i, v - j].map((k) => k * k * (3 - 2 * k));
          const at = (a: number, b: number) => grid[((j + b) % n) * n + ((i + a) % n)];
          sum[y * size + x] += weight * ((at(0, 0) * (1 - f) + at(1, 0) * f) * (1 - g) + (at(0, 1) * (1 - f) + at(1, 1) * f) * g);
        }
    }
    for (let i = 0; i < sum.length; i++) data[i * 4 + channel] = (sum[i] / total) * 255;
  });
  tile = new THREE.DataTexture(data, size, size);
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  tile.magFilter = THREE.LinearFilter;
  tile.minFilter = THREE.LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.needsUpdate = true;
  return tile;
}

/**
 * Two things for every lit material. Shade from the far shadow map, so that a stand throws its long shadow and a ball its sharp one.
 * And use: dust, stains, uneven shine, and chips where the material is paint. Only the look changes.
 */
export function aged(material: THREE.Material, wear: number) {
  const m = material as THREE.MeshStandardMaterial;
  if (!m.isMeshStandardMaterial || m.userData.aged) return;
  m.userData.aged = true;
  const before = m.onBeforeCompile.bind(m);
  const key = m.onBeforeCompile.toString();
  const seat = m.name.startsWith("seat");
  const paint = m.name.startsWith("paint") || m.name === "steel_paint";
  const metal = !paint && m.metalness > 0.5;
  // Plain rough surfaces get a fine relief, so that light from the side shows what they are made of.
  const relief = wear > 0.3 && !metal && !m.normalMap && !m.transparent && m.roughness > 0.45;
  m.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_fragment_begin>",
      THREE.ShaderChunk.lights_fragment_begin.replace(
        /(getDirectionalLightInfo\( directionalLight, directLight \);)/,
        `$1
        #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX == 0 ) && ( NUM_DIR_LIGHT_SHADOWS > 1 )
          directLight.color *= receiveShadow ? getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowIntensity, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ) : 1.0;
        #endif`,
      ),
    );
    // Light from Blender takes the place of the lamps and of the room's own diffuse light. The mirror shine stays, dimmer in the dark places.
    if (m.userData.baked)
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <lights_fragment_maps>",
        THREE.ShaderChunk.lights_fragment_maps.replace("vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;", "vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapTexel.rgb * lightMapIntensity;").replace("iblIrradiance += getIBLIrradiance( geometryNormal );", "") +
          "\nradiance *= clamp(dot(irradiance, vec3(0.25)), 0.05, 1.0);",
      ).replace("#include <lights_fragment_end>", "reflectedLight.directDiffuse = vec3(0.0); reflectedLight.directSpecular = vec3(0.0);\n#include <lights_fragment_end>");
    if (!wear) return;
    shader.uniforms.tNoise = { value: noise() };
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWear;").replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      vWear = position;
      #ifdef USE_INSTANCING
        vWear = (instanceMatrix * vec4(position, 1.0)).xyz;
      #endif`,
    );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vWear; uniform sampler2D tNoise;`)
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        float dustW = 0.0;
        vec2 flatW = vWear.xy * vec2(1.0, 0.8) + vWear.z * vec2(0.62, -0.71);
        vec4 nearW = texture2D(tNoise, flatW * 0.83), farW = texture2D(tNoise, flatW.yx * 0.21);
        dustW = farW.r * 0.45 + nearW.r * 0.35 + nearW.b * 0.2;
        float dirtW = smoothstep(0.48, 0.7, dustW) * ${wear.toFixed(3)};
        diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.3 * ${wear.toFixed(3)} * dustW), vec3(0.13, 0.115, 0.09), dirtW * 0.55);
        ${paint ? `float chipW = smoothstep(0.69, 0.71, texture2D(tNoise, flatW * 2.7).b * 0.5 + nearW.g * 0.5 + dirtW * 0.05); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.13, 0.11), chipW * 0.7);` : ""}
        ${seat ? "vec2 cellW = floor(vec2(vWear.x / 0.5875, vWear.y / 0.42) + 0.001); float oneW = fract(sin(dot(cellW + floor(vWear.z), vec2(127.1, 311.7))) * 43758.5453); diffuseColor.rgb *= 0.62 + 0.6 * oneW;" : ""}`,
      )
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (dustW - 0.42) * ${(0.75 * wear).toFixed(3)}, 0.05, 1.0);${paint || metal ? `
        float hairW = smoothstep(0.6, 0.68, texture2D(tNoise, vec2(flatW.x * 0.4 + flatW.y * 0.09, flatW.y * 7.3)).g) * smoothstep(0.4, 0.6, farW.g); roughnessFactor = clamp(roughnessFactor + hairW * 0.22, 0.05, 1.0); diffuseColor.rgb += hairW * 0.035;` : ""}`);
    if (relief)
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        float highW = (nearW.b * 0.0011 + texture2D(tNoise, flatW * 4.3).b * 0.00022) * ${wear.toFixed(3)};
        vec3 sideW = dFdx(-vViewPosition), upW = dFdy(-vViewPosition), aW = cross(upW, normal), bW = cross(normal, sideW);
        float detW = dot(sideW, aW) * faceDirection;
        normal = normalize(abs(detW) * normal - sign(detW) * (dFdx(highW) * aW + dFdy(highW) * bW));`,
      );
    // Every surface mirrors more at its edge. This makes upright things stand out a little from what is behind them.
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float rimW = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0) * (1.0 - abs(inverseTransformDirection(normal, viewMatrix).y));
      outgoingLight += rimW * (0.05 + 0.5 * diffuseColor.rgb) * vec3(0.34, 0.36, 0.4);
      #include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => `${relief}|${key}|${wear.toFixed(3)}|${paint}|${metal}|${seat}|${Boolean(m.userData.baked)}`;
  m.needsUpdate = true;
}
