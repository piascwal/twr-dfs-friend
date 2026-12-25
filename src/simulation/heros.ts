/* Le héros de chaque joueur : frappe automatique, soins près du QG, chute et réapparition.
   Sa marche est dans marche.ts, ses capacités dans capacites.ts. */
import { HEROS } from '../donnees/reglages';
import { distance, positionQg } from './carte';
import { COULEURS } from '../donnees/equipes';
import { imageAttaque } from '../donnees/heros';
import {
  cibleDesignee,
  decompteEffets,
  eclat,
  inflige,
  plusProche,
  type Cible,
  prendPose,
} from './combat';
import { deplace, devantQg, sArrete } from './marche';
import { tireSur } from './tirs';
import { statsHeros, type StatsHeros } from './progression';
import type { Etat, Heros } from './types';

export { prendPose };

function reapparait(etat: Etat, h: Heros): void {
  h.pos = devantQg(h.siege);
  h.pvMax = statsHeros(etat, h).pvMax;
  h.pv = h.pvMax;
  h.effets = { etourdi: 0, ralenti: 0 };
  sArrete(h);
  eclat(etat, 'apparition', h.pos, 1.6, '#ffffff', 1);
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
  if (h.dureePose === 0) h.pose = null;
}

function agitHeros(etat: Etat, h: Heros, dt: number): void {
  if (h.reapparition > 0) {
    h.reapparition = Math.max(0, h.reapparition - dt);
    h.dureePose = Math.max(0, h.dureePose - dt);
    if (h.dureePose === 0) h.pose = null;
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
