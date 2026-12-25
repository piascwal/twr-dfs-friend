/* Les faisceaux : rubans de lumière entre deux points (traînées, taillades, éclairs, colonnes de lumière),
   toujours tournés vers la caméra. */
import {
  Color,
  CustomBlending,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';
import { GLSL_BRUME } from '../materiaux';
import { UNIFORMES } from '../uniformes';

export const SORTES = ['trainee', 'eclair', 'colonne', 'taillade'] as const;
export type SorteFaisceau = (typeof SORTES)[number];
type P3 = readonly [number, number, number];

export interface Faisceau {
  sorte: SorteFaisceau;
  /** Points du monde : x, hauteur, y. */
  de: P3;
  a: P3;
  largeur: number;
  couleur: number;
  duree: number;
  opacite?: number;
  /** Creux de la courbe (taillades), en mètres. */
  courbe?: number;
}

const SOMMETS = /* glsl */ `
attribute vec4 aDe;     // point, largeur
attribute vec4 aVers;   // point, courbe
attribute vec4 aCouleur;
attribute vec3 aInfo;   // sorte, avancement, graine
varying vec2 vQ;
varying vec4 vC;
varying vec3 vI;
varying vec3 vP;
void main() {
  float t = position.y + 0.5;
  vec3 axe = aVers.xyz - aDe.xyz;
  vec3 p = mix(aDe.xyz, aVers.xyz, t);
  vec3 cote = normalize(cross(axe, cameraPosition - p) + vec3(1e-5));
  vec3 plat = normalize(cross(axe, vec3(0.0, 1.0, 0.0)) + vec3(1e-5));
  p += plat * aVers.w * (4.0 * t * (1.0 - t));
  if (aInfo.x > 2.5) cote = normalize(mix(cote, plat, 0.8));
  p += cote * position.x * aDe.w * 2.0;
  vQ = vec2(position.x * 2.0, t);
  vC = aCouleur; vI = aInfo; vP = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const FRAGMENTS = /* glsl */ `
varying vec2 vQ;
varying vec4 vC;
varying vec3 vI;
varying vec3 vP;
${GLSL_BRUME}
float h3(float p) { return fract(sin(p * 91.3458) * 47453.5453); }
float zig(float x, float s) { float i = floor(x); return mix(h3(i + s), h3(i + 1.0 + s), fract(x)) - 0.5; }
void main() {
  int sorte = int(vI.x + 0.5);
  float t = vI.y;
  float x = abs(vQ.x);
  float v = 0.0; float c = 0.0;
  if (sorte == 0) {
    float p = smoothstep(t * 0.9, 1.0, vQ.y);
    v = pow(1.0 - x, 1.5) * p; c = pow(1.0 - x, 6.0) * p; v *= 1.0 - t;
  } else if (sorte == 1) {
    float s = floor(vI.z * 50.0 + t * 7.0);
    float d = abs(vQ.x - (zig(vQ.y * 9.0, s) * 1.1 + zig(vQ.y * 23.0, s + 9.0) * 0.45) * sin(vQ.y * 3.14159));
    v = smoothstep(0.5, 0.0, d) * 0.55; c = smoothstep(0.11, 0.0, d);
    v = max(v, c) * (1.0 - t * t);
  } else if (sorte == 2) {
    float b = 0.75 + 0.25 * sin(vQ.y * 14.0 - vI.z * 6.0 - t * 30.0);
    float l = (1.0 - t) * min(1.0, t * 10.0);
    v = pow(max(0.0, 1.0 - x / max(0.02, l)), 1.2) * b * (1.0 - vQ.y * vQ.y); c = pow(max(0.0, 1.0 - x * 2.2 / max(0.02, l)), 2.0);
    c *= 1.0 - vQ.y;
  } else {
    float tete = t * 1.6;
    float p = smoothstep(tete - 0.95, tete, vQ.y) * step(vQ.y, tete);
    float e = sin(vQ.y * 3.14159);
    v = smoothstep(0.0, 0.25, e - x) * p; c = smoothstep(0.35, 0.75, e - abs(vQ.x - 0.25)) * p;
    v *= 1.0 - smoothstep(0.55, 1.0, t);
  }
  float a = clamp(v, 0.0, 1.0) * vC.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(voile(vC.rgb * 1.7 + vec3(1.1) * clamp(c, 0.0, 1.0), vP) * a, a * 0.12);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const MAX = 140;

export class Faisceaux {
  readonly mesh: Mesh;
  private liste: (Faisceau & { age: number; graine: number })[] = [];
  private readonly geometrie = new InstancedBufferGeometry();
  private readonly attributs: InstancedBufferAttribute[];
  private readonly c = new Color();

  constructor() {
    const plan = new PlaneGeometry(1, 1, 1, 16);
    this.geometrie.index = plan.index;
    this.geometrie.setAttribute('position', plan.getAttribute('position'));
    this.attributs = (
      [
        ['aDe', 4],
        ['aVers', 4],
        ['aCouleur', 4],
        ['aInfo', 3],
      ] as const
    ).map(([nom, n]) => {
      const a = new InstancedBufferAttribute(new Float32Array(MAX * n), n);
      a.setUsage(DynamicDrawUsage);
      this.geometrie.setAttribute(nom, a);
      return a;
    });
    this.mesh = new Mesh(
      this.geometrie,
      new ShaderMaterial({
        vertexShader: SOMMETS,
        fragmentShader: FRAGMENTS,
        uniforms: { ...UNIFORMES },
        transparent: true,
        depthWrite: false,
        side: 2,
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: OneMinusSrcAlphaFactor,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
  }

  ajoute(f: Faisceau): void {
    if (this.liste.length < MAX) this.liste.push({ ...f, age: 0, graine: Math.random() });
  }

  tour(dt: number): void {
    for (const f of this.liste) f.age += dt;
    this.liste = this.liste.filter((f) => f.age < f.duree);
    const [de, vers, couleur, info] = this.attributs;
    this.liste.forEach((f, i) => {
      de?.setXYZW(i, f.de[0], f.de[1], f.de[2], f.largeur);
      vers?.setXYZW(i, f.a[0], f.a[1], f.a[2], f.courbe ?? 0);
      const c = this.c.set(f.couleur);
      couleur?.setXYZW(i, c.r, c.g, c.b, f.opacite ?? 1);
      info?.setXYZ(i, SORTES.indexOf(f.sorte), f.age / f.duree, f.graine);
    });
    this.geometrie.instanceCount = this.liste.length;
    this.mesh.visible = this.liste.length > 0;
    for (const a of this.attributs) a.needsUpdate = true;
  }
}
