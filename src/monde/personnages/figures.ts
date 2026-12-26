/* Les figures : tous les personnages qui partagent une image, dessinés d'un seul coup. Chacune se tient
   debout sur la carte, face à nous ; derrière un arbre ou un mur, on devine sa silhouette. */
import {
  CustomBlending,
  DynamicDrawUsage,
  GreaterDepth,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  ShaderMaterial,
  type Texture,
} from 'three';
import { uniformesAxes } from '../peint/programmes';
import { COS, LOIN, PRES, SIN, type Axes } from '../projection';
import type { Animation } from './planches';

/** Ce qu'on fait de la teinte : rien, peindre le blanc pur (tissu d'équipe), couler dans l'or, tout teindre. */
export const PEINTURES = { aucune: 0, equipe: 1, or: 2, tout: 3 } as const;

export interface Figure {
  x: number;
  y: number;
  /** Hauteur des pieds. */
  z: number;
  /** Hauteur d'un personnage debout, en mètres d'écran. */
  taille: number;
  image: number;
  /** Regarde vers la gauche de l'écran. */
  gauche?: boolean;
  teinte?: readonly [number, number, number];
  peinture?: number;
  eclair?: number;
  opacite?: number;
  /** Élan d'un coup : le corps se jette en avant (0 à 1). */
  elan?: number;
  /** Couché au sol (ombres). */
  plat?: boolean;
}

const f = (v: number): string => v.toFixed(6);

const SOMMETS = /* glsl */ `
attribute vec4 aPied;    // x, hauteur, y, à plat
attribute vec4 aTaille;  // largeur (négative : miroir), hauteur, pied, élan
attribute vec4 aCase;
attribute vec4 aTeinte;  // couleur, peinture
attribute vec2 aEtat;    // éclair, opacité
uniform vec2 uDroite;
uniform vec2 uDevant;
varying vec2 vUv;
varying vec4 vTeinte;
varying vec2 vEtat;
void main() {
  float y = uv.y * aTaille.y - aTaille.z;
  float x = position.x * aTaille.x + aTaille.w * sign(aTaille.x) * (0.18 * aTaille.y + 0.2 * y);
  vec3 haut = mix(vec3(0.0, ${f(1 / COS)}, 0.0), vec3(uDevant.x, 0.0, uDevant.y) * ${f(1 / SIN)}, aPied.w);
  vec3 p = aPied.xyz + vec3(uDroite.x, 0.0, uDroite.y) * x + haut * y;
  vUv = aCase.xy + vec2(uv.x, 1.0 - uv.y) * aCase.zw;
  vTeinte = aTeinte;
  vEtat = aEtat;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  gl_Position.z -= ${f((2 * 0.55) / (LOIN - PRES))};
}`;

const FRAGMENTS = /* glsl */ `
uniform sampler2D uImage;
uniform float uCache;
varying vec2 vUv;
varying vec4 vTeinte;
varying vec2 vEtat;
void main() {
  vec4 t = texture2D(uImage, vUv);
  if (t.a < 0.06) discard;
  vec3 c = t.rgb / t.a;
  float haut = max(c.r, max(c.g, c.b));
  float ecart = haut - min(c.r, min(c.g, c.b));
  if (vTeinte.a > 2.5) c *= vTeinte.rgb;
  else if (vTeinte.a > 1.5) c = vec3(1.0, 0.76, 0.33) * (0.22 + 1.05 * dot(c, vec3(0.35, 0.5, 0.15)));
  else if (vTeinte.a > 0.5) c = mix(c, vTeinte.rgb * (0.5 + 0.5 * haut), smoothstep(0.74, 0.82, haut) * (1.0 - smoothstep(0.09, 0.13, ecart)));
  c = mix(c, vec3(1.0), vEtat.x);
  float a = t.a * vEtat.y;
  if (uCache > 0.5) { c = mix(c * 0.5, vTeinte.rgb, 0.45); a *= 0.5; }
  gl_FragColor = vec4(c * a, a);
}`;

const NOMS = ['aPied', 'aTaille', 'aCase', 'aTeinte', 'aEtat'] as const;
const BLANC = [1, 1, 1] as const;

