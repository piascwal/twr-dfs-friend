/* Un pas de simulation : applique les commandes des joueurs puis fait avancer tous les systèmes.
   C'est la seule fonction que l'hôte (ou le jeu solo) appelle pour faire vivre la partie. */
import { retireLesMorts } from './combat';
import { ameliore, construit, produit } from './economie';
import { herosDe, joueurDe } from './etat';
import { agitLesHeros, lanceCapacite } from './heros';
import { agitFetards, decompteVague, rappelleFetards } from './fetards';
import { avanceProjectiles, tirsDesBatiments } from './tirs';
import type { Commande, Etat } from './types';

function normaliseDirection(x: number, y: number): { x: number; y: number } {
  const l = Math.hypot(x, y);
  return l > 1 ? { x: x / l, y: y / l } : { x, y };
}

export function appliqueCommande(etat: Etat, c: Commande): void {
  switch (c.type) {
    case 'deplace': {
      const h = herosDe(etat, c.siege);
      if (h) h.direction = normaliseDirection(c.x, c.y);
      break;
    }
    case 'capacite': {
      const h = herosDe(etat, c.siege);
      if (h) lanceCapacite(etat, h, c.numero);
      break;
    }
    case 'construit':
      construit(etat, c.siege, c.emplacement, c.batiment);
      break;
    case 'ameliore':
      ameliore(etat, c.siege, c.emplacement);
      break;
    case 'posture': {
      const j = joueurDe(etat, c.siege);
      if (!j || j.posture === c.posture) break;
      j.posture = c.posture;
      rappelleFetards(etat, j);
      break;
    }
  }
}

function decompteEclats(etat: Etat, dt: number): void {
  for (const e of etat.eclats) e.duree -= dt;
  etat.eclats = etat.eclats.filter((e) => e.duree > 0);
}

function verifieVictoire(etat: Etat): void {
  const vivants = etat.joueurs.filter((j) => j.vivant);
  if (etat.gagnant === null && vivants.length === 1 && etat.joueurs.length > 1)
    etat.gagnant = vivants[0]?.siege ?? null;
}

/** Avance la partie de `dt` secondes après avoir appliqué les commandes reçues. */
export function pas(etat: Etat, commandes: readonly Commande[], dt: number): void {
  etat.sons = [];
  if (etat.gagnant !== null) return;
  for (const c of commandes) appliqueCommande(etat, c);
  etat.temps += dt;
  produit(etat, dt);
  decompteVague(etat, dt);
  agitLesHeros(etat, dt);
  agitFetards(etat, dt);
  tirsDesBatiments(etat, dt);
  avanceProjectiles(etat, dt);
  decompteEclats(etat, dt);
  retireLesMorts(etat);
  verifieVictoire(etat);
}
