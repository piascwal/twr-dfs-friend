/* Plein écran et orientation. */
import { INSTALLE } from '../hors-ligne/installation';

/** Passe en plein écran si le navigateur le permet ; échec silencieux sinon. */
export function pleinEcran(): void {
  if (document.fullscreenElement) {
    void document.exitFullscreen().catch(() => {});
    return;
  }
  void passePaysage();
}

/**
 * Plein écran puis paysage verrouillé (à appeler sur un geste du joueur). Le verrou ne marche qu'en plein
 * écran : on attend donc l'entrée en plein écran. Échec silencieux (iPhone, ordinateur).
 */
export async function passePaysage(): Promise<void> {
  if (INSTALLE) return; // le manifeste l'ouvre déjà en plein écran, en paysage
  if (!matchMedia('(pointer: coarse)').matches) return; // ordinateur : le bouton plein écran suffit
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
    const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    await orientation.lock?.('landscape');
  } catch {
    // navigateur sans plein écran ni verrou : l'écran « Tourne ton téléphone » prend le relais
  }
}
