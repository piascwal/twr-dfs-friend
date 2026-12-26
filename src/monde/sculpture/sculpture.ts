/* Une sculpture : des formes posées dans l'ordre, chacune attachée à un os, avec sa couleur et sa matière.
   On ajoute, on creuse, ou on peint seulement la surface. Le maillage se fait dans maillage.ts. */
import { Color } from 'three';
import { MOTIFS, type Motif } from '../motifs';
import type { TraitsVisage } from '../traits-visage';
import { osMiroir } from './os';
import { anneau, bloc, cristal, disque, ellipse, evide, membre, type Forme, type V3 } from './formes';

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
  /** Aussi de l'autre côté (os droit au lieu de gauche). */
  miroir?: boolean;
  mode?: 'ajoute' | 'creuse' | 'peint';
  matiere?: keyof typeof MATIERES;
  rot?: V3;
  /** Motif dessiné sur la surface, avec sa seconde teinte. */
  motif?: { genre: Motif; teinte: number };
  /** Évide la forme : une boule (centre, rayons) ou un bloc arrondi. */
  sans?: { c: V3; r: V3; bloc?: boolean };
  /** Peint à plat sur la poitrine, comme un imprimé : la profondeur ne compte pas. */
  imprime?: boolean;
  /** Suit son os sans se plier aux articulations (armures, armes). */
  rigide?: boolean;
}

export interface Trait {
  forme: Forme;
  os: number;
  couleur: readonly [number, number, number];
  equipe: boolean;
  matiere: Matiere;
  /** Numéro du motif et sa seconde teinte (racine carrée, pour garder les sombres). */
  motif: readonly [number, number, number, number];
  fond: number;
  mode: 'ajoute' | 'creuse' | 'peint';
  rigide: boolean;
}

/** La même forme, étirée à l'infini vers l'avant du corps. */
const aPlat = (f: Forme): Forme => ({
  centre: f.centre,
  portee: f.portee + 0.12,
  distance: (x, y, z) => (z > 0.03 ? f.distance(x, y, f.centre[2]) : 1),
});

/** Déplace et met à l'échelle ce qu'on sculpte : le point `de` arrive en `vers`. */
export interface Cadre {
  de: V3;
  vers: V3;
  taille: number;
}

function place(f: Forme, { de, vers, taille }: Cadre): Forme {
  const va = (v: number, a: 0 | 1 | 2): number => (v - de[a]) * taille + vers[a];
  const vient = (v: number, a: 0 | 1 | 2): number => (v - vers[a]) / taille + de[a];
  return {
    centre: [va(f.centre[0], 0), va(f.centre[1], 1), va(f.centre[2], 2)],
    portee: f.portee * taille,
    distance: (x, y, z) => f.distance(vient(x, 0), vient(y, 1), vient(z, 2)) * taille,
  };
}

const enMiroir = (v: V3): V3 => [-v[0], v[1], v[2]];
const tourneMiroir = (r: V3 | undefined): V3 | undefined => (r ? [r[0], -r[1], -r[2]] : undefined);

export class Sculpture {
  readonly traits: Trait[] = [];
  /** Traits peints sur le visage, s'il y en a un. */
  visage?: TraitsVisage;
  private readonly tampon = new Color();
  private cadre: ((os: number) => Cadre) | null = null;

  /** Personnage ou créature : dessiné en aplats, cerné d'un trait d'encre. */
  readonly encre: boolean;

  /** `symetrique` : l'os droit qui répond à un os gauche (créatures seulement). */
  constructor(private readonly symetrique: (os: number) => number = (o) => o) {
    this.encre = symetrique === osMiroir;
  }

  /** Sculpte `f` dans un autre repère (une arme conçue pour un corps plus grand). */
  dansCadre(cadre: (os: number) => Cadre, f: () => void): this {
    this.cadre = cadre;
    f();
    this.cadre = null;
    return this;
  }

  private pose(
    fabrique: (m: (v: V3) => V3, rot: V3 | undefined) => Forme,
    os: number,
    c: Teinte,
    o: Options,
  ): this {
    const taille = (brute: Forme, m: (v: V3) => V3): Forme => {
      const f = o.imprime ? aPlat(brute) : brute;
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
    const t = this.tampon.set(o.motif?.teinte ?? 0);
    const motif = [
      MOTIFS[o.motif?.genre ?? 'aucun'] / 255,
      Math.sqrt(t.r),
      Math.sqrt(t.g),
      Math.sqrt(t.b),
    ] as const;
    t.set(c === 'equipe' ? 0xffffff : c);
    this.traits.push({
      forme: this.cadre ? place(forme, this.cadre(os)) : forme,
      os,
      couleur: [t.r, t.g, t.b],
      motif,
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

  cristal(os: number, c: V3, r: V3, teinte: Teinte, o: Options = {}): this {
    return this.pose((m, rot) => cristal(m(c), r, rot), os, teinte, { matiere: 'lueur', rigide: true, ...o });
  }
}
