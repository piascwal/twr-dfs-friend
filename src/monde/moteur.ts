/* Le moteur d'image : WebGL au plus simple (pas d'ombre calculée, pas de filtre d'écran), et une finesse qui
   s'ajuste toute seule à l'appareil. */
import { ACESFilmicToneMapping, WebGLRenderer, type Camera, type Scene } from 'three';

/** Pixels calculés par pixel de page, du plus fin au plus léger. */
const FINESSES = [2, 1.5, 1.25, 1] as const;
/** On baisse d'un cran quand les images durent plus que ça (secondes), mesurées sur quelques secondes. */
const TROP_LENT = 1 / 45;
const FENETRE = 2.5;

export class Moteur {
  readonly rendu: WebGLRenderer;
  largeur = 1;
  hauteur = 1;
  private cran = 0;
  private mesure = { temps: 0, images: 0 };

  constructor(readonly canvas: HTMLCanvasElement) {
    this.rendu = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    this.rendu.setClearColor(0x05070d);
    this.rendu.toneMapping = ACESFilmicToneMapping;
    this.rendu.toneMappingExposure = 1.12;
    this.ajuste();
    window.addEventListener('resize', () => this.ajuste());
    window.visualViewport?.addEventListener('resize', () => this.ajuste());
  }

  private ajuste(): void {
    this.largeur = this.canvas.clientWidth || window.innerWidth;
    this.hauteur = this.canvas.clientHeight || window.innerHeight;
    this.rendu.setPixelRatio(Math.min(window.devicePixelRatio || 1, FINESSES[this.cran] ?? 1));
    this.rendu.setSize(this.largeur, this.hauteur, false);
  }

  /** Dessine une image ; mesure sa durée et baisse la finesse si l'appareil peine. */
  dessine(scene: Scene, camera: Camera, dt: number): void {
    this.rendu.render(scene, camera);
    if (dt <= 0 || dt >= 0.1 || document.hidden) return;
    const m = this.mesure;
    m.temps += dt;
    m.images++;
    if (m.temps < FENETRE) return;
    const lent = m.temps / m.images > TROP_LENT;
    this.mesure = { temps: 0, images: 0 };
    if (!lent || this.cran >= FINESSES.length - 1) return;
    this.cran++;
    this.ajuste();
  }
}
