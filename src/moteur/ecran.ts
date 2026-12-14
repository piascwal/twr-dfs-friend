/* Canvas net : sa taille interne suit la taille affichée multipliée par la densité de l'écran. */

export interface Ecran {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  /** Taille affichée, en pixels CSS. */
  largeur: number;
  hauteur: number;
  densite: number;
}

export function creeEcran(canvas: HTMLCanvasElement): Ecran {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2D indisponible');
  const ecran: Ecran = { canvas, ctx, largeur: 1, hauteur: 1, densite: 1 };
  const ajuste = (): void => {
    ecran.densite = Math.min(window.devicePixelRatio || 1, 2);
    ecran.largeur = canvas.clientWidth || window.innerWidth;
    ecran.hauteur = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(ecran.largeur * ecran.densite);
    canvas.height = Math.round(ecran.hauteur * ecran.densite);
    ctx.imageSmoothingEnabled = false;
  };
  ajuste();
  window.addEventListener('resize', ajuste);
  window.visualViewport?.addEventListener('resize', ajuste);
  return ecran;
}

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
  if (!matchMedia('(pointer: coarse)').matches) return; // ordinateur : le bouton plein écran suffit
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
    const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    await orientation.lock?.('landscape');
  } catch {
    // navigateur sans plein écran ni verrou : l'écran « Tourne ton téléphone » prend le relais
  }
}
