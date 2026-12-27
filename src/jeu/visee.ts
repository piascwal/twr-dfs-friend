/* Ce que vise un clic sur le monde, dans l'ordre où on le voit : la pastille « + » d'un emplacement libre
   (à la base seulement), un ennemi, un bâtiment, sinon le sol. */
import { BATIMENTS, RAYON_TAILLE } from '../donnees/batiments';
import { TOURS } from '../donnees/reglages';
import { RAYON_PASTILLE } from '../monde/dessus/pastilles';
import type { Monde } from '../monde/monde';
import { sommet, TAILLE_HEROS, tailleUnite } from '../monde/personnages/gabarits';
import { hauteurSol } from '../monde/relief';
import { toitDe } from '../monde/vignettes';
import { positionsEmplacements } from '../simulation/carte';
import { emplacementDispo, heroALaBase } from '../simulation/economie';
import type { Batiment, Etat, Vec } from '../simulation/types';

export type Cible =
  | { genre: 'emplacement'; ou: number }
  | { genre: 'batiment'; id: number }
  | { genre: 'ennemi'; id: number; pos: Vec }
  | { genre: 'sol'; pos: Vec };

/** Rayon (mètres à l'écran) autour du corps d'un ennemi qui le désigne. */
const PRISE_ENNEMI = 1.25;
/** Emprise d'un emplacement au sol, et part de la hauteur d'un bâtiment qui réagit. */
const PRISE_EMPLACEMENT = 1.7;
const PRISE_TOIT = 0.75;

const rayon = (b: Batiment): number =>
  b.type === 'tour' ? TOURS.rayon : RAYON_TAILLE[BATIMENTS[b.type].taille];

/** Le point du sol sous ce point de l'écran, relief compris (quelques allers-retours suffisent). */
export function solSous(m: Monde, x: number, y: number): Vec {
  let p = m.camera.versSol(x, y);
  for (let i = 0; i < 3; i++) p = m.camera.versSol(x, y, Math.max(0, hauteurSol(p.x, p.y)));
  return p;
}

function emplacementSous(m: Monde, etat: Etat, x: number, y: number, sol: Vec): number {
  if (!heroALaBase(etat, m.siege)) return -1;
  return positionsEmplacements(m.siege).findIndex((p, i) => {
    if (!emplacementDispo(etat, m.siege, i)) return false;
    const e = m.camera.versEcran(p, hauteurSol(p.x, p.y) + 0.9);
    const pastille = Math.hypot(e.x - x, e.y - y) < RAYON_PASTILLE * 1.4;
    return pastille || Math.hypot(p.x - sol.x, p.y - sol.y) < PRISE_EMPLACEMENT;
  });
}

/** Héros ou troupe adverse sous le pointeur : on touche son corps, pas ses pieds. */
function ennemiSous(m: Monde, etat: Etat, x: number, y: number): Cible | null {
  const corps = [
    ...etat.heros
      .filter((h) => h.siege !== m.siege && h.reapparition <= 0 && m.seVoit(etat, h))
      .map((h) => ({ id: h.id, pos: h.pos, z: sommet(TAILLE_HEROS) / 2, bonus: 0.4 })),
    ...etat.unites
      .filter((u) => u.camp !== m.siege && m.brume.estVisible(u.pos))
      .map((u) => {
        const gros = u.genre === 'boss' || u.genre === 'mascotte' || u.genre === 'chef';
        return { id: u.id, pos: u.pos, z: sommet(tailleUnite(u.genre)) / 2, bonus: gros ? 1.6 : 0 };
      }),
  ];
  let meilleur: Cible | null = null;
  let ecart = 1;
  for (const c of corps) {
    const pos = m.troupe.posDe(c.id) ?? c.pos;
    const e = m.camera.versEcran(pos, hauteurSol(pos.x, pos.y) + c.z);
    const d = Math.hypot(e.x - x, e.y - y) / (m.camera.echelle * (PRISE_ENNEMI + c.bonus));
    if (d < ecart) [meilleur, ecart] = [{ genre: 'ennemi', id: c.id, pos }, d];
  }
  return meilleur;
}

/** Bâtiment dont le pied, le corps ou le toit est sous le pointeur ; le plus proche de l'œil gagne. */
function batimentSous(m: Monde, etat: Etat, x: number, y: number): Batiment | undefined {
  const touches = etat.batiments.filter((b) => {
    if (b.siege !== m.siege && !m.brume.estExplore(b.pos)) return false;
    const sol = hauteurSol(b.pos.x, b.pos.y);
    const pied = m.camera.versEcran(b.pos, sol);
    const toit = m.camera.versEcran(b.pos, sol + toitDe(b.type, b.niveau) * PRISE_TOIT);
    const t = Math.max(0, Math.min(1, (y - pied.y) / (toit.y - pied.y || 1)));
    const large = rayon(b) * m.camera.echelle * (1 - t * 0.35);
    return Math.hypot(x - (pied.x + (toit.x - pied.x) * t), y - (pied.y + (toit.y - pied.y) * t)) < large;
  });
  return touches.sort((a, b) => m.camera.versEcran(b.pos).y - m.camera.versEcran(a.pos).y)[0];
}

export function cibleSous(m: Monde, etat: Etat, x: number, y: number): Cible {
  const sol = solSous(m, x, y);
  const ou = emplacementSous(m, etat, x, y, sol);
  if (ou >= 0) return { genre: 'emplacement', ou };
  const ennemi = ennemiSous(m, etat, x, y);
  if (ennemi) return ennemi;
  const b = batimentSous(m, etat, x, y);
  if (b)
    return b.siege === m.siege ? { genre: 'batiment', id: b.id } : { genre: 'ennemi', id: b.id, pos: b.pos };
  return { genre: 'sol', pos: sol };
}
