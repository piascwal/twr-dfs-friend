/* Les héros : un par personnage de Fighting Friends, avec deux capacités tirées de son style de combat.
   Les images viennent de la banque (fiche du personnage) ; seules les règles sont ici. */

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
  /** Débloqué au niveau 6. */
  ultime: Capacite;
}

const tir = (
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

const zone = (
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

const ruee = (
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

const soin = (nom: string, icone: IconeCapacite, recharge: number, valeur: number): Capacite => ({
  genre: 'soin',
  nom,
  icone,
  recharge,
  soin: valeur,
  rayon: 7,
});

const BASES: readonly Omit<DefinitionHeros, 'ultime'>[] = [
  {
    id: 'mat',
    style: 'Boxeur',
    capacites: [
      zone('Rafale de directs', 'poing', 6, 90, 3),
      ruee('Crochet plongeant', 'impact', 9, 110, 9, { etourdit: 0.8 }),
    ],
  },
  {
    id: 'bubu',
    style: 'Énergiste',
    capacites: [
      tir('Rayon', 'rayon', 7, 100, 20, { perforant: true, image: 'pj_beam' }),
      zone('Déflagration', 'onde', 10, 80, 5),
    ],
  },
  {
    id: 'roulie',
    style: 'Givre',
    capacites: [
      tir('Éclat qui fige', 'flocon', 7, 50, 14, {
        etourdit: 1.5,
        image: 'pj_ice_shard',
      }),
      tir('Pic de glace', 'flocon', 9, 120, 18, { image: 'pj_ice_spike' }),
    ],
  },
  {
    id: 'lolo',
    style: 'Lourd',
    capacites: [
      tir('Onde de choc', 'onde', 7, 80, 12, {
        perforant: true,
        image: 'pj_shockwave',
      }),
      ruee('Charge blindée', 'ruee', 10, 90, 10, { etourdit: 1 }),
    ],
  },
  {
    id: 'jbg',
    style: 'Équilibré',
    capacites: [
      tir('Boule de feu', 'flamme', 5, 80, 15, { rayon: 1.4 }),
      zone('Uppercut enflammé', 'impact', 9, 100, 3, { etourdit: 0.6 }),
    ],
  },
  {
    id: 'jbm',
    style: 'Maître du contre',
    capacites: [
      soin('Garde', 'bouclier', 12, 180),
      zone('Paume de souffle', 'onde', 8, 70, 4.5, { etourdit: 0.8 }),
    ],
  },
  {
    id: 'mar-1',
    style: 'Hockeyeur',
    capacites: [
      tir('Palet', 'palet', 5, 70, 16, { perforant: true }),
      ruee('Mise en échec', 'ruee', 9, 90, 8, { etourdit: 1 }),
    ],
  },
  {
    id: 'roro',
    style: 'Padel',
    capacites: [
      tir('Balle tendue', 'balle', 4, 60, 16),
      zone('Smash sauté', 'impact', 9, 100, 4, { etourdit: 0.5 }),
    ],
  },
  {
    id: 'roulian',
    style: 'Flemmard',
    capacites: [tir('Une-deux au ballon', 'balle', 5, 70, 15), soin('Flemme', 'soin', 14, 250)],
  },
  {
    id: 'soso',
    style: 'Voltigeur',
    capacites: [
      zone('Vrille', 'tourbillon', 6, 80, 3.5),
      ruee('Glissade', 'ruee', 8, 70, 11, { etourdit: 0.5 }),
    ],
  },
  {
    id: 'tom',
    style: 'Poing ivre',
    capacites: [
      soin('Esquive titubante', 'soin', 12, 150),
      tir('Gourde en cloche', 'balle', 6, 90, 12, { rayon: 2 }),
    ],
  },
  {
    id: 'clem',
    style: 'Dresseur',
    capacites: [
      ruee('Son animal fonce', 'ruee', 7, 90, 10),
      zone('Bond qui étourdit', 'impact', 10, 60, 4, { etourdit: 1.2 }),
    ],
  },
  {
    id: 'elo',
    style: 'Danseuse',
    capacites: [
      zone('Pirouettes', 'tourbillon', 6, 80, 3.5),
      zone('Projecteurs', 'rayon', 10, 40, 6, { ralentit: 3 }),
    ],
  },
  {
    id: 'indianne',
    style: 'Yogi',
    capacites: [
      zone('Mandala', 'tourbillon', 9, 50, 6, { ralentit: 3 }),
      soin('Esprit totem', 'soin', 14, 220),
    ],
  },
];

/** Coups ultimes (niveau 6) : un gros coup de zone, ou un tir dévastateur, dans l'esprit du style. */
const ULTIMES: Record<string, Capacite> = {
  mat: zone('Uppercut du champion', 'poing', 45, 260, 4.5, { etourdit: 1.5 }),
  bubu: tir('Hyper rayon', 'rayon', 45, 300, 26, { perforant: true, rayon: 2, image: 'pj_beam' }),
  roulie: zone('Blizzard', 'flocon', 50, 180, 7, { ralentit: 4, etourdit: 1 }),
  lolo: zone('Séisme', 'onde', 50, 240, 6.5, { etourdit: 1.5 }),
  'mar-1': tir('Lancer frappé', 'palet', 40, 320, 24, { perforant: true, rayon: 1.6 }),
};

const ULTIME_PAR_DEFAUT = zone('Coup de grâce', 'etoile', 50, 220, 5.5, { etourdit: 1 });

export const LISTE_HEROS: readonly DefinitionHeros[] = BASES.map((h) => ({
  ...h,
  ultime: ULTIMES[h.id] ?? ULTIME_PAR_DEFAUT,
}));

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
