/* Les commandes du jeu, décrites à un seul endroit : les entrées les lisent, et le menu
   Réglages > Commandes les affiche. */

export type Action =
  'haut' | 'bas' | 'gauche' | 'droite' | 'capacite1' | 'capacite2' | 'qg' | 'posture' | 'pause';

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
    tactile: 'Joystick (moitié gauche)',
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
    tactile: 'Bouton 1 (à droite)',
  },
  {
    action: 'capacite2',
    libelle: 'Capacité 2',
    touches: ['KeyE', 'Digit2', 'KeyK'],
    clavier: 'E / 2 / K',
    tactile: 'Bouton 2 (à droite)',
  },
  {
    action: 'qg',
    libelle: 'Construire',
    touches: ['KeyB', 'Tab'],
    clavier: 'B / Tab',
    tactile: 'Bouton 🏗️ ou toucher un emplacement +',
  },
  {
    action: 'posture',
    libelle: 'Attaque / défense',
    touches: ['Space'],
    clavier: 'Espace',
    tactile: 'Bouton ⚔️ / 🛡️',
  },
  {
    action: 'pause',
    libelle: 'Pause',
    touches: ['Escape', 'KeyP'],
    clavier: 'Échap / P',
    tactile: 'Bouton ⏸',
  },
];

/** Les codes ci-dessus sont ceux d'un clavier QWERTY : KeyW est la touche Z d'un AZERTY. */
export function actionDeTouche(code: string): Action | null {
  return COMMANDES.find((c) => c.touches.includes(code))?.action ?? null;
}
