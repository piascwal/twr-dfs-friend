/* Le peintre : photographie un carré du monde sous l'angle exact du jeu, puis en tire deux images : la
   couleur (lissée) et les hauteurs, relues dans la profondeur. */
import {
  ACESFilmicToneMapping,
  DepthTexture,
  FloatType,
  HalfFloatType,
  Mesh,
  NearestFilter,
  NoBlending,
  OrthographicCamera,
  PCFShadowMap,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
  type Texture,
} from 'three';
import { TAILLE_CARTE } from '../src/donnees/reglages';
import { BAS, ETENDUE, FINESSE } from '../src/monde/plan';
import { COS, SIN, type Axes } from '../src/monde/projection';
import { COTE, MARGE } from '../src/monde/relief';
import type { Vec } from '../src/simulation/types';

/** Pixels calculés par pixel peint, sur un côté. */
const LISSAGE = 2;
const RECUL = 120;
const LOIN = 260;
/** Ce qui dépasse le sol de moins que ça (herbe, cailloux) ne cache pas les pieds. */
const RAS = 0.4;

const PLEIN = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }`;

const COULEUR = /* glsl */ `
uniform sampler2D uImage;
uniform vec4 uCadre;
uniform vec2 uPixel;
varying vec2 vUv;
vec4 lit(vec2 p) {
  vec4 t = texture2D(uImage, p);
  return vec4(sRGBTransferOETF(vec4(toneMapping(t.rgb), 1.0)).rgb * step(0.004, t.a), t.a);
}
void main() {
  vec2 p = uCadre.xy + vUv * uCadre.zw;
  vec2 d = uPixel * 0.5;
  gl_FragColor = (lit(p + d) + lit(p - d) + lit(p + vec2(d.x, -d.y)) + lit(p + vec2(-d.x, d.y))) * 0.25;
}`;

const HAUTEUR = /* glsl */ `
uniform sampler2D uProfondeur;
uniform sampler2D uSol;
uniform vec4 uCadre;
uniform vec4 uAxes;   // droite, devant (au sol)
uniform vec4 uLieu;   // coin bas gauche (mètres d'écran), taille du carré
uniform float uAvecSol;
varying vec2 vUv;
void main() {
  vec2 p = uCadre.xy + vUv * uCadre.zw;
  float z = texture2D(uProfondeur, p).r;
  float d = 1.0 + z * ${(LOIN - 1).toFixed(1)} - ${RECUL.toFixed(1)};
  vec2 e = uLieu.xy + p * uLieu.zw;
  float h = e.y * ${COS.toFixed(6)} - d * ${SIN.toFixed(6)};
  if (z > 0.9999) h = ${BAS.toFixed(1)};
  if (uAvecSol > 0.5) {
    float g = e.y * ${SIN.toFixed(6)} + d * ${COS.toFixed(6)};
    vec2 m = vec2(${(TAILLE_CARTE / 2).toFixed(1)}) + uAxes.xy * e.x + uAxes.zw * g;
    float sol = texture2D(uSol, (m + ${MARGE.toFixed(1)}) / ${COTE.toFixed(1)}).r;
    // herbe rase : on garde le sol ; au-dessus, par marches de 25 cm (l'image se compresse bien mieux)
    h = h - sol < ${RAS.toFixed(2)} ? sol : floor(h * 4.0 + 0.5) / 4.0;
  }
  float v = clamp((h - (${BAS.toFixed(1)})) / ${ETENDUE.toFixed(1)}, 0.0, 1.0);
  gl_FragColor = vec4(vec3(v), 1.0);
}`;

const plein = (fragmentShader: string, uniforms: ShaderMaterial['uniforms']): ShaderMaterial =>
  new ShaderMaterial({
    vertexShader: PLEIN,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
  });

/** Part d'une photo : coin bas gauche et côtés, de 0 à 1. */
export type Cadre = readonly [number, number, number, number];
const ENTIER: Cadre = [0, 0, 1, 1];

export class Peintre {
  readonly rendu: WebGLRenderer;
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 1, LOIN);
  private cible = new WebGLRenderTarget(1, 1);
  private readonly toile = new Mesh(new PlaneGeometry(1, 1));
  private readonly mur = new Scene();
  private readonly couleur: ShaderMaterial;
  private readonly hauteur: ShaderMaterial;

  constructor(canvas: HTMLCanvasElement, sol: Texture) {
    this.rendu = new WebGLRenderer({ canvas, alpha: true, preserveDrawingBuffer: true });
    this.rendu.setClearColor(0, 0);
    this.rendu.toneMapping = ACESFilmicToneMapping;
    this.rendu.toneMappingExposure = 1.12;
    this.rendu.shadowMap.enabled = true;
    this.rendu.shadowMap.type = PCFShadowMap;
    const cadre = { value: ENTIER };
    this.couleur = plein(COULEUR, {
      uImage: { value: null },
      uCadre: cadre,
      uPixel: { value: new Vector2() },
    });
    this.hauteur = plein(HAUTEUR, {
      uProfondeur: { value: null },
      uSol: { value: sol },
      uCadre: cadre,
      uAxes: { value: [0, 0, 0, 0] },
      uLieu: { value: [0, 0, 0, 0] },
      uAvecSol: { value: 0 },
    });
    this.mur.add(this.toile);
    this.toile.frustumCulled = false;
  }

  /** Photographie `cote` mètres d'écran autour du point (u, v) de la vue. */
  photographie(scene: Scene, { droite, devant }: Axes, { x: u, y: v }: Vec, cote: number): void {
    const n = Math.round(cote * FINESSE * LISSAGE);
    if (this.cible.width !== n) {
      this.cible.dispose();
      this.cible = new WebGLRenderTarget(n, n, {
        type: HalfFloatType,
        minFilter: NearestFilter,
        magFilter: NearestFilter,
        depthTexture: new DepthTexture(n, n, FloatType),
      });
    }
    const c = this.camera;
    [c.left, c.right, c.top, c.bottom] = [-cote / 2, cote / 2, cote / 2, -cote / 2];
    c.updateProjectionMatrix();
    // l'axe de la caméra passe par le centre de la carte, décalé dans le plan de l'écran
    const m = TAILLE_CARTE / 2;
    const dans = (k: number): number => v * SIN * k;
    c.position.set(
      m + droite.x * u + devant.x * (dans(1) - COS * RECUL),
      v * COS + SIN * RECUL,
      m + droite.y * u + devant.y * (dans(1) - COS * RECUL),
    );
    c.lookAt(m + droite.x * u + devant.x * dans(1), v * COS, m + droite.y * u + devant.y * dans(1));
    c.updateMatrixWorld();
    this.rendu.setRenderTarget(this.cible);
    this.rendu.clear();
    this.rendu.render(scene, c);
    this.rendu.setRenderTarget(null);
    this.couleur.uniforms.uImage!.value = this.cible.texture;
    (this.couleur.uniforms.uPixel!.value as Vector2).setScalar(1 / n);
    const h = this.hauteur.uniforms;
    h.uProfondeur!.value = this.cible.depthTexture;
    h.uAxes!.value = [droite.x, droite.y, devant.x, devant.y];
    h.uLieu!.value = [u - cote / 2, v - cote / 2, cote, cote];
  }

  /** Copie une part de la dernière photo dans une nouvelle toile de `l` × `h` pixels. */
  private copie(materiau: ShaderMaterial, cadre: Cadre, l: number, h: number): HTMLCanvasElement {
    materiau.uniforms.uCadre!.value = cadre;
    this.toile.material = materiau;
    this.rendu.setSize(l, h, false);
    this.rendu.render(this.mur, this.camera);
    const t = document.createElement('canvas');
    [t.width, t.height] = [l, h];
    t.getContext('2d', { willReadFrequently: true })?.drawImage(this.rendu.domElement, 0, 0);
    return t;
  }

  prendCouleur(l: number, h: number, cadre: Cadre = ENTIER): HTMLCanvasElement {
    return this.copie(this.couleur, cadre, l, h);
  }

  /** `avecSol` : efface l'herbe rase (carte) ; sinon les hauteurs brutes (bâtiment posé à zéro). */
  prendHauteur(l: number, h: number, avecSol: boolean, cadre: Cadre = ENTIER): HTMLCanvasElement {
    this.hauteur.uniforms.uAvecSol!.value = avecSol ? 1 : 0;
    return this.copie(this.hauteur, cadre, l, h);
  }
}
