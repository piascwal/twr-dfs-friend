/* Capacités des héros : leurs genres (tir, zone, ruée, soin), leurs icônes et de quoi les écrire en une
   ligne dans les kits (kits.ts). */

/** Icône vectorielle d'une capacité (voir src/ui/icones.ts). */
export type IconeCapacite =
  | 'poing'
  | 'impact'
  | 'rayon'
  | 'onde'
  | 'flocon'
  | 'ruee'
  | 'flamme'
  | 'bouclier'
  | 'palet'
  | 'balle'
  | 'soin'
  | 'tourbillon'
  | 'etoile';

interface CapaciteCommune {
  nom: string;
  icone: IconeCapacite;
  /** Secondes entre deux utilisations. */
  recharge: number;
}

export type Capacite = CapaciteCommune &
  (
    | {
        genre: 'projectile';
        degats: number;
        portee: number;
        vitesse: number;
        rayon: number;
        perforant: boolean;
        etourdit: number;
        /** Attaque de héros que montre le projectile, ou null pour un éclat de couleur. */
        image: string | null;
      }
    | { genre: 'zone'; degats: number; rayon: number; etourdit: number; ralentit: number }
    | { genre: 'ruee'; degats: number; distance: number; rayon: number; etourdit: number }
    | { genre: 'soin'; soin: number; rayon: number }
  );

export const tir = (
  nom: string,
  icone: IconeCapacite,
  recharge: number,
  degats: number,
  portee: number,
  options: Partial<{ perforant: boolean; etourdit: number; image: string; rayon: number }> = {},
): Capacite => ({
  genre: 'projectile',
  nom,
  icone,
  recharge,
  degats,
  portee,
  vitesse: 20,
  rayon: options.rayon ?? 1,
  perforant: options.perforant ?? false,
  etourdit: options.etourdit ?? 0,
  image: options.image ?? null,
});

export const zone = (
  nom: string,
  icone: IconeCapacite,
  recharge: number,
  degats: number,
  rayon: number,
  options: Partial<{ etourdit: number; ralentit: number }> = {},
): Capacite => ({
  genre: 'zone',
  nom,
  icone,
  recharge,
  degats,
  rayon,
  etourdit: options.etourdit ?? 0,
  ralentit: options.ralentit ?? 0,
});

export const ruee = (
  nom: string,
  icone: IconeCapacite,
  recharge: number,
  degats: number,
  distance: number,
  options: Partial<{ etourdit: number }> = {},
): Capacite => ({
  genre: 'ruee',
  nom,
  icone,
  recharge,
  degats,
  distance,
  rayon: 2.5,
  etourdit: options.etourdit ?? 0,
});

export const soin = (
  nom: string,
  icone: IconeCapacite,
  recharge: number,
  valeur: number,
  rayon = 7,
): Capacite => ({
  genre: 'soin',
  nom,
  icone,
  recharge,
  soin: valeur,
  rayon,
});
