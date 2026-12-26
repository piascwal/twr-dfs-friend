/* Les programmes qui affichent les images peintes d'avance (carte, bâtiments). Chaque pixel relit la hauteur
   de ce qu'il montre : il retrouve sa place dans le monde, donc son brouillard, son eau qui bouge, et les
   personnages passent bien derrière les arbres et devant les murs. */
import { AlwaysDepth, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector2, Vector3 } from 'three'; // prettier-ignore
import { TAILLE_CARTE } from '../../donnees/reglages';
import { BAS, ETENDUE } from '../plan';
import { COS, LOIN, PRES, RECUL, SIN, type Axes } from '../projection';
import { NIVEAU_EAU } from '../relief';
import { UNIFORMES } from '../uniformes';
import { GLSL_BRUME } from '../voile';

const n = (v: number): string => v.toFixed(6);

export const uniformesAxes = ({ droite, devant }: Axes): Record<string, { value: Vector2 }> => ({
  uDroite: { value: new Vector2(droite.x, droite.y) },
  uDevant: { value: new Vector2(devant.x, devant.y) },
});

/** Pose un rectangle à plat face à la caméra : `uLieu` = coin bas gauche puis taille, en mètres d'écran. */
const SOMMETS = /* glsl */ `
uniform vec4 uLieu;
uniform vec4 uPart;
uniform vec2 uDroite;
uniform vec2 uDevant;
varying vec2 vUv;
varying vec2 vPlat;
void main() {
  vPlat = uLieu.xy + uv * uLieu.zw;
  vUv = uPart.xy + vec2(uv.x, 1.0 - uv.y) * uPart.zw;
  vec2 s = vec2(${n(TAILLE_CARTE / 2)}) + uDroite * vPlat.x + uDevant * vPlat.y * ${n(SIN)};
  gl_Position = projectionMatrix * viewMatrix * vec4(s.x, vPlat.y * ${n(COS)}, s.y, 1.0);
}`;

const COMMUN = /* glsl */ `
uniform sampler2D uImage;
uniform sampler2D uHauteurs;
uniform vec2 uDroite;
uniform vec2 uDevant;
varying vec2 vUv;
varying vec2 vPlat;
${GLSL_BRUME}
float hauteur(float r) { return r * ${n(ETENDUE)} + ${n(BAS)}; }
vec3 lieu(float h) {
  vec2 s = vec2(${n(TAILLE_CARTE / 2)}) + uDroite * vPlat.x + uDevant * (vPlat.y - h * ${n(COS)}) / ${n(SIN)};
  return vec3(s.x, h, s.y);
}
float profondeur(float h) {
  float d = (vPlat.y - h * ${n(COS)}) * ${n(COS / SIN)} - h * ${n(SIN)};
  return (d + ${n(RECUL - PRES)}) / ${n(LOIN - PRES)};
}
vec3 embrume(vec3 c, vec3 p) { return sqrt(voile(c * c, p)); }
`;

const CARTE = /* glsl */ `
${COMMUN}
void main() {
  float h = hauteur(texture2D(uHauteurs, vUv).r);
  vec3 c = texture2D(uImage, vUv).rgb;
  if (h < ${n(NIVEAU_EAU - 0.05)}) {
    float fond = smoothstep(0.05, 0.7, ${n(NIVEAU_EAU)} - h);
    h = ${n(NIVEAU_EAU)};
    vec2 p = lieu(h).xz;
    float a = sin(p.x * 1.7 + uTemps * 1.1 + 1.8 * sin(p.y * 0.8 - uTemps * 0.5));
    float b = sin(p.y * 2.3 - uTemps * 0.9 + 1.5 * sin(p.x * 1.1 + uTemps * 0.4));
    float rides = smoothstep(0.75, 1.0, 1.0 - abs(a + b) * 0.9);
    // les rides ne courent que par plaques : jamais de filet régulier sur toute la rivière
    float plaques = smoothstep(-0.1, 0.9, sin(p.x * 0.31 + uTemps * 0.13 + 1.3 * sin(p.y * 0.23)) * sin(p.y * 0.37 - uTemps * 0.1));
    c += vec3(0.13, 0.2, 0.2) * rides * fond * (0.15 + 0.85 * plaques);
  }
  gl_FragColor = vec4(embrume(c, lieu(h)), 1.0);
  gl_FragDepth = profondeur(h);
}`;

const VIGNETTE = /* glsl */ `
${COMMUN}
uniform vec3 uEquipe;
uniform vec3 uPied;   // point du monde où l'objet est posé
uniform vec3 uEtat;   // taille, enfoncement, éclair
void main() {
  vec4 t = texture2D(uImage, vUv);
  if (t.a < 0.02) discard;
  vec2 d = texture2D(uHauteurs, vUv).rg;
  float h = max(0.0, hauteur(d.r)) * uEtat.x - uEtat.y;
  if (h < -0.04) discard;
  vec3 c = t.rgb + uEquipe * d.g;
  c += (vec3(t.a) - c) * uEtat.z;
  gl_FragColor = vec4(embrume(c, uPied), t.a);
  gl_FragDepth = profondeur(uPied.y + h) - ${n(0.25 / (LOIN - PRES))};
}`;

const partout = (): { value: [number, number, number, number] } => ({ value: [0, 0, 1, 1] });

/** Un bout de carte ; il recouvre toujours ce qui est derrière lui. */
export function materiauCarte(axes: ReturnType<typeof uniformesAxes>): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: SOMMETS,
    fragmentShader: CARTE,
    uniforms: {
      ...UNIFORMES,
      ...axes,
      uImage: { value: null },
      uHauteurs: { value: null },
      uLieu: { value: [0, 0, 1, 1] },
      uPart: partout(),
    },
    depthFunc: AlwaysDepth,
  });
}

export function materiauVignette(axes: ReturnType<typeof uniformesAxes>): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: SOMMETS,
    fragmentShader: VIGNETTE,
    uniforms: {
      ...UNIFORMES,
      ...axes,
      uImage: { value: null },
      uHauteurs: { value: null },
      uLieu: { value: [0, 0, 1, 1] },
      uPart: partout(),
      uEquipe: { value: new Vector3() },
      uPied: { value: new Vector3() },
      uEtat: { value: new Vector3(1, 0, 0) },
    },
    transparent: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
}
