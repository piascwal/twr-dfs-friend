/* Économie du village : production des bâtiments, construction et amélioration. */
import { BATIMENTS, CONSTRUCTIBLES, coutAmelioration, pvAuNiveau } from '../donnees/batiments';
import { NB_EMPLACEMENTS, REVENU_QG } from '../donnees/reglages';
import { batimentSur, creeBatiment, joueurDe, positionEmplacement } from './etat';
import type { Etat, Ressource, Siege, Stock, TypeBatiment } from './types';

export const RESSOURCES: readonly Ressource[] = ['pizza', 'matos', 'thune'];

export const peutPayer = (stock: Stock, cout: Stock): boolean => RESSOURCES.every((r) => stock[r] >= cout[r]);

function paie(stock: Stock, cout: Stock): void {
  for (const r of RESSOURCES) stock[r] -= cout[r];
}

/** Ajoute la production de chaque bâtiment, pendant `dt` secondes. */
export function produit(etat: Etat, dt: number): void {
  for (const b of etat.batiments) {
    const joueur = joueurDe(etat, b.siege);
    if (!joueur?.vivant) continue;
    const production = b.type === 'qg' ? REVENU_QG : BATIMENTS[b.type].production;
    for (const r of RESSOURCES) joueur.stock[r] += (production[r] ?? 0) * b.niveau * dt;
  }
}

/** Construit sur un emplacement libre si le joueur peut payer ; renvoie true si c'est fait. */
export function construit(etat: Etat, siege: Siege, emplacement: number, type: TypeBatiment): boolean {
  const joueur = joueurDe(etat, siege);
  const pos = positionEmplacement(siege, emplacement);
  if (!joueur?.vivant || !pos || !CONSTRUCTIBLES.includes(type)) return false;
  if (emplacement < 0 || emplacement >= NB_EMPLACEMENTS || batimentSur(etat, siege, emplacement))
    return false;
  const cout = BATIMENTS[type].cout;
  if (!peutPayer(joueur.stock, cout)) return false;
  paie(joueur.stock, cout);
  creeBatiment(etat, siege, type, emplacement, pos);
  etat.sons.push('construction');
  return true;
}

/** Améliore le bâtiment d'un emplacement (-1 : le QG) ; renvoie true si c'est fait. */
export function ameliore(etat: Etat, siege: Siege, emplacement: number): boolean {
  const joueur = joueurDe(etat, siege);
  const b = batimentSur(etat, siege, emplacement);
  if (!joueur?.vivant || !b || b.niveau >= BATIMENTS[b.type].niveauMax) return false;
  const cout = coutAmelioration(b.type, b.niveau);
  if (!peutPayer(joueur.stock, cout)) return false;
  paie(joueur.stock, cout);
  const ancienMax = b.pvMax;
  b.niveau += 1;
  b.pvMax = pvAuNiveau(b.type, b.niveau);
  b.pv += b.pvMax - ancienMax;
  etat.sons.push('construction');
  return true;
}
