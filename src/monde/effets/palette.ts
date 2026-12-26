/* Les briques des effets : gerbes, ondes, colonnes, pluies, tourbillons, foudre, sillages… Chaque capacité
   en assemble quelques-unes avec les couleurs et les motifs de son héros (voir recettes.ts). */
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

const { random, cos, sin, PI, sqrt, hypot, atan2 } = Math;
const entre = (a: number, b: number): number => a + random() * (b - a);
const dans = (c: Vec, r: number): Vec => {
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

/** Colonne(s) de lumière qui montent vers le ciel. */
export const colonne =
  (n = 1, haut = 9): Brique =>
  (e, { pos, rayon, theme: t }) => {
    for (let i = 0; i < n; i++) {
      const p = n === 1 ? pos : dans(pos, rayon * 0.9);
      const z = hauteurMarche(p.x, p.y);
      e.apres(i * 0.06, () => {
        e.faisceaux.ajoute({
          sorte: 'colonne',
          de: [p.x, z, p.y],
          a: [p.x, z + haut, p.y],
          largeur: (n === 1 ? rayon * 0.5 : 0.7) + 0.3,
          couleur: i % 3 === 1 ? t.seconde : t.forte,
          duree: 0.85,
          opacite: n === 1 ? 0.45 : 0.6,
        });
        for (let k = 0; k < 8; k++)
          e.particules.ajoute({
            motif: 'trait',
            ...dans(p, 0.6 + (n === 1 ? rayon * 0.4 : 0.2)),
            z: z + entre(0, 1),
            vz: entre(4, 11),
            vie: entre(0.4, 0.9),
            taille: entre(0.3, 0.6),
            couleur: t.claire,
            vers: t.forte,
            etire: 0.12,
          });
      });
    }
  };

/** Pluie : des projectiles tombent du ciel sur toute la zone. */
export const pluie =
  (n: number, taille = 0.8, quoi: 'motif' | 'autre' = 'motif'): Brique =>
  (e, { pos, rayon, theme: t }) => {
    for (let i = 0; i < n; i++) {
      const p = dans(pos, rayon * 0.95);
      const z = hauteurMarche(p.x, p.y);
      e.apres(random() * 0.55, () => {
        const chute = 0.34;
        e.particules.ajoute({
          motif: t[quoi],
          x: p.x - 1.6,
          y: p.y - 1.2,
          z: z + 7,
          vx: 1.6 / chute,
          vy: 1.2 / chute,
          vz: -6.6 / chute,
          vie: chute,
          taille,
          fin: taille,
          couleur: t.claire,
          vers: t.forte,
          tourne: 9,
        });
        e.faisceaux.ajoute({
          sorte: 'trainee',
          de: [p.x - 1.6, z + 7, p.y - 1.2],
          a: [p.x, z + 0.3, p.y],
          largeur: taille * 0.4,
          couleur: t.forte,
          duree: chute * 1.3,
          opacite: 0.7,
        });
        e.apres(chute, () => {
          e.marques.ajoute({
            forme: 'onde',
            ...p,
            rayon: 1.1,
            couleur: t.forte,
            coeur: t.claire,
            duree: 0.4,
          });
          gerbe(4, 2.4, quoi, 0.7)(e, { pos: p, rayon: 1, depart: p, theme: t });
        });
      });
    }
  };

/** Tourbillon : les particules tournent en montant. */
export const tourbillon =
  (n: number, quoi: 'motif' | 'autre' = 'motif'): Brique =>
  (e, { pos, rayon, theme: t }) => {
    e.marques.ajoute({ forme: 'spirale', ...pos, rayon, couleur: t.forte, coeur: t.claire, duree: 0.9 });
    for (let i = 0; i < n; i++) {
      const a = random() * PI * 2;
      const r = rayon * entre(0.3, 0.95);
      const v = entre(5, 9);
      e.apres(random() * 0.3, () =>
        e.particules.ajoute({
          motif: t[quoi],
          x: pos.x + cos(a) * r,
          y: pos.y + sin(a) * r,
          z: hauteurMarche(pos.x, pos.y) + entre(0.2, 1.4),
          vx: -sin(a) * v - cos(a) * 2,
          vy: cos(a) * v - sin(a) * 2,
          vz: entre(1, 4),
          frein: 1.1,
          vie: entre(0.6, 1.1),
          taille: entre(0.4, 0.8),
          fin: 0.2,
          couleur: random() < 0.6 ? t.forte : t.claire,
          vers: t.seconde,
          tourne: entre(-8, 8),
        }),
      );
    }
  };

/** Cristaux ou rochers qui percent le sol, en couronne. */
export const surgit =
  (modele: 'pic' | 'roc', n: number, part = 0.72, taille = 1): Brique =>
  (e, { pos, rayon, theme: t }) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2 + random() * 0.4;
      const r = rayon * part * entre(0.75, 1.1);
      const p = { x: pos.x + cos(a) * r, y: pos.y + sin(a) * r };
      e.solides.ajoute({
        modele,
        ...p,
        delai: random() * 0.14,
        duree: entre(0.9, 1.5),
        taille: taille * entre(0.7, 1.15),
        cap: atan2(cos(a), sin(a)),
        couleur: t.forte,
      });
    }
  };

