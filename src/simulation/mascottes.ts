/* Gardiens géants : un à la fois sur son autel, tour à tour flamant rose, taureau de Camargue et cigale d'or.
   L'équipe qui l'abat gagne pour toute la partie un bonus cumulable (dégâts, PV ou vitesse). */
import { MASCOTTES, PRIMES, TAILLE_CARTE } from '../donnees/reglages';
import { eclat, oublieCibles } from './combat';
import { annonce, creeUnite, joueurDe } from './etat';
import { SCENES_MASCOTTE, sceneDe } from './lieux';
import { recompense } from './recompenses';
import type { Etat, Unite, Vec } from './types';

/** Les trois sortes, dans l'ordre des images (monde/personnages/gabarits.ts). */
export const MASCOTTES_SORTES = [
  { id: 'flamant', nom: 'Le flamant rose géant', bonus: 'dégâts' },
  { id: 'taureau', nom: 'Le taureau de Camargue', bonus: 'PV' },
  { id: 'cigale', nom: 'La cigale d’or', bonus: 'vitesse' },
] as const;

/** L'autel de la mascotte est derrière elle : la mascotte se tient un peu en avant, vers le centre. */
export function posteMascotte(etat: Etat): Vec {
  const s = sceneDe(etat);
  const vers = s.x > TAILLE_CARTE / 2 ? -3 : 3;
  return { x: s.x + vers, y: s.y + vers };
}

const sorte = (etat: Etat) => MASCOTTES_SORTES[etat.mascotte.sorte] ?? MASCOTTES_SORTES[0];

export function agitMascotte(etat: Etat, dt: number): void {
  if (etat.unites.some((u) => u.genre === 'mascotte')) return;
  etat.mascotte.retour = Math.max(0, etat.mascotte.retour - dt);
  if (etat.mascotte.retour > 0) return;
  etat.unites.push(creeUnite(etat, -1, 'mascotte', posteMascotte(etat)));
  oublieCibles(etat);
  annonce(etat, `${sorte(etat).nom} se dresse sur son autel !`);
}

/** La mascotte tombe : prime, bonus définitif à l'équipe et retour de la suivante plus tard. */
export function mascotteTombee(etat: Etat, u: Unite): void {
  recompense(etat, u.dernierCoup, PRIMES.mascotte, u.pos);
  const j = u.dernierCoup === -1 ? undefined : joueurDe(etat, u.dernierCoup);
  const s = sorte(etat);
  if (j) {
    j.mascottes[etat.mascotte.sorte] = (j.mascottes[etat.mascotte.sorte] ?? 0) + 1;
    annonce(etat, `${j.nom} a terrassé ${s.nom.toLowerCase()} : ${s.bonus} +${MASCOTTES.bonus * 100} %`);
    for (const h of etat.heros)
      if (h.siege === j.siege && h.reapparition <= 0) eclat(etat, 'mascotte', h.pos, 1.6, '#ff7ab8', 1.2);
  }
  etat.mascotte.sorte = (etat.mascotte.sorte + 1) % MASCOTTES_SORTES.length;
  etat.mascotte.retour = MASCOTTES.retour;
  etat.mascotte.scene = (etat.mascotte.scene + 1) % SCENES_MASCOTTE.length;
}
