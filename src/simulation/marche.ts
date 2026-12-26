/* Marche d'un héros : il suit le chemin vers le point touché, poursuit l'ennemi désigné jusqu'à l'avoir à
   portée, ou rentre à sa base. L'IA, elle, donne directement une direction. */
import { DEPLACEMENT, MARAIS, TAILLE_CARTE } from '../donnees/reglages';
import { borneCarte, distance, positionQg } from './carte';
import { trouveChemin } from './chemins';
import { ecart, facteurVitesse, retrouveCible } from './combat';
import { libre, obstacles } from './obstacles';
import type { StatsHeros } from './progression';
import { SOL, solEn } from './terrain';
import type { Etat, Heros, Siege, Vec } from './types';

/** Le point devant le QG, vers le centre de la carte : on y apparaît et on y revient. */
export function devantQg(siege: Siege): Vec {
  const c = positionQg(siege);
  const milieu = TAILLE_CARTE / 2;
  return { x: c.x + Math.sign(milieu - c.x) * 4, y: c.y + Math.sign(milieu - c.y) * 4 };
}

function trace(etat: Etat, h: Heros, vers: Vec): void {
  h.chemin = trouveChemin(obstacles(etat), h.pos, vers);
  h.recalcul = DEPLACEMENT.recalcul;
}

/** Le joueur touche le sol : le héros y va, et lâche ce qu'il poursuivait. */
export function vaVers(etat: Etat, h: Heros, but: Vec): void {
  if (h.reapparition > 0) return;
  h.cible = null;
  h.rentre = false;
  trace(etat, h, { x: borneCarte(but.x), y: borneCarte(but.y) });
}

export function sArrete(h: Heros): void {
  h.chemin = [];
  h.rentre = false;
  h.direction = { x: 0, y: 0 };
}

/** Bouton base : le héros rentre à pied ; un second appui l'arrête. */
export function retourAuQg(etat: Etat, h: Heros): void {
  if (h.reapparition > 0) return;
  const rentre = !h.rentre;
  sArrete(h);
  h.rentre = rentre;
  h.cible = null;
  if (rentre) trace(etat, h, devantQg(h.siege));
}

/** Avance en glissant le long des obstacles (on essaie chaque axe séparément). */
export function avanceLibre(etat: Etat, pos: Vec, dx: number, dy: number): Vec {
  const liste = obstacles(etat);
  const essai = { x: borneCarte(pos.x + dx), y: borneCarte(pos.y + dy) };
  if (libre(liste, pos, essai)) return essai;
  const seulX = { x: borneCarte(pos.x + dx), y: pos.y };
  if (dx !== 0 && libre(liste, pos, seulX)) return seulX;
  const seulY = { x: pos.x, y: borneCarte(pos.y + dy) };
  if (dy !== 0 && libre(liste, pos, seulY)) return seulY;
  return pos;
}

/** L'ennemi désigné est trop loin : on le poursuit ; à portée, on s'arrête pour frapper. */
function poursuit(etat: Etat, h: Heros, portee: number): void {
  if (h.cible === null) return;
  const c = retrouveCible(etat, h.cible);
  if (!c || c.camp === h.siege) return;
  if (ecart(h.pos, c) <= portee * 0.9) h.chemin = [];
  else if (h.recalcul <= 0) {
    // on vise le bord de la cible : son centre est dans l'obstacle quand c'est un bâtiment
    const d = distance(h.pos, c.pos) || 1;
    const bord = c.rayon + Math.min(1, portee * 0.4);
    trace(etat, h, {
      x: c.pos.x + ((h.pos.x - c.pos.x) / d) * bord,
      y: c.pos.y + ((h.pos.y - c.pos.y) / d) * bord,
    });
  }
}

/** Avance de `pas` mètres le long du chemin, en passant les points atteints. */
function suitChemin(etat: Etat, h: Heros, pas: number): void {
  let reste = pas;
  while (reste > 1e-4 && h.chemin[0]) {
    const but = h.chemin[0];
    const d = distance(h.pos, but);
    if (d < DEPLACEMENT.arrivee) {
      h.chemin.shift();
      continue;
    }
    const k = Math.min(1, reste / d);
    const dx = (but.x - h.pos.x) * k;
    const dy = (but.y - h.pos.y) * k;
    const avant = h.pos;
    h.pos = avanceLibre(etat, avant, dx, dy);
    h.regard = { x: but.x - avant.x, y: but.y - avant.y };
    h.direction = { x: (but.x - avant.x) / d, y: (but.y - avant.y) / d };
    reste -= d * k;
    if (distance(avant, h.pos) > d * k * 0.3) continue;
    // bloqué (un bâtiment vient de sortir de terre) : on cherche un autre chemin, ou on s'arrête
    const fin = h.chemin.at(-1)!;
    if (h.recalcul > 0) return;
    trace(etat, h, fin);
    return;
  }
}

export function deplace(etat: Etat, h: Heros, s: StatsHeros, dt: number): void {
  h.recalcul = Math.max(0, h.recalcul - dt);
  poursuit(etat, h, s.portee);
  const marais = solEn(h.pos.x, h.pos.y) === SOL.marais ? MARAIS.vitesse : 1;
  const pas = s.vitesse * facteurVitesse(h.effets) * marais * dt;
  if (h.chemin.length > 0) {
    suitChemin(etat, h, pas);
    if (h.chemin.length > 0) return;
    h.rentre = false;
    h.direction = { x: 0, y: 0 };
    return;
  }
  const { x, y } = h.direction;
  if (x === 0 && y === 0) return;
  h.pos = avanceLibre(etat, h.pos, x * pas, y * pas);
  h.regard = { x, y };
}
