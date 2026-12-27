/* Types de la simulation : l'état complet d'une partie, sérialisable tel quel (réseau, tests).
   Aucune dépendance au DOM ni au canvas. Coordonnées au sol en mètres, temps en secondes. */

export interface Vec {
  x: number;
  y: number;
}

export type Ressource = 'materiaux' | 'argent' | 'reputation';
export type Stock = Record<Ressource, number>;

/** Siège : un coin de la carte (0 haut-gauche, 1 haut-droite, 2 bas-droite, 3 bas-gauche). */
export type Siege = 0 | 1 | 2 | 3;
/** Camp d'une unité : un siège, ou -1 pour les créatures neutres. */
export type Camp = Siege | -1;
export const NEUTRE = -1;

export type TypeBatiment =
  | 'qg'
  | 'atelier'
  | 'commerce'
  | 'caserne'
  | 'tour-de-garde'
  | 'stand-de-tir'
  | 'laboratoire'
  | 'monument'
  | 'tour';

/** Où l'on place un point de niveau : sur le héros (plus fort) ou sur le QG (vers l'âge suivant). */
export type VoiePoint = 'heros' | 'qg';

export interface Joueur {
  siege: Siege;
  nom: string;
  heros: string;
  ia: boolean;
  stock: Stock;
  vivant: boolean;
  /** Âge du quartier, de 1 à 4 : débloque des bâtiments et des niveaux. */
  age: number;
  /** Choix de chaque paire de recherches : -1 pas encore, 0 ou 1. */
  recherches: number[];
  /** Secondes restantes des bonus de camp neutre et de boss. */
  bonusCamp: number;
  bonusBoss: number;
  /** Mascottes abattues par l'équipe, par sorte (bonus définitifs). */
  mascottes: number[];
  /** Avenues où ce joueur envoie des super-recrues (après avoir fait tomber une tour intérieure). */
  superRoutes: boolean[];
  /** Séances d'entraînement des recrues achetées (sans limite : chacune les renforce). */
  entrainement: number;
  /** Secondes de déblaiement restantes par emplacement : après un bâtiment tombé, on ne reconstruit
     qu'une fois les gravats dégagés. */
  deblaiement: number[];
  /** Niveau du joueur (XP de tout ce que fait l'équipe) : chaque niveau donne un point à placer. */
  niveau: number;
  xp: number;
  /** Points de niveau pas encore placés (sur le héros ou sur le QG). */
  points: number;
  /** Points placés sur le QG vers l'âge suivant (de 0 à PROGRESSION.pointsParAge - 1). */
  pointsQg: number;
  /** Tours et héros abattus, pour le bilan. */
  tours: number;
  abattus: number;
  /** Bilan de fin de partie : dégâts infligés par toute l'équipe, bâtiments détruits, ressources gagnées. */
  degats: number;
  detruits: number;
  gagne: number;
}

export interface Batiment {
  id: number;
  siege: Siege;
  type: TypeBatiment;
  niveau: number;
  /** Emplacement autour du QG ; -1 pour le QG et les tours d'avenue. */
  emplacement: number;
  pos: Vec;
  pv: number;
  pvMax: number;
  /** Temps avant le prochain tir (QG, tours). */
  recharge: number;
  /** Tours d'avenue : leur avenue et leur rang (0 extérieure, 1 intérieure). */
  route: number;
  rang: number;
  dernierCoup: Camp;
}

export interface Effets {
  /** Secondes d'étourdissement restantes. */
  etourdi: number;
  /** Secondes de ralentissement restantes. */
  ralenti: number;
}

export type GenreUnite = 'melee' | 'distance' | 'super' | Creature;
/** Créatures neutres : loups, araignées et dragonnet des camps, brute (chef), grand dragon (boss), gardiens. */
export type Creature = 'loup' | 'araignee' | 'dragonnet' | 'chef' | 'boss' | 'mascotte';

