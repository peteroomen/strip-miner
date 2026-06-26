import { Application, Geometry, Mesh, RenderTexture, Shader, type Texture } from 'pixi.js';

import type { PlanetDescriptor } from '@/lib/game/planet';
import { HUSK_RAMP, planetRamps, rampToFloats, type Ramp } from './palette';

const vertex = /* glsl */ `#version 300 es
in vec2 aPosition;
in vec2 aUV;
out vec2 vUV;

void main() {
    gl_Position = vec4(aPosition, 0.0, 1.0);
    vUV = aUV;
}
`;

/**
 * Fragment shader for the Deep-Fold pixel planet.
 *
 * Extended from the pixel-horizons port with two depletion uniforms:
 *   uSeaLevel  — drops from 0.48 → 0.10 as oceans drain to deep basins
 *   uHuskBlend — 0→1 lerp of land + ocean colors toward the scorched-grey husk ramp
 */
const fragment = /* glsl */ `#version 300 es
precision highp float;

in vec2 vUV;
out vec4 fragColor;

uniform float uTime;
uniform vec2 uOffset;
uniform float uPixels;
uniform vec3 uOcean[6];
uniform vec3 uLand[6];
uniform vec3 uHusk[6];
uniform float uSeaLevel;
uniform float uHuskBlend;

float hash(vec2 p) {
    p += uOffset;
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
        v += amp * vnoise(p);
        p *= 2.0;
        amp *= 0.5;
    }
    return v;
}

vec3 rampAt(vec3 ramp[6], float t) {
    int idx = int(clamp(floor(t * 6.0), 0.0, 5.0));
    return ramp[idx];
}

void main() {
    vec2 uv = (floor(vUV * uPixels) + 0.5) / uPixels;
    vec2 p = uv * 2.0 - 1.0;
    float r2 = dot(p, p);
    if (r2 > 1.0) {
        discard;
    }

    float z = sqrt(1.0 - r2);
    float lon = atan(p.x, z) + uTime * 0.25;
    float lat = asin(clamp(p.y, -1.0, 1.0));
    vec2 sph = vec2(lon, lat);

    float h = clamp(fbm(sph * 2.3 + uOffset) * 1.15, 0.0, 1.0);

    vec3 col;
    if (h < uSeaLevel) {
        float t = 1.0 - h / uSeaLevel;
        col = mix(rampAt(uOcean, t), rampAt(uHusk, t), uHuskBlend);
    } else {
        float t = (h - uSeaLevel) / max(1.0 - uSeaLevel, 0.001);
        col = mix(rampAt(uLand, t), rampAt(uHusk, t), uHuskBlend);
    }

    vec3 n = vec3(p, z);
    float light = clamp(dot(n, normalize(vec3(-0.5, 0.6, 0.6))), 0.0, 1.0);
    light = mix(light, z, 0.35);
    float band = floor(light * 3.0 + 0.5) / 3.0;
    col *= 0.5 + 0.5 * band;

    fragColor = vec4(col, 1.0);
}
`;

const FULLSCREEN_QUAD = {
  aPosition: [-1, -1, 1, -1, 1, 1, -1, 1],
  aUV: [0, 1, 1, 1, 1, 0, 0, 0],
  index: [0, 1, 2, 0, 2, 3],
};

function rampUniform(ramp: Ramp): Float32Array {
  return new Float32Array(rampToFloats(ramp));
}

const fract = (x: number): number => x - Math.floor(x);

function seedOffset(seed: number): [number, number] {
  return [fract(seed * 0.1031) * 100, fract(seed * 0.1357) * 100];
}

interface PlanetMeshBuild {
  mesh: Mesh<Geometry, Shader>;
  geometry: Geometry;
  shader: Shader;
  depletionUniforms: {
    uniforms: { uTime: number; uSeaLevel: number; uHuskBlend: number };
  };
}

function buildPlanetMesh(descriptor: PlanetDescriptor, pixels: number): PlanetMeshBuild {
  const { ocean, land } = planetRamps(descriptor.seed);

  const geometry = new Geometry({
    attributes: { aPosition: FULLSCREEN_QUAD.aPosition, aUV: FULLSCREEN_QUAD.aUV },
    indexBuffer: FULLSCREEN_QUAD.index,
  });

  const shader = Shader.from({
    gl: { vertex, fragment },
    resources: {
      planetUniforms: {
        uTime: { value: 0, type: 'f32' },
        uOffset: { value: seedOffset(descriptor.seed), type: 'vec2<f32>' },
        uPixels: { value: pixels, type: 'f32' },
        uSeaLevel: { value: 0.48, type: 'f32' },
        uHuskBlend: { value: 0.0, type: 'f32' },
        uOcean: { value: rampUniform(ocean), type: 'vec3<f32>', size: 6 },
        uLand: { value: rampUniform(land), type: 'vec3<f32>', size: 6 },
        uHusk: { value: rampUniform(HUSK_RAMP), type: 'vec3<f32>', size: 6 },
      },
    },
  });

  const mesh = new Mesh({ geometry, shader });
  return {
    mesh,
    geometry,
    shader,
    depletionUniforms: shader.resources.planetUniforms as PlanetMeshBuild['depletionUniforms'],
  };
}

export interface AnimatedPlanet {
  texture: Texture;
  update(dtSeconds: number, seaLevel: number, huskBlend: number): void;
  destroy(): void;
}

/**
 * A live, rotating pixel planet that re-bakes its RenderTexture each frame.
 * The depletion uniforms (seaLevel, huskBlend) are pushed each update so the
 * planet visibly transforms as mass is mined.
 */
export function createAnimatedPlanet(
  app: Application,
  descriptor: PlanetDescriptor,
  size = 128,
  pixels = Math.round(size * 0.65),
): AnimatedPlanet {
  const { mesh, geometry, shader, depletionUniforms } = buildPlanetMesh(descriptor, pixels);
  const texture = RenderTexture.create({ width: size, height: size });
  texture.source.scaleMode = 'nearest';
  const bake = (): void => app.renderer.render({ container: mesh, target: texture });
  bake();

  return {
    texture,
    update(dtSeconds, seaLevel, huskBlend): void {
      depletionUniforms.uniforms.uTime += dtSeconds;
      depletionUniforms.uniforms.uSeaLevel = seaLevel;
      depletionUniforms.uniforms.uHuskBlend = huskBlend;
      bake();
    },
    destroy(): void {
      mesh.destroy();
      geometry.destroy();
      shader.destroy();
      texture.destroy(true);
    },
  };
}
