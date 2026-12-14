/* Les commandes du jeu, décrites à un seul endroit : les entrées les lisent, et le menu
   Réglages > Commandes les affiche. */

export type Action =
  'haut' | 'bas' | 'gauche' | 'droite' | 'capacite1' | 'capacite2' | 'ultime' | 'quartier' | 'pause';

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
    libelle: 'Grand show (dès le niveau 6)',
    touches: ['KeyR', 'Digit3', 'KeyL'],
    clavier: 'R / 3 / L',
    tactile: 'Grand bouton',
  },
  {
    action: 'quartier',
    libelle: 'Quartier : construire, âges, recherches',
    touches: ['KeyB', 'Tab'],
    clavier: 'B / Tab',
    tactile: 'Bouton Quartier, ou toucher un emplacement libre',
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
