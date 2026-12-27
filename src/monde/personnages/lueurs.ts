/* La lumière qui tombe sur un héros en relief : feux de la carte, projectiles et éclats tout proches. On ne
   garde que la plus forte : une seule lueur à calculer par personnage. */
import type { Etat, Heros, Vec } from '../../simulation/types';
import { feux } from '../decor';
import { recetteDe } from '../effets/recettes';
import { themeDe } from '../effets/tirs';
import { SIN, type Axes } from '../projection';
import type { Figure, Lampe } from './figures';

type Couleur = readonly [number, number, number];
const rvb = (c: number): Couleur => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];

/** Jusqu'où porte une lueur (mètres), et hauteur supposée de sa source à l'écran. */
const PORTEE = 6;
const HAUTEUR = 0.8;
const FEU = 0xff9a3c;
/** Une lueur plus faible ne se verrait pas. */
const SEUIL = 0.04;
/** Éclats qui n'éclairent rien. */
const TERNES = new Set(['poussiere', 'chantier', 'thunes']);

/** La lueur la plus forte qui atteint cet endroit. */
export function lampePour(etat: Etat, ici: Vec, { droite, devant }: Axes): Lampe | null {
  let force = SEUIL;
  let couleur = 0;
  let vers: Vec = ici;
  const essaie = (pos: Vec, c: number, eclat: number): void => {
    const f = eclat * Math.max(0, 1 - Math.hypot(pos.x - ici.x, pos.y - ici.y) / PORTEE) ** 1.5;
    if (f > force) [force, couleur, vers] = [f, c, pos];
  };
  for (const feu of feux()) essaie(feu.pos, FEU, 1);
  for (const p of etat.projectiles) essaie(p.pos, themeDe(p).forte, 1.1);
  for (const e of etat.eclats) {
    if (TERNES.has(e.genre)) continue;
    const c = e.attaque ? recetteDe(e.attaque.heros).theme.forte : parseInt(e.couleur.slice(1, 7), 16);
    essaie(e.pos, c || 0xffffff, (e.attaque?.ligne ? 1.6 : 0.9) * Math.min(1, e.duree / e.dureeMax));
  }
  if (!couleur) return null;
  const [x, y] = [vers.x - ici.x, vers.y - ici.y];
  const [r, v, b] = rvb(couleur);
  return {
    teinte: [r * force, v * force, b * force],
    angle: Math.atan2((x * devant.x + y * devant.y) * SIN + HAUTEUR, x * droite.x + y * droite.y),
  };
}

const VEILLE = 0.4;

/** Liseré du héros : discret à la couleur de son équipe, vif à ses propres couleurs quand il lance un pouvoir. */
export function contourDe(h: Heros, equipe: Couleur): NonNullable<Figure['contour']> {
  const pouvoir = h.pose === 'ultime' || h.pose?.startsWith('capacite');
  return pouvoir
    ? { teinte: rvb(recetteDe(h.perso).theme.forte), force: 1 }
    : { teinte: equipe, force: VEILLE };
}
