/* Les particules : des milliers de petites images qui volent, tombent et s'éteignent, dessinées d'un seul
   coup. Chacune peut briller (elle ajoute sa lumière) ou couvrir (fumée, feuilles). */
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
import { creeAtlas, MOTIFS, type Motif } from './atlas';

export interface Particule {
  motif: Motif;
  x: number;
  y: number;
  /** Hauteur au-dessus du niveau zéro. */
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  /** Accélération vers le bas (négative : ça monte), et freinage par seconde. */
  poids?: number;
  frein?: number;
  vie: number;
  taille: number;
  /** Taille à la fin de sa vie. */
  fin?: number;
  couleur: number;
  /** Couleur à la fin de sa vie. */
  vers?: number;
  opacite?: number;
  /** 1 : lumière pure, 0 : matière opaque. */
  lumiere?: number;
  angle?: number;
  tourne?: number;
  /** S'étire dans le sens de son vol. */
  etire?: number;
}

const SOMMETS = /* glsl */ `
attribute vec4 aLieu;   // x, y, z, taille
attribute vec4 aTeinte; // rvb, opacité
attribute vec4 aStyle;  // motif, angle, lumière, étirement
attribute vec3 aVol;
varying vec2 vUv;
varying vec4 vTeinte;
varying float vLumiere;
varying vec3 vP;
void main() {
  vec4 c = viewMatrix * vec4(aLieu.xyz, 1.0);
  vec2 q = position.xy;
  float a = aStyle.y;
  if (aStyle.w > 0.0) {
    vec2 d = (viewMatrix * vec4(aVol, 0.0)).xy;
    a = atan(d.y, d.x) - 1.5708;
    q.y *= 1.0 + aStyle.w * length(d);
  }
  q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
  c.xy += q * aLieu.w;
  gl_Position = projectionMatrix * c;
  vec2 m = vec2(mod(aStyle.x, 4.0), floor(aStyle.x / 4.0));
  vUv = (m + vec2(position.x + 0.5, 0.5 - position.y)) / 4.0;
  vTeinte = aTeinte;
  vLumiere = aStyle.z;
  vP = aLieu.xyz;
}`;

const FRAGMENTS = /* glsl */ `
uniform sampler2D uAtlas;
varying vec2 vUv;
varying vec4 vTeinte;
varying float vLumiere;
varying vec3 vP;
${GLSL_BRUME}
void main() {
  vec4 t = texture2D(uAtlas, vUv);
  float a = t.a * vTeinte.a;
  if (a < 0.004) discard;
  vec3 c = vTeinte.rgb * t.rgb * (1.0 + vLumiere * 1.1) + vLumiere * pow(t.a, 4.0) * 0.45;
  gl_FragColor = vec4(voile(c, vP) * a, a * (1.0 - vLumiere * 0.92));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const MAX = 2600;
/** Nombres gardés par particule. */
const N = 22;

export class Particules {
  readonly mesh: Mesh;
  private readonly d = new Float32Array(MAX * N);
  private n = 0;
  private readonly attributs: Record<'aLieu' | 'aTeinte' | 'aStyle' | 'aVol', InstancedBufferAttribute>;
  private readonly geometrie = new InstancedBufferGeometry();
  private readonly a = new Color();
  private readonly b = new Color();

  constructor() {
    const plan = new PlaneGeometry(1, 1);
    this.geometrie.index = plan.index;
    this.geometrie.setAttribute('position', plan.getAttribute('position'));
    const cree = (nom: string, taille: number): InstancedBufferAttribute => {
      const a = new InstancedBufferAttribute(new Float32Array(MAX * taille), taille);
      a.setUsage(DynamicDrawUsage);
      this.geometrie.setAttribute(nom, a);
      return a;
    };
    this.attributs = {
      aLieu: cree('aLieu', 4),
      aTeinte: cree('aTeinte', 4),
      aStyle: cree('aStyle', 4),
      aVol: cree('aVol', 3),
    };
    this.mesh = new Mesh(
      this.geometrie,
      new ShaderMaterial({
        vertexShader: SOMMETS,
        fragmentShader: FRAGMENTS,
        uniforms: { ...UNIFORMES, uAtlas: { value: creeAtlas() } },
        transparent: true,
        depthWrite: false,
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: OneMinusSrcAlphaFactor,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
  }

  ajoute(p: Particule): void {
    if (this.n >= MAX) return;
    const a = this.a.set(p.couleur);
    const b = this.b.set(p.vers ?? p.couleur);
    this.d.set(
      [
        p.x, p.z, p.y, p.vx ?? 0, p.vz ?? 0, p.vy ?? 0, p.poids ?? 0, p.frein ?? 0, p.vie, p.vie,
        p.taille, p.fin ?? 0, a.r, a.g, a.b, b.r, b.g, b.b,
        p.opacite ?? 1, p.lumiere ?? 1, p.angle ?? Math.random() * 6.28, p.tourne ?? 0,
      ], // prettier-ignore
      this.n * N,
    );
    this.attributs.aStyle.setX(this.n, MOTIFS.indexOf(p.motif));
    this.attributs.aStyle.setW(this.n, p.etire ?? 0);
    this.n++;
  }

  /** Fait vieillir et avancer tout le monde ; la dernière prend la place des mortes. */
  tour(dt: number): void {
    const { d } = this;
    const v = (k: number): number => d[k] ?? 0;
    const { aStyle } = this.attributs;
    for (let i = 0; i < this.n; i++) {
      const o = i * N;
      d[o + 8] = v(o + 8) - dt;
      if (v(o + 8) <= 0) {
        this.n--;
        d.copyWithin(o, this.n * N, this.n * N + N);
        aStyle.setX(i, aStyle.getX(this.n));
        aStyle.setW(i, aStyle.getW(this.n));
        i--;
        continue;
      }
      const f = Math.exp(-v(o + 7) * dt);
      d[o + 3] = v(o + 3) * f;
      d[o + 4] = (v(o + 4) - v(o + 6) * dt) * f;
      d[o + 5] = v(o + 5) * f;
      for (let k = 0; k < 3; k++) d[o + k] = v(o + k) + v(o + 3 + k) * dt;
      d[o + 20] = v(o + 20) + v(o + 21) * dt;
      this.ecris(i, o);
    }
    this.geometrie.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    for (const a of Object.values(this.attributs)) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.n * a.itemSize);
      a.needsUpdate = true;
    }
  }

  private ecris(i: number, o: number): void {
    const { d, attributs: a } = this;
    const v = (k: number): number => d[o + k] ?? 0;
    const t = 1 - v(8) / v(9);
    const doux = 1 - (1 - t) * (1 - t);
    a.aLieu.setXYZW(i, v(0), v(1), v(2), v(10) + (v(11) - v(10)) * doux);
    const mele = (k: number): number => v(12 + k) + (v(15 + k) - v(12 + k)) * t;
    a.aTeinte.setXYZW(i, mele(0), mele(1), mele(2), v(18) * Math.min(1, t * 12) * Math.min(1, (1 - t) * 2.2));
    a.aStyle.setY(i, v(20));
    a.aStyle.setZ(i, v(19));
    a.aVol.setXYZ(i, v(3), v(4), v(5));
  }
}
