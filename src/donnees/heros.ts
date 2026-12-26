/* Les héros : un par personnage de Fighting Friends, avec le kit tiré de son thème (kits.ts) et les
   statistiques de sa famille. Leur apparence est sculptée dans monde/sculpture, leurs effets dans monde/effets. */
import { KITS, type Famille, type Kit } from './kits';

export type { Capacite, IconeCapacite } from './capacites';
export type { Famille } from './kits';

export type DefinitionHeros = Kit;

/** Ce que chaque famille change aux statistiques de base (HEROS dans reglages) : multiplicateurs de PV et de
    dégâts de l'attaque de base, portée en mètres et secondes entre deux attaques de base. */
export const FAMILLES: Record<
  Famille,
  { nom: string; pv: number; degats: number; portee: number; cadence: number }
> = {
  melee: { nom: 'Mêlée', pv: 1.25, degats: 1.15, portee: 2.2, cadence: 0.7 },
  distance: { nom: 'Distance', pv: 0.85, degats: 0.85, portee: 9, cadence: 0.9 },
  soutien: { nom: 'Soutien', pv: 0.95, degats: 0.7, portee: 7, cadence: 0.95 },
};

export const LISTE_HEROS: readonly DefinitionHeros[] = KITS;

/** Le quartier de chaque héros (thème de ses bâtiments). */
export const NOMS_QUARTIERS: Record<string, string> = {
  lolo: 'Les Rives du Lez',
  mat: 'Le Fief de la glisse',
  bubu: 'Le Repaire de la Tarasque',
  roulie: 'Le Temple des oracles',
  'mar-1': 'Le Palais de glace',
  roro: 'Les Arènes du padel',
  clem: 'La Forêt de la meute',
  elo: 'Le Palais de minuit',
  indianne: 'Le Sanctuaire serein',
  tom: 'La Grande Scène',
  roulian: "Les Roches de l'Estérel",
  soso: 'Le Comptoir des voyages',
  jbg: 'La Tour des comptes',
  jbm: 'Les Landes de Bretagne',
};

export const herosParId = (id: string): DefinitionHeros =>
  LISTE_HEROS.find((h) => h.id === id) ?? (LISTE_HEROS[0] as DefinitionHeros);

/** Statistiques de famille d'un héros. */
export const familleDe = (id: string): (typeof FAMILLES)[Famille] => FAMILLES[herosParId(id).famille];

/** Référence d'une attaque d'un héros (0 base, 1 et 2 capacités, 3 ultime), portée par un projectile ou un éclat. */
export const imageAttaque = (heros: string, ligne: number): string => `${heros}-attaques:${ligne}`;

/** Inverse de imageAttaque (null pour un tir ordinaire). */
export function lisImageAttaque(image: string | null): { heros: string; ligne: number } | null {
  const m = image ? /^(.+)-attaques:([0-3])$/.exec(image) : null;
  return m?.[1] && m[2] ? { heros: m[1], ligne: Number(m[2]) } : null;
}
