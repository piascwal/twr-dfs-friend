/* Matériaux du monde 3D : chacun reçoit le brouillard de guerre, et en option le balancement du vent,
   ou une texture de pierre projetée sur les trois axes. */
import type { Material, Texture, WebGLProgramParametersWithUniforms } from 'three';
import { GLSL_BRUME } from '../src/monde/voile';
import { UNIFORMES } from '../src/monde/uniformes';

export interface Habillage {
  /** Balancement au vent : amplitude en mètres au sommet. */
  vent?: number;
  /** Texture de pierre projetée sur les trois axes, et sa taille en mètres. */
  pierre?: { texture: Texture; taille: number; force: number };
  /** Feuillage : sombre au pied, doré à la cime (hauteur de la cime en mètres). */
  cime?: number;
  /** Liseré de lumière sur les contours (personnages). */
  lisere?: number;
}

const GLSL_VENT = /* glsl */ `
#ifdef USE_INSTANCING
  vec3 racine = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
#else
  vec3 racine = vec3(0.0);
#endif
  float souffle = sin(uTemps * 1.6 + racine.x * 0.35 + racine.z * 0.22) + 0.5 * sin(uTemps * 3.7 + racine.x + position.y * 1.3);
  float prise = VENT * clamp(position.y * position.y * 0.05, 0.0, 1.0);
  transformed.x += souffle * prise;
  transformed.z += souffle * prise * 0.6;
`;

const GLSL_POSITION = /* glsl */ `
vec4 pMonde = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  pMonde = instanceMatrix * pMonde;
#endif
vMonde = (modelMatrix * pMonde).xyz;
vLocal = transformed;
vNormaleLocale = normal;
`;

const GLSL_PIERRE = /* glsl */ `
  vec3 nl = pow(abs(vNormaleLocale), vec3(4.0));
  nl /= nl.x + nl.y + nl.z;
  vec3 pl = vLocal / TAILLE_PIERRE;
  vec3 pierre = texture2D(uPierre, pl.zy).rgb * nl.x + texture2D(uPierre, pl.xz).rgb * nl.y + texture2D(uPierre, pl.xy).rgb * nl.z;
  diffuseColor.rgb *= mix(vec3(1.0), pierre * 2.6, FORCE_PIERRE);
`;

const GLSL_CIME = /* glsl */ `
  float montee = clamp(vLocal.y / CIME, 0.0, 1.0);
  diffuseColor.rgb = pow(diffuseColor.rgb, vec3(0.86)) * mix(vec3(0.34, 0.5, 0.56), vec3(1.75, 1.7, 1.2), montee * montee * 0.75 + montee * 0.25);
`;

function patcheSommets(s: string, h: Habillage): string {
  return s
    .replace(
      '#include <common>',
      `#include <common>\nvarying vec3 vMonde;\nvarying vec3 vLocal;\nvarying vec3 vNormaleLocale;\nuniform float uTemps;\n#define VENT ${(h.vent ?? 0).toFixed(3)}`,
    )
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${h.vent ? GLSL_VENT : ''}`)
    .replace('#include <project_vertex>', `#include <project_vertex>\n${GLSL_POSITION}`);
}

function patcheFragments(s: string, h: Habillage): string {
  const entete = `varying vec3 vMonde;\nvarying vec3 vLocal;\nvarying vec3 vNormaleLocale;\n${GLSL_BRUME}`;
  const pierre = h.pierre
    ? `uniform sampler2D uPierre;\n#define TAILLE_PIERRE ${h.pierre.taille.toFixed(3)}\n#define FORCE_PIERRE ${h.pierre.force.toFixed(3)}\n`
    : '';
  const lisere = h.lisere
    ? `gl_FragColor.rgb += vec3(0.75, 0.88, 1.0) * ${h.lisere.toFixed(3)} * pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 3.0) * (0.35 + 0.65 * clamp(normalize(vNormal).y, 0.0, 1.0));\n`
    : '';
  const cime = h.cime ? `#define CIME ${h.cime.toFixed(2)}\n` : '';
  const couleur = `${h.pierre ? GLSL_PIERRE : ''}${h.cime ? GLSL_CIME : ''}`;
  return s
    .replace('#include <common>', `#include <common>\n${entete}${pierre}${cime}`)
    .replace('#include <map_fragment>', `#include <map_fragment>\n${couleur}`)
    .replace(
      '#include <tonemapping_fragment>',
      `${lisere}gl_FragColor.rgb = voile(gl_FragColor.rgb, vMonde);\n#include <tonemapping_fragment>`,
    );
}

/** Branche le matériau sur le monde (brouillard, vent, effacement, pierre) et le renvoie. */
export function habille<T extends Material>(m: T, h: Habillage = {}): T {
  m.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms): void => {
    Object.assign(shader.uniforms, UNIFORMES);
    if (h.pierre) shader.uniforms.uPierre = { value: h.pierre.texture };
    shader.vertexShader = patcheSommets(shader.vertexShader, h);
    shader.fragmentShader = patcheFragments(shader.fragmentShader, h);
  };
  const cle = `${h.vent ?? 0}/${h.pierre?.taille ?? ''}/${h.pierre?.force ?? ''}/${h.lisere ?? ''}/${h.cime ?? ''}`;
  m.customProgramCacheKey = (): string => cle;
  return m;
}
