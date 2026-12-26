/* Briques d'effets qui viennent du ciel ou y montent : colonnes, pluies, foudre, tourbillons, fumées. */
import { hauteurMarche } from '../relief';
import type { Motif } from './atlas';
import { dans, entre, gerbe, type Brique } from './palette';

const { random, cos, sin, PI } = Math;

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
