/* Le sol en 3D : un maillage tiré du relief, peint par mélange de matières (herbe, sous-bois, sentier,
   dalles, roche). Les matières s'emboîtent selon leur relief au lieu de se fondre comme un calque. */
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  LinearFilter,
  Mesh,
  MeshStandardMaterial,
  RGBAFormat,
} from 'three';
import { GLSL_BRUME } from '../src/monde/voile';
import { coord, COTE, MARGE, POINTS, relief } from '../src/monde/relief';
import type { RessourcesMonde } from './matieres';
import { UNIFORMES } from '../src/monde/uniformes';

function geometrie(): BufferGeometry {
  const { hauteur } = relief();
  const positions = new Float32Array(POINTS * POINTS * 3);
  for (let j = 0; j < POINTS; j++)
    for (let i = 0; i < POINTS; i++) {
      const k = j * POINTS + i;
      positions.set([coord(i), hauteur[k] ?? 0, coord(j)], k * 3);
    }
  const index = new Uint32Array((POINTS - 1) * (POINTS - 1) * 6);
  let n = 0;
  for (let j = 0; j < POINTS - 1; j++)
    for (let i = 0; i < POINTS - 1; i++) {
      const a = j * POINTS + i;
      index.set([a, a + POINTS, a + 1, a + 1, a + POINTS, a + POINTS + 1], n);
      n += 6;
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(positions, 3));
  g.setIndex(new BufferAttribute(index, 1));
  g.computeVertexNormals();
  return g;
}

const GLSL_SOL = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uCouleurs;
uniform sampler2DArray uNormales;
uniform sampler2D uMatieres;
varying vec3 vSol;
varying vec3 vNormaleSol;
${GLSL_BRUME}
float alea2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float nappe(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(alea2(i), alea2(i + vec2(1.0, 0.0)), f.x), mix(alea2(i + vec2(0.0, 1.0)), alea2(i + vec2(1.0)), f.x), f.y);
}
float lum(vec3 c) { return dot(c, vec3(0.3, 0.6, 0.1)); }
vec3 couleurDe(float couche, vec2 uv) { return texture(uCouleurs, vec3(uv, couche)).rgb; }
vec3 normaleSol;
vec3 matiere() {
  vec2 p = vSol.xz;
  vec4 m = texture2D(uMatieres, (p + ${MARGE.toFixed(1)}) / ${COTE.toFixed(1)});
  float pente = 1.0 - normalize(vNormaleSol).y;
  float grand = nappe(p * 0.06);
  float moyen = nappe(p * 0.35 + 7.0);
  vec2 uv = p / 7.0;
  vec2 uvLarge = vec2(p.y, -p.x) / 19.0;
  vec3 herbe = mix(couleurDe(0.0, uv), couleurDe(0.0, uvLarge), 0.4);
  herbe *= mix(vec3(0.42, 0.78, 0.62), vec3(0.88, 0.95, 0.5), grand) * 1.35;
  vec3 bois = couleurDe(1.0, p / 6.0) * vec3(0.95, 1.0, 0.85) * 1.15;
  vec3 sentier = couleurDe(2.0, p / 5.5) * mix(vec3(0.95, 0.86, 0.76), vec3(1.25, 1.1, 0.95), moyen);
  vec3 dalles = couleurDe(3.0, p / 5.0) * vec3(1.6, 1.62, 1.75);
  vec3 poids = pow(abs(normalize(vNormaleSol)), vec3(5.0));
  poids /= poids.x + poids.y + poids.z;
  vec3 q = vSol / 6.0;
  vec3 roche = couleurDe(4.0, q.zy) * poids.x + couleurDe(4.0, q.xz) * poids.y + couleurDe(4.0, q.xy) * poids.z;
  roche = mix(vec3(lum(roche)), roche, 0.35) * vec3(1.3, 1.42, 1.62);
  // chaque matière passe devant l'autre là où elle est la plus haute (cailloux, joints des dalles)
  float wB = smoothstep(0.35, 0.65, m.a + (lum(bois) - 0.2) * 0.9);
  float wS = smoothstep(0.38, 0.62, m.r + (lum(sentier) - 0.3) * 0.7);
  float wD = smoothstep(0.4, 0.6, m.g + (lum(dalles) - 0.3) * 1.1);
  float wR = smoothstep(0.3, 0.6, max(m.b * 0.75, pente * 2.4) + (lum(roche) - 0.35) * 0.5);
  vec3 c = mix(herbe, bois, wB);
  c = mix(c, sentier, wS);
  c = mix(c, dalles, wD);
  // mousse sur le dessus des rochers
  float mousse = smoothstep(0.82, 0.97, normalize(vNormaleSol).y) * smoothstep(0.35, 0.7, moyen);
  c = mix(c, mix(roche, herbe * 0.85, mousse * 0.75), wR);
  vec3 n = texture(uNormales, vec3(uv, 0.0)).rgb;
  n = mix(n, texture(uNormales, vec3(p / 6.0, 1.0)).rgb, wB);
  n = mix(n, texture(uNormales, vec3(p / 5.5, 2.0)).rgb, wS);
  n = mix(n, texture(uNormales, vec3(p / 5.0, 3.0)).rgb, wD);
  vec2 uvR = poids.x > poids.z ? q.zy : q.xy;
  n = mix(n, texture(uNormales, vec3(uvR, 4.0)).rgb, wR * (1.0 - poids.y));
  n = n * 2.0 - 1.0;
  normaleSol = normalize(vNormaleSol + vec3(n.x, 0.0, -n.y) * mix(0.75, 1.25, max(wD, wR)));
  // fond humide sous la surface de l'eau
  float fond = smoothstep(-0.2, -0.75, vSol.y);
  c = mix(c, c * vec3(0.5, 0.62, 0.6), fond);
  return c;
}
`;

function textureMatieres(): DataTexture {
  const t = new DataTexture(relief().matieres, POINTS, POINTS, RGBAFormat);
  t.magFilter = t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

export function creeTerrain(r: RessourcesMonde): Mesh {
  const m = new MeshStandardMaterial({ roughness: 0.93, metalness: 0 });
  m.onBeforeCompile = (s): void => {
    Object.assign(s.uniforms, UNIFORMES, {
      uCouleurs: { value: r.couleurs },
      uNormales: { value: r.normales },
      uMatieres: { value: textureMatieres() },
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSol;\nvarying vec3 vNormaleSol;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSol = position;\nvNormaleSol = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_SOL}`)
      .replace('#include <map_fragment>', 'diffuseColor.rgb = matiere();')
      .replace(
        '#include <normal_fragment_maps>',
        'normal = normalize((viewMatrix * vec4(normaleSol, 0.0)).xyz);',
      )
      .replace(
        '#include <tonemapping_fragment>',
        'gl_FragColor.rgb = voile(gl_FragColor.rgb, vSol);\n#include <tonemapping_fragment>',
      );
  };
  const sol = new Mesh(geometrie(), m);
  sol.receiveShadow = true;
  sol.matrixAutoUpdate = false;
  return sol;
}
