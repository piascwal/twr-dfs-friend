/* Le héros de chaque joueur : déplacement, frappe automatique, capacités, chute et réapparition. */
import { COULEURS } from '../donnees/equipes';
import { herosParId, type Capacite } from '../donnees/heros';
import { HEROS } from '../donnees/reglages';
import { borneCarte, distance, positionQg } from './carte';
import { decompteEffets, eclat, facteurVitesse, frappeZone, inflige, plusProche } from './combat';
import { tire } from './tirs';
import type { Etat, Heros } from './types';

function prendPose(h: Heros, pose: string, duree: number): void {
  h.pose = pose;
  h.dureePose = duree;
}

function reapparait(h: Heros): void {
  const c = positionQg(h.siege);
  h.pos = { x: c.x + 3, y: c.y + 3 };
  h.pv = h.pvMax;
  h.effets = { etourdi: 0, ralenti: 0 };
  h.recharges = [0, 0];
}

function deplace(h: Heros, dt: number): void {
  const pas = HEROS.vitesse * facteurVitesse(h.effets) * dt;
  const { x, y } = h.direction;
  if (x === 0 && y === 0) return;
  h.pos.x = borneCarte(h.pos.x + x * pas);
  h.pos.y = borneCarte(h.pos.y + y * pas);
  h.regard = { x, y };
  if (Math.abs(x) > 0.1) h.gauche = x < 0;
}

function frappeAuto(etat: Etat, h: Heros): void {
  if (h.recharge > 0) return;
  const cible = plusProche(etat, h.siege, h.pos, HEROS.portee);
  if (!cible) return;
  inflige(etat, cible.id, { degats: HEROS.degats });
  h.recharge = HEROS.cadence;
  h.gauche = cible.pos.x < h.pos.x;
  if (!h.pose || h.pose === 'punch_light') prendPose(h, 'punch_light', HEROS.dureeFrappe);
  etat.sons.push('coup');
}

function soigneAuChateau(h: Heros, dt: number): void {
  if (distance(h.pos, positionQg(h.siege)) < HEROS.rayonSoin)
    h.pv = Math.min(h.pvMax, h.pv + HEROS.soinBase * dt);
}

function agitHeros(etat: Etat, h: Heros, dt: number): void {
  if (h.reapparition > 0) {
    h.reapparition = Math.max(0, h.reapparition - dt);
    if (h.reapparition === 0) reapparait(h);
    return;
  }
  decompteEffets(h.effets, dt);
  h.recharge = Math.max(0, h.recharge - dt);
  h.recharges = [Math.max(0, h.recharges[0] - dt), Math.max(0, h.recharges[1] - dt)];
  h.dureePose = Math.max(0, h.dureePose - dt);
  if (h.dureePose === 0) h.pose = null;
  soigneAuChateau(h, dt);
  if (h.effets.etourdi > 0) return;
  deplace(h, dt);
  frappeAuto(etat, h);
}

export function agitLesHeros(etat: Etat, dt: number): void {
  for (const h of etat.heros) agitHeros(etat, h, dt);
}

/** Direction de visée : l'ennemi le plus proche à portée, sinon le regard du héros. */
function visee(etat: Etat, h: Heros, portee: number): { x: number; y: number } {
  const cible = plusProche(etat, h.siege, h.pos, portee);
  return cible ? { x: cible.pos.x - h.pos.x, y: cible.pos.y - h.pos.y } : h.regard;
}

function executeCapacite(etat: Etat, h: Heros, c: Capacite): void {
  const couleur = COULEURS[h.siege];
  switch (c.genre) {
    case 'projectile':
      tire(etat, {
        ...c,
        siege: h.siege,
        depart: { ...h.pos },
        direction: visee(etat, h, c.portee),
        couleur,
      });
      break;
    case 'zone':
      frappeZone(etat, h.siege, h.pos, c.rayon, {
        degats: c.degats,
        etourdit: c.etourdit,
        ralentit: c.ralentit,
      });
      eclat(etat, h.pos, c.rayon, couleur, 0.5);
      break;
    case 'ruee': {
      const cible = plusProche(etat, h.siege, h.pos, c.distance);
      const d = cible ? { x: cible.pos.x - h.pos.x, y: cible.pos.y - h.pos.y } : h.regard;
      const l = Math.hypot(d.x, d.y) || 1;
      const longueur = cible ? Math.max(0, l - 1) : c.distance;
      h.pos = {
        x: borneCarte(h.pos.x + (d.x / l) * longueur),
        y: borneCarte(h.pos.y + (d.y / l) * longueur),
      };
      frappeZone(etat, h.siege, h.pos, c.rayon, { degats: c.degats, etourdit: c.etourdit });
      eclat(etat, h.pos, c.rayon, couleur, 0.4);
      break;
    }
    case 'soin':
      for (const allie of etat.heros)
        if (allie.siege === h.siege && distance(allie.pos, h.pos) <= c.rayon)
          allie.pv = Math.min(allie.pvMax, allie.pv + c.soin);
      for (const s of etat.fetards)
        if (s.siege === h.siege && distance(s.pos, h.pos) <= c.rayon) s.pv = Math.min(s.pvMax, s.pv + c.soin);
      eclat(etat, h.pos, c.rayon, '#7dffa0', 0.6);
      break;
  }
}

/** Lance une capacité si elle est prête ; renvoie true si elle part. */
export function lanceCapacite(etat: Etat, h: Heros, numero: 0 | 1): boolean {
  if (h.reapparition > 0 || h.effets.etourdi > 0 || h.recharges[numero] > 0) return false;
  const c = herosParId(h.perso).capacites[numero];
  executeCapacite(etat, h, c);
  h.recharges[numero] = c.recharge;
  prendPose(h, c.pose, HEROS.dureeCapacite);
  etat.sons.push('capacite');
  return true;
}