/** Recrues des joueurs et créatures neutres. */
export interface Unite {
  id: number;
  camp: Camp;
  genre: GenreUnite;
  route: number;
  pos: Vec;
  pv: number;
  pvMax: number;
  degats: number;
  portee: number;
  vitesse: number;
  /** Points de passage restants (recrues) ; vide pour les neutres. */
  chemin: Vec[];
  /** Point de garde des neutres (ils y reviennent). */
  origine: Vec;
  /** Camp neutre d'origine (-1 si aucun). */
  campNeutre: number;
  cible: number | null;
  recharge: number;
  /** Frappe en cours (pour l'animation), en secondes restantes. */
  frappe: number;
  effets: Effets;
  gauche: boolean;
  dernierCoup: Camp;
}

export interface Heros {
  id: number;
  siege: Siege;
  perso: string;
  pos: Vec;
  pv: number;
  pvMax: number;
  /** Direction de la marche (longueur 0 à 1). */
  direction: Vec;
  /** Dernière direction non nulle : sert à viser. */
  regard: Vec;
  recharge: number;
  /** Recharge restante des deux capacités et de l'ultime. */
  recharges: [number, number, number];
  /** Animation en cours (attaque, capacite_1, capacite_2, ultime) et sa durée restante. */
  pose: string | null;
  dureePose: number;
  /** Secondes avant réapparition quand il est tombé (0 = en vie). */
  reapparition: number;
  effets: Effets;
  /** Niveau de puissance du héros : il monte avec les points de niveau qu'on place sur lui. */
  niveau: number;
  /** Choix de talent de chaque palier atteint : -1 en attente, 0 ou 1. */
  talents: number[];
  /** Objets achetés ou trouvés dans les colis (3 au plus). */
  objets: string[];
  dernierCoup: Camp;
  /** Ennemi désigné par le joueur (toucher) : visé en priorité tant qu'il est debout et pas trop loin. */
  cible: number | null;
  /** Rentre à pied au QG (bouton base), jusqu'à ce que le joueur lui donne un autre ordre. */
  rentre: boolean;
  /** Points de passage restants vers l'endroit touché (vide : à l'arrêt, ou dirigé par une IA). */
  chemin: Vec[];
  /** Secondes avant de pouvoir recalculer ce chemin (poursuite d'une cible, passage bouché). */
  recalcul: number;
}

export interface Projectile {
  id: number;
  camp: Camp;
  pos: Vec;
  vitesse: Vec;
  /** Distance restante à parcourir. */
  reste: number;
  degats: number;
  rayon: number;
  /** Traverse les ennemis au lieu de s'arrêter au premier. */
  perforant: boolean;
  etourdit: number;
  /** Apparence : attaque d'un héros, ou null pour une boule de couleur. */
  image: string | null;
  couleur: string;
  /** Identifiants déjà touchés (projectiles perforants). */
  touches: number[];
  /** Tir guidé (tours, tireurs) : il suit sa cible et ne touche qu'elle. */
  cible: number | null;
  /** Multiplicateur contre les bâtiments (heure de pointe, talent). */
  contreBatiments: number;
}

/** Effet visuel éphémère (onde, explosion, soin), sans effet de jeu. */
export interface Eclat {
  genre:
    | 'impact'
    | 'explosion'
    | 'soin'
    | 'niveau'
    | 'onde'
    | 'poussiere'
    | 'chantier'
    | 'effondrement'
    | 'ko'
    | 'thunes'
    | 'apparition'
    | 'mascotte'
    | 'plante'
    | 'souffle';
  pos: Vec;
  rayon: number;
  couleur: string;
  duree: number;
  dureeMax: number;
  /** Id du héros que l'effet accompagne (montée de niveau) : il suit ses pas. */
  suit?: number;
  /** Effet d'une attaque de héros : son rang (0 base, 1 et 2 capacités, 3 ultime) et la
      première image jouée (2 pour l'impact d'un projectile). Sans attaque, on dessine `genre`. */
  attaque?: { heros: string; ligne: number; de: number };
  /** D'où part une ruée (l'effet laisse une traînée jusqu'à `pos`). */
  depart?: Vec;
}

export type SorteCamp = 'meute' | 'toile' | 'givre' | 'repaire';

/** Camp neutre : sa bande réapparaît un moment après avoir été vaincue. */
export interface CampNeutre {
  id: number;
  pos: Vec;
  sorte: SorteCamp;
  /** Bonus donné à l'équipe qui le libère (aucun pour une simple meute). */
  bonus: 'aucun' | 'force' | 'vitesse';
  /** Secondes avant le retour de la bande (0 = occupé). */
  retour: number;
}

