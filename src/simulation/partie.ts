/* Un pas de simulation : applique les commandes des joueurs puis fait avancer tous les systèmes.
   C'est la seule fonction que l'hôte (ou le jeu solo) appelle pour faire vivre la partie. */
import { HEROS } from '../donnees/reglages';
import { lanceCapacite } from './capacites';
import { ameliore, avanceAge, construit, entraine, produit, recherche } from './economie';
import { herosDe } from './etat';
import { agitLesHeros } from './heros';
import { agitNeutres } from './neutres';
import { choisitTalent, gagneXp } from './progression';
import { retireLesMorts } from './recompenses';
import { avanceProjectiles, tirsDesBatiments } from './tirs';
import type { Commande, Etat } from './types';
import { agitUnites } from './unites';
import { decompteVague } from './vagues';

function normaliseDirection(x: number, y: number): { x: number; y: number } {
  const l = Math.hypot(x, y);
  return l > 1 ? { x: x / l, y: y / l } : { x, y };
}

export function appliqueCommande(etat: Etat, c: Commande): void {
  const h = herosDe(etat, c.siege);
  switch (c.type) {
    case 'deplace':
      if (h) h.direction = normaliseDirection(c.x, c.y);
      break;
    case 'capacite':
      if (h) lanceCapacite(etat, h, c.numero);
      break;
    case 'talent':
      if (h) choisitTalent(etat, h, c.palier, c.choix);
      break;
    case 'construit':
      construit(etat, c.siege, c.emplacement, c.batiment);
      break;
    case 'ameliore':
      ameliore(etat, c.siege, c.emplacement);
      break;
    case 'age':
      avanceAge(etat, c.siege);
      break;
    case 'entraine':
      entraine(etat, c.siege);
      break;
    case 'recherche':
      recherche(etat, c.siege, c.paire, c.choix);
      break;
  }
}

function decompteEclats(etat: Etat, dt: number): void {
  for (const e of etat.eclats) e.duree -= dt;
  etat.eclats = etat.eclats.filter((e) => e.duree > 0);
}

function xpPassive(etat: Etat, dt: number): void {
  for (const h of etat.heros) if (h.reapparition <= 0) gagneXp(etat, h, HEROS.xpParSeconde * dt);
}

function verifieVictoire(etat: Etat): void {
  const vivants = etat.joueurs.filter((j) => j.vivant);
  if (etat.gagnant === null && vivants.length === 1 && etat.joueurs.length > 1)
    etat.gagnant = vivants[0]?.siege ?? null;
}

/** Avance la partie de `dt` secondes après avoir appliqué les commandes reçues. */
export function pas(etat: Etat, commandes: readonly Commande[], dt: number): void {
  etat.sons = [];
  etat.annonces = [];
  if (etat.gagnant !== null) return;
  etat.temps += dt;
  for (const c of commandes) appliqueCommande(etat, c);
  produit(etat, dt);
  decompteVague(etat, dt);
  agitNeutres(etat, dt);
  agitLesHeros(etat, dt);
  xpPassive(etat, dt);
  agitUnites(etat, dt);
  tirsDesBatiments(etat, dt);
  avanceProjectiles(etat, dt);
  decompteEclats(etat, dt);
  retireLesMorts(etat);
  verifieVictoire(etat);
}
