/* Les fêtards : envoyés par vagues, ils suivent leur route et frappent tout ennemi qu'ils croisent. */
import { BATIMENTS } from '../donnees/batiments';
import { ECART_FETARDS, INTERVALLE_VAGUE, PORTEE_REPERAGE, FETARD, FETARDS_QG } from '../donnees/reglages';
import { cheminRoute, cibleDeRoute, distance, NB_ROUTES, pointDeGarde, positionQg } from './carte';
import { decompteEffets, ecart, facteurVitesse, inflige, plusProche, retrouveCible } from './combat';
import { peutPayer } from './economie';
import { nouvelId, sansEffets, siegesVivants } from './etat';
import type { Etat, Joueur, Fetard, Vec } from './types';

/** Distance à laquelle un point de passage est considéré atteint. */
const ARRIVEE = 1;
/** Au-delà de cette distance, un fetard lâche sa cible et reprend sa route. */
const ABANDON = PORTEE_REPERAGE * 1.5;

/** Chemin d'un fetard selon la posture de son joueur. */
export function cheminFetard(etat: Etat, joueur: Joueur, route: number): Vec[] {
  if (joueur.posture === 'defense') return [pointDeGarde(joueur.siege, route)];
  const cible = cibleDeRoute(joueur.siege, route, siegesVivants(etat));
  return cible === null ? [pointDeGarde(joueur.siege, route)] : cheminRoute(joueur.siege, route, cible);
}

function nombreDeFetards(etat: Etat, joueur: Joueur): { gratuits: number; payants: number } {
  let payants = 0;
  let gratuits = 0;
  for (const b of etat.batiments) {
    if (b.siege !== joueur.siege) continue;
    if (b.type === 'salle') payants += BATIMENTS.salle.fetards + b.niveau - 1;
    if (b.type === 'qg') gratuits += FETARDS_QG * b.niveau;
  }
  return { gratuits, payants };
}

function creeFetard(etat: Etat, joueur: Joueur, route: number, rang: number): Fetard {
  const chemin = cheminFetard(etat, joueur, route);
  const depart = positionQg(joueur.siege);
  const premier = chemin[0] ?? depart;
  const d = distance(depart, premier) || 1;
  const recul = 3 - rang * ECART_FETARDS;
  return {
    id: nouvelId(etat),
    siege: joueur.siege,
    type: 'fetard',
    route,
    pos: {
      x: depart.x + ((premier.x - depart.x) / d) * recul,
      y: depart.y + ((premier.y - depart.y) / d) * recul,
    },
    pv: FETARD.pvMax,
    pvMax: FETARD.pvMax,
    chemin,
    cible: null,
    recharge: 0,
    frappe: 0,
    effets: sansEffets(),
    gauche: premier.x < depart.x,
  };
}

/** Envoie la vague de chaque joueur vivant, répartie sur ses trois routes. */
export function envoieVague(etat: Etat): void {
  for (const joueur of etat.joueurs) {
    if (!joueur.vivant) continue;
    const { gratuits, payants } = nombreDeFetards(etat, joueur);
    let total = gratuits;
    for (let i = 0; i < payants && peutPayer(joueur.stock, FETARD.cout); i++) {
      joueur.stock.pizza -= FETARD.cout.pizza;
      total++;
    }
    for (let i = 0; i < total; i++) {
      const route = (joueur.routeSuivante + i) % NB_ROUTES;
      etat.fetards.push(creeFetard(etat, joueur, route, Math.floor(i / NB_ROUTES)));
    }
    joueur.routeSuivante = (joueur.routeSuivante + 1) % NB_ROUTES;
  }
  etat.sons.push('vague');
}

export function decompteVague(etat: Etat, dt: number): void {
  etat.vague -= dt;
  if (etat.vague > 0) return;
  etat.vague += INTERVALLE_VAGUE;
  envoieVague(etat);
}

function avanceVers(s: Fetard, but: Vec, pas: number): void {
  const dx = but.x - s.pos.x;
  const dy = but.y - s.pos.y;
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return;
  const k = Math.min(1, pas / d);
  s.pos.x += dx * k;
  s.pos.y += dy * k;
  if (Math.abs(dx) > 0.05) s.gauche = dx < 0;
}

function choisitCible(etat: Etat, s: Fetard): void {
  const actuelle = s.cible === null ? null : retrouveCible(etat, s.cible);
  if (actuelle && actuelle.siege !== s.siege && ecart(s.pos, actuelle) <= ABANDON) return;
  s.cible = plusProche(etat, s.siege, s.pos, PORTEE_REPERAGE)?.id ?? null;
}

function suitChemin(etat: Etat, s: Fetard, pas: number): void {
  const but = s.chemin[0];
  if (!but) {
    const joueur = etat.joueurs.find((j) => j.siege === s.siege);
    if (joueur?.posture === 'attaque') s.chemin = cheminFetard(etat, joueur, s.route);
    return;
  }
  avanceVers(s, but, pas);
  if (distance(s.pos, but) < ARRIVEE) s.chemin.shift();
}

function agitFetard(etat: Etat, s: Fetard, dt: number): void {
  decompteEffets(s.effets, dt);
  s.recharge = Math.max(0, s.recharge - dt);
  s.frappe = Math.max(0, s.frappe - dt);
  if (s.effets.etourdi > 0) return;
  choisitCible(etat, s);
  const pas = FETARD.vitesse * facteurVitesse(s.effets) * dt;
  const cible = s.cible === null ? null : retrouveCible(etat, s.cible);
  if (!cible) {
    suitChemin(etat, s, pas);
    return;
  }
  if (ecart(s.pos, cible) > FETARD.portee) {
    avanceVers(s, cible.pos, pas);
    return;
  }
  s.gauche = cible.pos.x < s.pos.x;
  if (s.recharge > 0) return;
  inflige(etat, cible.id, { degats: FETARD.degats });
  s.recharge = FETARD.cadence;
  s.frappe = 0.3;
}

export function agitFetards(etat: Etat, dt: number): void {
  for (const s of etat.fetards) agitFetard(etat, s, dt);
}

/** Quand un joueur change de posture, ses fêtards changent de chemin. */
export function rappelleFetards(etat: Etat, joueur: Joueur): void {
  for (const s of etat.fetards) if (s.siege === joueur.siege) s.chemin = cheminFetard(etat, joueur, s.route);
}
