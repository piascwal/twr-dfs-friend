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
  const doc = document.documentElement;
  if (document.fullscreenElement) {
    void document.exitFullscreen().catch(() => {});
    return;
  }
  void doc.requestFullscreen?.().catch(() => {});
  const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  void orientation.lock?.('landscape').catch(() => {});
}
