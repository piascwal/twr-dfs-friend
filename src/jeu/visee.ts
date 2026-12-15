/* Ce que vise un toucher sur la carte. Ordre de priorité, pour qu'on touche ce qu'on voit :
   1. la pastille « + » d'un emplacement (dessinée par-dessus les bâtiments) ;
   2. l'emprise au sol d'un bâtiment (sa base) ;
   3. le losange d'un emplacement, même en partie caché derrière un bâtiment devant lui ;
   4. le corps du bâtiment, de sa base jusqu'à son toit. */
import { BATIMENTS, RAYON_TAILLE } from '../donnees/batiments';
import { TOURS } from '../donnees/reglages';
import { estExplore, type Brouillard } from '../rendu/brouillard';
import { TAILLE_PASTILLE } from '../rendu/emplacements';
import { versEcran, versSol, type Camera } from '../rendu/iso';
import { positionsEmplacements } from '../simulation/carte';
import { emplacementDispo } from '../simulation/economie';
import type { Batiment, Siege, Vec } from '../simulation/types';
import type { Cible } from '../ui/hud';
import type { Session } from './session';

/** Demi-côté du losange d'un emplacement, en mètres. */
const DEMI_EMPLACEMENT = 1.8;
/** Hauteur jusqu'où on peut toucher un bâtiment au-dessus de son emprise, en mètres (pas de 0,5 m). */
const HAUTEUR_TOUCHER = 7;
/** Part de la pastille « + » qui réagit au toucher (un peu plus large que le dessin). */
const PRISE_PASTILLE = 0.75;

const rayon = (b: Batiment): number =>
  b.type === 'tour' ? TOURS.rayon : RAYON_TAILLE[BATIMENTS[b.type].taille];
const dans = (p: Vec, c: Vec, r: number): boolean => Math.abs(p.x - c.x) < r && Math.abs(p.y - c.y) < r;

function emplacementsLibres(session: Session): { p: Vec; i: number }[] {
  const etat = session.etat();
  const siege: Siege = session.siege;
  return positionsEmplacements(siege)
    .map((p, i) => ({ p, i }))
    .filter(({ i }) => emplacementDispo(etat, siege, i));
}

export function cibleSous(
  cam: Camera | null,
  session: Session,
  brouillard: Brouillard,
  x: number,
  y: number,
): Cible | null {
  if (!cam) return null;
  const libres = emplacementsLibres(session);
  const prise = cam.echelle * TAILLE_PASTILLE * PRISE_PASTILLE;
  const pastille = libres.find(({ p }) => {
    const c = versEcran(cam, p);
    return Math.hypot(c.x - x, c.y - y) < prise;
  });
  if (pastille) return { genre: 'emplacement', ou: pastille.i };
  const etat = session.etat();
  const visibles = etat.batiments.filter((b) => b.siege === session.siege || estExplore(brouillard, b.pos));
  const sol = versSol(cam, x, y);
  const base = visibles.find((b) => dans(sol, b.pos, rayon(b)));
  if (base) return { genre: 'batiment', id: base.id };
  const losange = libres.find(({ p }) => dans(sol, p, DEMI_EMPLACEMENT));
  if (losange) return { genre: 'emplacement', ou: losange.i };
  for (let z = 0.5; z <= HAUTEUR_TOUCHER; z += 0.5) {
    const p = versSol(cam, x, y + z * cam.echelle);
    const b = visibles.find((v) => dans(p, v.pos, rayon(v)));
    if (b) return { genre: 'batiment', id: b.id };
  }
  return null;
}
