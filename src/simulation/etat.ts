/* Création d'une partie et petits accès à l'état partagés par les systèmes. */
import { pvAuNiveau } from '../donnees/batiments';
import { HEROS, PREMIERE_VAGUE, STOCK_DEPART } from '../donnees/reglages';
import { positionQg, positionsEmplacements } from './carte';
import type { Batiment, Effets, Etat, Heros, Joueur, Siege, TypeBatiment, Vec } from './types';

export interface JoueurPartie {
  siege: Siege;
  nom: string;
  heros: string;
  ia: boolean;
}

export const sansEffets = (): Effets => ({ etourdi: 0, ralenti: 0 });

export const nouvelId = (etat: Etat): number => etat.prochainId++;

export function creeBatiment(
  etat: Etat,
  siege: Siege,
  type: TypeBatiment,
  emplacement: number,
  pos: Vec,
): Batiment {
  const pv = pvAuNiveau(type, 1);
  const b: Batiment = {
    id: nouvelId(etat),
    siege,
    type,
    niveau: 1,
    emplacement,
    pos,
    pv,
    pvMax: pv,
    recharge: 0,
  };
  etat.batiments.push(b);
  return b;
}

function creeHeros(etat: Etat, j: JoueurPartie): Heros {
  const c = positionQg(j.siege);
  return {
    id: nouvelId(etat),
    siege: j.siege,
    perso: j.heros,
    pos: { x: c.x + 3, y: c.y + 3 },
    pv: HEROS.pvMax,
    pvMax: HEROS.pvMax,
    direction: { x: 0, y: 0 },
    regard: { x: 1, y: 0 },
    recharge: 0,
    recharges: [0, 0],
    pose: null,
    dureePose: 0,
    reapparition: 0,
    effets: sansEffets(),
    gauche: false,
  };
}

/** Nouvelle partie : un QG et un héros par joueur. */
export function creePartie(joueurs: readonly JoueurPartie[]): Etat {
  const etat: Etat = {
    temps: 0,
    prochainId: 1,
    vague: PREMIERE_VAGUE,
    joueurs: [],
    batiments: [],
    fetards: [],
    heros: [],
    projectiles: [],
    eclats: [],
    gagnant: null,
    sons: [],
  };
  for (const j of joueurs) {
    const joueur: Joueur = {
      ...j,
      stock: { ...STOCK_DEPART },
      posture: 'attaque',
      vivant: true,
      routeSuivante: 0,
    };
    etat.joueurs.push(joueur);
    creeBatiment(etat, j.siege, 'qg', -1, positionQg(j.siege));
    etat.heros.push(creeHeros(etat, j));
  }
  return etat;
}

export const joueurDe = (etat: Etat, siege: Siege): Joueur | undefined =>
  etat.joueurs.find((j) => j.siege === siege);

export const qgDe = (etat: Etat, siege: Siege): Batiment | undefined =>
  etat.batiments.find((b) => b.siege === siege && b.type === 'qg');

export const herosDe = (etat: Etat, siege: Siege): Heros | undefined =>
  etat.heros.find((h) => h.siege === siege);

export const batimentSur = (etat: Etat, siege: Siege, emplacement: number): Batiment | undefined =>
  etat.batiments.find((b) => b.siege === siege && b.emplacement === emplacement);

export const positionEmplacement = (siege: Siege, emplacement: number): Vec | undefined =>
  positionsEmplacements(siege)[emplacement];

export const siegesVivants = (etat: Etat): Siege[] =>
  etat.joueurs.filter((j) => j.vivant).map((j) => j.siege);
