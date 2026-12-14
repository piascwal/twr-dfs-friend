/* Les héros : un par personnage de Fighting Friends, avec deux capacités tirées de son style, toutes sans
   violence (confettis, bulles, musique, danse : personne ne frappe).
   Les images viennent de la banque (fiche du personnage) ; seules les règles sont ici. */

/** Icône vectorielle d'une capacité (voir src/ui/icones.ts). */
export type IconeCapacite =
  | 'confettis'
  | 'bulle'
  | 'note'
  | 'ballon'
  | 'disco'
  | 'rayon'
  | 'onde'
  | 'flocon'
  | 'ruee'
  | 'bouclier'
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
    style: 'Sportif',
    capacites: [
      zone('Échauffement collectif', 'note', 6, 90, 3),
      ruee('Sprint en musique', 'ruee', 9, 110, 9, { etourdit: 0.8 }),
    ],
  },
  {
    id: 'bubu',
    style: 'Énergiste',
    capacites: [
      tir('Rayon disco', 'rayon', 7, 100, 20, { perforant: true }),
      zone('Boule à facettes', 'disco', 10, 80, 5),
    ],
  },
  {
    id: 'roulie',
    style: 'Givre',
    capacites: [
      tir('Flocons qui figent', 'flocon', 7, 50, 14, { etourdit: 1.5 }),
      tir('Rafale de flocons', 'flocon', 9, 120, 18),
    ],
  },
  {
    id: 'lolo',
    style: 'Bâtisseur',
    capacites: [
      tir('Canon à confettis', 'confettis', 7, 80, 12, { perforant: true }),
      ruee('Grande parade', 'ruee', 10, 90, 10, { etourdit: 1 }),
    ],
  },
  {
    id: 'jbg',
    style: 'Équilibré',
    capacites: [
      tir('Ballon de baudruche', 'ballon', 5, 80, 15, { rayon: 1.4 }),
      zone('Pluie de serpentins', 'confettis', 9, 100, 3, { etourdit: 0.6 }),
    ],
  },
  {
    id: 'jbm',
    style: 'Zen',
    capacites: [
      soin('Pause zen', 'bouclier', 12, 180),
      zone('Souffle de bulles', 'bulle', 8, 70, 4.5, { etourdit: 0.8 }),
    ],
  },
  {
    id: 'mar-1',
    style: 'Supporter',
    capacites: [
      tir('Lancer de t-shirts', 'confettis', 5, 70, 16, { perforant: true }),
      ruee('Glissade sur la glace', 'ruee', 9, 90, 8, { etourdit: 1 }),
    ],
  },
  {
    id: 'roro',
    style: 'Padel',
    capacites: [
      tir('Balle en mousse', 'balle', 4, 60, 16),
      zone('Smash de confettis', 'confettis', 9, 100, 4, { etourdit: 0.5 }),
    ],
  },
  {
    id: 'roulian',
    style: 'Flemmard',
    capacites: [tir('Ballon de plage', 'ballon', 5, 70, 15), soin('Flemme', 'soin', 14, 250)],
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
    style: 'Équilibriste',
    capacites: [
      soin('Esquive titubante', 'soin', 12, 150),
      tir('Pluie de bulles', 'bulle', 6, 90, 12, { rayon: 2 }),
    ],
  },
  {
    id: 'clem',
    style: 'Dresseur',
    capacites: [
      ruee('Son chien fait la fête', 'ruee', 7, 90, 10),
      zone('Ronde des animaux', 'tourbillon', 10, 60, 4, { etourdit: 1.2 }),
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

/** Grands shows (niveau 6) : un gros effet de zone ou un lancer spectaculaire, dans l'esprit du style. */
const ULTIMES: Record<string, Capacite> = {
  mat: zone('Show du champion', 'etoile', 45, 260, 4.5, { etourdit: 1.5 }),
  bubu: tir('Méga laser show', 'rayon', 45, 300, 26, { perforant: true, rayon: 2 }),
  roulie: zone('Blizzard', 'flocon', 50, 180, 7, { ralentit: 4, etourdit: 1 }),
  lolo: zone("Feu d'artifice géant", 'confettis', 50, 240, 6.5, { etourdit: 1.5 }),
  'mar-1': zone('Ola géante', 'note', 40, 320, 7, { etourdit: 1 }),
};

const ULTIME_PAR_DEFAUT = zone('Grand show', 'etoile', 50, 220, 5.5, { etourdit: 1 });

export const LISTE_HEROS: readonly DefinitionHeros[] = BASES.map((h) => ({
  ...h,
  ultime: ULTIMES[h.id] ?? ULTIME_PAR_DEFAUT,
}));

/** Personnages qui ont déjà leur quartier dessiné dans la banque (les autres prennent un quartier neutre). */
export const HEROS_AVEC_QUARTIER = ['lolo', 'mat', 'bubu', 'roulie', 'mar-1'] as const;

/** Le quartier de chaque héros (thème de ses bâtiments). */
export const NOMS_QUARTIERS: Record<string, string> = {
  lolo: 'Le chantier',
  mat: 'Le club de boxe',
  bubu: 'La centrale',
  roulie: 'La station de ski',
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
