/* Les bâtiments d'un quartier : même fonction pour tous les héros, look propre à chacun (images des
   quartiers dans la banque). Coûts, PV et effets par niveau, et le texte qui décrit l'effet. */
import type { Stock, TypeBatiment } from '../simulation/types';

export type TailleBatiment = 'grand' | 'moyen' | 'petit';

export interface DefinitionBatiment {
  type: TypeBatiment;
  nom: string;
  /** Âge du quartier à partir duquel on peut le bâtir. */
  age: number;
  taille: TailleBatiment;
  cout: Stock;
  pvBase: number;
  pvParNiveau: number;
}

const stock = (materiaux: number, argent: number, reputation = 0): Stock => ({
  materiaux,
  argent,
  reputation,
});

export const BATIMENTS: Record<TypeBatiment, DefinitionBatiment> = {
  qg: {
    type: 'qg',
    nom: 'Citadelle',
    age: 1,
    taille: 'grand',
    cout: stock(0, 0),
    pvBase: 3200,
    pvParNiveau: 1000,
  },
  atelier: {
    type: 'atelier',
    nom: 'Forge',
    age: 1,
    taille: 'moyen',
    cout: stock(60, 50),
    pvBase: 450,
    pvParNiveau: 200,
  },
  commerce: {
    type: 'commerce',
    nom: 'Trésor',
    age: 1,
    taille: 'moyen',
    cout: stock(90, 30),
    pvBase: 450,
    pvParNiveau: 200,
  },
  caserne: {
    type: 'caserne',
    nom: "Salle d'armes",
    age: 1,
    taille: 'moyen',
    cout: stock(110, 90),
    pvBase: 550,
    pvParNiveau: 250,
  },
  'tour-de-garde': {
    type: 'tour-de-garde',
    nom: 'Vigie',
    age: 1,
    taille: 'petit',
    cout: stock(100, 70),
    pvBase: 600,
    pvParNiveau: 250,
  },
  'stand-de-tir': {
    type: 'stand-de-tir',
    nom: 'Portail des arcanes',
    age: 2,
    taille: 'petit',
    cout: stock(160, 140),
    pvBase: 500,
    pvParNiveau: 220,
  },
  laboratoire: {
    type: 'laboratoire',
    nom: 'Observatoire',
    age: 2,
    taille: 'moyen',
    cout: stock(200, 180),
    pvBase: 500,
    pvParNiveau: 220,
  },
  monument: {
    type: 'monument',
    nom: 'Statue du héros',
    age: 3,
    taille: 'moyen',
    cout: stock(400, 400),
    pvBase: 900,
    pvParNiveau: 300,
  },
  tour: {
    type: 'tour',
    nom: "Tour d'avenue",
    age: 1,
    taille: 'petit',
    cout: stock(0, 0),
    pvBase: 0,
    pvParNiveau: 0,
  },
};

/** Bâtiments qu'on peut poser sur un emplacement, dans l'ordre du menu. */
export const CONSTRUCTIBLES: readonly TypeBatiment[] = [
  'atelier',
  'commerce',
  'caserne',
  'tour-de-garde',
  'stand-de-tir',
  'laboratoire',
  'monument',
];

/** Rayon de collision au sol selon la taille. */
export const RAYON_TAILLE: Record<TailleBatiment, number> = { grand: 3.6, moyen: 2.4, petit: 1.6 };

export const NIVEAU_MAX = 5;
/** Le niveau d'un bâtiment ne dépasse pas l'âge du quartier + 1. */
export const niveauMaxPourAge = (age: number): number => Math.min(NIVEAU_MAX, age + 1);

const HAUSSE_COUT = 1.6;

export function coutAmelioration(type: TypeBatiment, niveau: number): Stock {
  const c = BATIMENTS[type].cout;
  const f = HAUSSE_COUT ** niveau;
  return stock(Math.round(c.materiaux * f), Math.round(c.argent * f), Math.round(c.reputation * f));
}

export const pvAuNiveau = (type: TypeBatiment, niveau: number): number =>
  BATIMENTS[type].pvBase + BATIMENTS[type].pvParNiveau * (niveau - 1);

/** Production par seconde d'un bâtiment (avant les bonus de recherche). */
export function production(type: TypeBatiment, niveau: number): Stock {
  if (type === 'atelier') return stock(1.4 * niveau, 0);
  if (type === 'commerce') return stock(0, 1.4 * niveau);
  if (type === 'monument') return stock(0, 0, 0.25 * niveau);
  return stock(0, 0);
}

/** Tir d'un bâtiment qui défend (QG, tours de garde). */
export function tirDe(
  type: TypeBatiment,
  niveau: number,
): { degats: number; portee: number; cadence: number } | null {
  if (type === 'qg') return { degats: 30 + 15 * niveau, portee: 12, cadence: 1 };
  if (type === 'tour-de-garde') return { degats: 18 + 14 * niveau, portee: 11, cadence: 0.8 };
  return null;
}

/** Recrues ajoutées à chaque vague, sur chaque avenue. */
export const recruesEnPlus = (type: TypeBatiment, niveau: number): number =>
  type === 'caserne' || type === 'stand-de-tir' ? niveau : 0;

/** Bonus de production du monument pour tout le quartier (part). */
export const bonusMonument = (niveau: number): number => 0.06 * niveau;

/** Réduction du coût des recherches par niveau de laboratoire (part). */
export const remiseLabo = (niveau: number): number => 0.1 * (niveau - 1);

const arrondi = (v: number): string => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ','));

/** Ce que fait le bâtiment à ce niveau, en quelques mots (pour l'écran « avant → après »). */
export function effet(type: TypeBatiment, niveau: number): string {
  switch (type) {
    case 'atelier':
      return `${arrondi(production(type, niveau).materiaux)} pierre/s`;
    case 'commerce':
      return `${arrondi(production(type, niveau).argent)} or/s`;
    case 'monument':
      return `${arrondi(production(type, niveau).reputation)} gloire/s, production +${Math.round(bonusMonument(niveau) * 100)} %`;
    case 'caserne':
      return `+${niveau} garde${niveau > 1 ? 's' : ''} par avenue`;
    case 'stand-de-tir':
      return `+${niveau} arcaniste${niveau > 1 ? 's' : ''} par avenue`;
    case 'laboratoire':
      return niveau > 1 ? `recherches −${Math.round(remiseLabo(niveau) * 100)} %` : 'débloque les recherches';
    case 'tour-de-garde':
    case 'qg': {
      const t = tirDe(type, niveau);
      return t ? `${t.degats} dégâts, portée ${t.portee} m` : '';
    }
    case 'tour':
      return '';
  }
}
