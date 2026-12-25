/* Un pas de simulation : applique les commandes des joueurs puis fait avancer tous les systèmes.
   C'est la seule fonction que l'hôte (ou le jeu solo) appelle pour faire vivre la partie. */
import { HEROS, PROGRESSION } from '../donnees/reglages';
import { lanceCapacite } from './capacites';
import { achete, vend } from './boutique';
import { ameliore, construit, entraine, produit, recherche } from './economie';
import { herosDe } from './etat';
import { agitLesHeros, prendPose } from './heros';
import { retourAuQg, sArrete, vaVers } from './marche';
import { agitMascotte } from './mascottes';
import { agitNeutres } from './neutres';
import { agitPlantes } from './plantes';
import { choisitTalent, gagneXp, placePoint } from './progression';
import { retireLesMorts } from './recompenses';
import { avanceProjectiles, tirsDesBatiments } from './tirs';
import type { Commande, Etat, Heros } from './types';
import { agitUnites } from './unites';
import { decompteVague } from './vagues';

function normaliseDirection(x: number, y: number): { x: number; y: number } {
  const l = Math.hypot(x, y);
  return l > 1 ? { x: x / l, y: y / l } : { x, y };
}

/** Désigner un ennemi : le héros le poursuit et le frappe en priorité. */
function designe(h: Heros, id: number | null): void {
  sArrete(h);
  h.cible = id;
  h.recalcul = 0;
}

export function appliqueCommande(etat: Etat, c: Commande): void {
  const h = herosDe(etat, c.siege);
  switch (c.type) {
    case 'deplace':
      if (!h) break;
      if (c.x !== 0 || c.y !== 0) sArrete(h);
      h.direction = normaliseDirection(c.x, c.y);
      break;
    case 'va':
      if (h) vaVers(etat, h, c);
      break;
    case 'arrete':
      if (h) sArrete(h);
      break;
    case 'capacite':
      if (h) lanceCapacite(etat, h, c.numero);
      break;
    case 'cible':
      if (h) designe(h, c.id);
      break;
    case 'retour':
      if (h) retourAuQg(etat, h);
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
    case 'point':
      placePoint(etat, c.siege, c.voie);
      break;
    case 'entraine':
      entraine(etat, c.siege);
      break;
    case 'recherche':
      recherche(etat, c.siege, c.paire, c.choix);
      break;
    case 'achete':
      achete(etat, c.siege, c.objet);
      break;
    case 'vend':
      vend(etat, c.siege, c.objet);
      break;
  }
}

function decompteEclats(etat: Etat, dt: number): void {
  for (const e of etat.eclats) {
    e.duree -= dt;
    const h = e.suit === undefined ? undefined : etat.heros.find((x) => x.id === e.suit);
    if (h) e.pos = { ...h.pos };
  }
  etat.eclats = etat.eclats.filter((e) => e.duree > 0);
}

function xpPassive(etat: Etat, dt: number): void {
  for (const j of etat.joueurs) if (j.vivant) gagneXp(etat, j.siege, PROGRESSION.xpParSeconde * dt);
}

function verifieVictoire(etat: Etat): void {
  const vivants = etat.joueurs.filter((j) => j.vivant);
  if (etat.gagnant !== null || vivants.length !== 1 || etat.joueurs.length < 2) return;
  etat.gagnant = vivants[0]?.siege ?? null;
  // le héros gagnant fête la victoire (planche iso_course, ligne victoire)
  for (const h of etat.heros)
    if (h.siege === etat.gagnant && h.reapparition <= 0) prendPose(h, 'victoire', HEROS.dureeVictoire);
}

/** Avance la partie de `dt` secondes après avoir appliqué les commandes reçues. */
export function pas(etat: Etat, commandes: readonly Commande[], dt: number): void {
  etat.sons = [];
  etat.annonces = [];
  // partie finie : seuls les effets finissent de se jouer (l'explosion du dernier QG)
  if (etat.gagnant !== null) return decompteEclats(etat, dt);
  etat.temps += dt;
  for (const c of commandes) appliqueCommande(etat, c);
  produit(etat, dt);
  decompteVague(etat, dt);
  agitNeutres(etat, dt);
  agitMascotte(etat, dt);
  agitLesHeros(etat, dt);
  agitPlantes(etat, dt);
  xpPassive(etat, dt);
  agitUnites(etat, dt);
  tirsDesBatiments(etat, dt);
  avanceProjectiles(etat, dt);
  decompteEclats(etat, dt);
  retireLesMorts(etat);
  verifieVictoire(etat);
}
