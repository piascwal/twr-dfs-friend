/* Les marques au sol : ondes, cercles de runes, fissures, brûlures, spirales… Chacune épouse le relief et se
   dessine par calcul, sans image ; on change la forme, les couleurs et la vitesse d'une capacité à l'autre. */
import {
  Color,
  CustomBlending,
  DataTexture,
  DataUtils,
  DoubleSide,
  DynamicDrawUsage,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  RedFormat,
  ShaderMaterial,
} from 'three';
import { GLSL_BRUME } from '../materiaux';
import { COTE, MARGE, POINTS, relief } from '../relief';
import { UNIFORMES } from '../uniformes';

export const FORMES = [
  'onde',
  'runes',
  'fissures',
  'brulure',
  'spirale',
  'lueur',
  'anneau',
  'givre',
  'lotus',
  'ondes',
  'piste',
  'etoile',
  'couloir',
  'clic',
] as const;
export type FormeMarque = (typeof FORMES)[number];

export interface Marque {
  forme: FormeMarque;
  x: number;
  y: number;
  rayon: number;
  couleur: number;
  /** Seconde couleur (cœur, runes). */
  coeur?: number;
  duree: number;
  opacite?: number;
  lumiere?: number;
  angle?: number;
  /** Longueur, pour un couloir (le rayon est alors sa demi-largeur). */
  longueur?: number;
}