/** La foudre frappe plusieurs points de la zone. */
export const foudre =
  (n: number): Brique =>
  (e, { pos, rayon, theme: t }) => {
    for (let i = 0; i < n; i++) {
      const p = dans(pos, rayon * 0.9);
      const z = hauteurMarche(p.x, p.y);
      e.apres(random() * 0.45, () => {
        e.faisceaux.ajoute({
          sorte: 'eclair',
          de: [p.x + entre(-2, 2), z + 10, p.y + entre(-2, 2)],
          a: [p.x, z, p.y],
          largeur: 1.1,
          couleur: t.forte,
          duree: 0.28,
        });
        e.marques.ajoute({ forme: 'lueur', ...p, rayon: 1.6, couleur: t.claire, duree: 0.35 });
        gerbe(5, 3, 'etincelle')(e, { pos: p, rayon: 1, depart: p, theme: t });
      });
    }
  };

/** Arcs électriques qui partent du centre. */
export const arcs =
  (n: number): Brique =>
  (e, { pos, rayon, theme: t }) => {
    const z = hauteurMarche(pos.x, pos.y) + 1.1;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2 + random() * 0.5;
      e.faisceaux.ajoute({
        sorte: 'eclair',
        de: [pos.x, z, pos.y],
        a: [pos.x + cos(a) * rayon, z - 0.7, pos.y + sin(a) * rayon],
        largeur: 0.6,
        couleur: t.forte,
        duree: entre(0.3, 0.5),
      });
    }
  };

/** Sillage d'une ruée : rubans de lumière et motifs semés du départ à l'arrivée. */
export const sillage =
  (n = 18): Brique =>
  (e, { pos, depart, theme: t }) => {
    const [dx, dy] = [pos.x - depart.x, pos.y - depart.y];
    const l = hypot(dx, dy) || 1;
    const z = hauteurMarche(depart.x, depart.y) + 1;
    for (const [d, h, g] of [
      [-0.45, 0.2, 0.3],
      [0.45, 0.2, 0.3],
      [0, 0.6, 0.85],
    ] as const)
      // prettier-ignore
      e.faisceaux.ajoute({ sorte: 'trainee', de: [depart.x - (dy / l) * d, z + h, depart.y + (dx / l) * d], a: [pos.x - (dy / l) * d, z + h, pos.y + (dx / l) * d], largeur: g, couleur: d ? t.seconde : t.forte, duree: 0.55 });
    e.marques.ajoute({
      forme: 'couloir',
      x: depart.x + dx / 2,
      y: depart.y + dy / 2,
      rayon: 0.9,
      longueur: l,
      angle: atan2(dx, dy),
      couleur: t.forte,
      duree: 0.5,
      opacite: 0.6,
    });
    for (let i = 0; i < n; i++) {
      const k = random();
      e.particules.ajoute({
        motif: i % 3 ? t.motif : t.autre,
        x: depart.x + dx * k + entre(-0.6, 0.6),
        y: depart.y + dy * k + entre(-0.6, 0.6),
        z: z + entre(-0.7, 0.9),
        vx: (dx / l) * entre(0, 4),
        vy: (dy / l) * entre(0, 4),
        vz: entre(0.5, 3),
        poids: 3,
        frein: 2,
        vie: entre(0.4, 0.95),
        taille: entre(0.3, 0.7),
        fin: 0.1,
        couleur: random() < 0.5 ? t.forte : t.claire,
        vers: t.seconde,
        tourne: entre(-6, 6),
      });
    }
  };

