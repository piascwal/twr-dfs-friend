/* Les héros : un par personnage de Fighting Friends, avec deux capacités tirées de son style de combat.
   Les images viennent de la banque (fiche du personnage) ; seules les règles sont ici. */

interface CapaciteCommune {
  nom: string;
  icone: string;
  /** Secondes entre deux utilisations. */
  recharge: number;
  /** Pose de la banque montrée pendant la capacité. */
  pose: string;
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
        /** Image du projectile dans la banque, ou null pour un éclat de couleur. */
        image: string | null;
      }
    | { genre: 'zone'; degats: number; rayon: number; etourdit: number; ralentit: number }
    | { genre: 'ruee'; degats: number; distance: number; rayon: number; etourdit: number }
    | { genre: 'soin'; soin: number; rayon: number }
  );

export interface DefinitionHeros {
  /** Identifiant du personnage dans la banque. */
  id: string;
  style: string;
  capacites: [Capacite, Capacite];
}

const tir = (
  nom: string,
  icone: string,
  recharge: number,
  degats: number,
  portee: number,
  options: Partial<{ perforant: boolean; etourdit: number; image: string; pose: string; rayon: number }> = {},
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
  pose: options.pose ?? 'punch_heavy',
});

const zone = (
  nom: string,
  icone: string,
  recharge: number,
  degats: number,
  rayon: number,
  options: Partial<{ etourdit: number; ralentit: number; pose: string }> = {},
): Capacite => ({
  genre: 'zone',
  nom,
  icone,
  recharge,
  degats,
  rayon,
  etourdit: options.etourdit ?? 0,
  ralentit: options.ralentit ?? 0,
  pose: options.pose ?? 'punch_heavy',
});

const ruee = (
  nom: string,
  icone: string,
  recharge: number,
  degats: number,
  distance: number,
  options: Partial<{ etourdit: number; pose: string }> = {},
): Capacite => ({
  genre: 'ruee',
  nom,
  icone,
  recharge,
  degats,
  distance,
  rayon: 2.5,
  etourdit: options.etourdit ?? 0,
  pose: options.pose ?? 'punch_heavy',
});

const soin = (nom: string, icone: string, recharge: number, valeur: number): Capacite => ({
  genre: 'soin',
  nom,
  icone,
  recharge,
  soin: valeur,
  rayon: 7,
  pose: 'win',
});

export const LISTE_HEROS: readonly DefinitionHeros[] = [
  {
    id: 'mat',
    style: 'Boxeur',
    capacites: [
      zone('Rafale de directs', '👊', 6, 90, 3, { pose: 'sp_dash_punch' }),
      ruee('Crochet plongeant', '💥', 9, 110, 9, { etourdit: 0.8, pose: 'sp_hook_lunge' }),
    ],
  },
  {
    id: 'bubu',
    style: 'Énergiste',
    capacites: [
      tir('Rayon', '🔆', 7, 100, 20, { perforant: true, image: 'pj_beam', pose: 'sp_energy_cast' }),
      zone('Déflagration', '💫', 10, 80, 5, { pose: 'sp_burst' }),
    ],
  },
  {
    id: 'roulie',
    style: 'Givre',
    capacites: [
      tir('Éclat qui fige', '❄️', 7, 50, 14, {
        etourdit: 1.5,
        image: 'pj_ice_shard',
        pose: 'sp_energy_cast',
      }),
      tir('Pic de glace', '🧊', 9, 120, 18, { image: 'pj_ice_spike', pose: 'sp_energy_cast' }),
    ],
  },
  {
    id: 'lolo',
    style: 'Lourd',
    capacites: [
      tir('Onde de choc', '🌊', 7, 80, 12, {
        perforant: true,
        image: 'pj_shockwave',
        pose: 'sp_ground_slam',
      }),
      ruee('Charge blindée', '🐗', 10, 90, 10, { etourdit: 1, pose: 'sp_shoulder_charge' }),
    ],
  },
  {
    id: 'jbg',
    style: 'Équilibré',
    capacites: [
      tir('Boule de feu', '🔥', 5, 80, 15, { rayon: 1.4 }),
      zone('Uppercut enflammé', '⬆️', 9, 100, 3, { etourdit: 0.6 }),
    ],
  },
  {
    id: 'jbm',
    style: 'Maître du contre',
    capacites: [soin('Garde', '🛡️', 12, 180), zone('Paume de souffle', '🖐️', 8, 70, 4.5, { etourdit: 0.8 })],
  },
  {
    id: 'mar-1',
    style: 'Hockeyeur',
    capacites: [
      tir('Palet', '🏒', 5, 70, 16, { perforant: true }),
      ruee('Mise en échec', '🧱', 9, 90, 8, { etourdit: 1 }),
    ],
  },
  {
    id: 'roro',
    style: 'Padel',
    capacites: [
      tir('Balle tendue', '🎾', 4, 60, 16),
      zone('Smash sauté', '🏸', 9, 100, 4, { etourdit: 0.5 }),
    ],
  },
  {
    id: 'roulian',
    style: 'Flemmard',
    capacites: [tir('Une-deux au ballon', '⚽', 5, 70, 15), soin('Flemme', '😴', 14, 250)],
  },
  {
    id: 'soso',
    style: 'Voltigeur',
    capacites: [zone('Vrille', '🌀', 6, 80, 3.5), ruee('Glissade', '🛝', 8, 70, 11, { etourdit: 0.5 })],
  },
  {
    id: 'tom',
    style: 'Poing ivre',
    capacites: [
      soin('Esquive titubante', '🥴', 12, 150),
      tir('Gourde en cloche', '🍶', 6, 90, 12, { rayon: 2 }),
    ],
  },
  {
    id: 'clem',
    style: 'Dresseur',
    capacites: [
      ruee('Son animal fonce', '🐕', 7, 90, 10),
      zone('Bond qui étourdit', '🐾', 10, 60, 4, { etourdit: 1.2 }),
    ],
  },
  {
    id: 'elo',
    style: 'Danseuse',
    capacites: [zone('Pirouettes', '💃', 6, 80, 3.5), zone('Projecteurs', '🔦', 10, 40, 6, { ralentit: 3 })],
  },
  {
    id: 'indianne',
    style: 'Yogi',
    capacites: [zone('Mandala', '🔯', 9, 50, 6, { ralentit: 3 }), soin('Esprit totem', '🪶', 14, 220)],
  },
];

export const herosParId = (id: string): DefinitionHeros =>
  LISTE_HEROS.find((h) => h.id === id) ?? (LISTE_HEROS[0] as DefinitionHeros);
