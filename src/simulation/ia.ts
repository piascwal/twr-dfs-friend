/* Intelligence artificielle simple : suit un plan de construction et mène son héros au front.
   Elle ne triche pas : elle produit les mêmes commandes qu'un joueur. */
import { BATIMENTS, coutAmelioration } from '../donnees/batiments';
import { herosParId } from '../donnees/heros';
import { NB_EMPLACEMENTS } from '../donnees/reglages';
import { distance, pointDeGarde, positionQg } from './carte';
import { plusProche } from './combat';
import { peutPayer } from './economie';
import { batimentSur, herosDe, joueurDe } from './etat';
import type { Commande, Etat, Heros, Joueur, Siege, TypeBatiment, Vec } from './types';

const PLAN: readonly TypeBatiment[] = [
  'foodtruck',
  'skateshop',
  'salle',
  'foodtruck',
  'buvette',
  'sono',
  'salle',
  'buvette',
];
/** Distance à laquelle le héros de l'IA va chercher la bagarre. */
const AGRESSIVITE = 14;
/** Part de vie sous laquelle il rentre se soigner. */
const REPLI = 0.3;

function emplacementLibre(etat: Etat, siege: Siege): number {
  for (let i = 0; i < NB_EMPLACEMENTS; i++) if (!batimentSur(etat, siege, i)) return i;
  return -1;
}

function decisionVillage(etat: Etat, j: Joueur): Commande | null {
  const construits = etat.batiments.filter((b) => b.siege === j.siege && b.type !== 'qg').length;
  const prochain = PLAN[construits];
  const libre = emplacementLibre(etat, j.siege);
  if (prochain && libre >= 0) {
    if (!peutPayer(j.stock, BATIMENTS[prochain].cout)) return null;
    return { type: 'construit', siege: j.siege, emplacement: libre, batiment: prochain };
  }
  const aAmeliorer = etat.batiments
    .filter((b) => b.siege === j.siege && b.niveau < BATIMENTS[b.type].niveauMax)
    .sort((a, b) => a.niveau - b.niveau)[0];
  if (!aAmeliorer || !peutPayer(j.stock, coutAmelioration(aAmeliorer.type, aAmeliorer.niveau))) return null;
  return { type: 'ameliore', siege: j.siege, emplacement: aAmeliorer.emplacement };
}

const vers = (de: Vec, a: Vec): Vec => ({ x: a.x - de.x, y: a.y - de.y });

/** Le fetard allié le plus avancé, ou le point de garde du centre. */
function front(etat: Etat, siege: Siege): Vec {
  const maison = positionQg(siege);
  let meilleur: Vec | null = null;
  for (const s of etat.fetards)
    if (s.siege === siege && (!meilleur || distance(s.pos, maison) > distance(meilleur, maison)))
      meilleur = s.pos;
  return meilleur ?? pointDeGarde(siege, 1);
}

function porteeCapacite(perso: string, numero: 0 | 1): number {
  const c = herosParId(perso).capacites[numero];
  if (c.genre === 'projectile') return c.portee * 0.7;
  if (c.genre === 'ruee') return c.distance;
  return c.rayon;
}

function decisionHeros(etat: Etat, h: Heros): Commande[] {
  if (h.reapparition > 0) return [];
  const siege = h.siege;
  if (h.pv < h.pvMax * REPLI) {
    const d = vers(h.pos, positionQg(siege));
    return [{ type: 'deplace', siege, ...d }];
  }
  const ennemi = plusProche(etat, siege, h.pos, AGRESSIVITE);
  if (!ennemi) {
    const but = front(etat, siege);
    const d = vers(h.pos, but);
    return [{ type: 'deplace', siege, ...(Math.hypot(d.x, d.y) < 2 ? { x: 0, y: 0 } : d) }];
  }
  const ecartEnnemi = distance(h.pos, ennemi.pos) - ennemi.rayon;
  const commandes: Commande[] = [];
  for (const numero of [0, 1] as const)
    if (h.recharges[numero] === 0 && ecartEnnemi <= porteeCapacite(h.perso, numero))
      commandes.push({ type: 'capacite', siege, numero });
  const d = ecartEnnemi > 1.5 ? vers(h.pos, ennemi.pos) : { x: 0, y: 0 };
  commandes.push({ type: 'deplace', siege, ...d });
  return commandes;
}

/** Commandes de l'IA qui tient ce siège pour ce pas. */
export function decideIA(etat: Etat, siege: Siege): Commande[] {
  const j = joueurDe(etat, siege);
  const h = herosDe(etat, siege);
  if (!j?.vivant) return [];
  const commandes = h ? decisionHeros(etat, h) : [];
  const village = decisionVillage(etat, j);
  if (village) commandes.push(village);
  return commandes;
}
