/* Le héros de chaque joueur : déplacement (le relief, les bâtiments et les cabanes des camps bloquent), frappe automatique,
   soins près du QG, chute et réapparition. Les capacités sont dans capacites.ts. */
import { HEROS, MARAIS, RETOUR } from '../donnees/reglages';
import { RAYON_SCENE, SCENES_MASCOTTE } from './lieux';
import { borneCarte, cabaneCamp, distance, positionQg, RAYON_CABANE } from './carte';
import { COULEURS } from '../donnees/equipes';
import { imageAttaque } from '../donnees/heros';
import {
  cibleDesignee,
  decompteEffets,
  eclat,
  facteurVitesse,
  inflige,
  plusProche,
  rayonBatiment,
  type Cible,
} from './combat';
import { annonce } from './etat';
import { tireSur } from './tirs';
import { statsHeros, type StatsHeros } from './progression';
import { bloque, SOL, solEn } from './terrain';
import type { Etat, Heros, Vec } from './types';

export function prendPose(h: Heros, pose: string, duree: number): void {
  h.pose = pose;
  h.dureePose = duree;
}

const devantQg = (siege: Heros['siege']): Vec => {
  const c = positionQg(siege);
  return { x: c.x + Math.sign(60 - c.x) * 4, y: c.y + Math.sign(60 - c.y) * 4 };
};

/** Retour au QG : le héros y est ramené tout de suite s'il n'a pas été touché depuis un moment. */
export function retourAuQg(etat: Etat, h: Heros): void {
  if (h.reapparition > 0 || h.rechargeRetour > 0) return;
  if (h.depuisCoup < RETOUR.horsCombat) {
    annonce(etat, 'Retour impossible en plein combat', h.siege);
    return;
  }
  eclat(etat, 'apparition', h.pos, 1.6, '#ffffff', 0.8);
  h.pos = devantQg(h.siege);
  h.direction = { x: 0, y: 0 };
  h.rechargeRetour = RETOUR.recharge;
  eclat(etat, 'apparition', h.pos, 1.6, '#ffffff', 1);
  etat.sons.push('capacite');
}

function reapparait(etat: Etat, h: Heros): void {
  h.pos = devantQg(h.siege);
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
  for (const s of SCENES_MASCOTTE)
    if (distance(p, s) < RAYON_SCENE && distance(p, s) <= distance(depuis, s)) return false;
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

/** Au-delà de cette portée, l'attaque de base part en projectile. */
const PORTEE_CONTACT = 3;

/** Coup au contact (mêlée) : dégâts tout de suite et effet de la planche d'attaques sur la cible. */
function coupAuContact(etat: Etat, h: Heros, s: StatsHeros, cible: Cible): void {
  const degats = s.degats * (cible.genre === 'batiment' ? s.contreBatiments : 1);
  const fait = inflige(etat, cible.id, { degats }, h.siege);
  h.pv = Math.min(h.pvMax, h.pv + fait * s.vol);
  const e = eclat(etat, 'impact', cible.pos, 1.1, COULEURS[h.siege], 0.3);
  e.attaque = { heros: h.perso, ligne: 0, de: 0 };
  etat.sons.push('coup');
}

/** Frappe automatique : d'abord les adversaires, les neutres seulement s'il n'y a qu'eux. La mêlée frappe au
    contact, la distance et le soutien envoient un projectile guidé (image de la planche d'attaques). */
function frappeAuto(etat: Etat, h: Heros, s: StatsHeros): void {
  const designee = cibleDesignee(etat, h, s.portee); // l'oublie aussi s'il est tombé ou trop loin
  if (h.recharge > 0) return;
  const cible =
    designee ??
    plusProche(etat, h.siege, h.pos, s.portee, false) ??
    plusProche(etat, h.siege, h.pos, s.portee);
  if (!cible) return;
  if (s.portee <= PORTEE_CONTACT) coupAuContact(etat, h, s, cible);
  else {
    tireSur(etat, h.siege, { ...h.pos }, cible, s.degats, COULEURS[h.siege], s.contreBatiments);
    const p = etat.projectiles[etat.projectiles.length - 1];
    if (p) p.image = imageAttaque(h.perso, 0);
    // le vol de vie compte au départ du tir (le projectile ne revient pas au héros)
    h.pv = Math.min(h.pvMax, h.pv + s.degats * s.vol);
    etat.sons.push('tir');
  }
  h.recharge = s.cadence;
  h.regard = { x: cible.pos.x - h.pos.x, y: cible.pos.y - h.pos.y };
  if (!h.pose || h.pose === 'attaque') prendPose(h, 'attaque', HEROS.dureeFrappe);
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
  h.depuisCoup = Math.min(99, h.depuisCoup + dt);
  h.rechargeRetour = Math.max(0, h.rechargeRetour - dt);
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
