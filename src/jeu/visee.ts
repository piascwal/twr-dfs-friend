/* Ce que vise un toucher sur la carte. Ordre de priorité, pour qu'on touche ce qu'on voit :
   1. la pastille « + » d'un emplacement (dessinée par-dessus les bâtiments), puis un ennemi (héros, recrue,
      neutre) : il devient la cible du héros ;
   2. l'emprise au sol d'un bâtiment (sa base) ;
   3. le losange d'un emplacement, même en partie caché derrière un bâtiment devant lui ;
   4. le corps du bâtiment, de sa base jusqu'à son toit. */
import { BATIMENTS, RAYON_TAILLE } from '../donnees/batiments';
import { TOURS } from '../donnees/reglages';
import { estExplore, estVisible, type Brouillard } from '../rendu/brouillard';
import { cachePour } from '../simulation/lieux';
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
/** Rayon (en mètres à l'écran) autour du corps d'un ennemi qui le désigne. */
const PRISE_ENNEMI = 1.3;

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

/** Son bâtiment ouvre sa fiche ; un bâtiment adverse devient la cible du héros. */
const quoi = (b: Batiment, siege: Siege): Cible =>
  b.siege === siege ? { genre: 'batiment', id: b.id } : { genre: 'ennemi', id: b.id };

/** Héros ou recrue adverse (ou neutre) visible sous le doigt : on touche son corps, pas ses pieds. */
function ennemiSous(cam: Camera, session: Session, b: Brouillard, x: number, y: number): number | null {
  const etat = session.etat();
  const prise = cam.echelle * PRISE_ENNEMI;
  const corps = [
    ...etat.heros
      .filter((h) => h.siege !== session.siege && h.reapparition <= 0 && !cachePour(etat, h, session.siege))
      .map((h) => ({ id: h.id, pos: h.pos, z: 1.6 })),
    ...etat.unites.filter((u) => u.camp !== session.siege).map((u) => ({ id: u.id, pos: u.pos, z: 1 })),
  ].filter((c) => estVisible(b, c.pos));
  let meilleur: number | null = null;
  let ecart = prise;
  for (const c of corps) {
    const e = versEcran(cam, c.pos, c.z);
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < ecart) [meilleur, ecart] = [c.id, d];
  }
  return meilleur;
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
  const ennemi = ennemiSous(cam, session, brouillard, x, y);
  if (ennemi !== null) return { genre: 'ennemi', id: ennemi };
  const etat = session.etat();
  const visibles = etat.batiments.filter((b) => b.siege === session.siege || estExplore(brouillard, b.pos));
  const sol = versSol(cam, x, y);
  const base = visibles.find((b) => dans(sol, b.pos, rayon(b)));
  if (base) return quoi(base, session.siege);
  const losange = libres.find(({ p }) => dans(sol, p, DEMI_EMPLACEMENT));
  if (losange) return { genre: 'emplacement', ou: losange.i };
  for (let z = 0.5; z <= HAUTEUR_TOUCHER; z += 0.5) {
    const p = versSol(cam, x, y + z * cam.echelle);
    const b = visibles.find((v) => dans(p, v.pos, rayon(v)));
    if (b) return quoi(b, session.siege);
  }
  return null;
}
