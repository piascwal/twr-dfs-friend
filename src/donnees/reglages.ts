/* Réglages généraux de la partie : tout nombre qui règle le jeu vit ici ou dans les autres fichiers de
   src/donnees/, jamais dans les systèmes. Distances en mètres, durées en secondes. */
import type { Stock } from '../simulation/types';

/** Côté de la carte carrée, et taille d'une case du terrain. */
export const TAILLE_CARTE = 168;
export const CASE = 2;
/** Distance d'un QG au bord de la carte. */
export const RECUL_QG = 22;

/** Pas fixe de la simulation (20 par seconde). */
export const PAS = 1 / 20;

export const STOCK_DEPART: Stock = { materiaux: 200, argent: 150, reputation: 0 };
/** Revenu de base du QG par seconde. */
export const REVENU_QG: Stock = { materiaux: 1.5, argent: 1.5, reputation: 0.02 };

export const VAGUES = {
  premiere: 20,
  intervalle: 30,
  /** À l'heure de pointe, les vagues arrivent plus vite. */
  intervallePointe: 20,
  /** Écart entre deux recrues d'une même vague, en mètres. */
  ecart: 1.4,
  /** Gardes d'une vague sans aucun bâtiment, et au plus. */
  melee: 2,
  maxMelee: 6,
  maxDistance: 3,
};

/** La partie se durcit avec le temps pour finir à coup sûr. */
export const MONTEE = {
  /** Toutes les `periode` secondes, les recrues gagnent `gain` (en part de leurs stats). */
  periode: 120,
  gain: 0.15,
  /** Heure de pointe : recrues plus nombreuses et dégâts doublés contre les bâtiments. */
  heureDePointe: 15 * 60,
  degatsBatimentsPointe: 2,
  /** Finale : passé ce temps, les dégâts contre les bâtiments montent encore de `gainFinale` toutes les
     `periodeFinale` secondes, pour qu'une partie finisse toujours. */
  finale: 25 * 60,
  periodeFinale: 120,
  gainFinale: 0.5,
};

/** Niveaux de difficulté du solo : production et XP des IA, délai entre leurs décisions. */
export const DIFFICULTES = [
  { nom: 'Facile', production: 0.7, xp: 0.75, periodeIA: 0.8, ligue: false },
  { nom: 'Normal', production: 1, xp: 1, periodeIA: 0.25, ligue: true },
  { nom: 'Difficile', production: 1.3, xp: 1.2, periodeIA: 0.15, ligue: true },
] as const;
export const DIFFICULTE_NORMALE = 1;

/** Rattrapage : un joueur qui a `ecartNiveaux` niveaux de retard sur le meneur gagne `bonusXp` d'XP en plus ;
   les IA se liguent contre un meneur qui a au moins `ecartMeneur` points d'avance (niveau + 3 par âge). */
export const RATTRAPAGE = { ecartNiveaux: 2, bonusXp: 0.3, ecartMeneur: 4, poidsAge: 3 };

export const RECRUES = {
  melee: { pv: 140, degats: 13, portee: 1.3, vitesse: 4.4, cadence: 1 },
  distance: { pv: 90, degats: 15, portee: 7, vitesse: 4.4, cadence: 1.3 },
  super: { pv: 380, degats: 34, portee: 1.6, vitesse: 4.4, cadence: 1 },
  loup: { pv: 190, degats: 11, portee: 1.6, vitesse: 5, cadence: 1.1 },
  araignee: { pv: 420, degats: 22, portee: 1.6, vitesse: 4, cadence: 1.1 },
  dragonnet: { pv: 1300, degats: 40, portee: 6, vitesse: 4, cadence: 1.3 },
  chef: { pv: 2000, degats: 50, portee: 2.2, vitesse: 3.5, cadence: 1.3 },
  boss: { pv: 5500, degats: 90, portee: 7, vitesse: 3, cadence: 1.7 },
  mascotte: { pv: 3800, degats: 70, portee: 3, vitesse: 3.2, cadence: 1.4 },
};
/** Distance à laquelle une unité repère un ennemi et quitte sa route. */
export const PORTEE_REPERAGE = 8;
/** Les neutres ne s'éloignent pas plus de leur point de garde. */
export const LAISSE_NEUTRES = 9;

export const TOURS = {
  /** Deux tours par avenue, l'avancée puis celle qui garde la base : distance au QG le long de l'avenue, PV
      et dégâts. */
  distances: [50, 34],
  pv: [2000, 3000],
  degats: [40, 55],
  portee: 11,
  cadence: 1.1,
  rayon: 1.6,
};

