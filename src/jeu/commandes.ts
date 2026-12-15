/* Les commandes du jeu, décrites à un seul endroit : les entrées les lisent, et le menu
   Réglages > Commandes les affiche. */

export type Action =
  | 'haut'
  | 'bas'
  | 'gauche'
  | 'droite'
  | 'capacite1'
  | 'capacite2'
  | 'ultime'
  | 'quartier'
  | 'recentre'
  | 'retour'
  | 'fiche'
  | 'cible'
  | 'vue'
  | 'pause';

export interface DescriptionCommande {
  action: Action;
  libelle: string;
  /** Valeurs de KeyboardEvent.code. */
  touches: string[];
  /** Texte affiché pour le clavier. */
  clavier: string;
  /** Équivalent tactile. */
  tactile: string;
}

export const COMMANDES: readonly DescriptionCommande[] = [
  {
    action: 'haut',
    libelle: 'Monter',
    touches: ['KeyW', 'ArrowUp'],
    clavier: 'Z / ↑',
    tactile: 'Joystick (pouce gauche)',
  },
  {
    action: 'bas',
    libelle: 'Descendre',
    touches: ['KeyS', 'ArrowDown'],
    clavier: 'S / ↓',
    tactile: 'Joystick',
  },
  {
    action: 'gauche',
    libelle: 'Aller à gauche',
    touches: ['KeyA', 'ArrowLeft'],
    clavier: 'Q / ←',
    tactile: 'Joystick',
  },
  {
    action: 'droite',
    libelle: 'Aller à droite',
    touches: ['KeyD', 'ArrowRight'],
    clavier: 'D / →',
    tactile: 'Joystick',
  },
  {
    action: 'capacite1',
    libelle: 'Capacité 1',
    touches: ['KeyQ', 'Digit1', 'KeyJ'],
    clavier: 'A / 1 / J',
    tactile: 'Bouton 1 (en bas à droite)',
  },
  {
    action: 'capacite2',
    libelle: 'Capacité 2',
    touches: ['KeyE', 'Digit2', 'KeyK'],
    clavier: 'E / 2 / K',
    tactile: 'Bouton 2',
  },
  {
    action: 'ultime',
    libelle: 'Ultime (dès le niveau 6)',
    touches: ['KeyR', 'Digit3', 'KeyL'],
    clavier: 'R / 3 / L',
    tactile: 'Grand bouton',
  },
  {
    action: 'quartier',
    libelle: 'Quartier : construire, âges, recherches',
    touches: ['KeyB', 'Tab'],
    clavier: 'B / Tab',
    tactile: 'Toucher un emplacement libre (+), ou la fiche du QG',
  },
  {
    action: 'fiche',
    libelle: "Fiche d'un bâtiment, ou du héros",
    touches: [],
    clavier: 'Clic sur un bâtiment, ou sur le portrait',
    tactile: 'Toucher un bâtiment, ou le portrait',
  },
  {
    action: 'cible',
    libelle: 'Viser un ennemi en priorité (encore une fois : annuler)',
    touches: [],
    clavier: 'Clic sur un ennemi',
    tactile: 'Toucher un ennemi',
  },
  {
    action: 'vue',
    libelle: 'Regarder ailleurs sur la carte',
    touches: [],
    clavier: 'Clic sur la minicarte',
    tactile: 'Toucher la minicarte',
  },
  {
    action: 'recentre',
    libelle: 'Revenir sur le héros',
    touches: ['Space', 'KeyH'],
    clavier: 'Espace / H (ou se déplacer)',
    tactile: 'Toucher le portrait, ou se déplacer',
  },
  {
    action: 'retour',
    libelle: 'Retour au QG (hors combat)',
    touches: ['KeyT'],
    clavier: 'T',
    tactile: 'Bouton maison, à droite du portrait',
  },
  {
    action: 'pause',
    libelle: 'Pause',
    touches: ['Escape', 'KeyP'],
    clavier: 'Échap / P',
    tactile: 'Bouton pause (en haut)',
  },
];

/** Les codes ci-dessus sont ceux d'un clavier QWERTY : KeyW est la touche Z d'un AZERTY. */
export function actionDeTouche(code: string): Action | null {
  return COMMANDES.find((c) => c.touches.includes(code))?.action ?? null;
}