class Lot {
  readonly meshs: Mesh[] = [];
  private readonly geometrie = new InstancedBufferGeometry();
  private readonly attributs: InstancedBufferAttribute[];
  n = 0;

  constructor(
    image: Texture,
    axes: ReturnType<typeof uniformesAxes>,
    private readonly max: number,
    sol: boolean,
  ) {
    const plan = new PlaneGeometry(1, 1);
    this.geometrie.index = plan.index;
    for (const nom of ['position', 'uv']) this.geometrie.setAttribute(nom, plan.getAttribute(nom));
    this.attributs = NOMS.map((nom) => {
      const taille = nom === 'aEtat' ? 2 : 4;
      const a = new InstancedBufferAttribute(new Float32Array(max * taille), taille);
      a.setUsage(DynamicDrawUsage);
      this.geometrie.setAttribute(nom, a);
      return a;
    });
    const passe = (cache: boolean): void => {
      const m = new Mesh(
        this.geometrie,
        new ShaderMaterial({
          vertexShader: SOMMETS,
          fragmentShader: FRAGMENTS,
          uniforms: { ...axes, uImage: { value: image }, uCache: { value: cache ? 1 : 0 } },
          transparent: true,
          depthWrite: !sol && !cache,
          ...(cache ? { depthFunc: GreaterDepth } : {}),
          side: 2,
          blending: CustomBlending,
          blendSrc: OneFactor,
          blendDst: OneMinusSrcAlphaFactor,
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = sol ? 0 : cache ? 2 : 3;
      this.meshs.push(m);
    };
    if (!sol) passe(true);
    passe(false);
  }

  ajoute(a: Animation, g: Figure): void {
    if (this.n >= this.max) return;
    const i = this.n++;
    const [pied, taille, kase, teinte, etat] = this.attributs as [InstancedBufferAttribute, InstancedBufferAttribute, InstancedBufferAttribute, InstancedBufferAttribute, InstancedBufferAttribute]; // prettier-ignore
    const rang = a.debut + g.image;
    pied.setXYZW(i, g.x, g.z, g.y, g.plat ? 1 : 0);
    const l = a.largeur * g.taille * (g.gauche ? -1 : 1);
    taille.setXYZW(i, l, a.hauteur * g.taille, a.pied * g.taille, g.elan ?? 0);
    kase.setXYZW(i, a.u + (rang % a.parLigne) * a.du, a.v + Math.floor(rang / a.parLigne) * a.dv, a.du, a.dv);
    const [r, v, b] = g.teinte ?? BLANC;
    teinte.setXYZW(i, r, v, b, g.peinture ?? 0);
    etat.setXY(i, g.eclair ?? 0, g.opacite ?? 1);
  }

  finit(): void {
    this.geometrie.instanceCount = this.n;
    for (const m of this.meshs) m.visible = this.n > 0;
    if (!this.n) return;
    for (const a of this.attributs) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.n * a.itemSize);
      a.needsUpdate = true;
    }
  }
}

export class Figures {
  readonly groupe = new Group();
  private readonly lots = new Map<Texture, Lot>();
  private readonly axes: ReturnType<typeof uniformesAxes>;

  constructor(axes: Axes) {
    this.axes = uniformesAxes(axes);
  }

  /** Annonce une image d'avance ; `sol` : ce qui se couche au sol passe sous les personnages. */
  declare(image: Texture, max = 120, sol = false): void {
    if (this.lots.has(image)) return;
    const lot = new Lot(image, this.axes, max, sol);
    this.lots.set(image, lot);
    this.groupe.add(...lot.meshs);
  }

  commence(): void {
    for (const l of this.lots.values()) l.n = 0;
  }

  montre(a: Animation, g: Figure): void {
    this.declare(a.image);
    this.lots.get(a.image)?.ajoute(a, g);
  }

  finit(): void {
    for (const l of this.lots.values()) l.finit();
  }

  libere(): void {
    for (const [image, l] of this.lots) {
      image.dispose();
      for (const m of l.meshs) (m.material as ShaderMaterial).dispose();
    }
    this.lots.clear();
  }
}
