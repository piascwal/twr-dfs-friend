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
import type { Axes } from '../projection';
import type { Animation } from './planches';
import { FRAGMENTS, SOMMETS } from './programmes';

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
  /** Demi-tour (0 à π, prioritaire sur `gauche`), étirement en hauteur, penché vers l'avant. */
  tour?: number;
  etirement?: number;
  penche?: number;
  /** En relief seulement : liseré lumineux et lueur voisine. */
  contour?: { teinte: readonly [number, number, number]; force: number };
  lampe?: Lampe | null;
}

/** Une lueur qui éclaire un personnage : couleur (déjà à sa force) et direction d'où elle vient à l'écran. */
export interface Lampe {
  teinte: readonly [number, number, number];
  angle: number;
}

/** Comment une image se dessine : au sol sous les personnages, debout, debout en relief, ou en ombre portée. */
export type Rendu = 'sol' | 'debout' | 'relief' | 'ombre';

const TAILLES = {
  aPied: 4,
  aTaille: 4,
  aCase: 4,
  aTeinte: 4,
  aEtat: 2,
  aAllure: 4,
  aContour: 4,
  aLampe: 4,
} as const;
type Nom = keyof typeof TAILLES;
const DU_RELIEF: readonly Nom[] = ['aContour', 'aLampe'];
/** Sur la tranche, une feuille garde un peu d'épaisseur. */
const TRANCHE = 0.1;
const BLANC = [1, 1, 1] as const;
const NOIR = [0, 0, 0] as const;

class Lot {
  readonly meshs: Mesh[] = [];
  private readonly geometrie = new InstancedBufferGeometry();
  private readonly attributs = {} as Record<Nom, InstancedBufferAttribute>;
  n = 0;

  constructor(
    image: Texture,
    axes: ReturnType<typeof uniformesAxes>,
    private readonly max: number,
    private readonly rendu: Rendu,
  ) {
    const sol = rendu === 'sol' || rendu === 'ombre';
    const plan = new PlaneGeometry(1, 1);
    this.geometrie.index = plan.index;
    for (const nom of ['position', 'uv']) this.geometrie.setAttribute(nom, plan.getAttribute(nom));
    for (const nom of Object.keys(TAILLES) as Nom[]) {
      if (rendu !== 'relief' && DU_RELIEF.includes(nom)) continue;
      const a = new InstancedBufferAttribute(new Float32Array(max * TAILLES[nom]), TAILLES[nom]);
      a.setUsage(DynamicDrawUsage);
      this.geometrie.setAttribute(nom, a);
      this.attributs[nom] = a;
    }
    const passe = (cache: boolean): void => {
      const m = new Mesh(
        this.geometrie,
        new ShaderMaterial({
          vertexShader: SOMMETS,
          fragmentShader: FRAGMENTS,
          uniforms: { ...axes, uImage: { value: image }, uCache: { value: cache ? 1 : 0 } },
          defines: rendu === 'relief' ? { RELIEF: '' } : rendu === 'ombre' ? { OMBRE: '' } : {},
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
    const { aPied, aTaille, aCase, aTeinte, aEtat, aAllure, aContour, aLampe } = this.attributs;
    const rang = a.debut + g.image;
    const pose = this.rendu === 'ombre' ? 2 : g.plat ? 1 : 0;
    aPied.setXYZW(i, g.x, g.z, g.y, pose);
    aTaille.setXYZW(i, a.largeur * g.taille, a.hauteur * g.taille, a.pied * g.taille, g.elan ?? 0);
    aCase.setXYZW(
      i,
      a.u + (rang % a.parLigne) * a.du,
      a.v + Math.floor(rang / a.parLigne) * a.dv,
      a.du,
      a.dv,
    );
    const [r, v, b] = g.teinte ?? BLANC;
    aTeinte.setXYZW(i, r, v, b, g.peinture ?? 0);
    aEtat.setXY(i, g.eclair ?? 0, g.opacite ?? 1);
    const tour = g.tour ?? (g.gauche ? Math.PI : 0);
    const face = Math.cos(tour);
    const cote = Math.max(TRANCHE, Math.abs(face)) * (face < 0 ? -1 : 1);
    aAllure.setXYZW(i, cote, Math.sin(tour), g.etirement ?? 1, g.penche ?? 0);
    if (this.rendu !== 'relief') return;
    aContour.setXYZW(i, ...(g.contour?.teinte ?? BLANC), g.contour?.force ?? 0);
    aLampe.setXYZW(i, ...(g.lampe?.teinte ?? NOIR), g.lampe?.angle ?? 0);
  }

  finit(): void {
    this.geometrie.instanceCount = this.n;
    for (const m of this.meshs) m.visible = this.n > 0;
    if (!this.n) return;
    for (const a of Object.values(this.attributs)) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.n * a.itemSize);
      a.needsUpdate = true;
    }
  }
}

export class Figures {
  readonly groupe = new Group();
  private readonly lots = new Map<Texture, Lot>();
  /** Ombres portées des personnages en relief, tirées de leurs propres images. */
  private readonly ombres = new Map<Texture, Lot>();
  private readonly axes: ReturnType<typeof uniformesAxes>;

  constructor(axes: Axes) {
    this.axes = uniformesAxes(axes);
  }

  /** Annonce une image d'avance ; `sol` passe sous les personnages, `relief` ajoute son ombre portée. */
  declare(image: Texture, max = 120, rendu: Rendu = 'debout'): void {
    if (this.lots.has(image)) return;
    this.ouvre(this.lots, image, max, rendu);
    if (rendu === 'relief') this.ouvre(this.ombres, image, max, 'ombre');
  }

  private ouvre(lots: Map<Texture, Lot>, image: Texture, max: number, rendu: Rendu): void {
    const lot = new Lot(image, this.axes, max, rendu);
    lots.set(image, lot);
    this.groupe.add(...lot.meshs);
  }

  private tous(): Lot[] {
    return [...this.lots.values(), ...this.ombres.values()];
  }

  commence(): void {
    for (const l of this.tous()) l.n = 0;
  }

  montre(a: Animation, g: Figure): void {
    this.declare(a.image);
    this.lots.get(a.image)?.ajoute(a, g);
  }

  /** L'ombre d'un personnage en relief, étendue au sol à l'opposé du soleil. */
  porte(a: Animation, g: Figure): void {
    this.ombres.get(a.image)?.ajoute(a, g);
  }

  finit(): void {
    for (const l of this.tous()) l.finit();
  }

  libere(): void {
    for (const image of this.lots.keys()) image.dispose();
    for (const l of this.tous()) for (const m of l.meshs) (m.material as ShaderMaterial).dispose();
    this.lots.clear();
    this.ombres.clear();
  }
}
