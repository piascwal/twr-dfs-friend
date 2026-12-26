/* Le moteur d'image : WebGL, lumière du soir, ombres, lueur des sources vives, et une qualité qui s'ajuste
   toute seule à l'appareil. Une seule instance, partagée par les menus et la partie. */
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  HalfFloatType,
  HemisphereLight,
  Object3D,
  PCFShadowMap,
  PMREMGenerator,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  type Camera,
  type Texture,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { Vec } from '../simulation/types';

/** D'où vient le soleil (bas et chaud : fin d'après-midi). */
export const SOLEIL = new Vector3(-0.55, 0.95, 0.32);

/** Paliers de qualité, du plus beau au plus léger. */
const QUALITES = [
  { densite: 2, ombre: 2048, lueur: true },
  { densite: 1.5, ombre: 2048, lueur: true },
  { densite: 1.25, ombre: 1024, lueur: true },
  { densite: 1, ombre: 1024, lueur: false },
  { densite: 0.8, ombre: 0, lueur: false },
] as const;
/** On change de palier quand les images durent plus que ça (secondes), mesurées sur quelques secondes. */
const TROP_LENT = 1 / 38;
const FENETRE = 2.5;

export class Moteur {
  readonly rendu: WebGLRenderer;
  readonly environnement: Texture;
  largeur = 1;
  hauteur = 1;
  private palier: number;
  private composeur: EffectComposer | null = null;
  private passe: RenderPass | null = null;
  private mesure = { temps: 0, images: 0 };

  constructor(readonly canvas: HTMLCanvasElement) {
    this.rendu = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.rendu.toneMapping = ACESFilmicToneMapping;
    this.rendu.toneMappingExposure = 1.12;
    this.rendu.shadowMap.enabled = true;
    this.rendu.shadowMap.type = PCFShadowMap;
    const pmrem = new PMREMGenerator(this.rendu);
    this.environnement = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.palier = matchMedia('(pointer: coarse)').matches ? 1 : 0;
    this.ajuste();
    window.addEventListener('resize', () => this.ajuste());
    window.visualViewport?.addEventListener('resize', () => this.ajuste());
  }

  get qualite(): (typeof QUALITES)[number] {
    return QUALITES[this.palier] ?? QUALITES[0];
  }

  private ajuste(): void {
    this.largeur = this.canvas.clientWidth || window.innerWidth;
    this.hauteur = this.canvas.clientHeight || window.innerHeight;
    const d = Math.min(window.devicePixelRatio || 1, this.qualite.densite);
    this.rendu.setPixelRatio(d);
    this.rendu.setSize(this.largeur, this.hauteur, false);
    this.composeur?.dispose();
    this.composeur = null;
    if (!this.qualite.lueur) return;
    const cible = new WebGLRenderTarget(this.largeur * d, this.hauteur * d, {
      type: HalfFloatType,
      samples: 4,
    });
    this.composeur = new EffectComposer(this.rendu, cible);
    this.composeur.setPixelRatio(d);
    this.composeur.setSize(this.largeur, this.hauteur);
    this.passe = new RenderPass(new Scene(), new Object3D() as unknown as Camera);
    this.composeur.addPass(this.passe);
    this.composeur.addPass(
      new UnrealBloomPass(new Vector2(this.largeur / 2, this.hauteur / 2), 0.28, 0.4, 1.05),
    );
    this.composeur.addPass(new OutputPass());
  }

  /** Dessine une image ; mesure sa durée et baisse la qualité si l'appareil peine. */
  dessine(scene: Scene, camera: Camera, dt: number): void {
    if (this.composeur && this.passe) {
      this.passe.scene = scene;
      this.passe.camera = camera;
      this.composeur.render(dt);
    } else this.rendu.render(scene, camera);
    this.surveille(dt);
  }

  /** Photo carrée de `cote` pixels, sans toucher à ce qui est à l'écran. */
  photo(scene: Scene, camera: Camera, cote: number): string {
    const r = this.rendu;
    r.setPixelRatio(1);
    r.setSize(cote, cote, false);
    r.render(scene, camera);
    const toile = document.createElement('canvas');
    toile.width = toile.height = cote;
    toile.getContext('2d')?.drawImage(this.canvas, 0, 0);
    this.ajuste();
    return toile.toDataURL('image/webp', 0.86);
  }

  private surveille(dt: number): void {
    if (dt <= 0 || dt >= 0.1 || document.hidden) return;
    const m = this.mesure;
    m.temps += dt;
    m.images++;
    if (m.temps < FENETRE) return;
    const lent = m.temps / m.images > TROP_LENT;
    this.mesure = { temps: 0, images: 0 };
    if (!lent || this.palier >= QUALITES.length - 1) return;
    this.palier++;
    this.ajuste();
  }
}

export interface Lumieres {
  soleil: DirectionalLight;
  /** Recentre les ombres sur ce que montre la caméra. */
  suit: (centre: Vec) => void;
}

/** Soleil chaud, ciel bleuté, et reflets sur le métal. */
export function eclaire(scene: Scene, moteur: Moteur, demi = 27): Lumieres {
  scene.environment = moteur.environnement;
  scene.environmentIntensity = 0.32;
  scene.background = new Color(0x05070d);
  scene.add(new HemisphereLight(0x86aeff, 0x4a3b2a, 0.8));
  const soleil = new DirectionalLight(0xffd296, 4.2);
  const ombre = moteur.qualite.ombre;
  soleil.castShadow = ombre > 0;
  soleil.shadow.mapSize.set(ombre || 512, ombre || 512);
  const c = soleil.shadow.camera;
  [c.left, c.right, c.top, c.bottom, c.near, c.far] = [-demi, demi, demi, -demi, 1, 130];
  soleil.shadow.bias = -0.0006;
  soleil.shadow.normalBias = 0.05;
  scene.add(soleil, soleil.target);
  const pas = (2 * demi) / (ombre || 512);
  const suit = (centre: Vec): void => {
    // calé sur les pixels de l'ombre, pour qu'elle ne scintille pas quand la vue glisse
    const x = Math.round(centre.x / pas) * pas;
    const y = Math.round(centre.y / pas) * pas;
    soleil.target.position.set(x, 0, y);
    soleil.position.set(x, 0, y).addScaledVector(SOLEIL, 60);
  };
  return { soleil, suit };
}
