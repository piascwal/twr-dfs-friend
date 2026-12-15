/* Les héros : un par personnage de Fighting Friends, avec le kit tiré de son thème (kits.ts) et les
   statistiques de sa famille. Les images viennent de la banque (fiche du personnage, planche d'attaques). */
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

/** Personnages qui ont déjà leur quartier dessiné dans la banque (les autres prennent un quartier neutre). */
export const HEROS_AVEC_QUARTIER = ['lolo', 'mat', 'bubu', 'roulie', 'mar-1'] as const;

/** Le quartier de chaque héros (thème de ses bâtiments). */
export const NOMS_QUARTIERS: Record<string, string> = {
  lolo: 'Le bar du Lez',
  mat: 'Le festival de glisse',
  bubu: 'La Tarasque',
  roulie: 'Le temple des oracles',
  'mar-1': 'La patinoire',
  roro: 'Le club de padel',
  clem: 'Le refuge animalier',
  elo: "L'école de danse",
  indianne: 'Le studio de yoga',
  tom: 'La brasserie',
  roulian: 'Le camping',
  soso: "La salle d'escalade",
  jbg: 'Le dojo',
  jbm: "L'école d'arts martiaux",
};

export const herosParId = (id: string): DefinitionHeros =>
  LISTE_HEROS.find((h) => h.id === id) ?? (LISTE_HEROS[0] as DefinitionHeros);

/** Statistiques de famille d'un héros. */
export const familleDe = (id: string): (typeof FAMILLES)[Famille] => FAMILLES[herosParId(id).famille];

/** Référence d'une image de la planche d'attaques d'un héros, portée par un projectile ou un éclat. */
export const imageAttaque = (heros: string, ligne: number): string => `${heros}-attaques:${ligne}`;

/** Inverse de imageAttaque (null pour une autre image). */
export function lisImageAttaque(image: string | null): { heros: string; ligne: number } | null {
  const m = image ? /^(.+)-attaques:([0-3])$/.exec(image) : null;
  return m?.[1] && m[2] ? { heros: m[1], ligne: Number(m[2]) } : null;
}
