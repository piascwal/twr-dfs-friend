/* Économie du quartier : production, constructions, améliorations, âges et recherches. */
import {
  BATIMENTS,
  coutAmelioration,
  niveauMaxPourAge,
  production,
  pvAuNiveau,
  remiseLabo,
} from '../donnees/batiments';
import { AGE_MAX, RECHERCHES, coutEntrainement, coutRecherche } from '../donnees/progression';
import { BASE, NEUTRES, REVENU_QG } from '../donnees/reglages';
import { bonusDe, bonusJoueur } from './bonus';
import { distance, NB_EMPLACEMENTS, positionQg } from './carte';
import { eclat } from './combat';
import { facteurProduction } from './difficulte';
import { batimentSur, creeBatiment, herosDe, joueurDe, positionEmplacement, qgDe } from './etat';
import { ajustePv } from './progression';
import type { Batiment, Etat, Joueur, Siege, Stock, TypeBatiment } from './types';

const RESSOURCES = ['materiaux', 'argent', 'reputation'] as const;

/** Le héros est debout à sa base : la seule façon de construire. Améliorer, rechercher et entraîner se font
    de n'importe où. */
export function heroALaBase(etat: Etat, siege: Siege): boolean {
  const h = herosDe(etat, siege);
  return !!h && h.reapparition <= 0 && distance(h.pos, positionQg(siege)) <= BASE.rayon;
}

/** Applique la remise sur les coûts (recherche « Bons plans »). */
export function coutReel(etat: Etat, siege: Siege, cout: Stock): Stock {
  const f = Math.max(0.4, 1 - bonusDe(etat, siege).couts);
  return {
    materiaux: Math.round(cout.materiaux * f),
    argent: Math.round(cout.argent * f),
    reputation: cout.reputation,
  };
}

export const peutPayer = (j: Joueur, cout: Stock): boolean => RESSOURCES.every((r) => j.stock[r] >= cout[r]);

function paie(j: Joueur, cout: Stock): boolean {
  if (!peutPayer(j, cout)) return false;
  for (const r of RESSOURCES) j.stock[r] -= cout[r];
  return true;
}

/** Revenus par seconde d'un joueur (QG, bâtiments, antennes, bonus). */
export function revenus(etat: Etat, j: Joueur): Stock {
  const b = bonusJoueur(etat, j);
  const total: Stock = { ...REVENU_QG };
  for (const bat of etat.batiments) {
    if (bat.siege !== j.siege) continue;
    const p = production(bat.type, bat.niveau);
    for (const r of RESSOURCES) total[r] += p[r];
  }
  const antennes = etat.antennes.filter((a) => a.proprio === j.siege).length;
  const f = 1 + b.production;
  return {
    materiaux: total.materiaux * f + b.materiauxFixe,
    argent: total.argent * f + b.argentFixe + antennes * NEUTRES.revenuAntenne,
    reputation: total.reputation * (1 + b.reputation),
  };
}

export function produit(etat: Etat, dt: number): void {
  for (const j of etat.joueurs) {
    if (!j.vivant) continue;
    const r = revenus(etat, j);
    const f = facteurProduction(etat, j) * dt;
    for (const k of RESSOURCES) j.stock[k] += r[k] * f;
    j.gagne += (r.materiaux + r.argent + r.reputation) * f;
    j.bonusCamp = Math.max(0, j.bonusCamp - dt);
    j.bonusBoss = Math.max(0, j.bonusBoss - dt);
    j.deblaiement = j.deblaiement.map((d) => Math.max(0, d - dt));
    const reparation = bonusJoueur(etat, j).reparation;
    if (reparation > 0)
      for (const b of etat.batiments)
        if (b.siege === j.siege) b.pv = Math.min(b.pvMax, b.pv + b.pvMax * reparation * dt);
  }
}

/** PV max d'un bâtiment avec le bonus « Béton armé ». */
const pvMaxAvecBonus = (etat: Etat, siege: Siege, type: TypeBatiment, niveau: number): number =>
  Math.round(pvAuNiveau(type, niveau) * (1 + bonusDe(etat, siege).batimentsPv));

/** Le héros profite tout de suite de ce que son bâtiment lui apporte. */
function renforceHeros(etat: Etat, siege: Siege): void {
  const h = herosDe(etat, siege);
  if (h && h.reapparition <= 0) ajustePv(etat, h);
}

export function peutConstruire(etat: Etat, siege: Siege, type: TypeBatiment): boolean {
  const j = joueurDe(etat, siege);
  return !!j && type !== 'qg' && type !== 'tour' && j.age >= BATIMENTS[type].age;
}

/** Emplacement vide et déblayé : on peut y construire. */
export function emplacementDispo(etat: Etat, siege: Siege, emplacement: number): boolean {
  const j = joueurDe(etat, siege);
  return !!j && !batimentSur(etat, siege, emplacement) && (j.deblaiement[emplacement] ?? 0) <= 0;
}

