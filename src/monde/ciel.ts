/* Le ciel des menus : un soir d'orage qui se déchire derrière le héros, nuages qui filent et rayons d'or. */
import { BackSide, Mesh, ShaderMaterial, SphereGeometry } from 'three';
import { UNIFORMES } from './uniformes';

const SOMMETS = `
varying vec3 vSens;
void main() {
  vSens = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const COULEUR = `
varying vec3 vSens;
uniform float uTemps;
float hasard(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bruit(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hasard(i), hasard(i + vec2(1.0, 0.0)), f.x),
             mix(hasard(i + vec2(0.0, 1.0)), hasard(i + vec2(1.0, 1.0)), f.x), f.y);
}
float nuages(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * bruit(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return s;
}
void main() {
  vec3 d = normalize(vSens);
  vec2 p = d.xy / max(0.2, -d.z);
  float haut = p.y;
  vec2 foyer = p - vec2(0.0, 0.05);
  float loin = length(foyer * vec2(0.75, 1.0));
  float n = nuages(p * vec2(3.2, 6.0) + vec2(uTemps * 0.018, 0.0));
  float m = nuages(p * vec2(7.0, 12.0) - vec2(uTemps * 0.03, n));
  vec3 c = mix(vec3(0.03, 0.055, 0.13), vec3(0.012, 0.02, 0.055), smoothstep(0.0, 0.5, haut));
  float feu = exp(-loin * 5.2);
  c += vec3(0.75, 0.30, 0.09) * feu * (0.35 + 0.9 * n);
  c += vec3(0.95, 0.62, 0.28) * exp(-loin * 13.0) * 0.5;
  c = mix(c, c * 0.32 + vec3(0.02, 0.03, 0.06), smoothstep(0.42, 0.72, m) * 0.85);
  float angle = atan(foyer.y, foyer.x);
  float rais = nuages(vec2(angle * 5.0, uTemps * 0.06)) * nuages(vec2(angle * 11.0 + 3.0, 1.0));
  c += vec3(0.9, 0.55, 0.25) * smoothstep(0.2, 0.55, rais) * exp(-loin * 3.6) * 0.32;
  gl_FragColor = vec4(c * vec3(0.4, 0.42, 0.5), 1.0);
}`;

export function ciel(): Mesh {
  const matiere = new ShaderMaterial({
    vertexShader: SOMMETS,
    fragmentShader: COULEUR,
    uniforms: { uTemps: UNIFORMES.uTemps },
    side: BackSide,
    depthWrite: false,
  });
  const dome = new Mesh(new SphereGeometry(40, 24, 16), matiere);
  dome.renderOrder = -1;
  dome.frustumCulled = false;
  return dome;
}
