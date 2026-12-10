/* Types de la simulation : l'état complet d'une partie, sérialisable tel quel (réseau, tests).
   Aucune dépendance au DOM ni au canvas. Coordonnées en mètres, temps en secondes. */

export interface Vec {
  x: number;
  y: number;
}

export type Ressource = 'pizza' | 'matos' | 'thune';
export type Stock = Record<Ressource, number>;

/** Siège : un coin de la carte (0 haut-gauche, 1 haut-droite, 2 bas-droite, 3 bas-gauche). */
export type Siege = 0 | 1 | 2 | 3;

export type TypeBatiment = 'qg' | 'foodtruck' | 'skateshop' | 'buvette' | 'salle' | 'sono';

export type Posture = 'attaque' | 'defense';

export interface Joueur {
  siege: Siege;
  nom: string;
  heros: string;
  ia: boolean;
  stock: Stock;
  posture: Posture;
  vivant: boolean;
  /** Prochaine route empruntée par une vague (tourne entre les trois). */
  routeSuivante: number;
}

export interface Batiment {
  id: number;
  siege: Siege;
  type: TypeBatiment;
  niveau: number;
  /** Emplacement autour du QG, -1 pour le QG lui-même. */
  emplacement: number;
  pos: Vec;
  pv: number;
  pvMax: number;
  /** Temps restant avant le prochain tir (sonos, QG). */
  recharge: number;
}

export interface Effets {
  /** Secondes d'étourdissement restantes. */
  etourdi: number;
  /** Secondes de ralentissement restantes. */
  ralenti: number;
}

export interface Fetard {
  id: number;
  siege: Siege;
  type: 'fetard';
  /** Route suivie (0 bord horaire, 1 centre, 2 bord antihoraire). */
  route: number;
  pos: Vec;
  pv: number;
  pvMax: number;
  /** Points de passage restants vers la cible. */
  chemin: Vec[];
  cible: number | null;
  recharge: number;
  /** Frappe en cours (pour l'animation), en secondes restantes. */
  frappe: number;
  effets: Effets;
  /** Regarde vers la gauche (pour retourner le sprite). */
  gauche: boolean;
}

export interface Heros {
  id: number;
  siege: Siege;
  perso: string;
  pos: Vec;
  pv: number;
  pvMax: number;
  /** Direction demandée par le joueur (longueur 0 à 1). */
  direction: Vec;
  /** Dernière direction non nulle : sert à viser. */
  regard: Vec;
  recharge: number;
  /** Recharge restante de chaque capacité. */
  recharges: [number, number];
  /** Pose spéciale en cours (frappe, capacité) et sa durée restante. */
  pose: string | null;
  dureePose: number;
  /** Secondes avant réapparition quand il est tombé (0 = en vie). */
  reapparition: number;
  effets: Effets;
  gauche: boolean;
}

export interface Projectile {
  id: number;
  siege: Siege;
  pos: Vec;
  vitesse: Vec;
  /** Distance restante à parcourir. */
  reste: number;
  degats: number;
  rayon: number;
  /** Traverse les ennemis au lieu de s'arrêter au premier. */
  perforant: boolean;
  etourdit: number;
  /** Apparence : pose de la banque (pj_…) ou null pour un simple éclat. */
  image: string | null;
  couleur: string;
  /** Identifiants déjà touchés (projectiles perforants). */
  touches: number[];
}

/** Effet visuel éphémère (onde, explosion), sans effet de jeu. */
export interface Eclat {
  pos: Vec;
  rayon: number;
  couleur: string;
  duree: number;
  dureeMax: number;
}

export interface Etat {
  temps: number;
  prochainId: number;
  /** Secondes avant la prochaine vague. */
  vague: number;
  joueurs: Joueur[];
  batiments: Batiment[];
  fetards: Fetard[];
  heros: Heros[];
  projectiles: Projectile[];
  eclats: Eclat[];
  gagnant: Siege | null;
  /** Sons à jouer chez chaque joueur depuis le dernier pas (vidé à chaque pas). */
  sons: Son[];
}

export type Son = 'coup' | 'tir' | 'capacite' | 'construction' | 'effondrement' | 'vague' | 'chute';

/** Ce qu'un joueur peut demander : seule porte d'entrée des joueurs dans la simulation. */
export type Commande =
  | { type: 'deplace'; siege: Siege; x: number; y: number }
  | { type: 'capacite'; siege: Siege; numero: 0 | 1 }
  | { type: 'construit'; siege: Siege; emplacement: number; batiment: TypeBatiment }
  | { type: 'ameliore'; siege: Siege; emplacement: number }
  | { type: 'posture'; siege: Siege; posture: Posture };
