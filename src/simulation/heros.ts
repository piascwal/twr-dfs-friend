/* Le héros de chaque joueur : déplacement (le relief, les bâtiments et les cabanes des camps bloquent), frappe automatique,
   soins près du QG, chute et réapparition. Les capacités sont dans capacites.ts. */
import { HEROS, MARAIS } from '../donnees/reglages';
import { RAYON_SCENE, SCENE_MASCOTTE } from './lieux';
import { borneCarte, cabaneCamp, distance, positionQg, RAYON_CABANE } from './carte';
import { decompteEffets, eclat, facteurVitesse, inflige, plusProche, rayonBatiment } from './combat';
import { statsHeros, type StatsHeros } from './progression';
import { bloque, SOL, solEn } from './terrain';
import type { Etat, Heros, Vec } from './types';

export function prendPose(h: Heros, pose: string, duree: number): void {
  h.pose = pose;
  h.dureePose = duree;
}

function reapparait(etat: Etat, h: Heros): void {
  const c = positionQg(h.siege);
  h.pos = { x: c.x + Math.sign(60 - c.x) * 4, y: c.y + Math.sign(60 - c.y) * 4 };
  h.pvMax = statsHeros(etat, h).pvMax;
  h.pv = h.pvMax;
  h.effets = { etourdi: 0, ralenti: 0 };
  eclat(etat, 'apparition', h.pos, 1.6, '#ffffff', 1);
}

/**
 * On peut aller de `depuis` à `p` si `p` n'est pas dans le relief, ni plus loin dans un bâtiment : un
 * héros sur lequel on vient de bâtir peut toujours en sortir.
 */
function libre(etat: Etat, depuis: Vec, p: Vec): boolean {
  if (bloque(p.x, p.y)) return false;
  for (const b of etat.batiments) {
    const d = distance(p, b.pos);
    if (d < rayonBatiment(b.type) * 0.8 && d <= distance(depuis, b.pos)) return false;
  }
  if (
    distance(p, SCENE_MASCOTTE) < RAYON_SCENE &&
    distance(p, SCENE_MASCOTTE) <= distance(depuis, SCENE_MASCOTTE)
  )
    return false;
  for (const c of etat.camps) {
    const cabane = cabaneCamp(c.pos);
    const d = distance(p, cabane);
    if (d < RAYON_CABANE && d <= distance(depuis, cabane)) return false;
  }
  return true;
}

/** Avance en glissant le long des obstacles (on essaie chaque axe séparément). */
export function avanceLibre(etat: Etat, pos: Vec, dx: number, dy: number): Vec {
  const essai = { x: borneCarte(pos.x + dx), y: borneCarte(pos.y + dy) };
  if (libre(etat, pos, essai)) return essai;
  const seulX = { x: borneCarte(pos.x + dx), y: pos.y };
  if (dx !== 0 && libre(etat, pos, seulX)) return seulX;
  const seulY = { x: pos.x, y: borneCarte(pos.y + dy) };
  if (dy !== 0 && libre(etat, pos, seulY)) return seulY;
  return pos;
}

function deplace(etat: Etat, h: Heros, s: StatsHeros, dt: number): void {
  const { x, y } = h.direction;
  if (x === 0 && y === 0) return;
  const marais = solEn(h.pos.x, h.pos.y) === SOL.marais ? MARAIS.vitesse : 1;
  const pas = s.vitesse * facteurVitesse(h.effets) * marais * dt;
  h.pos = avanceLibre(etat, h.pos, x * pas, y * pas);
  h.regard = { x, y };
}

/** Frappe automatique : d'abord les adversaires, les neutres seulement s'il n'y a qu'eux. */
function frappeAuto(etat: Etat, h: Heros, s: StatsHeros): void {
  if (h.recharge > 0) return;
  const cible =
    plusProche(etat, h.siege, h.pos, HEROS.portee, false) ?? plusProche(etat, h.siege, h.pos, HEROS.portee);
  if (!cible) return;
  const degats = s.degats * (cible.genre === 'batiment' ? s.contreBatiments : 1);
  const fait = inflige(etat, cible.id, { degats }, h.siege);
  h.pv = Math.min(h.pvMax, h.pv + fait * s.vol);
  h.recharge = HEROS.cadence;
  h.regard = { x: cible.pos.x - h.pos.x, y: cible.pos.y - h.pos.y };
  if (!h.pose || h.pose === 'attaque') prendPose(h, 'attaque', HEROS.dureeFrappe);
  etat.sons.push('coup');
}

function soigne(h: Heros, s: StatsHeros, dt: number): void {
  const pres = distance(h.pos, positionQg(h.siege)) < HEROS.rayonSoinQg;
  const part = (pres ? HEROS.soinQg : 0) + s.regen;
  h.pv = Math.min(h.pvMax, h.pv + h.pvMax * part * dt);
}

function decompte(h: Heros, dt: number): void {
  decompteEffets(h.effets, dt);
  h.recharge = Math.max(0, h.recharge - dt);
  h.recharges = [
    Math.max(0, h.recharges[0] - dt),
    Math.max(0, h.recharges[1] - dt),
    Math.max(0, h.recharges[2] - dt),
  ];
  h.dureePose = Math.max(0, h.dureePose - dt);
  if (h.dureePose === 0) h.pose = null;
}

function agitHeros(etat: Etat, h: Heros, dt: number): void {
  if (h.reapparition > 0) {
    h.reapparition = Math.max(0, h.reapparition - dt);
    if (h.reapparition === 0) reapparait(etat, h);
    return;
  }
  const s = statsHeros(etat, h);
  h.pvMax = s.pvMax;
  decompte(h, dt);
  soigne(h, s, dt);
  if (h.effets.etourdi > 0) return;
  deplace(etat, h, s, dt);
  frappeAuto(etat, h, s);
}

export function agitLesHeros(etat: Etat, dt: number): void {
  for (const h of etat.heros) agitHeros(etat, h, dt);
}