/** Grands coups de lame en arc de cercle autour du point. */
export const taillades =
  (n: number, taille = 1): Brique =>
  (e, { pos, rayon, depart, theme: t }) => {
    const face = atan2(pos.y - depart.y, pos.x - depart.x);
    for (let i = 0; i < n; i++) {
      const a = (n === 1 ? face : (i / n) * PI * 2) + entre(-0.3, 0.3);
      const r = Math.max(1.1, rayon * 0.75) * taille;
      const z = hauteurMarche(pos.x, pos.y) + entre(0.9, 1.5);
      const c = { x: pos.x - (n === 1 ? cos(a) * 0.8 : 0), y: pos.y - (n === 1 ? sin(a) * 0.8 : 0) };
      const [s, g] = [random() < 0.5 ? 1 : -1, 1.15];
      e.apres(i * 0.05, () =>
        e.faisceaux.ajoute({
          sorte: 'taillade',
          de: [c.x + cos(a - g * s) * r, z + 0.35, c.y + sin(a - g * s) * r],
          a: [c.x + cos(a + g * s) * r, z - 0.35, c.y + sin(a + g * s) * r],
          largeur: 0.4 * taille + rayon * 0.05,
          couleur: i % 2 ? t.seconde : t.forte,
          duree: 0.32,
          courbe: r * 0.62 * -s,
        }),
      );
    }
  };

/** Créatures fantômes qui jaillissent du héros. */
export const fantomes =
  (modele: 'rodeur' | 'taureau' | 'titan', n: number, taille: number): Brique =>
  (e, { pos, depart, rayon, theme: t }) => {
    const face =
      hypot(pos.x - depart.x, pos.y - depart.y) > 0.5
        ? atan2(pos.x - depart.x, pos.y - depart.y)
        : random() * 6;
    for (let i = 0; i < n; i++) {
      const cap = n === 1 ? face : (i / n) * PI * 2;
      e.solides.ajoute({
        modele,
        ...pos,
        delai: 0,
        duree: 0.9,
        taille,
        cap,
        couleur: t.forte,
        avance: n === 1 && modele === 'titan' ? 0 : rayon + 2,
      });
    }
  };

/** Fumée épaisse qui s'élève. */
export const fumees =
  (n: number, couleur = 0x3a3338): Brique =>
  (e, { pos, rayon }) => {
    for (let i = 0; i < n; i++) {
      const p = dans(pos, rayon * 0.7);
      e.particules.ajoute({
        motif: 'fumee',
        ...p,
        z: hauteurMarche(p.x, p.y) + 0.6,
        vz: entre(1, 2.6),
        vie: entre(0.9, 1.8),
        taille: entre(1, 1.8),
        fin: entre(2.2, 3.4),
        couleur,
        opacite: 0.42,
        lumiere: 0,
        tourne: entre(-0.6, 0.6),
      });
    }
  };

/** Des motifs montent doucement (soins, bénédictions). */
export const montee =
  (n: number, quoi: 'motif' | 'autre' | Motif = 'motif'): Brique =>
  (e, { pos, rayon, theme: t }) => {
    const motif = quoi === 'motif' ? t.motif : quoi === 'autre' ? t.autre : quoi;
    for (let i = 0; i < n; i++) {
      const p = dans(pos, rayon * 0.85);
      e.apres(random() * 0.5, () =>
        e.particules.ajoute({
          motif,
          ...p,
          z: hauteurMarche(p.x, p.y) + 0.2,
          vz: entre(1.6, 3.4),
          vie: entre(0.8, 1.5),
          taille: entre(0.3, 0.65),
          fin: 0.15,
          couleur: random() < 0.5 ? t.forte : t.claire,
          angle: entre(-0.4, 0.4),
          tourne: entre(-1, 1),
        }),
      );
    }
  };
