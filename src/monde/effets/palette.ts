/* Ce qui dessine les effets, et les briques de base (gerbes, marques, ondes) ; les autres sont dans
   briques-ciel.ts et briques-elan.ts. Chaque capacité en assemble quelques-unes avec les couleurs et les motifs de son héros (voir recettes.ts). */
import { hauteurMarche } from '../relief';
import type { Vec } from '../../simulation/types';
import type { Motif } from './atlas';
import { Faisceaux } from './faisceaux';
import { Marques, type FormeMarque } from './marques';
import { Particules } from './particules';
import { Solides } from './solides';

export interface Theme {
  /** Couleur forte, couleur seconde et couleur claire. */
  forte: number;
  seconde: number;
  claire: number;
  /** Motifs des particules : le principal et l'autre. */
  motif: Motif;
  autre: Motif;
}

/** Ce que reçoit chaque brique : où, sur quel rayon, et d'où l'on vient. */
export interface Scene {
  pos: Vec;
  rayon: number;
  depart: Vec;
  theme: Theme;
}

export type Brique = (e: Effets, s: Scene) => void;

const { random, cos, sin, PI, sqrt } = Math;
export const entre = (a: number, b: number): number => a + random() * (b - a);
export const dans = (c: Vec, r: number): Vec => {
  const a = random() * PI * 2;
  const d = sqrt(random()) * r;
  return { x: c.x + cos(a) * d, y: c.y + sin(a) * d };
};

export class Effets {
  readonly particules = new Particules();
  readonly marques = new Marques();
  readonly faisceaux = new Faisceaux();
  readonly solides = new Solides();
  private readonly retards: { dans: number; joue: () => void }[] = [];

  /** Joue quelque chose un peu plus tard (secondes). */
  apres(delai: number, joue: () => void): void {
    this.retards.push({ dans: delai, joue });
  }

  tour(dt: number, temps: number): void {
    for (const r of this.retards) r.dans -= dt;
    for (let i = this.retards.length - 1; i >= 0; i--)
      if ((this.retards[i]?.dans ?? 1) <= 0) this.retards.splice(i, 1)[0]?.joue();
    this.particules.tour(dt);
    this.marques.tour(dt, temps);
    this.faisceaux.tour(dt);
    this.solides.tour(dt);
  }
}

/** Gerbe : ça jaillit du sol dans toutes les directions. */
export const gerbe =
  (n: number, vitesse: number, quoi: 'motif' | 'autre' | Motif = 'motif', haut = 1): Brique =>
  (e, { pos, rayon, theme: t }) => {
    const motif = quoi === 'motif' ? t.motif : quoi === 'autre' ? t.autre : quoi;
    const z = hauteurMarche(pos.x, pos.y) + 0.5;
    for (let i = 0; i < n; i++) {
      const a = random() * PI * 2;
      const v = vitesse * entre(0.45, 1.1) * (0.6 + rayon * 0.12);
      e.particules.ajoute({
        motif,
        ...dans(pos, rayon * 0.15),
        z,
        vx: cos(a) * v,
        vy: sin(a) * v,
        vz: entre(2.5, 8) * haut,
        poids: 13,
        frein: 1.6,
        vie: entre(0.45, 1),
        taille: entre(0.35, 0.75),
        fin: 0.08,
        couleur: random() < 0.5 ? t.forte : t.claire,
        vers: t.seconde,
        tourne: entre(-7, 7),
        etire: motif === 'etincelle' || motif === 'trait' ? 0.05 : 0,
      });
    }
  };

export const marque =
  (forme: FormeMarque, duree = 0.8, part = 1, delai = 0): Brique =>
  (e, { pos, rayon, theme: t }) => {
    const joue = (): void =>
      e.marques.ajoute({
        forme,
        ...pos,
        rayon: rayon * part,
        couleur: t.forte,
        coeur: t.claire,
        duree,
        angle: random() * 6,
      });
    if (delai) e.apres(delai, joue);
    else joue();
  };

/** Marque sombre qui reste un moment au sol. */
export const trace =
  (forme: 'brulure' | 'fissures', duree = 3): Brique =>
  (e, { pos, rayon, theme: t }) => {
    e.marques.ajoute({
      forme,
      ...pos,
      rayon: rayon * 0.95,
      couleur: 0x140f12,
      coeur: t.forte,
      duree,
      lumiere: 0.12,
      opacite: 0.8,
      angle: random() * 6,
    });
  };

/** Onde de choc : anneau, poussière chassée et éclair au centre. */
export const choc =
  (delai = 0): Brique =>
  (e, s) => {
    const { pos, rayon, theme: t } = s;
    const joue = (): void => {
      marque('onde', 0.6)(e, s);
      e.marques.ajoute({
        forme: 'lueur',
        ...pos,
        rayon: rayon * 1.1,
        couleur: t.forte,
        duree: 0.5,
        opacite: 0.5,
      });
      const z = hauteurMarche(pos.x, pos.y);
      e.particules.ajoute({
        motif: 'lueur',
        ...pos,
        z: z + 1,
        vie: 0.2,
        taille: rayon * 0.8,
        fin: rayon * 1.2,
        couleur: t.forte,
        opacite: 0.4,
      });
      const n = Math.round(9 + rayon * 3.5);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2 + random() * 0.3;
        e.particules.ajoute({
          motif: 'fumee',
          x: pos.x + cos(a) * rayon * 0.35,
          y: pos.y + sin(a) * rayon * 0.35,
          z: z + 0.35,
          vx: cos(a) * rayon * 2.6,
          vy: sin(a) * rayon * 2.6,
          vz: entre(0.3, 1.4),
          frein: 3.6,
          vie: entre(0.6, 1.1),
          taille: 0.9,
          fin: 2.1,
          couleur: 0xc9b596,
          vers: 0x8d7f70,
          opacite: 0.5,
          lumiere: 0.05,
          tourne: entre(-1, 1),
        });
      }
    };
    if (delai) e.apres(delai, joue);
    else joue();
  };
