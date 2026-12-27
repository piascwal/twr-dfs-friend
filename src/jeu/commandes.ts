/* Les commandes du jeu, décrites à un seul endroit : les entrées les lisent, et le menu
   Réglages > Commandes les affiche. */

export type Action =
  | 'deplace'
  | 'suit'
  | 'cible'
  | 'arrete'
  | 'capacite1'
  | 'capacite2'
  | 'ultime'
  | 'retour'
  | 'construit'
  | 'citadelle'
  | 'heros'
  | 'vue'
  | 'zoom'
  | 'recentre'
  | 'pause';

export interface DescriptionCommande {
  action: Action;
  libelle: string;
  /** Valeurs de KeyboardEvent.code. */
  touches: string[];
  /** Texte affiché pour le clavier et la souris. */
  clavier: string;
  /** Équivalent tactile. */
  tactile: string;
  /** Lettre gravée sur le bouton, s'il y en a un. */
  lettre?: string;
}

export const COMMANDES: readonly DescriptionCommande[] = [
  {
    action: 'deplace',
    libelle: 'Aller quelque part',
    touches: [],
    clavier: 'Clic (gauche ou droit) sur la carte',
    tactile: 'Toucher la carte',
  },
  {
    action: 'suit',
    libelle: 'Guider le héros en continu',
    touches: [],
    clavier: 'Garder le bouton enfoncé et glisser',
    tactile: 'Toucher un autre endroit',
  },
  {
    action: 'cible',
    libelle: 'Attaquer cet ennemi',
    touches: [],
    clavier: 'Clic sur un ennemi',
    tactile: 'Toucher un ennemi',
  },
  {
    action: 'arrete',
    libelle: "S'arrêter sur place",
    touches: ['KeyS'],
    clavier: 'S',
    tactile: 'Toucher juste à côté du héros',
    lettre: 'S',
  },
  {
    action: 'capacite1',
    libelle: 'Capacité 1 (garder appuyé : voir sa zone)',
    touches: ['KeyQ', 'Digit1'],
    clavier: 'A / 1',
    tactile: 'Bouton 1, en bas à droite',
    lettre: 'A',
  },
  {
    action: 'capacite2',
    libelle: 'Capacité 2',
    touches: ['KeyW', 'Digit2'],
    clavier: 'Z / 2',
    tactile: 'Bouton 2',
    lettre: 'Z',
  },
  {
    action: 'ultime',
    libelle: 'Ultime (dès le niveau 6)',
    touches: ['KeyR', 'KeyE', 'Digit3'],
    clavier: 'E / R / 3',
    tactile: 'Grand bouton doré',
    lettre: 'E',
  },
  {
    action: 'retour',
    libelle: 'Rentrer à la base',
    touches: ['KeyB', 'KeyT'],
    clavier: 'B / T',
    tactile: 'Bouton Base',
    lettre: 'B',
  },
  {
    action: 'construit',
    libelle: 'Construire, améliorer (le héros doit être à sa base)',
    touches: [],
    clavier: 'Clic sur un emplacement « + » ou un bâtiment',
    tactile: 'Toucher un emplacement « + » ou un bâtiment',
  },
  {
    action: 'citadelle',
    libelle: 'Citadelle : âges et boutique',
    touches: ['KeyC', 'Tab'],
    clavier: 'C / Tab',
    tactile: 'Toucher la citadelle',
  },
  {
    action: 'heros',
    libelle: 'Fiche du héros : puissance et talents',
    touches: ['KeyF'],
    clavier: 'F, ou clic sur le portrait',
    tactile: 'Toucher le portrait',
  },
  {
    action: 'vue',
    libelle: 'Regarder ailleurs',
    touches: [],
    clavier: 'Clic sur la minicarte (clic droit : y aller), ou glisser avec le bouton du milieu',
    tactile: 'Glisser le doigt sur la carte, ou toucher la minicarte',
  },
  {
    action: 'zoom',
    libelle: 'Voir de plus loin ou de plus près',
    touches: [],
    clavier: 'Molette',
    tactile: 'Pincer avec deux doigts',
  },
  {
    action: 'recentre',
    libelle: 'Revenir sur le héros',
    touches: ['Space'],
    clavier: 'Espace',
    tactile: "Bouton de l'œil",
  },
  {
    action: 'pause',
    libelle: 'Pause',
    touches: ['Escape', 'KeyP'],
    clavier: 'Échap / P',
    tactile: 'Bouton pause',
  },
];

/** Les codes ci-dessus sont ceux d'un clavier QWERTY : KeyW est la touche Z d'un AZERTY. */
export function actionDeTouche(code: string): Action | null {
  return COMMANDES.find((c) => c.touches.includes(code))?.action ?? null;
}

export const lettreDe = (action: Action): string => COMMANDES.find((c) => c.action === action)?.lettre ?? '';
