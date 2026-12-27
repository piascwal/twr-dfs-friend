/* Une sculpture : des formes posées dans l'ordre, chacune attachée à un os, avec sa couleur et sa matière.
   On ajoute, on creuse, ou on peint seulement la surface. Le maillage se fait dans maillage.ts. */
import { Color } from 'three';
import {
  anneau,
  bloc,
  cristal,
  disque,
  ellipse,
  evide,
  membre,
  triangle,
  type Forme,
  type V3,
} from './formes';

/** Couleur d'une forme : code hexadécimal, ou la couleur de l'équipe. */
export type Teinte = number | 'equipe';

export interface Matiere {
  metal: number;
  rugosite: number;
  /** Lumière propre (cristaux, runes). */
  lueur: number;
}

export const MATIERES: Record<string, Matiere> = {
  tissu: { metal: 0, rugosite: 0.85, lueur: 0 },
  peau: { metal: 0, rugosite: 0.62, lueur: 0 },
  /** Cheveux et barbe des figurines : mats, en gros volumes. */
  poil: { metal: 0, rugosite: 0.7, lueur: 0 },
  cheveux: { metal: 0, rugosite: 0.5, lueur: 0 },
  cuir: { metal: 0.05, rugosite: 0.55, lueur: 0 },
  metal: { metal: 0.9, rugosite: 0.32, lueur: 0 },
  pierre: { metal: 0, rugosite: 0.9, lueur: 0 },
  laque: { metal: 0.2, rugosite: 0.25, lueur: 0 },
  lueur: { metal: 0, rugosite: 0.4, lueur: 1 },
};

export interface Options {
  /** Fondu avec ce qui précède, en mètres (0 : arête franche). */
  fond?: number;
  /** Aussi de l'autre côté. */
  miroir?: boolean;
  mode?: 'ajoute' | 'creuse' | 'peint';
  matiere?: keyof typeof MATIERES;
  rot?: V3;
  /** Évide la forme : une boule (centre, rayons) ou un bloc arrondi. */
  sans?: { c: V3; r: V3; bloc?: boolean };
  /** Suit son os sans se plier aux articulations (armures, armes). */
  rigide?: boolean;
}

export interface Trait {
  forme: Forme;
  os: number;
  couleur: readonly [number, number, number];
  equipe: boolean;
  matiere: Matiere;
  fond: number;
  mode: 'ajoute' | 'creuse' | 'peint';
  rigide: boolean;
}

const enMiroir = (v: V3): V3 => [-v[0], v[1], v[2]];
const tourneMiroir = (r: V3 | undefined): V3 | undefined => (r ? [r[0], -r[1], -r[2]] : undefined);

export class Sculpture {
  readonly traits: Trait[] = [];
  private readonly tampon = new Color();

  /** `symetrique` : l'os droit qui répond à un os gauche (créatures seulement). */
  constructor(private readonly symetrique: (os: number) => number = (o) => o) {}

  private pose(
    fabrique: (m: (v: V3) => V3, rot: V3 | undefined) => Forme,
    os: number,
    c: Teinte,
    o: Options,
  ): this {
    const taille = (f: Forme, m: (v: V3) => V3): Forme => {
      if (!o.sans) return f;
      const { c: ou, r } = o.sans;
      return evide(f, o.sans.bloc ? bloc(m(ou), r, Math.min(...r) * 0.6) : ellipse(m(ou), r));
    };
    const meme = (v: V3): V3 => v;
    this.ajoute(taille(fabrique(meme, o.rot), meme), os, c, o);
    if (o.miroir)
      this.ajoute(taille(fabrique(enMiroir, tourneMiroir(o.rot)), enMiroir), this.symetrique(os), c, o);
    return this;
  }

  private ajoute(forme: Forme, os: number, c: Teinte, o: Options): void {
    const t = this.tampon.set(c === 'equipe' ? 0xffffff : c);
    this.traits.push({
      forme,
      os,
      couleur: [t.r, t.g, t.b],
      equipe: c === 'equipe',
      matiere: MATIERES[o.matiere ?? 'tissu'] as Matiere,
      fond: o.fond ?? 0,
      mode: o.mode ?? 'ajoute',
      rigide: o.rigide ?? false,
    });
  }

  boule(os: number, c: V3, r: V3 | number, teinte: Teinte, o: Options = {}): this {
    const rayons: V3 = typeof r === 'number' ? [r, r, r] : r;
    return this.pose((m, rot) => ellipse(m(c), rayons, rot), os, teinte, o);
  }

  membre(os: number, a: V3, b: V3, ra: number, rb: number, teinte: Teinte, o: Options = {}): this {
    return this.pose((m) => membre(m(a), m(b), ra, rb), os, teinte, o);
  }

  /** Suite de membres reliés : mèches, cornes, tentacules. */
  ruban(os: number, points: readonly V3[], ra: number, rb: number, teinte: Teinte, o: Options = {}): this {
    const n = points.length - 1;
    const r = (i: number): number => ra + ((rb - ra) * i) / n;
    for (let i = 0; i < n; i++)
      this.membre(os, points[i] as V3, points[i + 1] as V3, r(i), r(i + 1), teinte, {
        ...o,
        fond: i ? 0.01 : (o.fond ?? 0),
      });
    return this;
  }

  bloc(os: number, c: V3, demi: V3, arrondi: number, teinte: Teinte, o: Options = {}): this {
    return this.pose((m, rot) => bloc(m(c), demi, arrondi, rot), os, teinte, { rigide: true, ...o });
  }

  disque(os: number, c: V3, bas: number, haut: number, demi: number, teinte: Teinte, o: Options = {}): this {
    const arrondi = Math.min(0.015, demi * 0.5);
    return this.pose((m, rot) => disque(m(c), bas, haut, demi, arrondi, rot), os, teinte, o);
  }

  anneau(
    os: number,
    c: V3,
    rayon: number,
    tube: number,
    teinte: Teinte,
    o: Options & { plat?: number } = {},
  ): this {
    return this.pose((m, rot) => anneau(m(c), rayon, tube, rot, o.plat), os, teinte, o);
  }

  /** Peau tendue entre trois points (ailes). */
  peau(os: number, a: V3, b: V3, c: V3, epais: number, teinte: Teinte, o: Options = {}): this {
    return this.pose((m) => triangle(m(a), m(b), m(c), epais), os, teinte, o);
  }

  cristal(os: number, c: V3, r: V3, teinte: Teinte, o: Options = {}): this {
    return this.pose((m, rot) => cristal(m(c), r, rot), os, teinte, { matiere: 'lueur', rigide: true, ...o });
  }
}
