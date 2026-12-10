/* Bâtiments du village : coût, vie, production, et ce que chacun apporte à chaque niveau. */
import type { Stock, TypeBatiment } from '../simulation/types';

export interface DefinitionBatiment {
  nom: string;
  icone: string;
  couleur: string;
  pvMax: number;
  cout: Stock;
  /** Production par seconde au niveau 1 (multipliée par le niveau). */
  production: Partial<Stock>;
  /** Fêtards envoyés à chaque vague au niveau 1 (plus un par niveau). */
  fetards: number;
  /** Tir automatique sur les ennemis proches. */
  tir: { degats: number; portee: number; cadence: number } | null;
  niveauMax: number;
}

const rien: Stock = { pizza: 0, matos: 0, thune: 0 };

export const BATIMENTS: Record<TypeBatiment, DefinitionBatiment> = {
  qg: {
    nom: 'QG',
    icone: '🚐',
    couleur: '#b9a27a',
    pvMax: 4000,
    cout: { pizza: 200, matos: 300, thune: 200 },
    production: {},
    fetards: 0,
    tir: { degats: 40, portee: 11, cadence: 1.2 },
    niveauMax: 3,
  },
  foodtruck: {
    nom: 'Food-truck',
    icone: '🍕',
    couleur: '#d9b44a',
    pvMax: 500,
    cout: { ...rien, matos: 50 },
    production: { pizza: 2.5 },
    fetards: 0,
    tir: null,
    niveauMax: 3,
  },
  skateshop: {
    nom: 'Skateshop',
    icone: '🛹',
    couleur: '#3d6bd6',
    pvMax: 500,
    cout: { ...rien, matos: 40, pizza: 20 },
    production: { matos: 2.5 },
    fetards: 0,
    tir: null,
    niveauMax: 3,
  },
  buvette: {
    nom: 'Buvette',
    icone: '💶',
    couleur: '#c0392b',
    pvMax: 600,
    cout: { ...rien, matos: 80, pizza: 30 },
    production: { thune: 1.5 },
    fetards: 0,
    tir: null,
    niveauMax: 3,
  },
  salle: {
    nom: 'Salle des fêtes',
    icone: '🪩',
    couleur: '#a04ad9',
    pvMax: 800,
    cout: { ...rien, matos: 100, thune: 30 },
    production: {},
    fetards: 2,
    tir: null,
    niveauMax: 3,
  },
  sono: {
    nom: 'Sono',
    icone: '🔊',
    couleur: '#5b5f6b',
    pvMax: 900,
    cout: { ...rien, matos: 70, thune: 50 },
    production: {},
    fetards: 0,
    tir: { degats: 30, portee: 10, cadence: 1 },
    niveauMax: 3,
  },
};

/** Bâtiments que l'on peut poser sur un emplacement libre. */
export const CONSTRUCTIBLES: readonly TypeBatiment[] = ['foodtruck', 'skateshop', 'buvette', 'salle', 'sono'];

/** Coût pour passer au niveau suivant : le coût de construction multiplié par le niveau visé. */
export function coutAmelioration(type: TypeBatiment, niveauActuel: number): Stock {
  const base = BATIMENTS[type].cout;
  const facteur = niveauActuel + 1;
  return { pizza: base.pizza * facteur, matos: base.matos * facteur, thune: base.thune * facteur };
}

/** Vie maximale d'un bâtiment à un niveau donné (+50 % par niveau). */
export const pvAuNiveau = (type: TypeBatiment, niveau: number): number =>
  Math.round(BATIMENTS[type].pvMax * (1 + 0.5 * (niveau - 1)));