/** La mascotte géante du moment : sa sorte (0 flamant, 1 taureau, 2 cigale) et son retour. */
export interface Mascotte {
  sorte: number;
  /** Index de la scène (SCENES_MASCOTTE) où elle se tient ou arrivera. */
  scene: number;
  /** Secondes avant son arrivée (0 = elle est là). */
  retour: number;
}

/** Fontaine de soin : on s'y tient pour reprendre des forces ; vidée, elle met un moment à se remplir. */
export interface Fontaine {
  id: number;
  pos: Vec;
  /** Ce qu'il reste d'eau (0 à 1). */
  eau: number;
  /** Secondes avant qu'elle coule de nouveau (0 = elle soigne). */
  retour: number;
}

export type SortePlante = 'soin' | 'phare' | 'petard';

/** Plante à cueillir : au contact d'un héros elle agit, puis repousse. */
export interface Plante {
  id: number;
  pos: Vec;
  sorte: SortePlante;
  /** Secondes avant qu'elle soit de nouveau mûre (0 = mûre). */
  repousse: number;
}

/** Zone révélée à une équipe (tournesol phare). */
export interface Revele {
  siege: Siege;
  pos: Vec;
  duree: number;
}

export interface Coffre {
  id: number;
  pos: Vec;
}

export interface Antenne {
  id: number;
  pos: Vec;
  proprio: Siege | null;
  /** Progression de la capture en cours (0 à 1) et par qui. */
  capture: number;
  preneur: Siege | null;
}

export interface Etat {
  temps: number;
  prochainId: number;
  /** Graine du hasard de la partie (colis, objets) : la partie est reproductible. */
  graine: number;
  /** Secondes avant la prochaine vague, le prochain colis, le boss. */
  vague: number;
  coffre: number;
  boss: number;
  joueurs: Joueur[];
  batiments: Batiment[];
  unites: Unite[];
  heros: Heros[];
  projectiles: Projectile[];
  eclats: Eclat[];
  camps: CampNeutre[];
  coffres: Coffre[];
  antennes: Antenne[];
  mascotte: Mascotte;
  plantes: Plante[];
  fontaines: Fontaine[];
  reveles: Revele[];
  gagnant: Siege | null;
  /** Index du lieu (LIEUX_BOSS) où le boss se tient ou apparaîtra. */
  lieuBoss: number;
  /** Difficulté des IA (index dans DIFFICULTES). */
  difficulte: number;
  /** Événements depuis le dernier pas (vidés à chaque pas) : sons et annonces. */
  sons: Son[];
  annonces: Annonce[];
}

export type Son =
  'coup' | 'tir' | 'capacite' | 'construction' | 'effondrement' | 'vague' | 'chute' | 'niveau' | 'coffre';

/** Message affiché brièvement à tous (ou à un joueur). */
export interface Annonce {
  texte: string;
  pour: Siege | null;
}

/** Ce qu'un joueur peut demander : seule porte d'entrée des joueurs dans la simulation. */
export type Commande =
  /** Direction (héros des IA). */
  | { type: 'deplace'; siege: Siege; x: number; y: number }
  /** Point touché sur la carte : le héros y va en contournant les obstacles. */
  | { type: 'va'; siege: Siege; x: number; y: number }
  | { type: 'arrete'; siege: Siege }
  | { type: 'capacite'; siege: Siege; numero: 0 | 1 | 2 }
  | { type: 'cible'; siege: Siege; id: number | null }
  | { type: 'retour'; siege: Siege }
  | { type: 'construit'; siege: Siege; emplacement: number; batiment: TypeBatiment }
  | { type: 'ameliore'; siege: Siege; emplacement: number }
  | { type: 'point'; siege: Siege; voie: VoiePoint }
  | { type: 'entraine'; siege: Siege }
  | { type: 'recherche'; siege: Siege; paire: number; choix: number }
  | { type: 'talent'; siege: Siege; palier: number; choix: number }
  | { type: 'achete'; siege: Siege; objet: string }
  | { type: 'vend'; siege: Siege; objet: string };