const SOMMETS = /* glsl */ `
attribute vec4 aLieu;  // x, y, demi-largeur, demi-longueur
attribute vec4 aTemps; // forme, avancement 0-1, angle, âge en secondes
attribute vec4 aC1;    // couleur, opacité
attribute vec4 aC2;    // cœur, lumière
uniform sampler2D uSol;
varying vec2 vQ;
varying vec4 vC1;
varying vec4 vC2;
varying vec3 vT;
varying vec3 vP;
void main() {
  vQ = position.xy * 2.0;
  float c = cos(aTemps.z), s = sin(aTemps.z);
  vec2 q = vQ * aLieu.zw;
  vec2 p = aLieu.xy + vec2(q.x * c + q.y * s, -q.x * s + q.y * c);
  float h = max(texture2D(uSol, (p + ${MARGE.toFixed(1)}) / ${COTE.toFixed(1)}).r, -0.34);
  vP = vec3(p.x, h + 0.09, p.y);
  vC1 = aC1; vC2 = aC2; vT = vec3(aTemps.xy, aTemps.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;

const FRAGMENTS = /* glsl */ `
varying vec2 vQ;
varying vec4 vC1;
varying vec4 vC2;
varying vec3 vT;
varying vec3 vP;
${GLSL_BRUME}
float h1(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }
float n1(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0)), f.x), f.y);
}
float trait(float d, float e) { return 1.0 - smoothstep(0.0, e, abs(d)); }
void main() {
  float r = length(vQ);
  int forme = int(vT.x + 0.5);
  if (forme != 12 && r > 1.0) discard;
  float t = vT.y;
  float a = atan(vQ.y, vQ.x);
  float fondu = min(1.0, t * 9.0) * (1.0 - smoothstep(0.62, 1.0, t));
  float v = 0.0;
  float coeur = 0.0;
  float ouvre = 1.0 - pow(1.0 - min(1.0, t * 1.7), 3.0);
  if (forme == 0) {
    float f = ouvre * 0.95;
    float g = f + (n1(vec2(a * 3.0, 4.0)) - 0.5) * 0.05;
    v = pow(smoothstep(g - 0.34, g, r), 1.8) * 0.8 * (1.0 - smoothstep(g, g + 0.04, r));
    coeur = trait(r - g + 0.02, 0.05);
    fondu = 1.0 - t * t;
  } else if (forme == 1) {
    float k = r / max(0.05, ouvre);
    float s = a + vT.z * 0.8;
    float runes = step(0.5, h1(vec2(floor(s * 7.64), 3.0))) * trait(k - 0.83, 0.05) * step(0.2, fract(s * 7.64));
    float rayons = trait(abs(fract(s * 0.9549) - 0.5) * k, 0.02) * step(0.34, k) * step(k, 0.72);
    v = trait(k - 0.94, 0.025) + trait(k - 0.74, 0.018) + runes + rayons * 0.8 + trait(k - 0.33, 0.02);
    v += (1.0 - smoothstep(0.0, 0.95, k)) * 0.16;
    coeur = runes;
    v *= step(k, 1.0);
  } else if (forme == 2) {
    float b = a + (n1(vQ * 4.0) - 0.5) * 0.28 + (n1(vQ * 13.0) - 0.5) * 0.14;
    float veine = abs(fract(b * 1.432 + 0.5) - 0.5) * r;
    float l = smoothstep(0.06, 0.0, veine - (1.0 - r / max(0.05, ouvre)) * 0.055);
    v = l * step(r, ouvre);
    coeur = smoothstep(0.03, 0.0, veine - (1.0 - r) * 0.02) * step(r, ouvre * 0.9) * (1.0 - t);
    fondu = min(1.0, t * 14.0) * (1.0 - smoothstep(0.7, 1.0, t));
  } else if (forme == 3) {
    float b = r + (n1(vQ * 4.0) - 0.5) * 0.35;
    v = 1.0 - smoothstep(0.55, 0.92, b);
    coeur = smoothstep(0.62, 0.7, b) * (1.0 - smoothstep(0.72, 0.86, b)) * (1.0 - t) * n1(vQ * 14.0);
  } else if (forme == 4) {
    float s = sin(a * 3.0 + log(r + 0.05) * 6.5 - vT.z * 11.0);
    v = smoothstep(0.1, 0.9, s) * smoothstep(0.08, 0.3, r) * (1.0 - smoothstep(0.75, 1.0, r));
    coeur = smoothstep(0.86, 1.0, s) * v;
  } else if (forme == 5) {
    v = pow(1.0 - r, 2.0);
  } else if (forme == 6) {
    v = trait(r - 0.93, 0.045) + (1.0 - smoothstep(0.0, 1.0, r)) * 0.12 + smoothstep(0.55, 0.95, r) * 0.18;
    coeur = trait(r - 0.93, 0.03);
  } else if (forme == 7) {
    float b = a + (n1(vQ * 3.0) - 0.5) * 0.6;
    float br = abs(fract(b * 0.9549) - 0.5) * r * 2.0;
    float barbe = trait(fract(r * 6.0 + br * 3.5) - 0.5, 0.16) * step(br, 0.34);
    v = (0.36 + n1(vQ * 9.0) * 0.3) * (1.0 - smoothstep(ouvre - 0.18, ouvre, r + (n1(vQ * 6.0) - 0.5) * 0.2));
    coeur = (trait(br, 0.045) + barbe * 0.7) * v * 1.4;
    v += coeur;
  } else if (forme == 8) {
    float k = r / max(0.05, ouvre);
    float p1 = 0.62 + 0.32 * abs(cos((a + vT.z * 0.25) * 4.0));
    float p2 = 0.36 + 0.22 * abs(cos((a - vT.z * 0.35) * 3.0));
    v = trait(k - p1, 0.035) + trait(k - p2, 0.03) + (1.0 - smoothstep(0.0, p1, k)) * 0.3;
    coeur = trait(k - p2, 0.03);
  } else if (forme == 9) {
    float w = fract(r * 3.0 - vT.z * 2.2);
    v = smoothstep(0.55, 0.95, w) * (1.0 - smoothstep(0.95, 1.0, w)) * (1.0 - r * 0.6);
    coeur = smoothstep(0.88, 0.95, w) * v;
  } else if (forme == 10) {
    vec2 q = floor(vP.xz * 1.1);
    float d = h1(q + floor(vT.z * 5.0));
    vec2 f = abs(fract(vP.xz * 1.1) - 0.5);
    v = (0.22 + d * d) * (1.0 - smoothstep(0.42, 0.48, max(f.x, f.y))) * (1.0 - smoothstep(0.9, 1.0, r));
    coeur = step(0.86, d) * v * 0.6;
    v += trait(r - 0.95, 0.04);
  } else if (forme == 11) {
    float s = abs(fract((a + vT.z * 0.5) * 0.7958) - 0.5) * 2.0;
    float bord = mix(0.42, 0.95, pow(s, 1.6)) * ouvre;
    v = trait(r - bord, 0.04) + (1.0 - smoothstep(0.0, bord, r)) * 0.28 * step(r, bord);
    coeur = trait(r - bord, 0.025);
  } else if (forme == 12) {
    float bord = max(abs(vQ.x), abs(vQ.y));
    float fleche = smoothstep(0.7, 1.0, fract(vQ.y * 3.0 + abs(vQ.x) * 0.6 - vT.z * 1.6));
    v = 0.18 + smoothstep(0.86, 0.97, abs(vQ.x)) * 0.8 + fleche * 0.3;
    v *= smoothstep(-1.0, -0.6, vQ.y);
    coeur = smoothstep(0.93, 0.98, abs(vQ.x));
  } else {
    float f = 1.0 - t;
    v = trait(r - (0.25 + f * 0.65), 0.09) + (1.0 - smoothstep(0.0, 0.2, r)) * f;
    coeur = v * f;
    fondu = 1.0 - t * t;
  }
  float al = clamp(v, 0.0, 1.0) * fondu * vC1.a;
  if (al < 0.004) discard;
  vec3 c = mix(vC1.rgb, vC2.rgb, clamp(coeur, 0.0, 1.0)) * (1.0 + vC2.a * (coeur * 0.9 - 0.1));
  gl_FragColor = vec4(voile(c, vP) * al, al * (1.0 - vC2.a * 0.5));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const MAX = 160;

interface Vivante extends Marque {
  age: number;
}

export class Marques {
  readonly mesh: Mesh;
  private liste: Vivante[] = [];
  private readonly geometrie = new InstancedBufferGeometry();
  private readonly attributs: InstancedBufferAttribute[];
  private readonly c = new Color();

  constructor() {
    const plan = new PlaneGeometry(1, 1, 14, 14);
    this.geometrie.index = plan.index;
    this.geometrie.setAttribute('position', plan.getAttribute('position'));
    this.attributs = ['aLieu', 'aTemps', 'aC1', 'aC2'].map((nom) => {
      const a = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
      a.setUsage(DynamicDrawUsage);
      this.geometrie.setAttribute(nom, a);
      return a;
    });
    const sol = new DataTexture(
      Uint16Array.from(relief().hauteur, (h) => DataUtils.toHalfFloat(h)),
      POINTS,
      POINTS,
      RedFormat,
      HalfFloatType,
    );
    sol.minFilter = sol.magFilter = LinearFilter;
    sol.needsUpdate = true;
    this.mesh = new Mesh(
      this.geometrie,
      new ShaderMaterial({
        vertexShader: SOMMETS,
        fragmentShader: FRAGMENTS,
        uniforms: { ...UNIFORMES, uSol: { value: sol } },
        transparent: true,
        side: DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -8,
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: OneMinusSrcAlphaFactor,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
  }

  ajoute(m: Marque): void {
    this.liste.push({ ...m, age: 0 });
    if (this.liste.length > MAX - 30) this.liste.shift();
  }

  /** Dessine une marque pour cette image seulement (zones de visée, sélection, pieds des héros). */
  private directes: Marque[] = [];
  montre(m: Marque): void {
    this.directes.push(m);
  }

  tour(dt: number, temps: number): void {
    for (const m of this.liste) m.age += dt;
    this.liste = this.liste.filter((m) => m.age < m.duree);
    let i = 0;
    for (const m of this.liste) this.ecris(i++, m, m.age / m.duree, m.age);
    for (const m of this.directes) if (i < MAX) this.ecris(i++, m, 0.4, temps);
    this.directes.length = 0;
    this.geometrie.instanceCount = i;
    this.mesh.visible = i > 0;
    for (const a of this.attributs) a.needsUpdate = true;
  }

  private ecris(i: number, m: Marque, t: number, age: number): void {
    const [lieu, temps, c1, c2] = this.attributs as [InstancedBufferAttribute, InstancedBufferAttribute, InstancedBufferAttribute, InstancedBufferAttribute]; // prettier-ignore
    lieu.setXYZW(i, m.x, m.y, m.rayon, m.longueur ? m.longueur / 2 : m.rayon);
    temps.setXYZW(i, FORMES.indexOf(m.forme), t, m.angle ?? 0, age);
    const a = this.c.set(m.couleur);
    c1.setXYZW(i, a.r, a.g, a.b, m.opacite ?? 1);
    const b = this.c.set(m.coeur ?? 0xffffff);
    c2.setXYZW(i, b.r, b.g, b.b, m.lumiere ?? 1);
  }
}
