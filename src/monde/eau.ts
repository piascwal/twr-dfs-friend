/* La rivière et les mares : une nappe transparente, sa houle, ses reflets et l'écume le long des rives. */
import {
  Color,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  Mesh,
  PlaneGeometry,
  RedFormat,
  ShaderMaterial,
  Vector3,
} from 'three';
import { TAILLE_CARTE } from '../donnees/reglages';
import { GLSL_BRUME } from './materiaux';
import { COTE, MARGE, POINTS, relief } from './relief';
import { UNIFORMES } from './uniformes';

/** Hauteur de la surface de l'eau. */
export const NIVEAU_EAU = -0.42;

const SOMMETS = /* glsl */ `
varying vec3 vP;
void main() {
  vP = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;

const FRAGMENTS = /* glsl */ `
varying vec3 vP;
uniform sampler2D uSol;
uniform vec3 uSoleil;
uniform vec3 uClair;
uniform vec3 uProfond;
${GLSL_BRUME}
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0)), f.x), f.y);
}
float houle(vec2 p) {
  return n2(p * 0.9 + vec2(uTemps * 0.55, uTemps * 0.12)) * 0.6 + n2(p * 2.3 - vec2(uTemps * 0.35, -uTemps * 0.3)) * 0.4;
}
void main() {
  float fond = texture2D(uSol, (vP.xz + ${MARGE.toFixed(1)}) / ${COTE.toFixed(1)}).r;
  float prof = vP.y - fond;
  if (prof < 0.0) discard;
  float e = 0.12;
  float a = houle(vP.xz);
  vec3 n = normalize(vec3((a - houle(vP.xz + vec2(e, 0.0))) / e * 0.42, 1.0, (a - houle(vP.xz + vec2(0.0, e))) / e * 0.42));
  vec3 v = normalize(cameraPosition - vP);
  float fresnel = 0.06 + 0.94 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
  vec3 c = mix(uClair, uProfond, smoothstep(0.1, 1.15, prof));
  c = mix(c, vec3(0.55, 0.72, 0.85), fresnel * 0.6);
  float eclat = pow(max(dot(n, normalize(uSoleil + v)), 0.0), 140.0);
  c += vec3(1.0, 0.9, 0.7) * eclat * 1.8;
  float bande = sin(prof * 16.0 - uTemps * 1.6 + n2(vP.xz * 1.4) * 5.0);
  float ecume = (1.0 - smoothstep(0.02, 0.13, prof + (a - 0.5) * 0.12)) + smoothstep(0.75, 0.95, bande) * (1.0 - smoothstep(0.1, 0.45, prof)) * 0.55;
  c = mix(c, vec3(0.86, 0.95, 0.98), clamp(ecume, 0.0, 1.0) * 0.8);
  float opacite = clamp(0.35 + prof * 0.75 + ecume * 0.5, 0.0, 0.94);
  gl_FragColor = vec4(voile(c, vP), opacite);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function creeEau(soleil: Vector3): Mesh {
  const sol = new DataTexture(
    Uint16Array.from(relief().hauteur, (h) => DataUtils.toHalfFloat(h)),
    POINTS,
    POINTS,
    RedFormat,
    HalfFloatType,
  );
  sol.minFilter = sol.magFilter = LinearFilter;
  sol.needsUpdate = true;
  const materiau = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: SOMMETS,
    fragmentShader: FRAGMENTS,
    uniforms: {
      ...UNIFORMES,
      uSol: { value: sol },
      uSoleil: { value: soleil.clone().normalize() },
      uClair: { value: new Color(0x2f9a97) },
      uProfond: { value: new Color(0x0b3c56) },
    },
  });
  const eau = new Mesh(new PlaneGeometry(TAILLE_CARTE + 8, TAILLE_CARTE + 8), materiau);
  eau.rotation.x = -Math.PI / 2;
  eau.position.set(TAILLE_CARTE / 2, NIVEAU_EAU, TAILLE_CARTE / 2);
  eau.renderOrder = 1;
  return eau;
}
