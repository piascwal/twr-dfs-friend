/* Briques d'effets de mouvement : rocs qui percent le sol, ruées, coups de lame, créatures fantômes. */
import { hauteurMarche } from '../relief';
import { entre, type Brique } from './palette';

const { random, cos, sin, PI, hypot, atan2 } = Math;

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
