/* Comportement des unités : les recrues suivent leur avenue et frappent tout ennemi qu'elles croisent
   (jamais les neutres) ; les bestioles et le boss gardent leur place et ne répondent qu'aux coups. */
import { COULEURS } from '../donnees/equipes';
import { DUREE_FRAPPE, LAISSE_NEUTRES, PORTEE_REPERAGE, RECRUES } from '../donnees/reglages';
import { cheminRoute, cibleDeRoute, distance } from './carte';
import {
  decompteEffets,
  ecart,
  eclat,
  facteurVitesse,
  frappeZone,
  inflige,
  plusProche,
  retrouveCible,
  type Cible,
} from './combat';
import { siegesVivants } from './etat';
import { tireSur } from './tirs';
import type { Etat, Unite, Vec } from './types';
import { degatsContreBatiments } from './vagues';

/** Distance à laquelle un point de passage est considéré atteint. */
const ARRIVEE = 1;
/** Au-delà de cette distance, une recrue lâche sa cible et reprend sa route. */
const ABANDON = PORTEE_REPERAGE * 1.5;
/** Couleur du souffle du dragonnet. */
const GIVRE = '#8ff4ff';
/** Rayon du coup de zone du boss. */
const ZONE_BOSS = 3.5;
const ZONE_MASCOTTE = 2.5;

function avanceVers(u: Unite, but: Vec, pas: number): void {
  const dx = but.x - u.pos.x;
  const dy = but.y - u.pos.y;
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return;
  const k = Math.min(1, pas / d);
  u.pos.x += dx * k;
  u.pos.y += dy * k;
  if (Math.abs(dx - dy) > 0.05) u.gauche = dx - dy < 0;
}

function choisitCible(etat: Etat, u: Unite): void {
  const actuelle = u.cible === null ? null : retrouveCible(etat, u.cible);
  if (actuelle && actuelle.camp !== u.camp && ecart(u.pos, actuelle) <= ABANDON) return;
  u.cible = plusProche(etat, u.camp, u.pos, PORTEE_REPERAGE, false)?.id ?? null;
}

function suitChemin(etat: Etat, u: Unite, pas: number): void {
  const but = u.chemin[0];
  if (!but) {
    // arrivé au bout (la cible est tombée) : on repart vers le prochain adversaire
    if (u.camp === -1) return;
    const cible = cibleDeRoute(u.camp, u.route, siegesVivants(etat));
    if (cible !== null) u.chemin = cheminRoute(u.camp, u.route, cible);
    return;
  }
  avanceVers(u, but, pas);
  if (distance(u.pos, but) < ARRIVEE) u.chemin.shift();
}

function frappe(etat: Etat, u: Unite, cible: Cible): void {
  const pointe = cible.genre === 'batiment' ? degatsContreBatiments(etat) : 1;
  if (u.genre === 'distance' || u.genre === 'dragonnet')
    tireSur(etat, u.camp, u.pos, cible, u.degats, u.camp === -1 ? GIVRE : COULEURS[u.camp], pointe);
  else if (u.genre === 'boss' || u.genre === 'mascotte') {
    const zone = u.genre === 'boss' ? ZONE_BOSS : ZONE_MASCOTTE;
    frappeZone(etat, -1, cible.pos, zone, { degats: u.degats, etourdit: 0.4 });
    if (u.genre === 'boss') eclat(etat, 'souffle', cible.pos, zone, '#ff7a1f', 0.7).depart = { ...u.pos };
    else eclat(etat, 'onde', cible.pos, zone, '#ff9fd0', 0.5);
  } else inflige(etat, cible.id, { degats: u.degats * pointe }, u.camp);
  u.recharge = RECRUES[u.genre].cadence;
  u.frappe = DUREE_FRAPPE;
}

/** Combat contre la cible courante ; renvoie false s'il n'y en a pas. */
function combat(etat: Etat, u: Unite, pas: number): boolean {
  const cible = u.cible === null ? null : retrouveCible(etat, u.cible);
  if (!cible) return false;
  if (ecart(u.pos, cible) > u.portee) {
    avanceVers(u, cible.pos, pas);
    return true;
  }
  u.gauche = cible.pos.x - cible.pos.y < u.pos.x - u.pos.y;
  if (u.recharge <= 0) frappe(etat, u, cible);
  return true;
}

function agitRecrue(etat: Etat, u: Unite, pas: number): void {
  choisitCible(etat, u);
  if (!combat(etat, u, pas)) suitChemin(etat, u, pas);
}

/** Un neutre attaque qui l'a frappé, sans s'éloigner de sa place ; il y revient et s'y soigne. */
function agitNeutre(etat: Etat, u: Unite, pas: number): void {
  const loin = distance(u.pos, u.origine) > LAISSE_NEUTRES;
  if (loin) u.cible = null;
  if (u.cible !== null && combat(etat, u, pas)) return;
  u.cible = null;
  if (distance(u.pos, u.origine) > 0.3) avanceVers(u, u.origine, pas * 1.5);
  else u.pv = Math.min(u.pvMax, u.pv + u.pvMax * 0.1 * (pas / Math.max(u.vitesse, 0.1)));
}

function agitUnite(etat: Etat, u: Unite, dt: number): void {
  decompteEffets(u.effets, dt);
  u.recharge = Math.max(0, u.recharge - dt);
  u.frappe = Math.max(0, u.frappe - dt);
  if (u.effets.etourdi > 0) return;
  const pas = u.vitesse * facteurVitesse(u.effets) * dt;
  if (u.camp === -1) agitNeutre(etat, u, pas);
  else agitRecrue(etat, u, pas);
}

export function agitUnites(etat: Etat, dt: number): void {
  for (const u of etat.unites) if (u.pv > 0) agitUnite(etat, u, dt);
}