export const HEROS = {
  pvMax: 620,
  vitesse: 7.4,
  degats: 34,
  portee: 2.2,
  cadence: 0.7,
  /** Gain par niveau (part des stats de base). */
  parNiveau: 0.09,
  niveauMax: 12,
  /** Rayon dans lequel un héros profite de toute l'XP d'un ennemi abattu (au-delà : PROGRESSION.partLoin). */
  rayonXp: 14,
  niveauUltime: 6,
  reapparitionBase: 8,
  reapparitionParNiveau: 2,
  /** Soin par seconde (part des PV) près de son QG. */
  soinQg: 0.06,
  rayonSoinQg: 14,
  dureeFrappe: 0.3,
  dureeCapacite: 0.5,
  /** Poses jouées une fois : touché, à terre, victoire. */
  dureeTouche: 0.3,
  dureeKo: 1.8,
  dureeVictoire: 8,
  rayon: 0.6,
};

/** Déplacement au clic : distance à laquelle un point du chemin est atteint, et secondes entre deux
    recalculs du chemin quand le héros poursuit une cible ou se trouve bloqué. */
export const DEPLACEMENT = { arrivee: 0.35, recalcul: 0.4 };

/** On ne bâtit, n'améliore, ne recherche et n'entraîne que si le héros est à sa base (mètres autour du QG). */
export const BASE = { rayon: 24 };

/** Récompenses quand on abat quelque chose. */
export const PRIMES = {
  recrue: { argent: 3, reputation: 0.4, xp: 18 },
  heros: { argent: 60, reputation: 6, xp: 160 },
  tour: { argent: 160, materiaux: 120, reputation: 16, xp: 140 },
  batiment: { argent: 60, xp: 60 },
  loup: { argent: 12, reputation: 1, xp: 30 },
  araignee: { argent: 22, reputation: 2, xp: 70 },
  dragonnet: { argent: 70, reputation: 8, xp: 180 },
  chef: { argent: 90, reputation: 10, xp: 240 },
  boss: { argent: 200, reputation: 30, xp: 400 },
  mascotte: { argent: 120, reputation: 15, xp: 300 },
};

export const NEUTRES = {
  dureeBonusCamp: 120,
  /** Bonus de camp : +25 % de dégâts (force) ou de vitesse (vitesse) aux recrues et au héros. */
  bonusCamp: 0.25,
  apparitionBoss: 6 * 60,
  retourBoss: 4 * 60,
  dureeBonusBoss: 180,
  bonusBoss: 0.5,
  intervalleCoffre: 180,
  premierCoffre: 90,
  coffresMax: 3,
  /** Une antenne se prend en restant seul à côté ; elle rapporte de l'argent. */
  rayonAntenne: 4,
  dureeCapture: 5,
  revenuAntenne: 2.5,
};

/** Réduction de vitesse d'une unité ralentie. */
export const FACTEUR_RALENTI = 0.5;
export const VITESSE_TIR = 24;

/** Durée de l'animation d'un coup de sbire, en secondes. */
export const DUREE_FRAPPE = 0.35;

/** Effets : prime minimale qui fait tomber des pièces ; durée de l'aura de montée de niveau (s). */
export const EFFETS = { piecesMin: 20, dureeNiveau: 1.8 };

/** Mascottes géantes : la première arrive à 4 min, la suivante 2 min 30 après la chute de la précédente. */
export const MASCOTTES = {
  premiere: 4 * 60,
  retour: 150,
  /** Bonus définitif à l'équipe qui l'abat, cumulable : dégâts (flamant), PV (taureau), vitesse (cigale). */
  bonus: 0.08,
};

/** Plantes à cueillir : effet au contact, puis elles repoussent. */
export const PLANTES = {
  contact: 1.4,
  repousse: 60,
  /** Smoothie : part des PV rendus. Tournesol : rayon et durée de la vue. Cactus : longueur du bond. */
  soin: 0.3,
  rayonPhare: 16,
  dureePhare: 12,
  bond: 9,
  etourditPetard: 1,
  rayonPetard: 3,
};

/** Boutique : on achète près de son QG ; un objet revendu rapporte la moitié de son prix. */
/** Boutique : payée en réputation, que l'on gagne en combattant (recrues, héros, tours, camps, boss, mascottes)
    et avec la statue. */
export const BOUTIQUE = { rayon: 9, revente: 0.5, monnaie: 'reputation' as const };

/** Marécages : les héros y avancent moins vite. */
export const MARAIS = { vitesse: 0.65 };

/** Gravats d'un bâtiment tombé : l'emplacement reste inconstructible le temps du déblaiement (s). */
export const RUINES = { deblaiement: 40 };

/** Niveau du joueur : chaque niveau donne un point à placer sur le héros ou sur le QG. Il y a moins de
    points que de quoi tout monter : il faut choisir. */
export const PROGRESSION = {
  niveauMax: 16,
  /** XP pour passer du niveau n au suivant : base + (n - 1) × pente. */
  xpBase: 80,
  xpPente: 45,
  xpParSeconde: 2,
  /** Part de l'XP d'un ennemi abattu loin du héros (le quartier progresse aussi sans lui). */
  partLoin: 0.5,
  /** Points sur le QG pour passer à l'âge suivant. */
  pointsParAge: 3,
};