export function construit(etat: Etat, siege: Siege, emplacement: number, type: TypeBatiment): void {
  const j = joueurDe(etat, siege);
  const pos = positionEmplacement(siege, emplacement);
  if (!heroALaBase(etat, siege)) return;
  if (!j || !j.vivant || !pos || emplacement < 0 || emplacement >= NB_EMPLACEMENTS) return;
  if (!peutConstruire(etat, siege, type) || !emplacementDispo(etat, siege, emplacement)) return;
  if (!paie(j, coutReel(etat, siege, BATIMENTS[type].cout))) return;
  const b = creeBatiment(etat, siege, type, emplacement, { ...pos });
  b.pv = b.pvMax = pvMaxAvecBonus(etat, siege, type, 1);
  renforceHeros(etat, siege);
  eclat(etat, 'chantier', pos, 2.5, '#ffffff', 0.9);
  etat.sons.push('construction');
}

/** Ce bâtiment peut monter d'un niveau, et le joueur a de quoi payer. */
export function ameliorable(etat: Etat, j: Joueur, b: Batiment): boolean {
  if (b.siege !== j.siege || b.emplacement < 0 || b.niveau >= niveauMaxPourAge(j.age)) return false;
  return peutPayer(j, coutReel(etat, j.siege, coutAmelioration(b.type, b.niveau)));
}

export function ameliore(etat: Etat, siege: Siege, emplacement: number): void {
  const j = joueurDe(etat, siege);
  const b = batimentSur(etat, siege, emplacement);
  if (!j || !b || b.niveau >= niveauMaxPourAge(j.age)) return;
  if (!paie(j, coutReel(etat, siege, coutAmelioration(b.type, b.niveau)))) return;
  b.niveau++;
  const pvMax = pvMaxAvecBonus(etat, siege, b.type, b.niveau);
  b.pv += pvMax - b.pvMax;
  b.pvMax = pvMax;
  renforceHeros(etat, siege);
  eclat(etat, 'chantier', b.pos, 2.5, '#ffd23d', 0.9);
  eclat(etat, 'niveau', b.pos, 2.4, '#ffd23d', 1.1);
  etat.sons.push('construction');
}

/** Passe à l'âge suivant (quand assez de points de niveau sont placés sur le QG) : le QG grandit et de
    nouveaux bâtiments et niveaux se débloquent. */
export function avanceAge(etat: Etat, siege: Siege): void {
  const j = joueurDe(etat, siege);
  const qg = qgDe(etat, siege);
  if (!j || !qg || j.age >= AGE_MAX) return;
  j.age++;
  qg.niveau = j.age;
  const pvMax = pvMaxAvecBonus(etat, siege, 'qg', j.age);
  qg.pv += pvMax - qg.pvMax;
  qg.pvMax = pvMax;
  eclat(etat, 'niveau', qg.pos, 4, '#ffd23d', 1.2);
  etat.sons.push('niveau');
}

/** Coût d'une recherche pour ce joueur (remise du meilleur laboratoire et des bons plans). */
export function coutDeRecherche(etat: Etat, siege: Siege, paire: number): Stock | null {
  const p = RECHERCHES[paire];
  const labos = etat.batiments.filter((b) => b.siege === siege && b.type === 'laboratoire');
  if (!p || labos.length === 0) return null;
  const remise = 1 - remiseLabo(Math.max(...labos.map((b) => b.niveau)));
  const base = coutRecherche(p.age);
  return coutReel(etat, siege, {
    materiaux: base.materiaux * remise,
    argent: base.argent * remise,
    reputation: 0,
  });
}

export function recherche(etat: Etat, siege: Siege, paire: number, choix: number): void {
  const j = joueurDe(etat, siege);
  const p = RECHERCHES[paire];
  const cout = coutDeRecherche(etat, siege, paire);
  if (!j || !p || !cout || j.age < p.age || j.recherches[paire] !== -1) return;
  if (choix !== 0 && choix !== 1) return;
  if (!paie(j, cout)) return;
  j.recherches[paire] = choix;
  // les PV des bâtiments suivent tout de suite un bonus de PV
  for (const b of etat.batiments) {
    if (b.siege !== siege || b.type === 'tour') continue;
    const pvMax = pvMaxAvecBonus(etat, siege, b.type, b.niveau);
    b.pv += Math.max(0, pvMax - b.pvMax);
    b.pvMax = pvMax;
  }
  etat.sons.push('niveau');
}

/** Une séance d'entraînement : toutes les futures recrues sont plus fortes. */
export function entraine(etat: Etat, siege: Siege): void {
  const j = joueurDe(etat, siege);
  if (!j || !j.vivant) return;
  if (!paie(j, coutReel(etat, siege, coutEntrainement(j.entrainement)))) return;
  j.entrainement++;
  etat.sons.push('niveau');
}
